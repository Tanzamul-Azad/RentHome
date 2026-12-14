import { connection } from 'next/server';
import { SearchResult } from '@renthome/contracts';
import { formatAgo } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { serverGet } from '@/lib/server-api';
import { HeroLive, type HeroLiveText } from './hero-live';

/**
 * Streamed into the hero widget after the motion script starts, so it carries no animation
 * classes. The API lists the freshest place first.
 */
export async function HeroLiveData({ locale, t }: { locale: Locale; t: HeroLiveText }) {
  await connection();
  const found = await serverGet('/v1/listings?limit=1', SearchResult).catch(() => null);
  if (!found) return null;
  const { total, results } = found;
  const confirmedAt = results[0]?.confirmedAt ?? null;
  return (
    <HeroLive
      locale={locale}
      t={t}
      initial={{ total, confirmedAt }}
      initialAgo={confirmedAt ? formatAgo(new Date(confirmedAt), new Date(), locale) : ''}
    />
  );
}
