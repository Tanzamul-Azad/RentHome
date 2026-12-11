import type { ReactNode } from 'react';
import { cn } from '@renthome/ui/cn';
import { Marked } from './marked';

const grounds = {
  midnight: 'bg-linear-160 from-midnight to-midnight-2 text-on-midnight',
  sky: 'bg-linear-135 from-tint-sky to-tint-mint text-ink',
  warm: 'bg-linear-135 from-tint-warm to-tint-plaster text-ink',
  mint: 'bg-linear-135 from-tint-mint to-tint-sky text-ink',
} as const;

export type Ground = keyof typeof grounds;

interface PageHeroProps {
  title: string;
  lead: string;
  ground: Ground;
  /** A drawing, photo or working component; it sits on the panel's bottom edge on wide screens. */
  art: ReactNode;
  children?: ReactNode;
}

/** The opening panel of a content page: a tinted or midnight ground, the title with one marked word, and art. */
export function PageHero({ title, lead, ground, art, children }: PageHeroProps) {
  return (
    <section className={cn('relative mt-4 overflow-hidden rounded-xl md:mt-6', grounds[ground])}>
      <div aria-hidden="true" className="dots absolute inset-0 opacity-70" />
      <div className="relative grid items-end gap-8 px-5 pt-9 sm:px-6 md:gap-10 md:px-12 md:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:px-16">
        <div className="pb-2 md:pb-12 lg:pb-16">
          <h1 className="text-[2.15rem] leading-[1.1] tracking-[-0.03em] sm:text-[2.4rem] sm:leading-[1.08] md:text-[3.6rem]">
            <Marked text={title} />
          </h1>
          <p
            className={cn(
              'mt-4 max-w-[56ch] text-[17px] sm:text-lg md:mt-5 md:text-xl',
              ground === 'midnight' ? 'text-on-midnight-muted' : 'text-muted',
            )}
          >
            {lead}
          </p>
          {children && (
            <div className="mt-6 flex flex-wrap items-center gap-3 md:mt-8 md:gap-4">
              {children}
            </div>
          )}
        </div>
        <div className="self-end">{art}</div>
      </div>
    </section>
  );
}
