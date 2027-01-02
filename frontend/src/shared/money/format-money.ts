import type { Currency } from './currencies';

export function formatMoney(value: number | string, currency: Currency): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency,
    useGrouping: 'always',
    trailingZeroDisplay: 'stripIfInteger',
  }).format(value as Intl.StringNumericLiteral);
}

const compact = new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 });

export function formatCompact(value: string): string {
  return compact.format(value as Intl.StringNumericLiteral);
}
