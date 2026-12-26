'use client';

import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '@findspace/ui/button';
import type { Dictionary } from '@/i18n/dictionary';

interface BoardToolsProps {
  back: string;
  t: Dictionary['board'];
}

const choice =
  'flex min-h-11 cursor-pointer items-center gap-3 text-[15px] [&_input]:size-5 [&_input]:accent-navy';

/** What the owner decides before printing. The board's own styles (board.css) read the choices. */
export function BoardTools({ back, t }: BoardToolsProps) {
  return (
    <div className="lg:sticky lg:top-10 print:hidden">
      <Link
        href={back}
        className="inline-flex min-h-11 items-center gap-2 text-[15px] text-navy hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t.back}
      </Link>
      <h1 className="mt-1 text-[2rem] leading-tight tracking-[-0.03em] md:text-[2.5rem]">
        {t.title}
      </h1>
      <p className="mt-2 max-w-[44ch] text-[17px] text-muted">{t.lead}</p>
      <fieldset className="mt-6">
        <legend className="font-medium">{t.ink}</legend>
        <label className={choice}>
          <input type="radio" name="ink" value="colour" defaultChecked />
          {t.colour}
        </label>
        <label className={choice}>
          <input type="radio" name="ink" value="black" />
          {t.black}
        </label>
      </fieldset>
      <label className={choice}>
        <input type="checkbox" name="phone" defaultChecked />
        {t.phoneRoom}
      </label>
      <Button className="mt-4 max-md:w-full" onClick={() => window.print()}>
        <Printer aria-hidden="true" />
        {t.print}
      </Button>
      <p className="mt-3 max-w-[44ch] text-[15px] text-muted">{t.paper}</p>
    </div>
  );
}
