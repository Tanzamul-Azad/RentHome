import { Camera } from 'lucide-react';
import { costOf } from '@findspace/contracts/cost';
import { fill, formatNumber, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { useDraft } from './draft';
import { PlacePhotoImage } from './photo-slots';
import type { BlockOption, ListText } from './step-types';
import type { PlacePhoto } from './use-place-photos';

/** The place as a renter will meet it in search: its cover, the full cost and the first facts. */
export function PlacePreview({
  photos,
  blocks,
  locale,
  t,
}: {
  photos: PlacePhoto[];
  blocks: BlockOption[];
  locale: Locale;
  t: ListText;
}) {
  const draft = useDraft();
  const [cover] = photos;
  const cost = draft.rent === null ? null : costOf({ ...draft, rent: draft.rent });
  const n = (value: number) => formatNumber(value, locale);
  const facts = [
    draft.gender && draft.gender !== 'any' ? t.gender[draft.gender] : null,
    draft.floor !== null && draft.floors !== null
      ? fill(t.facts.floor, { floor: n(draft.floor), floors: n(draft.floors) })
      : null,
    draft.bathroom && (draft.bathroom === 'attached' ? t.facts.bathAttached : t.facts.bathShared),
  ].filter((fact) => fact !== null);
  return (
    <figure>
      <figcaption className="mb-2 text-[15px] text-muted">{t.list.cost.preview}</figcaption>
      <div className="relative isolate aspect-[4/5] overflow-hidden rounded-xl bg-midnight-2 text-on-midnight shadow-float">
        {cover ? (
          <>
            <PlacePhotoImage photo={cover} alt="" className="absolute inset-0 -z-10 size-full" />
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-linear-to-t from-midnight/95 to-transparent"
            />
          </>
        ) : (
          <span className="absolute inset-4 bottom-44 grid place-content-center justify-items-center gap-2 rounded-lg border border-dashed border-on-midnight-muted/60 text-center text-[15px] text-on-midnight-muted">
            <Camera aria-hidden="true" className="size-7" strokeWidth={1.5} />
            {t.list.review.coverHere}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p
            key={cost?.monthly}
            className="motion-value text-[2.25rem] leading-none tracking-[-0.03em] tabular-nums"
          >
            {cost
              ? cost.monthlyIsPartial
                ? fill(t.from, { amount: formatTaka(cost.monthly, locale) })
                : formatTaka(cost.monthly, locale)
              : '৳–'}
          </p>
          <p className="mt-1.5 text-[15px] text-on-midnight-muted">
            {cost?.monthlyIsPartial ? t.perMonthOnly : t.perMonth}
          </p>
          <p className="mt-3 text-lg leading-snug">{placeName(draft, blocks, t)}</p>
          {facts.length > 0 && (
            <p className="mt-1 text-[15px] text-on-midnight-muted">{facts.join(', ')}</p>
          )}
        </div>
      </div>
    </figure>
  );
}

/** "Seat in Block C, Banasree", or as much of it as is answered. */
export function placeName(
  draft: Pick<ReturnType<typeof useDraft>, 'category' | 'block'>,
  blocks: BlockOption[],
  t: ListText,
): string {
  const block = blocks.find((option) => option.id === draft.block);
  const type = draft.category && t.categories[draft.category];
  if (type && block) return fill(t.categoryIn, { category: type, block: block.name });
  return type || block?.name || t.list.done.draft;
}
