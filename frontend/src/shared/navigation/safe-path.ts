export const HOME_PATH = '/';

const INTERNAL_ORIGIN = 'https://internal.invalid';

function hasUnsafeCharacter(value: string): boolean {
  return [...value].some((char) => char === '\\' || char.charCodeAt(0) < 0x20);
}

export function safeNextPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return HOME_PATH;
  }
  if (hasUnsafeCharacter(value)) {
    return HOME_PATH;
  }

  const url = new URL(value, INTERNAL_ORIGIN);
  if (url.origin !== INTERNAL_ORIGIN) {
    return HOME_PATH;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
