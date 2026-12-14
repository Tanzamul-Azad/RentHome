import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api';
import { setSaved } from './save-actions';
import { savedPlaces } from './saved-store';

const api = vi.hoisted(() => ({
  fetchSaved: vi.fn(),
  putSaved: vi.fn(),
  deleteSaved: vi.fn(),
}));
vi.mock('./me-api', () => api);

const ids = () => [...savedPlaces.get().data];

describe('saving a place', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    savedPlaces.update(() => new Set());
  });

  it('fills the heart before the server answers', async () => {
    let answer: () => void = () => undefined;
    api.putSaved.mockReturnValue(new Promise<void>((resolve) => (answer = resolve)));
    const saving = setSaved('s-101', true);
    await vi.waitFor(() => expect(api.putSaved).toHaveBeenCalledOnce());
    expect(ids()).toEqual(['s-101']);
    answer();
    await saving;
    expect(ids()).toEqual(['s-101']);
  });

  it('changes back and reports the error when the server says no', async () => {
    api.putSaved.mockRejectedValue(new ApiError(503, 'UNAVAILABLE'));
    await expect(setSaved('s-102', true)).rejects.toThrow('UNAVAILABLE');
    expect(ids()).toEqual([]);
  });

  it('ignores a second tap while the first is still on its way', async () => {
    api.putSaved.mockResolvedValue(undefined);
    await Promise.all([setSaved('s-103', true), setSaved('s-103', false)]);
    expect(api.putSaved).toHaveBeenCalledOnce();
    expect(api.deleteSaved).not.toHaveBeenCalled();
    expect(ids()).toEqual(['s-103']);
  });

  it('sends one idempotency key per action', async () => {
    api.putSaved.mockResolvedValue(undefined);
    api.deleteSaved.mockResolvedValue(undefined);
    await setSaved('s-104', true);
    await setSaved('s-104', false);
    const [, saveKey] = api.putSaved.mock.calls[0] as [string, string];
    const [, removeKey] = api.deleteSaved.mock.calls[0] as [string, string];
    expect(saveKey).not.toBe(removeKey);
    expect(ids()).toEqual([]);
  });
});

describe('a tap before the saved list has loaded', () => {
  it('survives the list arriving afterwards', async () => {
    let deliver: (value: { ids: string[] }) => void = () => undefined;
    api.fetchSaved.mockReturnValue(new Promise((resolve) => (deliver = resolve)));
    api.putSaved.mockResolvedValue(undefined);
    savedPlaces.follow(null);

    await setSaved('s-105', true);
    savedPlaces.follow('u-early');
    await vi.waitFor(() => expect(api.fetchSaved).toHaveBeenCalledOnce());
    deliver({ ids: ['s-101'] });
    await vi.waitFor(() => expect(savedPlaces.get().status).toBe('ready'));
    expect(ids()).toEqual(['s-105', 's-101']);
  });
});

it('keeps an earlier account’s failed removal out of the next shortlist', async () => {
  api.fetchSaved
    .mockResolvedValueOnce({ ids: ['s-101'] })
    .mockResolvedValueOnce({ ids: ['s-104'] });
  savedPlaces.follow('u-a');
  await vi.waitFor(() => expect(ids()).toEqual(['s-101']));
  let fail: () => void = () => undefined;
  api.deleteSaved.mockReturnValue(
    new Promise<void>((_, reject) => {
      fail = () => reject(new Error('offline'));
    }),
  );
  const removing = setSaved('s-101', false);
  savedPlaces.follow('u-b');
  await vi.waitFor(() => expect(ids()).toEqual(['s-104']));
  fail();
  await expect(removing).rejects.toThrow('offline');
  expect(ids()).toEqual(['s-104']);
  savedPlaces.follow(null);
});
