import { z } from 'zod';

/** Public geography. Blocks are the most precise location the public UI ever shows. */
export const areaIds = ['rampura', 'banasree', 'aftabnagar'] as const;
export const AreaId = z.enum(areaIds);
export type AreaId = z.infer<typeof AreaId>;

export const blockIds = [
  'east-rampura',
  'west-rampura',
  'ulon',
  'banasree-c',
  'banasree-f',
  'aftabnagar',
] as const;
export const BlockId = z.enum(blockIds);
export type BlockId = z.infer<typeof BlockId>;

export interface LocalName {
  bn: string;
  en: string;
}

export interface Block {
  id: BlockId;
  area: AreaId;
  name: LocalName;
  /** Block centroid, [lng, lat]. Approximate on purpose. */
  center: readonly [number, number];
}

export const areas: Record<AreaId, LocalName> = {
  rampura: { bn: 'রামপুরা', en: 'Rampura' },
  banasree: { bn: 'বনশ্রী', en: 'Banasree' },
  aftabnagar: { bn: 'আফতাবনগর', en: 'Aftabnagar' },
};

export const blocks: Record<BlockId, Block> = {
  'east-rampura': {
    id: 'east-rampura',
    area: 'rampura',
    name: { bn: 'পূর্ব রামপুরা', en: 'East Rampura' },
    center: [90.4232, 23.7618],
  },
  'west-rampura': {
    id: 'west-rampura',
    area: 'rampura',
    name: { bn: 'পশ্চিম রামপুরা', en: 'West Rampura' },
    center: [90.4168, 23.7642],
  },
  ulon: {
    id: 'ulon',
    area: 'rampura',
    name: { bn: 'উলন', en: 'Ulon' },
    center: [90.4262, 23.7676],
  },
  'banasree-c': {
    id: 'banasree-c',
    area: 'banasree',
    name: { bn: 'বনশ্রী ব্লক সি', en: 'Banasree Block C' },
    center: [90.434, 23.7622],
  },
  'banasree-f': {
    id: 'banasree-f',
    area: 'banasree',
    name: { bn: 'বনশ্রী ব্লক এফ', en: 'Banasree Block F' },
    center: [90.4398, 23.759],
  },
  aftabnagar: {
    id: 'aftabnagar',
    area: 'aftabnagar',
    name: { bn: 'আফতাবনগর', en: 'Aftabnagar' },
    center: [90.444, 23.769],
  },
};
