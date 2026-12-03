import type { Metadata, Viewport } from 'next';
import './globals.css';
import { TranslationProvider } from '../lib/i18n/useTranslation';
import { AuthProvider } from '../components/AuthProvider';
import { GlobalAccountOverlays } from '../components/GlobalAccountOverlays';

export const metadata: Metadata = {
  title: 'HAQ - Voice-First Welfare Benefits Navigator for India',
  description:
    'Discover eligible Indian government welfare schemes, required documents, and step-by-step application guidance using voice or text across 12 Indian languages. Designed for senior citizens, low-income families, and rural communities.',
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
      <body className="min-h-screen bg-white text-slate-900 selection:bg-teal-100">
        <TranslationProvider initialLanguage="en">
          <AuthProvider>
            {children}
            <GlobalAccountOverlays />
          </AuthProvider>
        </TranslationProvider>
      </body>
    </html>
  );
}
