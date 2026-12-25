import { z } from 'zod';
import { AreaId, BlockId } from './areas';

/**
 * Where people go every day, [lng, lat]: the campus gate, junction or metro station they name.
 * The same table as the API's (apps/api/modules/geo/travel.py), which estimates the times.
 */
export const landmarks = {
  du: [90.3955, 23.7325],
  buet: [90.3927, 23.7265],
  jnu: [90.4107, 23.7089],
  nsu: [90.4261, 23.8154],
  ewu: [90.4255, 23.7685],
  bracu: [90.4253, 23.7725],
  farmgate: [90.3901, 23.7577],
  motijheel: [90.42, 23.7275],
  gulshan1: [90.4167, 23.7807],
  banani: [90.404, 23.794],
  mirpur10: [90.3683, 23.8069],
  uttara: [90.4007, 23.8748],
} satisfies Record<string, [number, number]>;

export type CommutePlace = keyof typeof landmarks;
export const commutePlaces = Object.keys(landmarks) as [CommutePlace, ...CommutePlace[]];
export const CommutePlace = z.enum(commutePlaces);

/** GET /v1/areas: what the API knows of each area, with estimated minutes to every landmark. */
export const AreaList = z.array(
  z.object({
    id: AreaId,
    name: z.object({ bn: z.string(), en: z.string() }),
    blocks: z.array(z.object({ id: BlockId })),
    minutes: z.record(CommutePlace, z.number().int().positive()),
  }),
);
export type AreaList = z.infer<typeof AreaList>;
