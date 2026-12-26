import { cn } from '@findspace/ui/cn';

const windows = [0, 1, 2];
/** Taller buildings are drawn up to here; the lit floor keeps its place within it. */
const tallest = 12;

/** The building as it is answered: one row a floor, the ground floor at the foot, theirs lit. */
export function BuildingFloors({ floor, floors }: { floor: number | null; floors: number | null }) {
  const total = Math.max(floors ?? 6, (floor ?? 0) + 1, 1);
  const rows = Math.min(total, tallest);
  const lit =
    floor === null
      ? null
      : total <= tallest
        ? floor
        : Math.round((floor / (total - 1)) * (rows - 1));
  return (
    <div aria-hidden="true" className={cn('mx-auto w-40', floors === null && 'opacity-60')}>
      <span className="ml-5 block h-4 w-8 rounded-t-[4px] bg-midnight-2" />
      <span className="-mx-1.5 block h-1.5 rounded-[2px] bg-navy" />
      <div className="flex flex-col-reverse gap-0.5 bg-surface p-1">
        {Array.from({ length: rows }, (_, level) => (
          <span
            key={level}
            className={cn(
              'flex justify-around py-1',
              level === lit ? 'bg-navy' : 'bg-tint-mist',
              rows > 8 ? 'h-5' : 'h-7',
            )}
          >
            {windows.map((pane) => (
              <span
                key={pane}
                className={cn('w-6 rounded-[2px]', level === lit ? 'bg-lamp' : 'bg-line-strong/70')}
              />
            ))}
          </span>
        ))}
      </div>
      <span className="-mx-4 block h-1 rounded-full bg-line-strong" />
    </div>
  );
}
