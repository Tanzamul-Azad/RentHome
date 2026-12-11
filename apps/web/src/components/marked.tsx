import { cn } from '@renthome/ui/cn';

const marker = /\*([^*]+)\*/;

/** A heading string with its one starred word set in the To-Let tag highlight ("a *real* place"). */
export function Marked({ text, className }: { text: string; className?: string }) {
  return text.split(marker).map((part, i) =>
    i % 2 === 1 ? (
      <span
        key={i}
        className={cn(
          'inline-block -rotate-1 rounded-xs bg-accent px-[0.16em] pb-[0.04em] text-canvas',
          className,
        )}
      >
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** The same string without the marker, for labels and metadata. */
export const plain = (text: string) => text.replace(/\*/g, '');
