import Link from 'next/link';
import { Check } from 'lucide-react';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { TwoTone } from './two-tone';

/**
 * Plans as one joined block: free for renters, free for owners, and Owner Pro shown before it is
 * on sale (founder decision, 13 Dec 2026). No prices are invented; boosts are always labelled.
 */
export function LandingPricing({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const p = t.landing.pricing;
  const href = (path: string) => `/${locale}${path}`;
  const plans = [
    { key: 'renter', plan: p.renter, price: p.free, to: href('/signup'), primary: true },
    { key: 'owner', plan: p.owner, price: p.free, to: href('/list'), primary: true },
    { key: 'pro', plan: p.pro, price: p.pro.price, to: href('/host#pro'), primary: false },
  ] as const;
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
            <TwoTone text={p.title} />
          </h2>
          <p className="lede" data-fade>
            {p.lede}
          </p>
        </div>
        <div className="plans" data-fade>
          {plans.map(({ key, plan, price, to, primary }) => (
            <article key={key} className={`plan plan--${key}`}>
              <p className="plan-who">
                {plan.who}
                {key === 'pro' && <span className="plan-soon">{p.soon}</span>}
              </p>
              <p className={key === 'pro' ? 'plan-price plan-price--later' : 'plan-price'}>
                {price}
              </p>
              <p className="plan-tag">{plan.tagline}</p>
              <Link className={primary ? 'btn btn--primary' : 'btn btn--ghost'} href={to}>
                {plan.cta}
              </Link>
              <p className="plan-lead">{plan.lead}</p>
              <ul className="plan-perks">
                {plan.perks.map((perk) => (
                  <li key={perk}>
                    <Check size={16} strokeWidth={2} aria-hidden="true" />
                    {perk}
                  </li>
                ))}
              </ul>
              {key === 'pro' && <p className="plan-note">{p.pro.note}</p>}
            </article>
          ))}
        </div>
        <div className="plans-all" data-fade>
          <h3>{p.includesTitle}</h3>
          <ul>
            {p.includes.map((item) => (
              <li key={item}>
                <Check size={16} strokeWidth={2} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
