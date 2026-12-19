import { texts } from '@/shared/messages/texts';

export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">{texts.states.loading}</span>
      <div aria-hidden="true" className="h-8 w-40 animate-pulse rounded-control bg-muted" />
      <div aria-hidden="true" className="h-32 animate-pulse rounded-card bg-muted" />
      <div aria-hidden="true" className="h-32 animate-pulse rounded-card bg-muted" />
    </div>
  );
}
