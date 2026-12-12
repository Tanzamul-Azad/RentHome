import type { Viewport } from 'next';
import { Instrument_Serif, Noto_Sans_Bengali } from 'next/font/google';
import { locales } from '@renthome/i18n/locales';
import { Toaster } from '@renthome/ui/toast';
import { getDictionary } from '@/i18n/dictionary';
import { preloaderDecision } from '@/features/landing/preloader-gate';
import '../globals.css';

const bangla = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['400', '500', '600'],
  variable: '--font-bangla',
});
const accent = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-accent',
});

const generalSans = 'https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap';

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
      className={`${bangla.variable} ${accent.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: preloaderDecision }} />
        {/* Let the page paint in the local fallback even when the font provider is slow. */}
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="" />
        <link
          id="general-sans"
          rel="stylesheet"
          href={generalSans}
          media="print"
          suppressHydrationWarning
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var link=document.getElementById('general-sans');if(link.sheet){link.media='all'}else{link.addEventListener('load',function(){link.media='all'},{once:true})}})()`,
          }}
        />
        <noscript>
          <link rel="stylesheet" href={generalSans} />
        </noscript>
      </head>
      <body className="min-h-dvh">
        {children}
        <Toaster regionLabel={t.common.notifications} />
      </body>
    </html>
  );
}
