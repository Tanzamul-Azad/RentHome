import {
  ChevronDown,
  MapPin,
  PenLine,
  Search,
  UsersRound,
  WalletMinimal,
  type LucideIcon,
} from 'lucide-react';
import Form from 'next/form';
import type { ReactNode } from 'react';
import { budgetSteps, categories, parseSearchQuery } from '@renthome/contracts';
import { fill, formatTaka } from '@renthome/i18n/format';
import { areaOptions } from '@/lib/area-options';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { SearchWays } from './search-ways';
import './landing-search.css';

type Params = Awaited<PageProps<'/[lang]'>['searchParams']>;
interface SearchProps {
  locale: Locale;
  t: LandingDictionary;
}

/** The translated landing reads the submitted form; with nothing submitted every choice is "any". */
export async function TranslatedSearch({
  locale,
  t,
  searchParams,
}: SearchProps & { searchParams: Promise<Params> }) {
  const params = await searchParams;
  return <LandingSearch locale={locale} t={t} params={params} />;
}

export function LandingSearch({ locale, t, params = {} }: SearchProps & { params?: Params }) {
  const l = t.landing;
  const query = parseSearchQuery(params);
  const max = budgetSteps.find((step) => step === query.max) ?? '';
  const words = [params.q].flat()[0] ?? '';
  const audience = query.men ? 'male' : query.women ? 'female' : '';
  const go = (
    <button type="submit" className="btn go" id="heroGo">
      <Search size={18} strokeWidth={2} aria-hidden="true" />
      <span className="go-t">{l.hero.search}</span>
    </button>
  );
  return (
    <Form className="search" id={`search-${locale}`} action={`/${locale}/search`}>
      <SearchWays
        key={`${query.type ?? 'seat'}:${query.area ?? ''}:${max}:${audience}`}
        startWithWords={words !== ''}
        text={{ write: l.hero.write, pick: l.hero.pick }}
        kinds={
          <fieldset className="tabs" id="tabs">
            <legend className="sr-only">{l.hero.kind}</legend>
            {categories.map((category) => (
              <label key={category}>
                <input
                  className="sr-only"
                  type="radio"
                  name="type"
                  value={category}
                  defaultChecked={category === (query.type ?? 'seat')}
                />
                <span>{t.search.type[category]}</span>
              </label>
            ))}
          </fieldset>
        }
        fields={
          <div className="fields">
            <Field id="hero-area" icon={MapPin} label={t.search.area.label}>
              <select id="hero-area" name="area" defaultValue={query.area ?? ''}>
                <option value="">{t.search.area.all}</option>
                {areaOptions(locale).map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="hero-budget" icon={WalletMinimal} label={t.search.budget.label}>
              <select id="hero-budget" name="max" defaultValue={max}>
                <option value="">{t.search.budget.any}</option>
                {budgetSteps.map((max) => (
                  <option key={max} value={max}>
                    {fill(t.search.budget.upTo, { amount: formatTaka(max, locale) })}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="hero-for" icon={UsersRound} label={l.hero.for}>
              <select id="hero-for" name="audience" defaultValue={audience}>
                <option value="">{t.list.place.genderAny}</option>
                <option value="female">{t.search.audiences.female}</option>
                <option value="male">{t.search.audiences.male}</option>
              </select>
            </Field>
            {go}
          </div>
        }
        words={
          <>
            <div className="f">
              <span className="f-ic" aria-hidden="true">
                <PenLine size={18} strokeWidth={1.75} />
              </span>
              <input
                name="q"
                defaultValue={words}
                maxLength={200}
                autoComplete="off"
                enterKeyHint="search"
                aria-label={t.search.words.label}
                placeholder={t.search.words.example}
              />
            </div>
            {go}
          </>
        }
      />
    </Form>
  );
}

/**
 * One search segment: the select covers the whole segment, so a tap anywhere opens it.
 * Browsers with customizable selects get the designed list (landing.css); others keep their own.
 */
function Field({
  id,
  icon: Icon,
  label,
  children,
}: {
  id: string;
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="f">
      <span className="f-ic" aria-hidden="true">
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <label htmlFor={id}>{label}</label>
      {children}
      <ChevronDown className="f-chev" size={18} aria-hidden="true" />
    </div>
  );
}
