import { BedSingle, CookingPot, DoorOpen } from 'lucide-react';
import type { Dictionary } from '@/i18n/dictionary';

const shotIcons = [DoorOpen, BedSingle, CookingPot];

export function PhotoGuide({
  photos,
  compact = false,
}: {
  photos: Dictionary['list']['photos'];
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact ? 'grid gap-5' : 'grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-12'
      }
    >
      <div>
        {!compact && (
          <h2 id="photo-heading" className="mb-4 text-3xl tracking-tight md:text-4xl">
            {photos.title}
          </h2>
        )}
        <p className="max-w-md text-navy">{photos.body}</p>
      </div>
      <ul className="divide-y divide-line-strong">
        {photos.shots.map((shot, index) => {
          const Icon = shotIcons[index] ?? DoorOpen;
          return (
            <li key={shot.title} className="flex items-start gap-4 py-5 first:pt-0 last:pb-0">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface text-navy">
                <Icon strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div>
                <p className="text-lg font-medium">{shot.title}</p>
                <p className="mt-1 text-[15px] text-navy">{shot.body}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
