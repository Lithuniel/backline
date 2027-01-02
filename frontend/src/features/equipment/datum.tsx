import { texts } from '@/shared/messages/texts';

type DatumProps = {
  label: string;
  value: string | number | null;
  note?: string | null;
  className?: string;
};

export function Datum({ label, value, note, className = '' }: DatumProps) {
  return (
    <div
      className={`row-span-2 grid min-w-0 grid-rows-subgrid gap-y-1 border-t border-dashed border-rule py-3 ${className}`}
    >
      <dt className="font-mono text-[0.6875rem] tracking-widest text-ink-soft uppercase">
        {label}
      </dt>
      <dd className="min-w-0 wrap-break-word text-ink">
        {value === null ? (
          <span className="text-ink-soft">{texts.equipment.notRecorded}</span>
        ) : (
          <span className="font-bold">{value}</span>
        )}
        {note && <span className="block text-sm text-ink-soft">{note}</span>}
      </dd>
    </div>
  );
}
