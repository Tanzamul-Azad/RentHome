import { describe, expect, it } from 'vitest';
import { landingVoices, publishedVoices } from './voices';

describe('landing voices', () => {
  it('never shows sample quotes in production', () => {
    const { voices, sample } = landingVoices(true);
    expect(sample).toBe(false);
    expect(voices).toEqual(publishedVoices);
  });

  it('labels the development quotes as samples while no real ones exist', () => {
    const { voices, sample } = landingVoices(false);
    expect(sample).toBe(publishedVoices.length === 0);
    expect(voices.length).toBeGreaterThan(0);
  });
});
