import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { OcrSlotDraft } from '@/lib/types';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

// Simple in-memory fallback rate limiter for local/demo mode
const memoryBuckets = new Map<string, { day: string; count: number }>();

function checkMemoryRateLimit(key: string, limit: number): boolean {
  const today = new Date().toISOString().slice(0, 10);
  const existing = memoryBuckets.get(key);
  if (!existing || existing.day !== today) {
    memoryBuckets.set(key, { day: today, count: 1 });
    return true;
  }
  if (existing.count >= limit) return false;
  existing.count += 1;
  return true;
}

export async function POST(req: Request) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_OCR_MODEL || 'gemini-2.5-flash';
  const dailyLimit = Number(process.env.OCR_DAILY_LIMIT || 5);

  if (!geminiKey) {
    return NextResponse.json(
      {
        fallbackToManual: true,
        reason:
          'Timetable OCR is not configured yet (missing GEMINI_API_KEY). Please enter your timetable manually.',
        slots: [],
      },
      { status: 503 }
    );
  }

  // Per-user upload limit (uses Supabase table when configured & signed in)
  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (userData?.user) {
        const startOfDay = new Date();
        startOfDay.setUTCHours(0, 0, 0, 0);
        const { count } = await supabase
          .from('ocr_uploads')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userData.user.id)
          .gte('created_at', startOfDay.toISOString());

        if ((count ?? 0) >= dailyLimit) {
          return NextResponse.json(
            {
              fallbackToManual: true,
              reason: `Daily upload limit (${dailyLimit}) reached. Please try again tomorrow or enter manually.`,
              slots: [],
            },
            { status: 429 }
          );
        }
        await supabase.from('ocr_uploads').insert({ user_id: userData.user.id });
      } else {
        const ip = req.headers.get('x-forwarded-for') || 'anonymous';
        if (!checkMemoryRateLimit(ip, dailyLimit)) {
          return NextResponse.json(
            {
              fallbackToManual: true,
              reason: `Daily upload limit (${dailyLimit}) reached. Please enter manually.`,
              slots: [],
            },
            { status: 429 }
          );
        }
      }
    } else {
      const ip = req.headers.get('x-forwarded-for') || 'local';
      if (!checkMemoryRateLimit(ip, dailyLimit)) {
        return NextResponse.json(
          {
            fallbackToManual: true,
            reason: `Daily upload limit (${dailyLimit}) reached. Please enter manually.`,
            slots: [],
          },
          { status: 429 }
        );
      }
    }
  } catch {
    // Non-fatal; continue safely
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { fallbackToManual: true, reason: 'Invalid upload payload.', slots: [] },
      { status: 400 }
    );
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json(
      { fallbackToManual: true, reason: 'Please attach an image or PDF file.', slots: [] },
      { status: 400 }
    );
  }

  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      {
        fallbackToManual: true,
        reason: 'Unsupported file type. Upload PNG, JPG, WEBP, or PDF.',
        slots: [],
      },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      {
        fallbackToManual: true,
        reason: 'File is larger than 5 MB. Please upload a smaller screenshot or PDF.',
        slots: [],
      },
      { status: 400 }
    );
  }

  const base64 = Buffer.from(await file.arrayBuffer()).toString('base64');
  const prompt = `Extract every recurring college class slot from this timetable image/PDF.
Ignore non-class blocks like Lunch, Break, Free, Library, Sports.
Return ONLY a JSON object with this exact shape:
{
  "slots": [
    {
      "subjectName": "Financial Accounting",
      "weekday": 1,
      "startTime": "09:00",
      "endTime": "10:00",
      "durationMin": 60,
      "countsAs": 1,
      "room": "Room 204",
      "type": "core",
      "confidence": 0.92
    }
  ]
}
Rules:
- weekday: 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday.
- startTime / endTime: 24-hour HH:mm.
- countsAs: default 1 (even for 2-hour labs unless timetable explicitly lists 2 separate periods).
- type: "core", "elective", or "lab".
- confidence: 0.0 to 1.0.`;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: file.type,
                  data: base64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          fallbackToManual: true,
          reason: 'Could not read timetable with OCR right now. Please enter manually.',
          slots: [],
        },
        { status: 502 }
      );
    }

    const data = await res.json();
    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{"slots":[]}';
    const parsed = JSON.parse(rawText) as { slots?: Partial<OcrSlotDraft>[] };
    const slots: OcrSlotDraft[] = (parsed.slots ?? [])
      .filter((s) => s.subjectName && typeof s.weekday === 'number' && s.startTime)
      .map((s) => ({
        subjectName: String(s.subjectName).trim(),
        weekday: Math.min(6, Math.max(0, Math.round(Number(s.weekday)))),
        startTime: String(s.startTime).slice(0, 5),
        endTime: s.endTime ? String(s.endTime).slice(0, 5) : undefined,
        durationMin: Math.max(15, Number(s.durationMin) || 60),
        countsAs: Math.max(1, Number(s.countsAs) || 1),
        room: s.room ? String(s.room).trim() : '',
        type:
          s.type === 'lab' || s.type === 'elective' || s.type === 'core'
            ? s.type
            : 'core',
        confidence: Math.min(1, Math.max(0, Number(s.confidence ?? 0.5))),
      }));

    if (slots.length === 0) {
      return NextResponse.json({
        fallbackToManual: true,
        reason: 'No classes were confidently detected. Please add your timetable manually.',
        slots: [],
      });
    }

    const avgConfidence =
      slots.reduce((sum, s) => sum + s.confidence, 0) / slots.length;

    return NextResponse.json({
      fallbackToManual: avgConfidence < 0.6,
      lowConfidence: avgConfidence < 0.6,
      averageConfidence: Math.round(avgConfidence * 100) / 100,
      reason:
        avgConfidence < 0.6
          ? 'Detection confidence is low. Please double-check every slot or switch to manual entry.'
          : undefined,
      slots,
    });
  } catch {
    return NextResponse.json(
      {
        fallbackToManual: true,
        reason: 'Failed to parse OCR response. Please enter your timetable manually.',
        slots: [],
      },
      { status: 500 }
    );
  }
}
