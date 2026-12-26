'use client';

import { useCallback, useState } from 'react';
import { areas, storyStatuses, type StaffStory, type StoryStatus } from '@findspace/contracts';
import { Quote } from 'lucide-react';
import { fill, formatAgo, formatNumber } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import { primary, secondary, Segmented, WorkspaceHead } from '@/features/workspace/shared';
import { ApiError } from '@/lib/api';
import { decideStory, fetchStories } from './desk-api';
import type { DeskProps, SectionProps } from './desk-props';
import { Loaded, Nothing } from './loaded';
import { go } from './route';
import { useFetched } from './use-fetched';

/** How it went for people, in their words: read before it is shown. */
export function StoriesSection({ data, path, overview, say }: SectionProps) {
  const { d, locale } = data;
  const words = d.storiesView;
  const view: StoryStatus = storyStatuses.find((one) => one === path[0]) ?? 'waiting';
  const list = useFetched(useCallback(() => fetchStories(view), [view]));
  const waiting = list.data?.waiting ?? overview.data?.queues.stories.waiting ?? 0;

  const decide = async (story: StaffStory, status: 'published' | 'declined') => {
    try {
      await decideStory(story, status);
      say({ ok: true, text: status === 'published' ? words.shown : words.hidden });
      list.change((old) => ({
        ...old,
        stories: old.stories.filter(({ id }) => id !== story.id),
      }));
    } catch (error) {
      const reworded = error instanceof ApiError && error.code === 'VERSION_CONFLICT';
      say({ ok: false, text: reworded ? words.reworded : d.problems.failed });
    }
    list.reload();
    overview.reload();
  };

  return (
    <>
      <WorkspaceHead
        title={
          view !== 'waiting'
            ? words[view]
            : waiting === 0
              ? words.none
              : waiting === 1
                ? words.one
                : fill(words.many, { n: formatNumber(waiting, locale) })
        }
        lede={words.lede}
      />
      <div className="mb-6">
        <Segmented<StoryStatus>
          label={d.views}
          value={view}
          onChange={(next) => (next === 'waiting' ? go('stories') : go('stories', next))}
          options={storyStatuses.map((id) => ({
            id,
            label: words[id],
            ...(id === 'waiting' && { count: formatNumber(waiting, locale) }),
          }))}
        />
      </div>
      <Loaded from={list} d={d}>
        {({ stories }) => {
          const shown = stories.filter(({ status }) => status === view);
          return shown.length === 0 ? (
            <Nothing icon={Quote}>{words.empty}</Nothing>
          ) : (
            <ul className="grid gap-4 xl:grid-cols-2">
              {shown.map((story) => (
                <StoryCard key={story.id} story={story} data={data} onDecide={decide} />
              ))}
            </ul>
          );
        }}
      </Loaded>
    </>
  );
}

function StoryCard({
  story,
  data: { d, locale, now },
  onDecide,
}: {
  story: StaffStory;
  data: DeskProps;
  onDecide: (story: StaffStory, status: 'published' | 'declined') => Promise<void>;
}) {
  const words = d.storiesView;
  const [busy, setBusy] = useState(false);
  const decide = async (status: 'published' | 'declined') => {
    setBusy(true);
    await onDecide(story, status);
    setBusy(false);
  };
  const about = [
    story.role === 'owner' ? words.owner : words.renter,
    story.area && areas[story.area][locale],
  ];
  return (
    <li className="flex flex-col rounded-lg border border-line-strong bg-surface p-5 md:p-6">
      <blockquote
        lang={story.language}
        className="text-lg text-pretty wrap-anywhere whitespace-pre-wrap text-ink"
      >
        {story.text}
      </blockquote>
      <p className="mt-4 text-[15px] font-medium text-ink">
        {story.firstName[locale]}
        {story.sample && (
          <span className="ml-2 rounded-full bg-subtle px-2.5 py-0.5 text-sm font-normal text-muted">
            {words.sample}
          </span>
        )}
      </p>
      <p className="text-sm text-muted">
        {about.filter(Boolean).join(' · ')} ·{' '}
        {fill(words.written, { ago: formatAgo(new Date(story.writtenAt), new Date(now), locale) })}
      </p>
      <div className="mt-auto flex flex-wrap gap-3 pt-5">
        {story.status !== 'published' && (
          <button
            type="button"
            className={cn(primary, 'max-sm:w-full')}
            disabled={busy}
            onClick={() => void decide('published')}
          >
            {words.publish}
          </button>
        )}
        {story.status !== 'declined' && (
          <button
            type="button"
            className={cn(secondary, 'max-sm:w-full')}
            disabled={busy}
            onClick={() => void decide('declined')}
          >
            {story.status === 'published' ? words.takeOut : words.decline}
          </button>
        )}
      </div>
    </li>
  );
}
