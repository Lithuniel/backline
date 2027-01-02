import Link from 'next/link';
import { formatDate } from '@/features/equipment/formats';
import { texts } from '@/shared/messages/texts';
import { formatMoney } from '@/shared/money/format-money';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { CurrencySelect } from './currency-select';
import { PaidByTypeChart, PaidByYearChart } from './paid-charts';
import type { Dashboard } from './types';

const MIN_CHART_ITEMS = 2;
const linkButton =
  'inline-flex min-h-touch items-center justify-center rounded-control bg-primary px-5 font-semibold text-on-primary';

type CollectionDashboardProps = { dashboard: Dashboard; readOnly?: boolean };

function notesOf(dashboard: Dashboard): string[] {
  const { withoutPriceCount, notConvertedCount, approximateRateCount, latestRateDate } = dashboard;
  return [
    withoutPriceCount > 0 && texts.dashboard.withoutPriceNote(withoutPriceCount),
    notConvertedCount > 0 && texts.dashboard.notConverted(notConvertedCount),
    approximateRateCount > 0 && texts.dashboard.approximateRate(approximateRateCount),
    dashboard.converted && latestRateDate && texts.dashboard.rateSource(formatDate(latestRateDate)),
  ].filter((note) => typeof note === 'string');
}

export function CollectionDashboard({ dashboard, readOnly = false }: CollectionDashboardProps) {
  const { currency, instrumentCount, withoutPriceCount, notConvertedCount } = dashboard;
  const countedItems = instrumentCount - withoutPriceCount - notConvertedCount;

  if (instrumentCount === 0) {
    return (
      <EmptyState
        title={texts.dashboard.emptyTitle}
        description={texts.dashboard.emptyBody}
        action={
          !readOnly && (
            <Link href="/equipment/new" className={linkButton}>
              {texts.equipment.addFirst}
            </Link>
          )
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <CurrencySelect currency={currency} />
      <Card className="flex flex-col gap-5">
        <dl className="flex flex-wrap gap-x-10 gap-y-5">
          <div className="flex w-full min-w-0 flex-col gap-1">
            <dt className="text-ink-soft">{texts.dashboard.totalPaid}</dt>
            <dd className="text-4xl font-extrabold wrap-break-word text-ink sm:text-5xl">
              {countedItems > 0 ? formatMoney(dashboard.totalPaid, currency) : '—'}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-ink-soft">{texts.dashboard.instruments}</dt>
            <dd className="text-2xl font-bold text-ink">{instrumentCount}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-ink-soft">{texts.dashboard.withoutPrice}</dt>
            <dd className="text-2xl font-bold text-ink">{withoutPriceCount}</dd>
          </div>
        </dl>
        {notesOf(dashboard).map((note) => (
          <p key={note} className="text-sm text-ink-soft">
            {note}
          </p>
        ))}
      </Card>
      {countedItems >= MIN_CHART_ITEMS ? (
        <div className="grid gap-5 md:grid-cols-2">
          <PaidByTypeChart items={dashboard.byType} currency={currency} />
          <PaidByYearChart
            items={dashboard.byYear}
            withoutDate={dashboard.withoutDate}
            currency={currency}
          />
        </div>
      ) : (
        <EmptyState
          title={texts.dashboard.fewTitle}
          description={texts.dashboard.fewBody}
          action={
            !readOnly && (
              <Link
                href={instrumentCount >= MIN_CHART_ITEMS ? '/equipment' : '/equipment/new'}
                className={linkButton}
              >
                {instrumentCount >= MIN_CHART_ITEMS
                  ? texts.dashboard.goToEquipment
                  : texts.equipment.add}
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
