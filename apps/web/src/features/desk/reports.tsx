'use client';

import type { StaffReport } from '@findspace/contracts';
import { fill, formatAgo, formatNumber } from '@findspace/i18n/format';
import { Segmented, WorkspaceHead } from '@/features/workspace/shared';
import { Cases, type Case } from './cases';
import { fetchClosedReports, fetchOpenReports } from './desk-api';
import { DeskDecided } from './desk-decided';
import type { SectionProps } from './desk-props';
import { DeskReport } from './desk-report';
import { glimpseName } from './glimpse-name';
import { Loaded } from './loaded';
import { onProblem } from './problem';
import { go } from './route';
import { useFetched } from './use-fetched';

const urgent: readonly StaffReport['reason'][] = ['harassment', 'scam'];

/** What renters reported, the urgent ones first, and how earlier ones ended. */
export function ReportsSection(props: SectionProps) {
  const { data, path, overview, say } = props;
  const { d, locale, now } = data;
  const decided = path[0] === 'decided';
  const queue = useFetched(fetchOpenReports);
  const open = queue.data?.open ?? overview.data?.queues.reports.waiting ?? 0;
  const number = (n: number) => formatNumber(n, locale);
  const reload = () => {
    queue.reload();
    overview.reload();
  };
  const asCase = (report: StaffReport): Case => {
    const name = glimpseName(report.place, data);
    return {
      id: report.reference,
      title: data.reportReason[report.reason],
      detail: name,
      when: formatAgo(new Date(report.createdAt), new Date(now), locale),
      photo: report.place?.photo ?? null,
      flag: urgent.includes(report.reason) ? d.common.urgent : undefined,
      words: `${name} ${report.reference} ${report.details} ${report.listing}`,
    };
  };
  return (
    <>
      <WorkspaceHead
        title={
          decided
            ? d.reportsView.decided
            : open === 0
              ? d.reportsNone
              : open === 1
                ? d.reportsOne
                : fill(d.reportsMany, { n: number(open) })
        }
        lede={!decided && open > 0 && d.reportsLede}
      />
      <div className="mb-6">
        <Segmented
          label={d.views}
          value={decided ? 'decided' : 'open'}
          onChange={(next) => (next === 'decided' ? go('reports', next) : go('reports'))}
          options={[
            { id: 'open', label: d.reportsView.open, count: number(open) },
            { id: 'decided', label: d.reportsView.decided },
          ]}
        />
      </div>
      {decided ? (
        <Closed {...props} />
      ) : (
        <Loaded from={queue} d={d} className="h-96">
          {({ reports }) =>
            reports.length > 0 && (
              <Cases
                at={['reports', 'open']}
                cases={reports.map(asCase)}
                more={open - reports.length}
                data={data}
              >
                {(id) => {
                  const report = reports.find(({ reference }) => reference === id);
                  return (
                    report && (
                      <DeskReport
                        report={report}
                        data={data}
                        onDecided={({ reference }) => {
                          say({ ok: true, text: fill(d.closed, { reference }) });
                          queue.change((old) => ({
                            reports: old.reports.filter((one) => one.reference !== reference),
                            open: old.open - 1,
                          }));
                          window.scrollTo({ top: 0 });
                          reload();
                        }}
                        onProblem={onProblem(props, reload)}
                      />
                    )
                  );
                }}
              </Cases>
            )
          }
        </Loaded>
      )}
    </>
  );
}

function Closed({ data }: SectionProps) {
  const closed = useFetched(fetchClosedReports);
  return (
    <Loaded from={closed} d={data.d}>
      {(rows) => <DeskDecided closed={rows} data={data} />}
    </Loaded>
  );
}
