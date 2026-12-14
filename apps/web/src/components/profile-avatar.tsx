'use client';

import { UserRound } from 'lucide-react';

/** A missing portrait should never suggest another person's identity. */
export function ProfileAvatar({
  name,
  path,
}: {
  name: string | null;
  path?: string | null | undefined;
}) {
  return (
    <span
      aria-hidden="true"
      className="relative grid size-full place-items-center overflow-hidden rounded-full bg-subtle font-medium text-navy"
    >
      {name?.trim().at(0)?.toUpperCase() || <UserRound className="size-4" strokeWidth={1.75} />}
      {path && /^\/media\/avatars\/[a-z0-9_-]+\.(?:webp|avif|jpe?g|png)$/i.test(path) && (
        // eslint-disable-next-line @next/next/no-img-element -- already a small first-party thumbnail
        <img
          key={path}
          src={path}
          alt=""
          width={88}
          height={88}
          className="absolute inset-0 size-full object-cover"
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
        />
      )}
    </span>
  );
}
