import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { groupPhone, normalisePhone, PhoneInput } from '@findspace/ui/field';

describe('normalisePhone', () => {
  test.each([
    ['01712345678', '01712345678'],
    ['017 1234 5678', '01712345678'],
    ['+8801712345678', '01712345678'],
    ['০১৭১২৩৪৫৬৭৮', '01712345678'],
  ])('reads %s', (typed, expected) => {
    expect(normalisePhone(typed)).toBe(expected);
  });

  test.each(['0171234567', '01212345678', '1712345678', ''])('rejects %s', (typed) => {
    expect(normalisePhone(typed)).toBeNull();
  });
});

test('groupPhone groups as numbers are read aloud', () => {
  expect(groupPhone('01712345678')).toBe('017 1234 5678');
  expect(groupPhone('0171')).toBe('017 1');
});

function Harness() {
  const [digits, setDigits] = useState('');
  return (
    <>
      <label htmlFor="phone">Mobile number</label>
      <PhoneInput id="phone" value={digits} onValueChange={setDigits} />
      <output>{digits}</output>
    </>
  );
}

describe('PhoneInput', () => {
  test('keeps Latin digits only and groups what it shows', async () => {
    render(<Harness />);
    const input = screen.getByLabelText('Mobile number');
    await userEvent.type(input, '০১৭১২-৩৪৫৬৭৮৯৯');
    expect(screen.getByRole('status').textContent).toBe('01712345678');
    expect((input as HTMLInputElement).value).toBe('017 1234 5678');
  });

  test('drops a pasted country code', async () => {
    render(<Harness />);
    const input = screen.getByLabelText('Mobile number');
    await userEvent.click(input);
    await userEvent.paste('+880 1712 345678');
    expect(screen.getByRole('status').textContent).toBe('01712345678');
  });
});
