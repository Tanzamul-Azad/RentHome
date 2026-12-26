import Image from 'next/image';
import styles from './wordmark.module.css';

/** One shared filter. Only alpha changes, so the original blues stay intact at any size.
 * The blue minus red channel separates the panes and roof tip from the neutral ink. */
export function BrandInkFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <filter id="brand-blue" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -2 0 2 0 -0.06" />
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

/** The text next to the mark supplies its accessible name. */
export function BrandMark({ large = false }: { large?: boolean }) {
  return (
    <Image
      className={styles.mark}
      alt=""
      src={large ? '/icons/find-space-large.png' : '/icons/find-space.png'}
      width={228}
      height={190}
      unoptimized
      loading={large ? 'lazy' : 'eager'}
    />
  );
}

/** Preserve the original wording and spacing around the name in translated headings. */
export function BrandText({
  name,
  text = name,
  inverse = false,
}: {
  name: string;
  text?: string;
  inverse?: boolean;
}) {
  const start = text.indexOf(name);
  const gap = name.indexOf(' ');
  if (start < 0 || gap < 1) return text;

  return (
    <>
      {text.slice(0, start)}
      <span className={styles.name} lang="en" data-inverse={inverse || undefined}>
        <span className={styles.find}>
          <svg className={styles.roof} viewBox="0 0 94 22" fill="currentColor" aria-hidden="true">
            <path d="M2 19 45 2Q47 1.2 49 2L92 19Q93 19.5 91 19.3L47 6.6 3 19.6Q1 20 2 19Z" />
            <path d="M69 11V4H75V14Z" />
          </svg>
          {name.slice(0, gap)}
        </span>{' '}
        <span className={styles.space}>{name.slice(gap + 1)}</span>
      </span>
      {text.slice(start + name.length)}
    </>
  );
}

export function Wordmark({ name, inverse = false }: { name: string; inverse?: boolean }) {
  return (
    <span className={styles.wordmark} lang="en" data-inverse={inverse || undefined}>
      <BrandMark large={inverse} />
      <BrandText name={name} inverse={inverse} />
    </span>
  );
}
