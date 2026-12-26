'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { fill, formatNumber, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { TwoTone } from './two-tone';

const LOWEST = 3000;
const HIGHEST = 15_000;

interface Props {
  locale: Locale;
  t: LandingDictionary['landing']['budget'];
  rent: number;
  /** Service charge and utilities a month. */
  bills: number;
  /** Months of rent paid ahead. */
  months: number;
  /** The listing the bills and advance come from. */
  place: { href: string; title: string };
}

export function BudgetSlider({ locale, t, rent: asked, bills, months, place }: Props) {
  const [rent, setRent] = useState(Math.min(HIGHEST, Math.max(LOWEST, asked)));
  const taka = (value: number) => formatTaka(value, locale);
  const advance = rent * months;
  const total = rent + bills + advance;
  const parts = [
    { label: t.rent, value: rent },
    { label: t.bills, value: bills },
    { label: fill(t.advance, { n: formatNumber(months, locale) }), value: advance },
  ];
  return (
    <section className="section budget" id="budget" data-tint="mist">
      <div className="wrap bgrid">
        <div>
          <h2 className="h2">
            <TwoTone text={t.title} />
          </h2>
          <div className="range">
            <input
              type="range"
              min={LOWEST}
              max={HIGHEST}
              step={100}
              value={rent}
              aria-label={t.range}
              aria-valuetext={taka(rent)}
              onChange={(event) => setRent(Number(event.target.value))}
              style={{ '--p': `${((rent - LOWEST) / (HIGHEST - LOWEST)) * 100}%` } as CSSProperties}
            />
            <div className="ticks" aria-hidden="true">
              {[LOWEST, (LOWEST + HIGHEST) / 2, HIGHEST].map((value) => (
                <span key={value}>{taka(value)}</span>
              ))}
            </div>
          </div>
          <Link className="link budget-see" href={`/${locale}/search?max=${rent + bills}`}>
            {fill(t.see, { amount: taka(rent + bills) })}
            <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
        <div className="receipt">
          <p className="meta">{t.moveIn}</p>
          <div className="bignum num" aria-live="polite">
            {taka(total)}
          </div>
          <div className="bars">
            {parts.map(({ label, value }) => (
              <div className="bar" key={label}>
                <span>{label}</span>
                <i>
                  <b style={{ '--w': value / total } as CSSProperties} />
                </i>
                <span>{taka(value)}</span>
              </div>
            ))}
          </div>
          <p className="budget-from">
            {t.from}{' '}
            <Link className="link" href={place.href}>
              {place.title}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
