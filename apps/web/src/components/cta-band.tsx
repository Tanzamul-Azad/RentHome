import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PlaceScrim } from './person-hero';

interface CtaBandProps {
  title: string;
  href: string;
  label: string;
  place: StaticImageData;
}

/** The closing band of a content page: one sentence and one action over a Dhaka scene. */
export function CtaBand({ title, href, label, place }: CtaBandProps) {
  return (
    <section className="reveal relative isolate mt-16 overflow-hidden rounded-xl bg-midnight px-5 py-12 text-canvas sm:px-6 md:mt-28 md:px-12 md:py-24 lg:px-16">
      <Image src={place} alt="" fill sizes="100vw" className="-z-20 object-cover" />
      <PlaceScrim />
      <p className="max-w-[20ch] text-[1.9rem] leading-[1.15] tracking-[-0.025em] md:text-[3rem] [&:lang(bn)]:leading-[1.3]">
        {title}
      </p>
      <Link
        href={href}
        className="mt-6 inline-flex h-12 items-center gap-2 rounded-sm bg-surface px-6 text-[15px] font-medium text-ink hover:bg-tint-sky md:mt-8"
      >
        {label}
        <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
      </Link>
    </section>
  );
}
