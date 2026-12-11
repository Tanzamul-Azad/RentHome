import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Check } from 'lucide-react';
import { DhakaStreet } from '@/components/dhaka-street';
import { Marked } from '@/components/marked';
import { PageMain } from '@/components/page-main';
import { SignInForm, SignInFormView } from '@/features/signin/signin-form';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.signin.metaTitle, robots: { index: false } };
}

export default async function SignInPage() {
  const { locale, t } = await getDictionary();
  const s = t.signin;
  return (
    <PageMain>
      <div className="mt-4 grid gap-4 md:mt-6 lg:grid-cols-2">
        <section className="rounded-xl bg-surface p-5 shadow-rest sm:p-6 md:p-12 lg:p-16">
          <h1 className="text-[2rem] leading-tight tracking-[-0.03em] sm:text-[2.25rem] md:text-[2.75rem]">
            <Marked text={s.title} />
          </h1>
          <p className="mt-3 text-muted">{s.body}</p>
          <div className="max-w-md">
            <Suspense fallback={<SignInFormView t={s} next={`/${locale}/search`} />}>
              <SignInForm locale={locale} t={s} />
            </Suspense>
          </div>
          <p className="mt-10 border-t border-line pt-6 text-sm text-muted">{s.privacy}</p>
        </section>
        <aside className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-linear-160 from-midnight to-midnight-2 text-on-midnight">
          <div aria-hidden="true" className="dots absolute inset-0 opacity-60" />
          <div className="relative p-5 sm:p-6 md:p-12 lg:p-16">
            <h2 className="text-[1.75rem] tracking-[-0.02em]">{s.panelTitle}</h2>
            <ul className="mt-6 flex flex-col gap-4">
              {s.panelPoints.map((point) => (
                <li key={point} className="flex gap-3 text-[17px] text-on-midnight-muted">
                  <Check
                    aria-hidden="true"
                    className="mt-1 size-4 shrink-0 text-fresh-dot"
                    strokeWidth={2.2}
                  />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <DhakaStreet
            tone="midnight"
            label={t.art.street}
            toLet={t.art.toLet}
            className="relative"
          />
        </aside>
      </div>
    </PageMain>
  );
}
