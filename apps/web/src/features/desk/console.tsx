'use client';

import { useEffect, useState, type ComponentType } from 'react';
import dynamic from 'next/dynamic';
import type { StaffSection } from '@renthome/contracts';
import {
  Flag,
  Gauge,
  HandCoins,
  History,
  House,
  MessageCircleQuestion,
  Quote,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@renthome/ui/cn';
import { Skeleton } from '@renthome/ui/skeleton';
import { Shell } from '@/features/workspace/shared';
import { fetchOverview } from './desk-api';
import type { ConsoleData, SectionProps } from './desk-props';
import { go, useRoute } from './route';
import { useFetched } from './use-fetched';

const loading = () => <Skeleton className="h-96 w-full rounded-lg" />;

// Each section's code comes down when it is first opened.
const views: Record<StaffSection, { icon: LucideIcon; View: ComponentType<SectionProps> }> = {
  overview: {
    icon: Gauge,
    View: dynamic(() => import('./overview').then((m) => m.OverviewSection), { loading }),
  },
  places: {
    icon: House,
    View: dynamic(() => import('./places').then((m) => m.PlacesSection), { loading }),
  },
  reports: {
    icon: Flag,
    View: dynamic(() => import('./reports').then((m) => m.ReportsSection), { loading }),
  },
  questions: {
    icon: MessageCircleQuestion,
    View: dynamic(() => import('./questions').then((m) => m.QuestionsSection), { loading }),
  },
  stories: {
    icon: Quote,
    View: dynamic(() => import('./stories').then((m) => m.StoriesSection), { loading }),
  },
  people: {
    icon: Users,
    View: dynamic(() => import('./people').then((m) => m.PeopleSection), { loading }),
  },
  money: {
    icon: HandCoins,
    View: dynamic(() => import('./money').then((m) => m.MoneySection), { loading }),
  },
  log: {
    icon: History,
    View: dynamic(() => import('./log').then((m) => m.LogSection), { loading }),
  },
};

/** The admin console: the sections this member of staff may open, one at a time. */
export function Console(data: ConsoleData) {
  const { d, sections: allowed } = data;
  const [first, ...path] = useRoute();
  const active = allowed.find((id) => id === first) ?? allowed[0] ?? 'overview';
  const overview = useFetched(fetchOverview);
  const [notice, setNotice] = useState<{ ok: boolean; text: string }>();

  // A confirmation says its piece and leaves; a problem stays until the next action.
  useEffect(() => {
    if (!notice?.ok) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const { View } = views[active];
  const queues: Partial<Record<StaffSection, { waiting: number }>> = overview.data?.queues ?? {};
  return (
    <Shell<StaffSection>
      data={data}
      name={d.title}
      active={active}
      select={(id) => {
        setNotice(undefined);
        go(id);
      }}
      nav={allowed.map((id) => ({
        id,
        icon: views[id].icon,
        label: d.nav[id],
        count: queues[id]?.waiting ?? 0,
      }))}
      head={false}
    >
      {notice && (
        <p
          role={notice.ok ? 'status' : 'alert'}
          className={cn(
            'sticky top-16 z-20 mb-4 flex min-h-11 items-center rounded-sm px-4 shadow-float max-md:py-2 md:top-[4.5rem]',
            notice.ok ? 'bg-midnight text-on-midnight' : 'bg-accent-soft text-accent',
          )}
        >
          {notice.text}
        </p>
      )}
      <View data={data} path={path} overview={overview} say={setNotice} />
    </Shell>
  );
}
