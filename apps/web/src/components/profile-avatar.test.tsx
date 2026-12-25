import { fireEvent, render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ProfileAvatar } from './profile-avatar';

test('only a first-party thumbnail can replace the initial, and a broken photo reveals it again', () => {
  const { container, rerender } = render(<ProfileAvatar name="Nadia" />);
  expect(container.textContent).toBe('N');
  expect(container.querySelector('img')).toBeNull();
  rerender(<ProfileAvatar name="Nadia" path="https://example.test/photo.jpg" />);
  expect(container.querySelector('img')).toBeNull();
  rerender(<ProfileAvatar name="Nadia" path="/media/avatars/sample.webp" />);
  const photo = container.querySelector('img')!;
  expect(photo.getAttribute('src')).toBe('/media/avatars/sample.webp');
  fireEvent.error(photo);
  expect(photo.hidden).toBe(true);
  expect(container.textContent).toBe('N');
  rerender(<ProfileAvatar name="Nadia" path="/media/avatars/replacement.webp" />);
  expect(container.querySelector('img')?.hidden).toBe(false);
});
