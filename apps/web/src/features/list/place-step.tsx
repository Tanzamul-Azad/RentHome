'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Category, Feature } from '@findspace/contracts';
import { cn } from '@findspace/ui/cn';
import { BuildingFloors } from './building-floors';
import { comfortOptions, ruleOptions, saveDraft, suitOptions, useDraft } from './draft';
import { PlacePreview } from './place-preview';
import type { StepProps } from './step-types';
import {
  Checks,
  Field,
  input,
  NumberField,
  Panel,
  Progress,
  Radio,
  StepActions,
  StepColumns,
} from './step-parts';
import { usePlacePhotos } from './use-place-photos';

const categories: Category[] = ['seat', 'room', 'mess', 'flat'];
const features: Feature[] = ['gas_line', 'ips', 'lift', 'meals', 'wifi'];
const genders = ['female', 'male', 'any'] as const;
const bathrooms = ['attached', 'shared'] as const;

/** Step 1: what it is and where, the building, the room itself, and who can live there. */
export function PlaceStep({ locale, t, blocks }: StepProps) {
  const draft = useDraft();
  const router = useRouter();
  const { photos } = usePlacePhotos(draft.placeId);
  const [tried, setTried] = useState(false);
  const p = t.list.place;
  const missing = (value: unknown) => (tried && value === null ? t.list.required : null);
  const floorInvalid =
    draft.floors !== null &&
    (draft.floors < 1 || (draft.floor !== null && draft.floor > draft.floors));
  const floorMissing = tried && (draft.floor === null || draft.floors === null);
  const sharedRoom = draft.category === 'seat' || draft.category === 'mess';
  const chosen = blocks.find((block) => block.id === draft.block);
  const [area, setArea] = useState<string | null>(null);
  const areaId = area ?? chosen?.areaId ?? '';
  const areas = [...new Map(blocks.map((block) => [block.areaId, block.area]))].sort((a, b) =>
    a[1].localeCompare(b[1], locale),
  );
  const parts = blocks.filter((block) => block.areaId === areaId);
  const pickArea = (id: string) => {
    setArea(id);
    const inside = blocks.filter((block) => block.areaId === id);
    // An area with one part needs no second question.
    saveDraft({ block: inside.length === 1 ? inside[0]!.id : null });
  };

  const next = (form: HTMLFormElement) => {
    setTried(true);
    // In the order they stand on the page, so focus lands on the first gap.
    const gap = (['category', 'block', 'floor', 'floors', 'bathroom', 'gender'] as const).find(
      (name) => draft[name] === null || (name === 'floors' && floorInvalid),
    );
    if (gap) {
      const field = form.querySelector<HTMLElement>(`input[name="${gap}"]`);
      // Before an area is chosen there are no blocks to choose from.
      (field ?? form.querySelector<HTMLElement>('select[name="area"]'))?.focus();
      return;
    }
    const nextStep =
      new URLSearchParams(location.search).get('edit') === 'review' ? 'review' : 'cost';
    router.push(`/${locale}/list/${nextStep}`, { transitionTypes: ['nav-forward'] });
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        next(event.currentTarget);
      }}
    >
      <Progress step="place" t={t} locale={locale} />
      <StepColumns aside={<PlacePreview photos={photos} blocks={blocks} locale={locale} t={t} />}>
        <Panel title={p.where}>
          <Field legend={p.category} error={missing(draft.category)}>
            {categories.map((value) => (
              <Radio
                key={value}
                name="category"
                value={value}
                checked={draft.category === value}
                onChange={(category) => saveDraft({ category })}
              >
                {t.categories[value]}
              </Radio>
            ))}
          </Field>
          <Field legend={p.block} hint={p.blockHint} error={missing(draft.block)}>
            <select
              name="area"
              aria-label={p.area}
              className={cn(input, 'max-w-xs')}
              value={areaId}
              onChange={(event) => pickArea(event.target.value)}
            >
              <option value="" disabled>
                {p.areaPick}
              </option>
              {areas.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            {parts.length > 1 && (
              <div className="flex w-full flex-wrap gap-2">
                {parts.map((option) => (
                  <Radio
                    key={option.id}
                    name="block"
                    value={option.id}
                    checked={draft.block === option.id}
                    onChange={(block) => saveDraft({ block })}
                  >
                    {option.name}
                  </Radio>
                ))}
              </div>
            )}
          </Field>
        </Panel>

        <Panel title={p.building} className="bg-tint-sky">
          <div className="grid items-end gap-8 sm:grid-cols-[1fr_12rem]">
            <fieldset className="min-w-0 self-center">
              <legend className="sr-only">{p.building}</legend>
              <div className="grid grid-cols-2 items-end gap-4">
                <NumberField
                  name="floor"
                  invalid={tried && draft.floor === null}
                  describedBy="floor-error"
                  label={p.floor}
                  value={draft.floor}
                  onChange={(floor) => saveDraft({ floor })}
                />
                <NumberField
                  name="floors"
                  invalid={floorInvalid || (tried && draft.floors === null)}
                  describedBy="floor-error"
                  label={p.floors}
                  value={draft.floors}
                  onChange={(floors) => saveDraft({ floors })}
                />
              </div>
              <p className="mt-3 text-[15px] text-muted">{p.floorHint}</p>
              {(floorInvalid || floorMissing) && (
                <p id="floor-error" role="alert" className="mt-2 text-[15px] text-accent">
                  {floorInvalid ? p.floorError : p.floorMissing}
                </p>
              )}
            </fieldset>
            <BuildingFloors floor={draft.floor} floors={draft.floors} />
          </div>
        </Panel>

        <Panel title={p.inside}>
          <Field legend={p.bathroom} error={missing(draft.bathroom)}>
            {bathrooms.map((value) => (
              <Radio
                key={value}
                name="bathroom"
                value={value}
                checked={draft.bathroom === value}
                onChange={(bathroom) => saveDraft({ bathroom })}
              >
                {value === 'attached' ? t.facts.bathAttached : t.facts.bathShared}
              </Radio>
            ))}
          </Field>
          <Field legend={p.features}>
            <Checks
              options={features}
              value={draft.features}
              labels={t.features}
              onChange={(chosen) => saveDraft({ features: chosen })}
            />
            <Checks
              options={comfortOptions}
              value={draft.options}
              labels={t.options}
              onChange={(options) => saveDraft({ options })}
            />
          </Field>
          <div className="grid max-w-lg items-end gap-4 sm:grid-cols-2">
            {sharedRoom && (
              <NumberField
                label={p.roomShare}
                max={20}
                value={draft.roomShare}
                onChange={(roomShare) => saveDraft({ roomShare: roomShare || null })}
              />
            )}
            <NumberField
              label={p.size}
              max={20000}
              value={draft.sizeSqft}
              onChange={(sizeSqft) => saveDraft({ sizeSqft })}
            />
          </div>
        </Panel>

        <Panel title={p.people} className="bg-tint-mist">
          <Field legend={p.gender} error={missing(draft.gender)}>
            {genders.map((value) => (
              <Radio
                key={value}
                name="gender"
                value={value}
                checked={draft.gender === value}
                onChange={(gender) => saveDraft({ gender })}
              >
                {value === 'any' ? p.genderAny : t.gender[value]}
              </Radio>
            ))}
          </Field>
          <Field legend={p.residents}>
            <Checks
              options={suitOptions}
              value={draft.options}
              labels={t.options}
              onChange={(options) => saveDraft({ options })}
            />
          </Field>
          <Field legend={p.rules}>
            <Checks
              options={ruleOptions}
              value={draft.options}
              labels={t.options}
              onChange={(options) => saveDraft({ options })}
            />
          </Field>
          <label className="block max-w-60 text-[15px] font-medium">
            {p.gate}
            <input
              className={cn(input, 'mt-2 font-normal')}
              type="time"
              value={draft.gate}
              onChange={(event) => saveDraft({ gate: event.target.value })}
            />
          </label>
        </Panel>
        <StepActions back={{ href: `/${locale}/list`, label: t.list.back }}>
          {t.list.next}
        </StepActions>
      </StepColumns>
    </form>
  );
}
