'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { texts } from '@/shared/messages/texts';
import { Field } from '@/shared/ui/field';
import { suggestBrandsAction } from './actions';

const DEBOUNCE_MS = 250;

type BrandFieldProps = { defaultValue?: string; error?: string };

export function BrandField({ defaultValue, error }: BrandFieldProps) {
  const listId = useId();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastQuery = useRef('');

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleChange(value: string) {
    clearTimeout(timer.current);
    lastQuery.current = value;
    if (!value.trim()) {
      setSuggestions([]);
      return;
    }
    timer.current = setTimeout(async () => {
      const result = await suggestBrandsAction(value);
      if (lastQuery.current === value) {
        setSuggestions(result);
      }
    }, DEBOUNCE_MS);
  }

  return (
    <>
      <Field
        label={texts.equipment.brand}
        name="brand"
        required
        maxLength={100}
        autoComplete="off"
        list={listId}
        defaultValue={defaultValue}
        error={error}
        onChange={(event) => handleChange(event.target.value)}
      />
      <datalist id={listId}>
        {suggestions.map((brand) => (
          <option key={brand} value={brand} />
        ))}
      </datalist>
    </>
  );
}
