import { blocks, type BlockId } from '../areas';
import type { ListingDetail } from '../detail';
import { landmarks, type CommutePlace } from '../landmarks';

/** Travel times for a sample place, worked out the way the API estimates them; the nearest three. */
export function sampleCommutes(block: BlockId): ListingDetail['commutes'] {
  const [lng, lat] = blocks[block].center;
  return (Object.entries(landmarks) as [CommutePlace, [number, number]][])
    .map(([to, at]) => {
      const east = (at[0] - lng) * 111 * Math.cos((lat * Math.PI) / 180);
      const km = Math.hypot(east, (at[1] - lat) * 111) * 1.35;
      if (km <= 1.6)
        return { to, minutes: Math.max(5, Math.round(km * 13.3)), mode: 'walk' as const };
      if (km <= 3.5) return { to, minutes: Math.round(km * 7.5), mode: 'rickshaw' as const };
      return { to, minutes: Math.round(km * 6) + 8, mode: 'bus' as const };
    })
    .sort((a, b) => a.minutes - b.minutes)
    .slice(0, 3);
}
