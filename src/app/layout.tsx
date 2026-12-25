import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { BunkWiseProvider } from '@/lib/store';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://bunkwise.vercel.app'),
  title: {
    default: 'BunkWise — Skip classes without the shortage.',
    template: '%s · BunkWise',
  },
  description:
    'Attendance tracker and bunk forecaster for college students. One-tap logging, safe-bunk math, recovery runways, and holiday planning.',
  keywords: [
    'BunkWise',
    'attendance tracker',
    'bunk calculator',
    'college attendance',
    '75 percent attendance calculator',
    'holiday planner for students',
  ],
  manifest: '/manifest.json',
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: 'BunkWise — Skip classes without the shortage.',
    description:
      'One-tap college attendance tracker, safe-bunk forecaster, recovery runway, and holiday planner.',
    type: 'website',
    siteName: 'BunkWise',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BunkWise — Skip classes without the shortage.',
    description:
      'Track your timetable, log attendance in one tap, and plan holidays safely.',
  },
  verification: {
    google: '8Bw6IQuRZIKI78_uSYwsLz_WQfaAYar25-Gt6YSPzbY',
  },
};

export const viewport: Viewport = {
  themeColor: '#0f766e',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen antialiased`}>
        <BunkWiseProvider>{children}</BunkWiseProvider>
      </body>
    </html>
  );
}
