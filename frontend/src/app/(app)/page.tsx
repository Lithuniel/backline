import type { Metadata } from 'next';
import { texts } from '@/shared/messages/texts';
import { EmptyState } from '@/shared/ui/empty-state';

export const metadata: Metadata = { title: texts.home.title };

export default function HomePage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold text-ink">{texts.home.title}</h1>
      <EmptyState title={texts.home.emptyTitle} description={texts.home.emptyBody} />
    </div>
  );
}
