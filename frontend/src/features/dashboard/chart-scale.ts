export function shareOf(paid: string, all: readonly { paid: string }[]): number {
  const highest = Math.max(...all.map((item) => Number(item.paid)));
  return highest > 0 ? (Number(paid) / highest) * 100 : 0;
}
