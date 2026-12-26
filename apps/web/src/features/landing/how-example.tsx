import { costOf } from '@findspace/contracts';
import { fill, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { examplePlace } from '../listing/example-place';
import { toPlace } from './landing-places';

interface Props {
  locale: Locale;
  t: LandingDictionary;
}

/** On the model's open flat: a room that is vacant now, and when its owner last said so. */
export async function ExampleFresh({ locale, t }: Props) {
  const room = await examplePlace();
  if (!room) return null;
  const { title, confirmed } = toPlace(room, locale, t, new Date());
  return (
    <span className="fresh">
      <span className="dot" />
      {fill(t.landing.how.example, { place: title, confirmed })}
    </span>
  );
}

/** What moving into that same room takes. */
export async function ExampleCost({ locale, t }: Props) {
  const room = await examplePlace();
  const moveIn = room && costOf(room).moveIn;
  if (!moveIn) return null;
  return (
    <div className="cost-chip">
      <small>{t.landing.how.cost}</small>
      <b>{formatTaka(moveIn, locale)}</b>
    </div>
  );
}
