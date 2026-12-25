import type { Person } from '@renthome/contracts';
import { cn } from '@renthome/ui/cn';
import type { DeskProps } from './desk-props';

export const personName = (
  { firstName, lastName }: Pick<Person, 'firstName' | 'lastName'>,
  d: DeskProps['d'],
) => [firstName, lastName].filter(Boolean).join(' ') || d.common.unnamed;

const tag = 'rounded-full px-2.5 py-0.5 text-sm font-medium';

/** What sets an account apart: suspended, or one of our team. */
export function PersonTags({
  person: { suspended, role },
  d,
}: {
  person: Pick<Person, 'suspended' | 'role'>;
  d: DeskProps['d'];
}) {
  return (
    <>
      {suspended && (
        <span className={cn(tag, 'bg-accent-soft text-accent')}>{d.peopleView.suspendedTag}</span>
      )}
      {role !== 'none' && (
        <span className={cn(tag, 'bg-tint-sky text-navy')}>{d.peopleView.roles[role]}</span>
      )}
    </>
  );
}
