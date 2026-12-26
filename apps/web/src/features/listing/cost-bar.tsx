import type { ListingCard } from '@findspace/contracts';
import { cn } from '@findspace/ui/cn';

type Costs = Pick<ListingCard, 'rent' | 'serviceCharge' | 'utilitiesEstimate'>;

/** What the monthly total is made of, to scale; hatched where the owner has not said. The rows
    under it say the same in words. */
export function CostBar({ rent, serviceCharge, utilitiesEstimate }: Costs) {
  const parts = [
    { value: rent, colour: 'bg-navy' },
    { value: serviceCharge, colour: 'bg-navy/45' },
    { value: utilitiesEstimate, colour: 'bg-sun' },
  ];
  return (
    <div aria-hidden="true" className="flex h-2.5 gap-0.5">
      {parts.map(
        ({ value, colour }) =>
          value !== 0 && (
            <span
              key={colour}
              style={value === null ? undefined : { flexGrow: value }}
              className={cn(
                'min-w-2 rounded-full',
                value === null ? 'cost-unknown w-[14%] shrink-0' : colour,
              )}
            />
          ),
      )}
    </div>
  );
}
