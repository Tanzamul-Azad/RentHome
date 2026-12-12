import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ErrorView } from './error-view';

vi.mock('next/navigation', () => ({
  useParams: () => ({ lang: 'bn' }),
  usePathname: () => '/bn/search',
}));

test('recovery follows connectivity, preserves the locale and keeps the raw error private', () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  try {
    const retry = vi.fn();
    const error = Object.assign(new Error('Internal diagnostic'), { digest: '2345' });
    render(<ErrorView retry={retry} error={error} />);
    expect(screen.getByRole('heading').textContent).toContain('তালিকা');
    expect(screen.getByRole('status').textContent).toContain('সংযোগ নেই');
    expect(screen.getByRole('link').getAttribute('href')).toBe('/bn');
    expect(screen.getByText('2345')).toBeTruthy();
    expect(screen.queryByText(/Internal diagnostic/)).toBeNull();
    online.mockReturnValue(true);
    fireEvent(window, new Event('online'));
    expect(screen.getByRole('status').textContent).not.toContain('সংযোগ নেই');
    fireEvent.click(screen.getByRole('button'));
    expect(retry).toHaveBeenCalledOnce();
  } finally {
    online.mockRestore();
  }
});
