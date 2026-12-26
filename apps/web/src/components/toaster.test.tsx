import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { toast, Toaster } from '@findspace/ui/toast';

// The toast library loads on demand; a toast sent before it arrives must still be shown.
test('a toast sent before the toast library has loaded is shown once it has', async () => {
  render(<Toaster regionLabel="Notifications" />);
  toast.success('Code sent');
  expect(await screen.findByText('Code sent', {}, { timeout: 3000 })).toBeTruthy();
  expect(screen.getByLabelText(/Notifications/)).toBeTruthy();

  toast('You’re signed out');
  expect(await screen.findByText('You’re signed out')).toBeTruthy();
});
