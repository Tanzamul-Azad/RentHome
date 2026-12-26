'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AreaId,
  areaIds,
  areas,
  STORY_MAX,
  STORY_MIN,
  storyRoles,
  type OwnStory,
  type StoryInput,
} from '@findspace/contracts';
import { fill, formatNumber } from '@findspace/i18n/format';
import { Button } from '@findspace/ui/button';
import { ChoiceChips } from '@findspace/ui/choice';
import { Field, FieldSet } from '@findspace/ui/field';
import { Skeleton } from '@findspace/ui/skeleton';
import { toast } from '@findspace/ui/toast';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { fetchStory, removeStory, saveStory } from './account-api';
import type { AccountProps } from './account-workspace';
import { EditActions } from './edit-actions';
import { Section } from './section';

type Told = OwnStory['story'];

const ANCHOR = 'story';

interface StorySectionProps extends AccountProps {
  /** Only lists places, so a new story starts as an owner's. */
  owner: boolean;
}

/**
 * How it went for this person, in their own words, for the front page. Shown there once staff read
 * it; the front page links here with #story, which opens the form.
 */
export function StorySection({ owner, locale, text }: StorySectionProps) {
  const t = text.account.story;
  const [told, setTold] = useState<Told | 'failed'>();
  const [writing, setWriting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stuck, setStuck] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const key = useIdempotencyKey();

  const load = () =>
    fetchStory().then(
      ({ story }) => {
        setTold(story);
        if (location.hash !== `#${ANCHOR}`) return;
        if (!story) setWriting(true);
        document.getElementById(ANCHOR)?.scrollIntoView();
      },
      () => setTold('failed'),
    );
  useEffect(() => {
    void load();
  }, []);

  const takeBack = async () => {
    setBusy(true);
    setStuck(false);
    try {
      await removeStory(key.get());
      key.reset();
      setTold(null);
      toast.success(t.removed);
    } catch {
      setStuck(true);
    } finally {
      setBusy(false);
    }
  };

  if (told === undefined) return <Skeleton className="h-44 rounded-lg" />;
  if (told === 'failed')
    return (
      <Section ground="white" title={t.title}>
        <div role="alert" className="mt-1 flex flex-wrap items-center gap-3">
          <p>{t.notLoaded}</p>
          <Button variant="secondary" onClick={() => void load()}>
            {text.account.retry}
          </Button>
        </div>
      </Section>
    );
  return (
    <Section
      anchor={ANCHOR}
      // Told in the landing's own voice; the form needs a light ground.
      ground={writing ? 'white' : 'accent'}
      title={t.title}
      action={
        told &&
        !writing && (
          <Button ref={opener} variant="on-dark" size="md" onClick={() => setWriting(true)}>
            {text.account.change}
          </Button>
        )
      }
    >
      {writing ? (
        <StoryForm
          start={told ?? { role: owner ? 'owner' : 'renter', text: '', area: null }}
          locale={locale}
          text={text}
          onDone={(story) => {
            if (story !== undefined) setTold(story);
            setWriting(false);
            requestAnimationFrame(() => opener.current?.focus());
          }}
        />
      ) : told ? (
        <>
          <blockquote className="mt-3 max-w-[36ch] text-xl leading-snug font-medium tracking-[-0.02em] break-words md:text-[1.75rem] [&:lang(bn)]:leading-[1.5] whitespace-pre-line">
            {told.text}
          </blockquote>
          <p className="mt-4 text-[15px] text-on-midnight/75">
            {[t.roles[told.role], told.area && areas[told.area][locale]].filter(Boolean).join(', ')}
          </p>
          <p className="mt-4 max-w-[56ch] text-[15px]">{t[told.status]}</p>
          {stuck && (
            <p role="alert" className="mt-2 font-medium">
              {t.notRemoved}
            </p>
          )}
          <Button
            variant="quiet"
            className="mt-2 -ml-6 text-on-midnight hover:bg-canvas/10 focus-visible:outline-canvas"
            loading={busy}
            loadingText={t.remove}
            onClick={() => void takeBack()}
          >
            {t.remove}
          </Button>
        </>
      ) : (
        <>
          <p className="mt-1 max-w-[52ch] text-[17px] text-on-midnight/85">{t.none}</p>
          <Button
            ref={opener}
            variant="on-dark"
            className="mt-5 max-sm:w-full"
            onClick={() => setWriting(true)}
          >
            {t.write}
          </Button>
        </>
      )}
    </Section>
  );
}

function StoryForm({
  start,
  onDone,
  locale,
  text,
}: AccountProps & {
  start: StoryInput;
  /** With the saved story, or undefined when nothing changed. */
  onDone: (story?: Told) => void;
}) {
  const t = text.account.story;
  const { errorPrefix, optional } = text.common;
  const [draft, setDraft] = useState<StoryInput>({
    role: start.role,
    text: start.text,
    area: start.area,
  });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const key = useIdempotencyKey();
  const number = (value: number) => formatNumber(value, locale);
  const long = draft.text.trim().length;

  const change = (next: Partial<StoryInput>) => {
    key.reset();
    setProblem(null);
    setDraft({ ...draft, ...next });
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    if (long < STORY_MIN) {
      event.currentTarget.querySelector('textarea')?.focus();
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const { story } = await saveStory({ ...draft, text: draft.text.trim() }, key.get());
      toast.success(text.account.saved);
      onDone(story);
    } catch {
      setProblem(text.account.notSaved);
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={submit} className="mt-4 flex flex-col gap-6">
      <FieldSet legend={t.role} errorPrefix={errorPrefix}>
        <ChoiceChips
          name="storyRole"
          value={[draft.role]}
          onChange={([role = draft.role]) => change({ role })}
          options={storyRoles.map((value) => ({ value, label: t.roles[value] }))}
        />
      </FieldSet>
      <Field
        label={t.text}
        hint={`${t.textHint} ${fill(t.count, { n: number(long), max: number(STORY_MAX) })}`}
        error={tried && long < STORY_MIN ? fill(t.textEmpty, { min: number(STORY_MIN) }) : null}
        errorPrefix={errorPrefix}
      >
        {(ids) => (
          <textarea
            {...ids}
            rows={4}
            maxLength={STORY_MAX}
            value={draft.text}
            onChange={(event) => change({ text: event.target.value })}
            className="ui-input h-auto py-3"
          />
        )}
      </Field>
      <Field label={t.area} optional={optional} errorPrefix={errorPrefix}>
        {(ids) => (
          <select
            {...ids}
            className="ui-input max-w-xs"
            value={draft.area ?? ''}
            onChange={(event) =>
              change({ area: AreaId.safeParse(event.target.value).data ?? null })
            }
          >
            <option value="">{t.areaNone}</option>
            {areaIds.map((id) => (
              <option key={id} value={id}>
                {areas[id][locale]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <EditActions problem={problem} busy={busy} onCancel={() => onDone()} t={text.account} />
    </form>
  );
}
