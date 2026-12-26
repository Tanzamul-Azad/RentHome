import Link from 'next/link';
import type { Locale } from '@findspace/i18n/locales';
import { FillNodes } from '@/components/fill-nodes';
import type { AuthText } from './auth-text';

/** What signing up agrees to. Both pages open in a new tab, so a half-filled form stays. */
export function TermsLine({ t, locale }: { t: AuthText; locale: Locale }) {
  const page = (path: string, label: string) => (
    <Link
      href={`/${locale}/${path}`}
      target="_blank"
      rel="noopener"
      className="inline-flex min-h-11 items-center text-navy underline underline-offset-4"
    >
      {label}
    </Link>
  );
  return (
    <p className="mt-4 text-sm text-muted">
      <FillNodes
        text={t.start.terms}
        values={{
          terms: page('terms', t.start.termsLink),
          privacy: page('privacy', t.start.privacyLink),
        }}
      />
    </p>
  );
}
