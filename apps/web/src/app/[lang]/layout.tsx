import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, Noto_Sans_Bengali } from 'next/font/google';
import localFont from 'next/font/local';
import en from '@renthome/i18n/messages/en';
import { locales } from '@renthome/i18n/locales';
import { Toaster } from '@renthome/ui/toast';
import { BrandInkFilter } from '@/components/wordmark';
import { getDictionary } from '@/i18n/dictionary';
import { developer } from '@/lib/site';
import '../globals.css';

const bangla = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['400', '500', '600'],
  variable: '--font-bangla',
});
const accent = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
  variable: '--font-accent',
});

// General Sans (ITF Free Font License), self-hosted so text never waits on a font CDN.
const latin = localFont({
  src: [
    { path: '../../fonts/general-sans-400.woff2', weight: '400' },
    { path: '../../fonts/general-sans-500.woff2', weight: '500' },
    { path: '../../fonts/general-sans-600.woff2', weight: '600' },
  ],
  variable: '--font-latin',
  display: 'swap',
});

export const metadata: Metadata = {
  applicationName: en.common.brand,
  title: en.common.brand,
  authors: [developer],
  creator: developer.name,
};

/** Lets fixed bottom bars pad for the iPhone home indicator with env(safe-area-inset-bottom). */
export const viewport: Viewport = { viewportFit: 'cover' };

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function RootLayout({ children }: LayoutProps<'/[lang]'>) {
  const { locale, t } = await getDictionary();
  return (
    // The landing's preloader gate adds a class to <html> before hydration (see preloader-gate.tsx).
    <html
      lang={locale}
      className={`${latin.variable} ${bangla.variable} ${accent.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* The browser runs this small local resource before the first paint. */}
        <script src="/preloader-gate.js" async blocking="render" />
      </head>
      <body className="min-h-dvh">
        <BrandInkFilter />
        {children}
        <Toaster regionLabel={t.common.notifications} />
      </body>
    </html>
  );
}
