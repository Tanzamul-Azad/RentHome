import Form from 'next/form';
import { Fragment } from 'react';
import {
  areaIds,
  areas as areaNames,
  budgetSteps,
  categories,
  parseSearchQuery,
} from '@renthome/contracts';
import { fill, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';

type Params = Awaited<PageProps<'/[lang]'>['searchParams']>;
interface SearchProps {
  locale: Locale;
  t: LandingDictionary;
}

/** The translated landing reads the submitted form, including explicit "any" budget and audience. */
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
  const max = params.max === '' ? '' : (budgetSteps.find((step) => step === query.max) ?? 7000);
  const audience = query.men
    ? 'male'
    : query.women || (params.audience === undefined && params.women === undefined)
      ? 'female'
      : '';
  return (
    <Form className="search" id={`search-${locale}`} action={`/${locale}/search`}>
      <Fragment key={`${query.type ?? 'seat'}:${query.area ?? ''}:${max}:${audience}`}>
        <fieldset className="tabs" id="tabs">
          <legend className="sr-only">{t.list.place.category}</legend>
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
        <div className="fields">
          <div className="f">
            <label htmlFor="hero-area">{t.search.area.label}</label>
            <select id="hero-area" name="area" defaultValue={query.area ?? ''}>
              <option value="">{t.search.area.all}</option>
              {areaIds.map((area) => (
                <option key={area} value={area}>
                  {areaNames[area][locale]}
                </option>
              ))}
            </select>
          </div>
          <div className="f">
            <label htmlFor="hero-budget">{t.search.budget.label}</label>
            <select id="hero-budget" name="max" defaultValue={max}>
              <option value="">{t.search.budget.any}</option>
              {budgetSteps.map((max) => (
                <option key={max} value={max}>
                  {fill(t.search.budget.upTo, { amount: formatTaka(max, locale) })}
                </option>
              ))}
            </select>
          </div>
          <div className="f">
            <label htmlFor="hero-for">{l.hero.for}</label>
            <select id="hero-for" name="audience" defaultValue={audience}>
              <option value="">{t.list.place.genderAny}</option>
              <option value="female">{t.search.womenOnly}</option>
              <option value="male">{t.search.menOnly}</option>
            </select>
          </div>
          <button type="submit" className="btn btn--primary go" id="heroGo">
            <span className="go-t">{l.hero.search}</span>
          </button>
        </div>
      </Fragment>
    </Form>
  );
}
