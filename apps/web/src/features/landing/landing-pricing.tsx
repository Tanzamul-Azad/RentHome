import Link from 'next/link';
import {
  Building2,
  ChartNoAxesColumn,
  Check,
  FileCheck,
  IdCard,
  MapPinCheck,
  Phone,
  QrCode,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { fill, formatShortDate } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { Emph } from './emph';

const proIcons: LucideIcon[] = [TrendingUp, QrCode, ChartNoAxesColumn, Building2];
// The renter chips are an illustration of how a check reads, with a fixed example date.
const exampleDate = new Date('2026-12-12T06:00:00Z');

/**
 * Plans: free for renters, free for owners, and Owner Pro shown before it is on sale (founder
 * decision, 13 Dec 2026). No prices are invented; boosts are always labelled as sponsored.
 */
export function LandingPricing({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const p = t.landing.pricing;
  const href = (path: string) => `/${locale}${path}`;
  const date = formatShortDate(exampleDate, locale);
  return (
    <section
      className="section pricing"
      id="pricing"
      data-tint="sky"
      aria-labelledby="pricing-title"
    >
      <div className="wrap">
        <div className="pricing-head">
          <p className="pricing-label">{p.label}</p>
          <h2 className="h2" id="pricing-title" data-reveal="lines">
            <Emph text={p.title} />
          </h2>
          <p className="lede" data-fade>
            {p.lede}
          </p>
        </div>
        <div className="plans" data-fade>
          <article className="plan plan--renter">
            <p className="plan-who">{p.renter.who}</p>
            <p className="plan-price">{p.free}</p>
            <p className="plan-tag">{p.renter.tagline}</p>
            <Perks items={p.renter.perks} />
            <Proof
              label={p.example}
              chips={p.renter.chips.map((chip, i) => ({
                icon: i === 0 ? Phone : IdCard,
                text: fill(chip, { date }),
              }))}
              note={p.renter.chipsNote}
            />
            <Link className="btn btn--primary" href={href('/signin')}>
              {p.renter.cta}
            </Link>
          </article>
          <article className="plan plan--owner">
            <p className="plan-who">{p.owner.who}</p>
            <p className="plan-price">{p.free}</p>
            <p className="plan-tag">{p.owner.tagline}</p>
            <Perks items={p.owner.perks} />
            <Proof
              label={p.example}
              chips={p.owner.chips.map((chip, i) => ({
                icon: i === 0 ? FileCheck : MapPinCheck,
                text: fill(chip, { date }),
              }))}
              note={p.owner.chipsNote}
            />
            <Link className="btn btn--primary" href={href('/list')}>
              {p.owner.cta}
            </Link>
          </article>
          <article className="plan plan--pro">
            <p className="plan-who">
              {p.pro.who}
              <span className="plan-soon">{p.soon}</span>
            </p>
            <p className="plan-price plan-price--later">{p.pro.price}</p>
            <p className="plan-tag">{p.pro.tagline}</p>
            <ul className="plan-perks">
              {p.pro.perks.map((perk, i) => {
                const Icon = proIcons[i] ?? TrendingUp;
                return (
                  <li key={perk}>
                    <span className="plan-ic">
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    {perk}
                  </li>
                );
              })}
            </ul>
            <figure className="plan-boost">
              <figcaption>{p.pro.sample}</figcaption>
              <p>
                <span className="plan-sponsored">{p.pro.sponsored}</span>
                <span className="plan-fresh">{p.pro.fresh}</span>
              </p>
            </figure>
            <p className="plan-note">{p.pro.note}</p>
            <Link className="btn plan-btn" href={href('/host#pro')}>
              {p.pro.cta}
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}

function Perks({ items }: { items: string[] }) {
  return (
    <ul className="plan-perks">
      {items.map((perk) => (
        <li key={perk}>
          <span className="plan-ic">
            <Check size={15} strokeWidth={2.25} aria-hidden="true" />
          </span>
          {perk}
        </li>
      ))}
    </ul>
  );
}

function Proof({
  label,
  chips,
  note,
}: {
  label: string;
  chips: { icon: LucideIcon; text: string }[];
  note: string;
}) {
  return (
    <div className="plan-proof">
      <p className="plan-proof-label">{label}</p>
      <ul className="plan-chips">
        {chips.map(({ icon: Icon, text }) => (
          <li key={text}>
            <Icon size={14} aria-hidden="true" />
            {text}
          </li>
        ))}
      </ul>
      <p className="plan-proof-note">{note}</p>
    </div>
  );
}
