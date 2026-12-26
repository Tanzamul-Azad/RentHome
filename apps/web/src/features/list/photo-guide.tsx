import Image from 'next/image';
import type { PhotoKind } from '@findspace/contracts';
import { cn } from '@findspace/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import { unsplash } from '../landing/landing-media';

type PhotosText = Dictionary['list']['photos'];

/** What a good room photo has in it, and where that is on ours (percent from the left and top). */
const marks: { name: keyof PhotosText['marks']; at: string }[] = [
  { name: 'window', at: 'top-[17%] left-[57%]' },
  { name: 'desk', at: 'top-[62%] left-[25%]' },
  { name: 'bed', at: 'top-[50%] left-[58%]' },
  { name: 'floor', at: 'top-[80%] left-[68%]' },
];

const others: { kind: PhotoKind; photo?: string }[] = [
  { kind: 'building', photo: 'photo-1794862545413-be2796a20a86' },
  { kind: 'view', photo: 'photo-1741243412498-ac2a2bf9728b' },
  { kind: 'common' },
];

/** The four photos to take, shown the way the place's own page will show them. */
export function PhotoGuide({ photos }: { photos: PhotosText }) {
  return (
    <section
      id="photo-guide"
      aria-labelledby="photo-heading"
      className="my-14 scroll-mt-24 md:my-24"
    >
      <div className="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-12">
        <h2
          id="photo-heading"
          className="text-[1.9rem] leading-[1.15] tracking-[-0.025em] text-balance md:text-[2.75rem]"
        >
          {photos.title}
        </h2>
        <p className="max-w-[52ch] text-lg text-muted">{photos.body}</p>
      </div>
      <ul className="mt-8 grid gap-2 md:mt-10 md:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr] lg:grid-rows-[1fr_auto]">
        <li className="reveal relative isolate aspect-[4/3] overflow-hidden rounded-lg bg-midnight text-canvas md:col-span-3 md:aspect-[16/9] lg:col-span-1 lg:row-span-2 lg:aspect-auto lg:min-h-[34rem]">
          <Photo id="photo-1725779333925-1df900a8e1bb" sizes="(min-width: 1024px) 50vw, 100vw" />
          {marks.map(({ name, at }) => (
            <span
              key={name}
              className={cn(
                'absolute rounded-full bg-surface px-3 py-1 text-[13px] font-medium text-ink shadow-rest md:text-sm',
                at,
              )}
            >
              {photos.marks[name]}
            </span>
          ))}
          <Words text={photos.slots.room} big />
        </li>
        {others.map(({ kind, photo }) => (
          <li
            key={kind}
            className={cn(
              'reveal relative isolate overflow-hidden rounded-lg',
              photo
                ? 'aspect-[4/3] bg-midnight text-canvas lg:aspect-auto lg:min-h-80'
                : 'flex bg-tint-sky text-ink lg:col-span-2 lg:p-2',
            )}
          >
            {photo && <Photo id={photo} sizes="(min-width: 1024px) 25vw, 100vw" small />}
            <Words text={photos.slots[kind]} plain={!photo} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Photo({ id, sizes, small }: { id: string; sizes: string; small?: boolean }) {
  return (
    <>
      <Image src={unsplash(id)} alt="" fill sizes={sizes} className="-z-20 object-cover" />
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-0 -z-10 bg-linear-to-t from-midnight/95 from-5% to-midnight/0 to-65%',
          small && 'max-lg:from-35% max-lg:to-95%',
        )}
      />
    </>
  );
}

function Words({
  text,
  big,
  plain,
}: {
  text: { title: string; body: string };
  big?: boolean;
  plain?: boolean;
}) {
  return (
    <div className={cn('p-5', plain ? 'self-end' : 'absolute inset-x-0 bottom-0', big && 'md:p-7')}>
      <h3 className={cn('font-medium', big ? 'text-2xl' : 'text-xl')}>{text.title}</h3>
      <p className={cn('mt-1 max-w-[44ch] text-[15px]', big && 'max-md:hidden md:text-[17px]')}>
        {text.body}
      </p>
    </div>
  );
}
