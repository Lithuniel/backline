export function movePhoto(ids: readonly string[], from: number, to: number): string[] {
  const next = [...ids];
  const inside = (index: number) => Number.isInteger(index) && index >= 0 && index < next.length;
  if (from === to || !inside(from) || !inside(to)) {
    return next;
  }
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) {
    next.splice(to, 0, moved);
  }
  return next;
}
