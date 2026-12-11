import { ArrowDownUp, Flame, UtensilsCrossed, Wifi, Zap, type LucideIcon } from 'lucide-react';
import type { Feature } from '@renthome/contracts';

/** One icon per listing feature, shared by the search card, the detail page and the lister flow. */
export const featureIcon: Record<Feature, LucideIcon> = {
  gas_line: Flame,
  ips: Zap,
  lift: ArrowDownUp,
  meals: UtensilsCrossed,
  wifi: Wifi,
};
