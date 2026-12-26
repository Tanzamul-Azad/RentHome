'use client';

import { useEffect, useState } from 'react';
import type { AccountDetails, SessionUser } from '@findspace/contracts';
import { Button } from '@findspace/ui/button';
import { AboutSection } from './about-section';
import { fetchAccount } from './account-api';
import { AccountCard } from './account-card';
import { AccountSkeleton, type AccountProps } from './account-workspace';
import { AlertsSection } from './alerts-section';
import { DataSection } from './data-section';
import { LookingSection } from './looking-section';
import { StorySection } from './story-section';

/** A signed-in person's account: who they are to us, and everything they told us, to change. */
export default function AccountContent({
  user,
  locale,
  text,
}: AccountProps & { user: SessionUser }) {
  const t = text.account;
  const [details, setDetails] = useState<AccountDetails | 'failed'>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    fetchAccount()
      .then((found) => current && setDetails(found))
      .catch(() => current && setDetails('failed'));
    return () => {
      current = false;
    };
  }, [attempt]);

  if (!details) return <AccountSkeleton label={t.loading} />;
  if (details === 'failed')
    return (
      <div role="alert" className="mt-6 rounded-lg bg-tint-mist p-6 md:mt-10 md:p-10">
        <h1 className="text-2xl tracking-[-0.02em]">{t.failed}</h1>
        <Button
          className="mt-5"
          onClick={() => {
            setDetails(undefined);
            setAttempt((n) => n + 1);
          }}
        >
          {t.retry}
        </Button>
      </div>
    );
  const section = { details, onSaved: setDetails, locale, text };
  return (
    <div className="mt-6 grid items-start gap-5 md:mt-10 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8">
      <AccountCard user={user} details={details} locale={locale} text={text} />
      <div className="grid gap-5">
        {user.profileComplete && <AboutSection {...section} />}
        {details.intent !== 'list' && <LookingSection {...section} />}
        {user.profileComplete && (
          <StorySection owner={details.intent === 'list'} locale={locale} text={text} />
        )}
        <AlertsSection user={user} locale={locale} text={text} />
        <DataSection locale={locale} text={text} />
      </div>
    </div>
  );
}
