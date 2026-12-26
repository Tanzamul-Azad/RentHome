import {
  Answered,
  Directory,
  MoneyBook,
  MoneyEntry,
  Overview,
  People,
  PersonContact,
  PersonDetail,
  Pilot,
  SecondStep,
  SignIns,
  StaffLog,
  StaffPlace,
  StaffPlaces,
  StaffQuestions,
  StaffReport,
  StaffReports,
  StaffStories,
  type CheckKind,
  type MoneyInput,
  type PersonGroup,
  type PhotoKind,
  type PlaceState,
  type SentBackReason,
  type StaffAction,
  type StaffRole,
  type StaffStory,
  type StoryStatus,
} from '@findspace/contracts';
import { api as request, ApiError, type Schema } from '@/lib/api';

/** The admin console's calls (/v1/staff/…). The API checks the permission on every one. */

let stepNeeded = () => {};

/** Called when the API asks for the second step again (it lasts a working day). */
export function onStepNeeded(listener: () => void) {
  stepNeeded = listener;
  return () => {
    stepNeeded = () => {};
  };
}

const api: typeof request = async (path, options) => {
  try {
    return await request(path, options);
  } catch (error) {
    if (error instanceof ApiError && error.code === 'SECOND_STEP_NEEDED') stepNeeded();
    throw error;
  }
};

const nothing: Schema<true> = { safeParse: () => ({ success: true, data: true }) };
const place = (id: string) => `/v1/staff/places/${encodeURIComponent(id)}`;
const person = (id: string) => `/v1/staff/people/${encodeURIComponent(id)}`;
const post = <T>(path: string, body: unknown, schema: Schema<T>, idempotencyKey?: string) =>
  api(path, { method: 'POST', body, schema, ...(idempotencyKey ? { idempotencyKey } : {}) });

export const fetchSecondStep = () =>
  request('/v1/staff/second-step', { schema: SecondStep, fresh: true });

export const sendStepCode = (code: string, idempotencyKey: string) =>
  request('/v1/staff/second-step', {
    method: 'POST',
    body: { code },
    schema: SecondStep,
    idempotencyKey,
  });

export const fetchOverview = () => api('/v1/staff/overview', { schema: Overview, fresh: true });

export const fetchPlaces = () => api('/v1/staff/places', { schema: StaffPlaces, fresh: true });

/** Searches every waiting place, also those behind the ones `fetchPlaces` returns. */
export const findWaiting = (query: string) =>
  post('/v1/staff/place-search', { query }, StaffPlace.array());

const fetchReports = (status: StaffReport['status']) =>
  api(`/v1/staff/reports?status=${status}`, { schema: StaffReports, fresh: true });

export const fetchOpenReports = () => fetchReports('open');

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
export const recordCheck = (id: string, kind: CheckKind, passed: boolean, version: number) =>
  api(`${place(id)}/checks`, {
    method: 'POST',
    body: { kind, passed, version },
    schema: StaffPlace,
  });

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

interface DirectorySearch {
  query: string;
  state: PlaceState | null;
  /** Only this person's places. */
  lister: string | null;
}

export const searchPlaces = (search: DirectorySearch, offset: number) =>
  post('/v1/staff/directory', { ...search, offset }, Directory);

export const takeDown = (
  id: string,
  body: { reason: SentBackReason; note: string },
  idempotencyKey: string,
) => post(`${place(id)}/take-down`, body, nothing, idempotencyKey);

export const fetchQuestions = (status: 'waiting' | 'answered') =>
  api(`/v1/staff/questions?status=${status}`, { schema: StaffQuestions, fresh: true });

export const answerQuestion = (reference: string, answer: string, idempotencyKey: string) =>
  post(
    `/v1/staff/questions/${encodeURIComponent(reference)}/answer`,
    { answer },
    Answered,
    idempotencyKey,
  );

export const fetchStories = (status: StoryStatus) =>
  api(`/v1/staff/stories?status=${status}`, { schema: StaffStories, fresh: true });

/** Sent with when its words were written, so a story reworded meanwhile is read again first. */
export const decideStory = (
  { id, writtenAt }: Pick<StaffStory, 'id' | 'writtenAt'>,
  status: 'published' | 'declined',
) => post(`/v1/staff/stories/${id}/decision`, { status, writtenAt }, nothing);

export const searchPeople = (query: string, group: PersonGroup, offset: number) =>
  post('/v1/staff/people', { query, group, offset }, People);

export const fetchPerson = (id: string) => api(person(id), { schema: PersonDetail, fresh: true });

/** The full number and email. The API writes every look in the log. */
export const revealContact = (id: string) => post(`${person(id)}/contact`, {}, PersonContact);

export const setAccess = (
  id: string,
  body: { suspended: boolean; reason: string },
  idempotencyKey: string,
) => post(`${person(id)}/access`, body, PersonDetail, idempotencyKey);

export const setRole = (id: string, role: StaffRole) =>
  post(`${person(id)}/role`, { role }, PersonDetail);

export const fetchMoney = (month: string) =>
  api(`/v1/staff/money?month=${month}`, { schema: MoneyBook, fresh: true });

/** A download link, not a call: the browser saves the file. */
export const moneyFile = (month: string) =>
  `${process.env.NEXT_PUBLIC_API_URL ?? '/api'}/v1/staff/money/export?month=${month}`;

export const recordMoney = (entry: MoneyInput, idempotencyKey: string) =>
  post('/v1/staff/money', entry, MoneyEntry, idempotencyKey);

export const reverseMoney = (reference: string, reason: string, idempotencyKey: string) =>
  post(
    `/v1/staff/money/${encodeURIComponent(reference)}/reverse`,
    { reason },
    MoneyEntry,
    idempotencyKey,
  );

const older = (path: string, filters: Record<string, string | null>) => {
  const query = new URLSearchParams(
    Object.entries(filters).filter((pair): pair is [string, string] => !!pair[1]),
  ).toString();
  return query ? `${path}?${query}` : path;
};

export const fetchLog = (action: StaffAction | null, before: number | null) =>
  api(older('/v1/staff/log', { action, before: before === null ? null : String(before) }), {
    schema: StaffLog,
    fresh: true,
  });

export const fetchSignIns = (before: number | null) =>
  api(older('/v1/staff/sign-ins', { before: before === null ? null : String(before) }), {
    schema: SignIns,
    fresh: true,
  });
