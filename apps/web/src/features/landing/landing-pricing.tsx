import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { BrandText } from '@/components/wordmark';
import './landing-pricing.css';

const boostOffers = [
  { key: 'short', price: 200 },
  { key: 'week', price: 300 },
] as const;

export function LandingPricing({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const p = t.landing.pricing;
  const plans = [
    { key: 'renter', copy: p.renter, href: `/${locale}/search` },
    { key: 'owner', copy: p.owner, href: `/${locale}/list` },
  ];

  return (
    <section
      className="section pricing"
      id="pricing"
      data-tint="white"
      aria-labelledby="pricing-title"
    >
      <div className="wrap">
        <div className="pricing-head">
          <h2 className="h2" id="pricing-title" data-reveal="lines">
            {p.title}
          </h2>
          <p className="lede">{p.lede}</p>
        </div>

        <div className="plans">
          {plans.map(({ key, copy, href }) => (
            <article key={key} className={`plan plan--${key}`}>
              <h3>{copy.who}</h3>
              <p className="plan-price">{formatTaka(0, locale)}</p>
              <ul className="plan-perks">
                {copy.perks.map((perk) => (
                  <li key={perk}>
                    <Check size={17} aria-hidden="true" />
                    {perk}
                  </li>
                ))}
              </ul>
              <Link className="btn btn--primary" href={href}>
                {copy.cta}
              </Link>
            </article>
          ))}
        </div>

        <section className="pricing-boost" aria-labelledby="boost-title">
          <div>
            <h3 id="boost-title">{p.boost.title}</h3>
            <p>{p.boost.body}</p>
            <p className="pricing-boost-note">{p.boost.note}</p>
          </div>
          <ul className="boost-offers" aria-label={p.boost.rates}>
            {boostOffers.map(({ key, price }) => (
              <li key={key}>
                <span>{p.boost[key]}</span>
                <strong>{formatTaka(price, locale)}</strong>
              </li>
            ))}
          </ul>
          <div className="boost-custom">
            <h4>{p.boost.customTitle}</h4>
            <p>{p.boost.customBody}</p>
          </div>
        </section>

        <section className="pricing-sponsor" id="sponsorship" aria-labelledby="sponsorship-title">
          <div>
            <h3 id="sponsorship-title">
              <BrandText name={t.common.brand} text={p.sponsor.title} />
            </h3>
            <p>{p.sponsor.body}</p>
          </div>
          <Link className="btn sponsor-cta" href={`/${locale}/advertise`}>
            {p.sponsor.cta}
            <ArrowUpRight size={20} strokeWidth={2} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </section>
  );
}
