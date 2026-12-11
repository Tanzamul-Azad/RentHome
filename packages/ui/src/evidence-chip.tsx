import { Check } from 'lucide-react';

/** A named, dated check. The house rule: never a bare "Verified". */
export function EvidenceChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xs bg-subtle py-1 pr-2.5 pl-2 text-[12.5px] font-medium text-on-subtle">
      <Check aria-hidden="true" className="size-[13px]" strokeWidth={2} />
      {label}
    </span>
  );
}
