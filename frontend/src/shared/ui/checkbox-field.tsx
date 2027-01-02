import type { ComponentProps } from 'react';

type CheckboxFieldProps = Omit<ComponentProps<'input'>, 'type'> & {
  label: string;
  name: string;
};

export function CheckboxField({ label, className = '', ...input }: CheckboxFieldProps) {
  return (
    <label
      className={`flex min-h-touch w-fit cursor-pointer items-center gap-3 text-base font-semibold text-ink ${className}`}
    >
      <input type="checkbox" className="size-5 accent-primary" {...input} />
      {label}
    </label>
  );
}
