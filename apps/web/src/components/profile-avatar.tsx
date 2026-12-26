import { UserRound } from 'lucide-react';
import { cn } from '@findspace/ui/cn';
import { AvatarImage } from './avatar-image';

const grounds = [
  'bg-navy text-canvas',
  'bg-accent text-canvas',
  'bg-fresh-ink text-canvas',
  'bg-midnight-2 text-canvas',
];

/** The same name always gets the same ground, so a person is easy to find again in a list. */
const groundOf = (name: string) =>
  grounds[
    [...name].reduce((sum, letter) => sum + (letter.codePointAt(0) ?? 0), 0) % grounds.length
  ];

/** A missing portrait should never suggest another person's identity. */
export function ProfileAvatar({
  name,
  path,
}: {
  name: string | null;
  path?: string | null | undefined;
}) {
  const initial = name?.trim().at(0)?.toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative grid size-full place-items-center overflow-hidden rounded-full font-medium',
        name && initial ? groundOf(name) : 'bg-subtle text-navy',
      )}
    >
      {initial || <UserRound className="size-4" strokeWidth={1.75} />}
      {path && /^\/media\/avatars\/[a-z0-9_-]+\.(?:webp|avif|jpe?g|png)$/i.test(path) && (
        <AvatarImage key={path} path={path} />
      )}
    </span>
  );
}
