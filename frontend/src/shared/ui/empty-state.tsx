import type { ReactNode } from 'react';

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line px-6 py-10 text-center">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <p className="max-w-prose text-ink-soft">{description}</p>
      {action}
    </div>
  );
}
