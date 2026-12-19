import type { ReactNode } from 'react';

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-card border-line flex flex-col items-center gap-3 border border-dashed px-6 py-10 text-center">
      <h2 className="text-ink text-lg font-bold">{title}</h2>
      <p className="text-ink-soft max-w-prose">{description}</p>
      {action}
    </div>
  );
}
