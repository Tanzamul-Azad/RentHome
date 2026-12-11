import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

interface CtaBandProps {
  title: string;
  href: string;
  label: string;
  art?: ReactNode;
}

/** The closing band of a content page: one sentence and one action on the midnight ground. */
export function CtaBand({ title, href, label, art }: CtaBandProps) {
  return (
    <section className="reveal relative mt-16 overflow-hidden rounded-xl bg-linear-160 from-midnight to-midnight-2 text-on-midnight md:mt-28">
      <div aria-hidden="true" className="dots absolute inset-0 opacity-60" />
      <div className="relative grid items-center gap-6 px-5 py-9 sm:px-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-8 md:px-12 md:py-14 lg:px-16">
        <div>
          <p className="max-w-[24ch] text-[1.75rem] leading-[1.18] sm:text-[1.9rem] sm:leading-[1.15] tracking-[-0.02em] md:text-[2.6rem]">
            {title}
          </p>
          <Link
            href={href}
            className="group mt-6 inline-flex h-12 items-center gap-2 rounded-sm bg-canvas px-6 text-[15px] font-medium text-ink transition-transform md:mt-8 duration-200 ease-soft hover:-translate-y-0.5"
          >
            {label}
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform duration-200 ease-soft group-hover:translate-x-0.5"
              strokeWidth={1.8}
            />
          </Link>
        </div>
        {art && <div className="-mx-5 -mb-9 sm:-mx-6 md:m-0">{art}</div>}
      </div>
    </section>
  );
}
