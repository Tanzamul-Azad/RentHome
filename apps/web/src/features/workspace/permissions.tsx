import { useState } from 'react';
import { OwnerGrants, ConsentSaved, blocks } from '@findspace/contracts';
import { fill, formatShortDate, formatNumber, formatTaka } from '@findspace/i18n/format';
import { useSession } from '@/features/auth/session';
import { userResource, useUserResource } from '@/features/saved/user-resource';
import { api, ApiError } from '@/lib/api';
import { primary, secondary } from './shared';
import type { WorkspaceProps } from './workspace-page';

const grants = userResource(() => api('/v1/me/grants', { schema: OwnerGrants, fresh: true }), []);
export function Permissions({ locale, t }: WorkspaceProps) {
  const user = useSession();
  const { data, status } = useUserResource(grants, user?.id ?? null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const copy = t.consent;
  async function decide(row: (typeof data)[number], approve: boolean) {
    if (!user || busy) return;
    setBusy(true);
    setProblem('');
    try {
      await api('/v1/me/grants/' + row.id + '/owner-consent', {
        method: 'POST',
        body: { version: row.version, approve },
        schema: ConsentSaved,
      });
      if (grants.get().owner === user.id) {
        grants.follow(null);
        grants.follow(user.id);
      }
    } catch (error) {
      setProblem(
        error instanceof ApiError && error.code === 'PHONE_LOGIN_REQUIRED'
          ? copy.signIn
          : t.actionFailed,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {status === 'failed' && user && (
        <button className={secondary} onClick={() => grants.follow(user.id)}>
          {copy.retry}
        </button>
      )}
      {problem && (
        <p role="alert" className="mb-4 text-accent">
          {problem}
        </p>
      )}
      {data.map((row) => (
        <section key={row.id} className="mb-5 rounded-lg bg-tint-sky p-5">
          <h2 className="text-xl font-medium">{row.active ? copy.active : copy.request}</h2>
          <p className="mt-2">
            {fill(copy.scope, {
              name: row.names[locale] || row.agent,
              block: blocks[row.block].name[locale],
              floor: formatNumber(row.floor, locale),
              price: formatTaka(row.rent, locale),
              date: formatShortDate(new Date(row.expires), locale),
            })}
          </p>
          <p className="text-sm text-muted">
            {row.listing} · {row.agent}
          </p>
          {!row.active && <p className="mt-2">{copy.term}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            {!row.active && (
              <button disabled={busy} className={primary} onClick={() => void decide(row, true)}>
                {copy.approve}
              </button>
            )}
            <button disabled={busy} className={secondary} onClick={() => void decide(row, false)}>
              {row.active ? copy.revoke : copy.reject}
            </button>
          </div>
        </section>
      ))}
    </>
  );
}
