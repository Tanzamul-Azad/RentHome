import styles from './wordmark.module.css';

/** The full FindSpace artwork includes the building in the F. Keep the name in
 * the document for screen readers, search, copy and high-contrast mode. */
export function Wordmark({ name, inverse = false }: { name: string; inverse?: boolean }) {
  return (
    <span className={styles.wordmark} lang="en" data-inverse={inverse || undefined}>
      <span className={styles.label}>{name}</span>
    </span>
  );
}

/** Preserve the words on either side of the brand in both languages. An ending joined to the name,
 * as in "FindSpace-এ", stays on its line. */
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
  if (start < 0) return text;
  const rest = text.slice(start + name.length);
  const ending = rest.match(/^\S*/)?.[0] ?? '';
  return (
    <>
      {text.slice(0, start)}
      <span className={styles.phrase} data-after={start > 0 || undefined}>
        <Wordmark name={name} inverse={inverse} />
        {ending}
      </span>
      {rest.slice(ending.length)}
    </>
  );
}
