import { Button } from '@renthome/ui/button';
import type { Dictionary } from '@/i18n/dictionary';

/** The end of a form on the account page: what went wrong, save, and leave it as it was. */
export function EditActions({
  problem,
  busy,
  onCancel,
  t,
}: {
  problem: string | null;
  busy: boolean;
  onCancel: () => void;
  t: Dictionary['account'];
}) {
  return (
    <div>
      {problem && (
        <p role="alert" className="mb-4 rounded-sm bg-accent-soft px-4 py-3 text-accent">
          {problem}
        </p>
      )}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Button type="submit" loading={busy} loadingText={t.saving}>
          {t.save}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          {t.cancel}
        </Button>
      </div>
    </div>
  );
}
