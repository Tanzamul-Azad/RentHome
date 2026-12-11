import { delay, http, HttpResponse } from 'msw';
import type { Alert, AlertInput } from '@renthome/contracts';
import { problem, read, signedInUser, write } from '../store';

/** Saved places and alerts, kept per signed-in person. */

const savedKey = (userId: string) => `mock.saved.${userId}`;
const alertsKey = (userId: string) => `mock.alerts.${userId}`;

export const meHandlers = [
  http.get('/api/v1/me/saved', () => {
    const user = signedInUser();
    if (!user) return problem(401, { code: 'NOT_SIGNED_IN' });
    return HttpResponse.json({ ids: read<string[]>(savedKey(user.id)) ?? [] });
  }),

  http.put('/api/v1/me/saved/:id', async ({ params }) => {
    await delay(350);
    const user = signedInUser();
    if (!user) return problem(401, { code: 'NOT_SIGNED_IN' });
    const id = String(params.id);
    const ids = read<string[]>(savedKey(user.id)) ?? [];
    write(savedKey(user.id), [id, ...ids.filter((saved) => saved !== id)]);
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete('/api/v1/me/saved/:id', async ({ params }) => {
    await delay(300);
    const user = signedInUser();
    if (!user) return problem(401, { code: 'NOT_SIGNED_IN' });
    const ids = read<string[]>(savedKey(user.id)) ?? [];
    write(
      savedKey(user.id),
      ids.filter((saved) => saved !== String(params.id)),
    );
    return new HttpResponse(null, { status: 204 });
  }),

  http.get('/api/v1/me/alerts', () => {
    const user = signedInUser();
    if (!user) return problem(401, { code: 'NOT_SIGNED_IN' });
    return HttpResponse.json({ alerts: read<Alert[]>(alertsKey(user.id)) ?? [] });
  }),

  http.post('/api/v1/me/alerts', async ({ request }) => {
    await delay(600);
    const user = signedInUser();
    if (!user) return problem(401, { code: 'NOT_SIGNED_IN' });
    const input = (await request.json()) as AlertInput;
    const alerts = read<Alert[]>(alertsKey(user.id)) ?? [];
    const alert: Alert = {
      ...input,
      id: `a-${alerts.length + 1}`,
      createdAt: new Date().toISOString(),
    };
    write(alertsKey(user.id), [...alerts.filter((other) => other.query !== input.query), alert]);
    return HttpResponse.json(alert, { status: 201 });
  }),
];
