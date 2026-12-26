'use client';

import { useId, useState } from 'react';
import type { PhotoKind, StaffPlace } from '@findspace/contracts';
import { Camera } from 'lucide-react';
import { ChoiceChips } from '@findspace/ui/choice';
import { cn } from '@findspace/ui/cn';
import { photoFormats, preparePhoto } from '@/features/list/prepare-photo';
import { ApiError } from '@/lib/api';
import { addVisitPhoto } from './desk-api';
import type { DeskProps } from './desk-props';

const kinds: PhotoKind[] = ['room', 'building', 'view', 'common'];

/** Adds a photo our team took at the visit, saying what it shows. */
export function VisitPhoto({
  place,
  data: { d, unitText },
  onAdded,
}: {
  place: StaffPlace;
  data: DeskProps;
  onAdded: (place: StaffPlace) => void;
}) {
  const [kind, setKind] = useState<PhotoKind>('room');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const name = useId();

  async function add(file: File) {
    setBusy(true);
    setProblem(undefined);
    try {
      const photo = await preparePhoto(file);
      if (photo) onAdded(await addVisitPhoto(place.id, kind, photo));
      else setProblem(d.photoBad);
    } catch (error) {
      const code = error instanceof ApiError ? error.code : undefined;
      setProblem(
        code === 'PHOTO_DUPLICATE'
          ? d.photoDuplicate
          : code === 'PHOTO_LIMIT'
            ? d.photoLimit
            : code === 'PHOTO_INVALID'
              ? d.photoBad
              : d.problems.failed,
      );
    }
    setBusy(false);
  }

  return (
    <div className="mt-6">
      <h4 className="text-[15px] font-medium text-ink">{d.addPhoto}</h4>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label={d.kind}>
          <ChoiceChips
            name={name}
            options={kinds.map((value) => ({ value, label: unitText.photoKind[value] }))}
            value={[kind]}
            onChange={([next]) => next && setKind(next)}
          />
        </div>
        <label
          className={cn(
            'inline-flex min-h-11 items-center gap-2 rounded-sm border border-line-strong bg-surface px-4 text-sm font-medium text-navy has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy',
            busy ? 'opacity-50' : 'cursor-pointer hover:border-navy',
          )}
        >
          <Camera aria-hidden="true" className="size-4.5" strokeWidth={1.6} />
          {busy ? d.adding : d.choose}
          <input
            type="file"
            className="sr-only"
            disabled={busy}
            accept={photoFormats.join(',')}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void add(file);
            }}
          />
        </label>
      </div>
      {problem && (
        <p role="alert" className="mt-3 text-sm text-accent">
          {problem}
        </p>
      )}
    </div>
  );
}
