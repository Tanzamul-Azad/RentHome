import { Check } from 'lucide-react';
import { Checks, Cover, type Unit } from './shared';
import type { WorkspaceProps } from './workspace-page';

/** Every place against every check, with the dates renters see. Phones get one short list a place. */
export function ChecksTable({ rows, t }: { rows: Unit[]; t: WorkspaceProps['t'] }) {
  const kinds = rows[0]?.checks ?? [];
  return (
    <>
      <div className="overflow-hidden rounded-lg border border-line-strong bg-surface max-md:hidden">
        <table className="w-full table-fixed text-left text-[15px]">
          <thead className="border-b border-line text-sm text-muted">
            <tr>
              <th scope="col" className="w-[34%] px-5 py-3.5 font-medium">
                {t.place}
              </th>
              {kinds.map((check) => (
                <th key={check.kind} scope="col" className="px-3 py-3.5 font-medium">
                  {check.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row" className="px-5 py-3 font-medium">
                  <span className="flex items-center gap-4">
                    <Cover row={row} className="h-14 w-18" />
                    <span className="min-w-0">
                      {row.name}
                      <span className="block text-sm font-normal text-muted tabular-nums">
                        {row.amount}
                      </span>
                    </span>
                  </span>
                </th>
                {row.checks.map((check) => (
                  <td key={check.kind} className="px-3 py-3">
                    {check.date ? (
                      <span className="inline-flex items-center gap-1.5 text-fresh-ink">
                        <Check aria-hidden="true" className="size-4" strokeWidth={1.75} />
                        {check.date}
                      </span>
                    ) : (
                      <span className="text-muted">{t.pending}</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid gap-4 md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="rounded-lg border border-line-strong bg-surface p-4">
            <h2 className="mb-2 flex items-center gap-3 font-medium">
              <Cover row={row} className="h-14 w-18" />
              {row.name}
            </h2>
            <Checks row={row} pending={t.pending} />
          </li>
        ))}
      </ul>
    </>
  );
}
