'use client';

import { startTransition } from 'react';
import { texts } from '@/shared/messages/texts';
import { saveThemeAction } from './actions';
import { parseTheme, type Theme } from './theme';

function currentTheme(): Theme {
  const chosen = parseTheme(document.documentElement.dataset.theme);
  if (chosen) {
    return chosen;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function toggleTheme() {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  startTransition(async () => {
    await saveThemeAction(next).catch(() => undefined);
  });
}

const NOTCHES = Array.from({ length: 12 }, (_, index) => index * 30);

export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="group relative inline-flex min-h-touch min-w-touch shrink-0 items-center justify-end rounded-full"
    >
      <svg aria-hidden="true" viewBox="0 0 44 24" width={44} height={24} fill="none">
        <rect
          x="0.5"
          y="0.5"
          width="43"
          height="23"
          rx="11.5"
          fill="#191715"
          className="stroke-accent/70 group-hover:stroke-accent"
        />
        <g className="transition-transform duration-300 ease-out motion-reduce:transition-none dark:translate-x-5">
          <g className="origin-[12px_12px] -rotate-60 transition-transform duration-300 ease-out motion-reduce:transition-none dark:rotate-60">
            <circle cx="12" cy="12" r="8.5" fill="#413d39" className="stroke-accent" />
            {NOTCHES.map((angle) => (
              <path
                key={angle}
                d="M12 5v1.2"
                className="stroke-accent/80"
                strokeWidth={0.8}
                transform={`rotate(${angle} 12 12)`}
              />
            ))}
            <path d="M12 10.5V5" stroke="#f3ede8" strokeWidth={1.8} strokeLinecap="round" />
          </g>
        </g>
      </svg>
      <span className="pointer-events-none absolute top-full right-0 rounded-control border border-line bg-surface px-3 py-1.5 text-sm font-medium whitespace-nowrap text-ink opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="dark:hidden">{texts.theme.toDark}</span>
        <span className="hidden dark:inline">{texts.theme.toLight}</span>
      </span>
    </button>
  );
}
