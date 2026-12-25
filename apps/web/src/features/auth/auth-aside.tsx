import Image from 'next/image';
import { cn } from '@renthome/ui/cn';
import owner from '@/images/scenes/owner.webp';
import room from '@/images/scenes/room.webp';
import student from '@/images/scenes/student.webp';
import street from '@/images/places/street.webp';
import type { AuthText } from './auth-text';
import type { Step } from './flow';

interface AuthAsideProps {
  step: Step;
  /** On the way to list a place: the panel then speaks to an owner. */
  lister: boolean;
  /** Says that the picture is made with AI. */
  note: string;
  t: AuthText['panel'];
}

/**
 * The scene beside the form. It follows the step: someone like you on the way in, a phone
 * receiving the code, then what the answers unlock. Below 1024 px it shows only on the first step,
 * as a short band above the card, so the form stays near the top. It comes after the form in the
 * source, so screen readers and keyboards reach the form first.
 */
export function AuthAside({ step, lister, note, t }: AuthAsideProps) {
  const code = step === 'code';
  const scene = lister ? owner : step === 'start' ? student : room;
  const [title, lead] = code
    ? [t.codeTitle, t.codeBody]
    : step === 'about' || step === 'looking'
      ? [t.profileTitle, t.profileLead]
      : lister
        ? [t.listTitle, t.listLead]
        : [t.startTitle, t.startLead];

  return (
    <aside
      className={cn(
        'relative isolate overflow-hidden rounded-xl bg-midnight text-canvas lg:min-h-[42rem]',
        step === 'start' ? 'order-first lg:order-none' : 'hidden lg:block',
      )}
    >
      {/* The person stands below the words on a wide screen, and beside them on a narrow one. */}
      <div
        className={cn(
          'absolute -z-10',
          code ? 'inset-0' : 'inset-y-0 right-0 w-3/5 lg:inset-x-0 lg:top-[24%] lg:w-auto',
        )}
      >
        <Image
          src={code ? street : scene}
          alt=""
          fill
          preload={step === 'start'}
          fetchPriority={step === 'start' ? 'high' : 'auto'}
          sizes={code ? '(min-width: 1024px) 70vw, 100vw' : '(min-width: 1024px) 70vw, 60vw'}
          className={cn('object-cover', !code && 'object-[72%_10%] lg:object-[78%_0%]')}
        />
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-0 to-midnight/0',
            code
              ? 'bg-linear-180 from-midnight/85 from-15% to-70%'
              : 'bg-linear-90 from-midnight to-60% lg:bg-linear-180 lg:to-30%',
          )}
        />
      </div>
      <div
        key={step}
        className="lead-reveal w-[62%] py-5 pl-5 sm:py-12 sm:pl-8 lg:w-auto lg:px-12 lg:pt-12"
      >
        <h2 className="text-lg leading-snug tracking-[-0.01em] text-balance sm:text-2xl lg:text-[2.4rem] lg:leading-[1.12] lg:tracking-[-0.03em] [&:lang(bn)]:lg:leading-[1.3]">
          {title}
        </h2>
        <p className="mt-4 max-w-[36ch] text-lg max-lg:hidden">{lead}</p>
        {!code && <p className="mt-2 text-[12px] text-canvas/85 lg:hidden">{note}</p>}
      </div>

      {code ? (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-[21rem] px-6"
        >
          <div className="rounded-t-[2.25rem] bg-midnight p-3 pb-0 shadow-float ring-1 ring-on-midnight/10">
            <div className="rounded-t-[1.6rem] bg-surface px-4 pt-5 pb-16 text-ink">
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
        <p className="absolute bottom-4 left-4 rounded-full bg-midnight/75 px-3 py-1 text-[12px] max-lg:hidden">
          {note}
        </p>
      )}
    </aside>
  );
}
