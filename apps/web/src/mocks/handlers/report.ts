import { http, HttpResponse } from 'msw';
import { ListingReport } from '@renthome/contracts';
import { sampleListingIds } from '@renthome/contracts/fixtures';
import { problem } from '../store';

// Simulate a receipt without retaining the report or sending its contents to a third party.
export const reportHandler = http.post('/api/v1/reports', async ({ request }) => {
  const data = ListingReport.safeParse(await request.json());
  const key = request.headers.get('Idempotency-Key');
  if (!key || !data.success || !sampleListingIds.includes(data.data.listing))
    return problem(400, { code: 'BAD_REQUEST' });
  return HttpResponse.json({ reference: `DEMO-${key.slice(0, 8).toUpperCase()}` }, { status: 201 });
});
