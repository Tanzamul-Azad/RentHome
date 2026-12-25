import type { ReactNode } from 'react';
import { getImageProps, type StaticImageData } from 'next/image';
import { cn } from '@renthome/ui/cn';

interface PersonHeroProps {
  title: string;
  lead?: string;
  /** One picture that holds the person and the place, with the person in its right third. */
  scene: StaticImageData;
  /** Says that the picture is made with AI. Never use this panel for a listing. */
  note: string;
  /** The lead reports a failure, so screen readers hear it at once. */
  alert?: boolean;
  children?: ReactNode;
}

/**
 * The opening panel of a page of ours: someone in a Dhaka place, and one thing to do. The 404 page
 * has one, and every page loads what its 404 needs: a plain picture spares them the Image script.
 */
export function PersonHero({ title, lead, scene, note, alert, children }: PersonHeroProps) {
  const { props: picture } = getImageProps({
    src: scene,
    alt: '',
    fill: true,
    loading: 'eager',
    fetchPriority: 'high',
    quality: 60,
    sizes: '(min-width: 1024px) 100vw, (min-width: 640px) 110vw, 135vw',
    className: 'object-cover object-[85%_20%] lg:object-[50%_20%]',
  });
  return (
    <section className="relative isolate mt-4 grid overflow-hidden rounded-xl bg-midnight text-canvas md:mt-6 lg:min-h-[35rem] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="px-5 pt-9 sm:px-6 md:px-12 md:pt-14 lg:self-center lg:py-14 lg:pr-0 lg:pl-16">
        <h1 className="title-reveal text-[2.15rem] leading-[1.1] tracking-[-0.03em] text-balance sm:text-[2.6rem] md:text-[3.4rem] lg:text-[3.8rem] [&:lang(bn)]:leading-[1.25]">
          {title}
        </h1>
        {lead && (
          <p
            role={alert ? 'alert' : undefined}
            className="lead-reveal mt-4 max-w-[46ch] text-[17px] max-lg:text-pretty md:mt-5 md:text-xl"
          >
            {lead}
          </p>
        )}
        {children && <div className="mt-6 md:mt-8">{children}</div>}
        <p className="mt-6 text-[13px] text-canvas/85">{note}</p>
      </div>
      <div className="relative mt-2 h-72 sm:h-96 lg:absolute lg:inset-0 lg:-z-10 lg:mt-0 lg:h-auto">
        {/* eslint-disable-next-line @next/next/no-img-element -- sized by getImageProps */}
        <img {...picture} alt="" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-180 from-midnight to-midnight/0 to-45% lg:bg-linear-90 lg:from-midnight/90 lg:from-30% lg:to-70%"
        />
      </div>
    </section>
  );
}

/** Darkens a photo on the side where words lie: the top on a phone, the left on a wide screen. */
export function PlaceScrim({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'absolute inset-0 -z-10 bg-linear-180 from-midnight/85 from-35% to-midnight/0 lg:bg-linear-90 lg:from-midnight/85 lg:from-25% lg:to-midnight/0 lg:to-85%',
        className,
      )}
    />
  );
}
