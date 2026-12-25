import Link from 'next/link';
import { Check } from 'lucide-react';
import { ownerPrices } from '@renthome/contracts';
import { formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { TwoTone } from './two-tone';
import './landing-pricing.css';

/** What it costs (ADR 0019): nothing for renters, one payment a place for owners, Owner Pro later. */
export function LandingPricing({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const p = t.landing.pricing;
  const href = (path: string) => `/${locale}${path}`;
  const plans = [
    { key: 'renter', plan: p.renter, price: p.free, to: href('/signup') },
    {
      key: 'owner',
      plan: p.owner,
      price: formatTaka(ownerPrices.place, locale),
      unit: p.once,
      chip: p.untilLaunch,
      to: href('/list'),
    },
    {
      key: 'pro',
      plan: p.pro,
      price: formatTaka(ownerPrices.proMonth, locale),
      unit: p.monthly,
      chip: p.soon,
      to: href('/host#pro'),
    },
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
            <TwoTone text={p.title} />
          </h2>
          <p className="lede" data-fade>
            {p.lede}
          </p>
        </div>
        <div className="plans" data-fade>
          {plans.map(({ key, plan, price, unit, chip, to }) => (
            <article key={key} className={`plan plan--${key}`}>
              <h3 className="plan-who">
                {plan.who}
                {chip && <span className="plan-chip">{chip}</span>}
              </h3>
              <p className="plan-price">
                {price} {unit && <small>{unit}</small>}
              </p>
              <p className="plan-tag">{plan.tagline}</p>
              <Link className={key === 'renter' ? 'btn btn--primary' : 'btn btn--ghost'} href={to}>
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
