import type { Dictionary } from '@/i18n/dictionary';
import { developer, isPreview } from '@/lib/site';

/** The last line of every page: whose it is, who built it and, until launch, what the examples are. */
export function FooterLegal({ t, linkClass }: { t: Dictionary; linkClass?: string }) {
  const l = t.footer.legal;
  const [before, after] = l.builtBy.split('{name}');
  return (
    <>
      <span>{l.rights}</span>
      <span>
        {before}
        <a href={developer.url} rel="author" className={linkClass}>
          {t.footer.legal.developer}
        </a>
        {after}
      </span>
      {isPreview() && <span>{l.preview}</span>}
    </>
  );
}
