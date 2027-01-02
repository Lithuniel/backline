import { texts } from '@/shared/messages/texts';
import type { Currency } from '@/shared/money/currencies';
import { formatCompact, formatMoney } from '@/shared/money/format-money';
import { Card } from '@/shared/ui/card';
import { shareOf } from './chart-scale';
import type { PaidByType, PaidByYear, PaidWithoutDate } from './types';

const TYPE_TITLE_ID = 'paid-by-type';
const YEAR_TITLE_ID = 'paid-by-year';

type PaidByTypeChartProps = { items: readonly PaidByType[]; currency: Currency };

export function PaidByTypeChart({ items, currency }: PaidByTypeChartProps) {
  return (
    <Card aria-labelledby={TYPE_TITLE_ID} className="flex flex-col gap-5">
      <h2 id={TYPE_TITLE_ID} className="text-lg font-bold text-ink">
        {texts.dashboard.byType}
      </h2>
      <ul aria-labelledby={TYPE_TITLE_ID} className="flex flex-col gap-4">
        {items.map((item) => (
          <li key={item.equipmentType} className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-ink">
                {texts.equipment.types[item.equipmentType]}{' '}
                <span className="text-sm text-ink-soft">· {item.count}</span>
              </span>
              <span className="font-bold text-ink tabular-nums">
                {formatMoney(item.paid, currency)}
              </span>
            </div>
            <div aria-hidden="true" className="h-3 rounded-r-sm bg-muted">
              <div
                className="h-full rounded-r-sm bg-primary"
                style={{ width: `${shareOf(item.paid, items)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

type PaidByYearChartProps = {
  items: readonly PaidByYear[];
  withoutDate: PaidWithoutDate | null;
  currency: Currency;
};

export function PaidByYearChart({ items, withoutDate, currency }: PaidByYearChartProps) {
  return (
    <Card aria-labelledby={YEAR_TITLE_ID} className="flex min-w-0 flex-col gap-5">
      <h2 id={YEAR_TITLE_ID} className="text-lg font-bold text-ink">
        {texts.dashboard.byYear}
      </h2>
      {items.length > 0 && (
        <div
          role="region"
          aria-labelledby={YEAR_TITLE_ID}
          tabIndex={0}
          className="relative overflow-x-auto"
        >
          <ol className="flex flex-row-reverse items-stretch gap-1">
            {items.toReversed().map((item) => (
              <li
                key={item.year}
                title={`${item.year}: ${formatMoney(item.paid, currency)}`}
                className="flex min-w-9 flex-[1_0_auto] flex-col items-center"
              >
                <div className="flex h-44 w-full flex-col items-center justify-end gap-1 border-b border-rule">
                  <span
                    aria-hidden="true"
                    className="px-0.5 text-[0.6875rem] font-semibold whitespace-nowrap text-ink tabular-nums"
                  >
                    {formatCompact(item.paid)}
                  </span>
                  <div
                    aria-hidden="true"
                    className="w-7 rounded-t-sm bg-primary"
                    style={{ height: `${shareOf(item.paid, items) * 0.85}%` }}
                  />
                </div>
                <span className="pt-2 text-sm text-ink-soft">{item.year}</span>
                <span className="sr-only">{formatMoney(item.paid, currency)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {withoutDate && (
        <p className="text-sm text-ink-soft">
          {texts.dashboard.withoutDate(withoutDate.count, formatMoney(withoutDate.paid, currency))}
        </p>
      )}
    </Card>
  );
}
