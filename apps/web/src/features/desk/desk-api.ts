import {
  Pilot,
  StaffPlace,
  StaffPlaces,
  StaffReport,
  StaffReports,
  type CheckKind,
  type PhotoKind,
  type SentBackReason,
} from '@renthome/contracts';
import { userResource } from '@/features/saved/user-resource';
import { api, type Schema } from '@/lib/api';

/** The review desk's calls (/v1/staff/…). The API answers them only to our own reviewers. */

const nothing: Schema<true> = { safeParse: () => ({ success: true, data: true }) };
const place = (id: string) => `/v1/staff/places/${encodeURIComponent(id)}`;

const fetchPlaces = () => api('/v1/staff/places', { schema: StaffPlaces, fresh: true });
const fetchReports = (status: StaffReport['status']) =>
  api(`/v1/staff/reports?status=${status}`, { schema: StaffReports, fresh: true });

export interface DeskData {
  places: StaffPlace[];
  /** How many places wait in all; `places` holds the ones that waited longest. */
  waiting: number;
  decided: StaffPlaces['decided'];
  reports: StaffReport[];
  /** How many reports are open in all. */
  open: number;
}

export const fetchDesk = async (): Promise<DeskData> => {
  const [places, reports] = await Promise.all([fetchPlaces(), fetchReports('open')]);
  return { ...places, ...reports };
};

/** The desk as it stands, for the signed-in reviewer. */
export const desk = userResource<DeskData>(fetchDesk, {
  places: [],
  waiting: 0,
  decided: [],
  reports: [],
  open: 0,
});

export const fetchClosedReports = async () => {
  const [actioned, dismissed] = await Promise.all([
    fetchReports('actioned'),
    fetchReports('dismissed'),
  ]);
  return [...actioned.reports, ...dismissed.reports];
};

export const fetchPilot = () =>
  api('/v1/staff/pilot', { schema: Pilot, fresh: true }).then(({ measures }) => measures);

export type Verdict =
  { decision: 'approved' } | { decision: 'sent_back'; reason: SentBackReason; note: string };

export const decidePlace = (
  { id, version }: Pick<StaffPlace, 'id' | 'version'>,
  verdict: Verdict,
  idempotencyKey: string,
) =>
  api(`${place(id)}/decision`, {
    method: 'POST',
    body: { version, ...verdict },
    schema: nothing,
    idempotencyKey,
  });

/** Records a check made today, or takes one back. */
export const recordCheck = (id: string, kind: CheckKind, passed: boolean) =>
  api(`${place(id)}/checks`, { method: 'POST', body: { kind, passed }, schema: StaffPlace });

export const addVisitPhoto = (id: string, kind: PhotoKind, photo: Blob) =>
  api(`${place(id)}/photos?kind=${kind}`, { method: 'POST', body: photo, schema: StaffPlace });

export interface ReportVerdict {
  status: 'actioned' | 'dismissed';
  note: string;
  /** Also takes the place out of search; its lister reads the note. */
  takeDown: boolean;
}

export const decideReport = (reference: string, verdict: ReportVerdict, idempotencyKey: string) =>
  api(`/v1/staff/reports/${encodeURIComponent(reference)}/decision`, {
    method: 'POST',
    body: verdict,
    schema: StaffReport,
    idempotencyKey,
  });
