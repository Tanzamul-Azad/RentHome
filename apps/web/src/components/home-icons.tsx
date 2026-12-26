import type { ReactNode } from 'react';
import type {
  Amenity,
  Category,
  CheckKind,
  Feature,
  HouseRule,
  ListingCard,
  Suit,
  TravelMode,
} from '@findspace/contracts';
import { cn } from '@findspace/ui/cn';

/*
 * Our own drawings of what a home here has: a gas burner, an IPS battery, a bunk bed in a mess.
 * One pen for all of them (24 px box, 1.5 px line in the text's colour) and one lit part in yellow.
 */

const lit = { fill: 'var(--color-sun)' };

const drawings = {
  seat: (
    <>
      <rect x="4.9" y="10.6" width="4.6" height="3.2" rx="1.3" style={lit} />
      <path d="M3 6v13M3 16h18M21 19v-4.2a3 3 0 0 0-3-3h-6V16" />
    </>
  ),
  room: (
    <>
      <path d="M6 20.5V4.3l7.4 2.2a1 1 0 0 1 .7 1v13z" style={lit} />
      <path d="M3.5 20.5h17M18 20.5V5a1.5 1.5 0 0 0-1.5-1.5h-9A1.5 1.5 0 0 0 6 5M11.3 13v1.2" />
    </>
  ),
  mess: (
    <>
      <rect x="5.8" y="5.9" width="4.4" height="2.8" rx="1.2" style={lit} />
      <rect x="5.8" y="13.4" width="4.4" height="2.8" rx="1.2" style={lit} />
      <path d="M4 3.5v17M20 3.5v17M4 10.2h16M4 17.6h16M15.4 10.2v7.4M15.4 13.9H20" />
    </>
  ),
  flat: (
    <>
      <rect x="8.2" y="11" width="3" height="3" rx=".4" style={lit} />
      <path d="M3.5 20.5h17M5.5 20.5V7A1.5 1.5 0 0 1 7 5.5h10A1.5 1.5 0 0 1 18.5 7v13.5M13 5.5V3h3.5v2.5" />
      <path d="M8.2 8.5h2.5M13.3 8.5h2.5M13.3 12.5h2.5M10.3 20.5v-3h3.4v3" />
    </>
  ),
  gas_line: (
    <>
      <path
        d="M12 15.9a2.1 2.1 0 0 1-2.1-2.1c0-1.3 1.3-2 2.1-3.3.8 1.3 2.1 2 2.1 3.3a2.1 2.1 0 0 1-2.1 2.1Z"
        style={lit}
      />
      <path d="M12 2.8c.6 3 4.9 4.7 4.9 8.8 0 2-1.1 3.6-2.7 4.4M9.8 16a4.9 4.9 0 0 1-2.7-4.4c0-1.7.8-2.8 1.7-3.7.3 1.2 1 1.8 1.6 1.9-.1-2.5.3-5.3 1.6-7M5.5 20.7h13M8 20.7v-1.5h8v1.5" />
    </>
  ),
  ips: (
    <>
      <path d="M12.7 8.9 8.9 13.8h2.7l-.6 3.3 4.1-4.9h-2.8z" style={lit} />
      <path d="M5 6.8h14a1.8 1.8 0 0 1 1.8 1.8v9A1.8 1.8 0 0 1 19 19.4H5a1.8 1.8 0 0 1-1.8-1.8v-9A1.8 1.8 0 0 1 5 6.8ZM6 6.8V4.6h3v2.2M15 6.8V4.6h3v2.2" />
    </>
  ),
  lift: (
    <>
      <path d="m8.3 7 1.6-2.3L11.5 7zM12.5 4.7h3.2L14.1 7z" style={lit} />
      <path d="M6 2.8h12a1.2 1.2 0 0 1 1.2 1.2v16.5H4.8V4A1.2 1.2 0 0 1 6 2.8ZM4.8 9.2h14.4M12 9.2v11.3M3 20.5h18" />
    </>
  ),
  meals: (
    <>
      <path d="M5.7 12c.4-2.7 3.1-4.5 6.3-4.5s5.9 1.8 6.3 4.5z" style={lit} />
      <path d="M3.3 12h17.4a8.6 8.6 0 0 1-5.3 7.9v.8H8.6v-.8A8.6 8.6 0 0 1 3.3 12ZM10 2.8c-.8.9.8 1.5 0 2.4M14 2.8c-.8.9.8 1.5 0 2.4" />
    </>
  ),
  wifi: (
    <>
      <circle cx="7.3" cy="17.5" r="1.3" style={lit} />
      <path d="M4.7 14.6h14.6a1.4 1.4 0 0 1 1.4 1.4v3a1.4 1.4 0 0 1-1.4 1.4H4.7A1.4 1.4 0 0 1 3.3 19v-3a1.4 1.4 0 0 1 1.4-1.4ZM12.5 17.5h5M9.9 11.7a3 3 0 0 1 4.2 0M7.3 8.9a6.7 6.7 0 0 1 9.4 0M4.7 6a10.4 10.4 0 0 1 14.6 0" />
    </>
  ),
  bus: (
    <>
      <path d="M5.3 7.6h8.9v3.9H5.3z" style={lit} />
      <path d="M5.6 17.3H4a1.2 1.2 0 0 1-1.2-1.2V6.8A1.8 1.8 0 0 1 4.6 5h14.1A2.5 2.5 0 0 1 21.2 7.5v8.6a1.2 1.2 0 0 1-1.2 1.2h-1.2M9.2 17.3h6M16.7 7.6h2.2v5.9h-2.2z" />
      <circle cx="7.4" cy="17.4" r="1.8" />
      <circle cx="17" cy="17.4" r="1.8" />
    </>
  ),
  female: (
    <>
      <path d="M5.3 20.7c.3-3.9 3-6.3 6.7-6.3s6.4 2.4 6.7 6.3z" style={lit} />
      <path d="M8 13.4c-1.4-1-1.9-3-1.6-5.5C6.7 4.8 8.9 3 12 3s5.3 1.8 5.6 4.9c.3 2.5-.2 4.5-1.6 5.5M8.7 8.7c2.3 0 4-.8 5-2.3.5 1.2 1 1.8 1.7 2.2a3.5 3.5 0 1 1-6.7.1Z" />
    </>
  ),
  male: (
    <>
      <path d="M4.8 20.7c.3-3.9 3.2-6.3 7.2-6.3s6.9 2.4 7.2 6.3z" style={lit} />
      <path d="M8.3 7.6a3.7 3.7 0 0 0 7.4 0c0-2.7-1.3-4.4-3.7-4.4S8.3 4.9 8.3 7.6ZM8.4 6.9c2.6.3 4.8-.3 6-1.7" />
    </>
  ),
  owner_permission: (
    <>
      <circle cx="7.8" cy="12" r="2" style={lit} />
      <path d="M7.8 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12.3 12H21v3.3M17.3 12v2.5" />
    </>
  ),
  site_visit: (
    <>
      <path d="M9 9.7 12 7.1l3 2.6v3.2H9z" style={lit} />
      <path d="M12 21.2c4.6-4.3 7-7.8 7-11.1a7 7 0 1 0-14 0c0 3.3 2.4 6.8 7 11.1Z" />
    </>
  ),
  photos_on_site: (
    <>
      <circle cx="12" cy="13" r="3.3" style={lit} />
      <path d="M4.8 7.3h2.7L9 4.8h6l1.5 2.5h2.7A1.8 1.8 0 0 1 21 9.1v8.3a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 17.4V9.1a1.8 1.8 0 0 1 1.8-1.8Z" />
    </>
  ),
  phone: (
    <>
      <circle cx="12" cy="11.3" r="3.3" style={lit} />
      <path d="M8.6 2.8h6.8a2 2 0 0 1 2 2v14.4a2 2 0 0 1-2 2H8.6a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2ZM10.5 11.4l1.1 1.1 2-2.2M11 18.3h2" />
    </>
  ),
  floor: (
    <>
      <rect x="5" y="10" width="14" height="4.5" style={lit} />
      <path d="M5 3.5h14v17H5zM5 10h14M5 14.5h14" />
    </>
  ),
  bathroom: (
    <>
      <path d="M8.5 10.5a3.5 3.5 0 0 1 7 0z" style={lit} />
      <path d="M4.5 20.5V6.5a3.75 3.75 0 0 1 7.5 0V7M9.5 13.5v1.2M12 13.5v3.5M14.5 13.5v1.2" />
    </>
  ),
  share: (
    <>
      <path d="M3.5 19.5c.2-3 2.3-4.8 5-4.8s4.8 1.8 5 4.8z" style={lit} />
      <circle cx="8.5" cy="9" r="3" />
      <circle cx="16.4" cy="9.6" r="2.4" />
      <path d="M16.4 14.5c2.4 0 4 1.7 4.2 5h-3.6" />
    </>
  ),
  size: (
    <>
      <rect x="9" y="9" width="6" height="6" rx="1" style={lit} />
      <path d="M4 8.5V4h4.5M15.5 4H20v4.5M20 15.5V20h-4.5M8.5 20H4v-4.5" />
    </>
  ),
  gate: (
    <>
      <path d="M4 20.5v-12c0-3.5 3.5-5 8-5s8 1.5 8 5v12M2.5 20.5h19M8 20.5V8.5M16 20.5V8.5M12 20.5v-4M12 12V7.5M4 12h4M16 12h4" />
      <circle cx="12" cy="14.2" r="2" style={lit} />
    </>
  ),
  water: (
    <>
      <path d="M12 3.2c3.3 4 5.8 7 5.8 10.5a5.8 5.8 0 0 1-11.6 0c0-3.5 2.5-6.5 5.8-10.5Z" />
      <path d="M8.2 14.3c1.3-.9 2.5-.9 3.8 0s2.5.9 3.8 0a3.8 3.8 0 0 1-7.6 0Z" style={lit} />
    </>
  ),
  cylinder: (
    <>
      <rect x="7" y="12" width="10" height="3.6" style={lit} />
      <path d="M7 9.8a5 5 0 0 1 10 0V18a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 7 18zM9.5 5.5V2.8h5v2.7" />
    </>
  ),
  generator: (
    <>
      <path d="M11.3 8.6 8 12.2h2.2l-.6 2.4 3.4-3.7h-2.2z" style={lit} />
      <path d="M4 6.5h16v10H4zM7 16.5v3M17 16.5v3M7 6.5V4h5v2.5M16 10h1.5M16 13h1.5" />
    </>
  ),
  prepaid: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <rect x="7.8" y="6.3" width="8.4" height="4" rx="0.8" style={lit} />
      <path d="M8.5 13.8h.01M12 13.8h.01M15.5 13.8h.01M8.5 17h.01M12 17h.01M15.5 17h.01" />
    </>
  ),
  guard: (
    <>
      <path d="M12 2.8 19 5.3v5.7c0 4.5-2.8 8-7 9.8-4.2-1.8-7-5.3-7-9.8V5.3z" />
      <circle cx="12" cy="9.6" r="2.2" style={lit} />
      <path d="M8.3 16c.6-1.7 2-2.6 3.7-2.6s3.1.9 3.7 2.6" />
    </>
  ),
  cctv: (
    <>
      <path d="M3.5 6.7 16 4l1.6 5.5L5.1 12.2zM9 11.4v3.1a2 2 0 0 1-2 2H3.5M3.5 13.5v6M17 6.8l3-.7.9 3-3.1.7" />
      <circle cx="13.6" cy="7.3" r="1.4" style={lit} />
    </>
  ),
  parking: (
    <>
      <path d="M4 16.5v-4l2-5.2A2 2 0 0 1 7.9 6h8.2A2 2 0 0 1 18 7.3l2 5.2v4zM5 12h14M6 16.5V19M18 16.5V19" />
      <circle cx="7.6" cy="14.3" r="1" style={lit} />
      <circle cx="16.4" cy="14.3" r="1" style={lit} />
    </>
  ),
  roof: (
    <>
      <rect x="5" y="5" width="5.5" height="5" rx="1" style={lit} />
      <path d="M2.5 20.5V14h19v6.5M6 14v-4M9.5 14v-4M14 14V6.5M20 14V6.5M14 8.3c2 1.2 4 1.2 6 0" />
    </>
  ),
  balcony: (
    <>
      <rect x="8" y="3.5" width="8" height="9" style={lit} />
      <path d="M3 12.5h18M4.5 12.5v8M19.5 12.5v8M3 20.5h18M8.3 12.5v8M12 3.5v17M15.7 12.5v8" />
    </>
  ),
  cook: (
    <>
      <path d="M6 10c.4-2.5 2.8-4 6-4s5.6 1.5 6 4z" style={lit} />
      <path d="M5 10h14v6.5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM3 12.5h2M19 12.5h2M12 6V4.2" />
    </>
  ),
  fridge: (
    <>
      <rect x="6.5" y="3" width="11" height="18" rx="2" />
      <path d="M6.5 10h11M9.5 5.8v1.9M9.5 12.7v3" />
      <rect x="13" y="5.4" width="2.2" height="2.2" rx="0.4" style={lit} />
    </>
  ),
  student: (
    <>
      <path d="M6.5 11v4.8c1.5 1.5 3.3 2.2 5.5 2.2s4-.7 5.5-2.2V11M21.5 9v5.5" />
      <path d="M12 4.5 21.5 9 12 13.5 2.5 9z" style={lit} />
    </>
  ),
  worker: (
    <>
      <path d="M4.5 8h15A1.5 1.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-9A1.5 1.5 0 0 1 4.5 8ZM9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M3 13h18" />
      <rect x="10.4" y="11.6" width="3.2" height="2.8" rx="0.6" style={lit} />
    </>
  ),
  bachelor: (
    <>
      <path d="M6 20.5V11a6 6 0 0 1 12 0v9.5zM9.5 5.5V4.2a2.5 2.5 0 0 1 5 0v1.3M9.5 9.7h5" />
      <rect x="8.6" y="13.3" width="6.8" height="4.2" rx="1" style={lit} />
    </>
  ),
  family: (
    <>
      <circle cx="7.3" cy="7" r="2.7" />
      <circle cx="16.7" cy="7" r="2.7" />
      <path d="M3.2 18.5c0-3.3 1.5-5.6 4.1-5.6M20.8 18.5c0-3.3-1.5-5.6-4.1-5.6M8.3 20.5c.2-2.2 1.7-3.5 3.7-3.5s3.5 1.3 3.7 3.5z" />
      <circle cx="12" cy="12.8" r="2.2" style={lit} />
    </>
  ),
  no_smoking: (
    <>
      <rect x="6.5" y="11" width="9.5" height="2.6" rx="0.5" style={lit} />
      <path d="M18 11v2.6M17.5 8.3c0-1.2-1.8-.9-1.8-2.3" />
      <circle cx="12" cy="12" r="9.2" />
      <path d="M5.5 5.5l13 13" />
    </>
  ),
  guests_daytime: (
    <>
      <circle cx="12" cy="12" r="4" style={lit} />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
    </>
  ),
  no_pets: (
    <>
      <path
        d="M8 16.3c0-2.2 1.8-3.8 4-3.8s4 1.6 4 3.8c0 1.6-1.3 2.2-4 2.2s-4-.6-4-2.2Z"
        style={lit}
      />
      <circle cx="6.8" cy="11" r="1.5" />
      <circle cx="9.9" cy="7.7" r="1.5" />
      <circle cx="14.1" cy="7.7" r="1.5" />
      <circle cx="17.2" cy="11" r="1.5" />
      <path d="M4 4l16 16" />
    </>
  ),
  cooking_allowed: (
    <>
      <circle cx="9.5" cy="12" r="3" style={lit} />
      <path d="M9.5 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM16 12h5.5" />
    </>
  ),
  quiet_hours: (
    <>
      <path d="M19.5 14.5A7.8 7.8 0 0 1 9.8 4.8a7.9 7.9 0 1 0 9.7 9.7Z" style={lit} />
      <path d="M15.2 4h4.3l-4.3 4.8h4.3" />
    </>
  ),
  walk: (
    <>
      <circle cx="13" cy="4.7" r="2" style={lit} />
      <path d="M12.5 9 9.7 14.5l-3 6M12.5 9l1.7 5.2 2.6 2.3v4M12.5 9 8.7 11v2.7M13.3 11l2.2 1.7H18" />
    </>
  ),
  rickshaw: (
    <>
      <path d="M10.5 12.5c0-4.3 2.3-7.5 6-7.5 2.2 0 3.5 1.2 3.5 3.2v4.3z" style={lit} />
      <circle cx="5.7" cy="17" r="2.9" />
      <circle cx="17" cy="17" r="2.9" />
      <path d="M5.7 17l2.5-7.5H6M8.2 9.5l1.8 5h10v-2M14.1 17H9.5l-1.3-7.5" />
    </>
  ),
} satisfies Record<
  | Category
  | Feature
  | CheckKind
  | Exclude<ListingCard['gender'], 'any'>
  | Amenity
  | Suit
  | HouseRule
  | TravelMode
  | 'floor'
  | 'bathroom'
  | 'share'
  | 'size'
  | 'gate',
  ReactNode
>;

export type HomeIconName = keyof typeof drawings;

/** Decoration beside a label that says the same; it is never the only sign of anything. */
export function HomeIcon({ name, className }: { name: HomeIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('shrink-0', !className?.includes('size-') && 'size-5', className)}
    >
      {drawings[name]}
    </svg>
  );
}
