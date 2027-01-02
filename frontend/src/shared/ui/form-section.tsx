import { type ReactNode, useId } from 'react';

type FormSectionProps = {
  title: string;
  hint: string;
  defaultOpen: boolean;
  children: ReactNode;
};

export function FormSection({ title, hint, defaultOpen, children }: FormSectionProps) {
  const titleId = useId();

  return (
    <fieldset aria-labelledby={titleId} className="min-w-0">
      <details open={defaultOpen} className="group rounded-card border border-line bg-surface">
        <summary className="flex min-h-touch cursor-pointer list-none items-center gap-3 rounded-card px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 flex-1 flex-col">
            <span id={titleId} className="text-lg font-bold text-ink">
              {title}
            </span>
            <span className="text-sm text-ink-soft">{hint}</span>
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-5 shrink-0 fill-none stroke-ink-soft stroke-2 transition-transform group-open:rotate-180"
          >
            <path d="m5 7.5 5 5 5-5" />
          </svg>
        </summary>
        <div className="flex flex-col gap-4 border-t border-line p-4">{children}</div>
      </details>
    </fieldset>
  );
}
