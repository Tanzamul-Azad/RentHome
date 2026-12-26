import { useState } from 'react';
import { CheckoutResult, type ListerPlace } from '@findspace/contracts';
import { formatTaka } from '@findspace/i18n/format';
import { api } from '@/lib/api';
import { primary, secondary } from './shared';
import type { WorkspaceProps } from './workspace-page';

export function ListingFee({
  place,
  t,
  locale,
}: { place: ListerPlace } & Pick<WorkspaceProps, 't' | 'locale'>) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const fee = place.fee;
  if (!fee) return null;
  const copy = t.payment;
  const canPay =
    place.review === 'approved' &&
    place.availability === 'available' &&
    fee.enabled &&
    (fee.state === 'due' || fee.state === 'pending');
  async function submit(action: 'start' | 'sync') {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const result = await api('/v1/me/places/' + encodeURIComponent(place.id) + '/checkout', {
        method: 'POST',
        body: { action },
        schema: CheckoutResult,
      });
      if (result.url) window.location.assign(result.url);
      else window.location.reload();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }
  return (
    <section className="rounded-lg bg-tint-sky p-4">
      <h3 className="font-medium">
        {copy[fee.state]} · {formatTaka(fee.amount, locale)}
      </h3>
      <p className="mt-1 text-sm break-all text-muted">
        {fee.receipt ? copy.receipt + ' ' + fee.receipt : fee.reference}
      </p>
      {failed && <p role="alert">{t.actionFailed}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {canPay && (
          <button className={primary} disabled={busy} onClick={() => void submit('start')}>
            {copy.pay}
          </button>
        )}
        {fee.enabled && (fee.state === 'pending' || fee.state === 'paid') && (
          <button className={secondary} disabled={busy} onClick={() => void submit('sync')}>
            {copy.sync}
          </button>
        )}
      </div>
    </section>
  );
}
