import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'HAQ - Voice-First Welfare Benefits Navigator for India',
  description:
    'Find government schemes, documents, and step-by-step action plans using simple voice in English, Hindi, or Hinglish. Designed for senior citizens and rural residents.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0F2F64',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 selection:bg-civic-blue-200">
        {children}
      </body>
    </html>
  );
}
