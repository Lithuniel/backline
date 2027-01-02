'use client';

import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from 'react';

export type Tab = { id: string; label: string; content: ReactNode };

type TabsProps = { label: string; tabs: readonly Tab[] };

function nextIndex(key: string, index: number, total: number): number | undefined {
  switch (key) {
    case 'ArrowRight':
      return (index + 1) % total;
    case 'ArrowLeft':
      return (index - 1 + total) % total;
    case 'Home':
      return 0;
    case 'End':
      return total - 1;
    default:
      return undefined;
  }
}

export function Tabs({ label, tabs }: TabsProps) {
  const baseId = useId();
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const next = nextIndex(event.key, index, tabs.length);
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setSelected(next);
    buttons.current[next]?.focus();
  }

  return (
    <div className="rounded-card border border-line bg-surface shadow-sm">
      <div role="tablist" aria-label={label} className="flex border-b border-line px-2 sm:px-4">
        {tabs.map((tab, index) => {
          const isSelected = index === selected;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${baseId}-${tab.id}-tab`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-${tab.id}-panel`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={`-mb-px min-h-touch flex-1 border-b-2 px-1 py-3 text-sm font-semibold whitespace-nowrap transition-colors sm:flex-none sm:px-5 sm:text-base ${isSelected ? 'border-primary text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="sm:grid sm:grid-cols-1">
        {tabs.map((tab, index) => {
          const isSelected = index === selected;
          return (
            <div
              key={tab.id}
              role="tabpanel"
              id={`${baseId}-${tab.id}-panel`}
              aria-labelledby={`${baseId}-${tab.id}-tab`}
              tabIndex={0}
              style={isSelected ? undefined : { visibility: 'hidden' }}
              className={`rounded-b-card p-5 sm:p-6 sm:[grid-area:1/1] ${isSelected ? '' : 'max-sm:hidden'}`}
            >
              {tab.content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
