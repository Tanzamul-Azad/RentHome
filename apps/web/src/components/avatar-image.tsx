'use client';

/** A small portrait over the initial; when it cannot load it hides and the initial shows. */
export function AvatarImage({ path }: { path: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already a small first-party thumbnail
    <img
      src={path}
      alt=""
      width={88}
      height={88}
      className="absolute inset-0 size-full object-cover"
      onError={(e) => {
        e.currentTarget.hidden = true;
      }}
    />
  );
}
