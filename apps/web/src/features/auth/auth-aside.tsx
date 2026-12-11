import { Check } from 'lucide-react';
import { cn } from '@renthome/ui/cn';
import { DhakaStreet } from '@/components/dhaka-street';
import type { AuthText } from './auth-text';
import type { Step } from './flow';

interface AuthAsideProps {
  step: Step;
  t: AuthText['panel'];
  art: { street: string; toLet: string };
}

/**
 * The midnight panel beside the form. It follows the step: the street on the way in, a phone
 * receiving the code, then what the answers unlock. Below 1024 px it shows only on the first step,
 * as a short band above the card (title and a strip of the street), so the form stays near the top.
 * It comes after the form in the source, so screen readers and keyboards reach the form first.
 */
export function AuthAside({ step, t, art }: AuthAsideProps) {
  const code = step === 'code';
  const profile = step === 'about' || step === 'looking';
  const title = code ? t.codeTitle : profile ? t.profileTitle : t.startTitle;
  const points = profile ? t.profilePoints : code ? [] : t.startPoints;

  return (
    <aside
      className={cn(
        'relative flex-col justify-between overflow-hidden rounded-xl bg-linear-160 from-midnight to-midnight-2 text-on-midnight',
        step === 'start' ? 'order-first flex lg:order-none' : 'hidden lg:flex',
      )}
    >
      <div aria-hidden="true" className="dots absolute inset-0 opacity-60" />
      <div key={step} className="relative animate-fade-in px-5 pt-5 sm:px-8 sm:pt-6 lg:p-14">
        <h2 className="text-lg leading-snug tracking-[-0.01em] sm:text-xl lg:text-[1.75rem] lg:leading-tight lg:tracking-[-0.02em]">
          {title}
        </h2>
        {code && <p className="mt-3 text-[17px] text-on-midnight-muted">{t.codeBody}</p>}
        {points.length > 0 && (
          <ul className="mt-6 hidden flex-col gap-4 lg:flex">
            {points.map((point) => (
              <li key={point} className="flex gap-3 text-[17px] text-on-midnight-muted">
                <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-fresh-dot" strokeWidth={2.2} />
                {point}
              </li>
            ))}
          </ul>
        )}
      </div>

      {code ? (
        <div aria-hidden="true" className="relative mx-auto w-full max-w-[19rem] px-6">
          <div className="rounded-t-[2.25rem] bg-midnight p-3 pb-0 shadow-float ring-1 ring-on-midnight/10">
            <div className="rounded-t-[1.6rem] bg-surface px-4 pt-5 pb-10 text-ink">
              <div className="mx-auto h-1.5 w-16 rounded-full bg-line" />
              <p className="mt-5 text-center text-[13px] font-medium">{t.smsFrom}</p>
              <p className="text-center text-[12px] text-muted">{t.smsWhen}</p>
              <p className="mt-5 max-w-[90%] animate-rise-in rounded-2xl rounded-bl-xs bg-subtle px-4 py-3 text-[14px]">
                {t.smsText}
              </p>
            </div>
          </div>
        </div>
      ) : (
        // Phones and tablets: a strip of the street (its lower floors, the To-Let tag and the
        // rickshaw), cropped from the top and faded in under the title. From 1024 px: the whole drawing.
        <div className="relative mt-3 h-28 overflow-hidden mask-t-from-55% sm:h-36 lg:mt-0 lg:h-auto lg:overflow-visible lg:mask-none">
          <DhakaStreet
            tone="midnight"
            label={art.street}
            toLet={art.toLet}
            className="absolute inset-x-0 bottom-0 mx-auto max-w-md lg:static lg:max-w-none"
          />
        </div>
      )}
    </aside>
  );
}
