const PLAIN_DECIMAL = /^(\d+)(?:[.,](\d{1,2}))?$/;
const GROUPED_DECIMAL = /^([1-9]\d{0,2}(?:\.\d{3})+)(?:,(\d{1,2}))?$/;

export function parseDecimal(text: string): number | undefined {
  const match = PLAIN_DECIMAL.exec(text) ?? GROUPED_DECIMAL.exec(text);
  if (!match) {
    return undefined;
  }
  const integer = match[1]!.replaceAll('.', '');
  return Number(`${integer}.${match[2] ?? '0'}`);
}

export function decimalInput(value: number | null): string {
  return value === null ? '' : String(value).replace('.', ',');
}

const euros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
  trailingZeroDisplay: 'stripIfInteger',
});

export function formatEuros(value: number): string {
  return euros.format(value);
}

const kilos = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

export function formatKilos(value: number): string {
  return `${kilos.format(value)}\u00a0kg`;
}

const mediumDate = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' });

export function formatDate(isoDate: string): string {
  return mediumDate.format(new Date(`${isoDate}T00:00:00Z`));
}

const spanishDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' });

export function todayInSpain(now = new Date()): string {
  return spanishDay.format(now);
}
