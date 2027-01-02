'use client';

import Form from 'next/form';
import { useEffect, useRef } from 'react';
import { texts } from '@/shared/messages/texts';
import { type Currency, currencyOptions } from '@/shared/money/currencies';
import { SelectField } from '@/shared/ui/select-field';

export function CurrencySelect({ currency }: { currency: Currency }) {
  const select = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (select.current) {
      select.current.value = currency;
    }
  }, [currency]);

  return (
    <Form action="/" scroll={false} className="w-full sm:w-72">
      <SelectField
        ref={select}
        label={texts.dashboard.currency}
        name="currency"
        options={currencyOptions}
        defaultValue={currency}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      />
      <noscript>
        <button type="submit" className="min-h-touch font-semibold text-link underline">
          {texts.dashboard.changeCurrency}
        </button>
      </noscript>
    </Form>
  );
}
