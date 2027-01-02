import type { Metadata } from 'next';
import { isReadOnlySession } from '@/features/auth/demo-session';
import { CollectionDashboard } from '@/features/dashboard/collection-dashboard';
import { loadDashboard } from '@/features/dashboard/dashboard-api';
import { texts } from '@/shared/messages/texts';
import { currencyOf } from '@/shared/money/currencies';

export const metadata: Metadata = { title: texts.dashboard.title };

type DashboardPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const currency = currencyOf((await searchParams).currency);
  const [dashboard, readOnly] = await Promise.all([loadDashboard(currency), isReadOnlySession()]);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-ink">{texts.dashboard.title}</h1>
      <CollectionDashboard dashboard={dashboard} readOnly={readOnly} />
    </div>
  );
}
