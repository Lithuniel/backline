'use client';

import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { texts } from '@/shared/messages/texts';
import { Button, type ButtonVariant } from './button';

type ConfirmDialogProps = {
  triggerLabel: string;
  title: string;
  description: string;
  confirmLabel: string;
  action: (formData: FormData) => void | Promise<void>;
  tone?: 'primary' | 'danger';
  triggerVariant?: ButtonVariant;
  triggerIcon?: ReactNode;
  children?: ReactNode;
};

function tabStops(dialog: HTMLElement): HTMLElement[] {
  const radios = Array.from(dialog.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  const radioStop = radios.find((radio) => radio.checked) ?? radios[0];
  const buttons = Array.from(dialog.querySelectorAll<HTMLElement>('button'));
  return radioStop ? [radioStop, ...buttons] : buttons;
}

function ConfirmButton({ label, tone }: { label: string; tone: 'primary' | 'danger' }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={tone} pending={pending} pendingLabel={texts.auth.pending}>
      {label}
    </Button>
  );
}

export function ConfirmDialog({
  triggerLabel,
  title,
  description,
  confirmLabel,
  action,
  tone = 'danger',
  triggerVariant = tone,
  triggerIcon,
  children,
}: ConfirmDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (isOpen) {
      cancelButtonRef.current?.focus();
    } else if (wasOpenRef.current) {
      triggerButtonRef.current?.focus();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  function closeDialog() {
    setIsOpen(false);
  }

  async function confirm(formData: FormData) {
    await action(formData);
    setIsOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDialog();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    const stops = tabStops(event.currentTarget);
    const firstStop = stops[0];
    const lastStop = stops[stops.length - 1];
    if (event.shiftKey && document.activeElement === firstStop) {
      event.preventDefault();
      lastStop?.focus();
    } else if (!event.shiftKey && document.activeElement === lastStop) {
      event.preventDefault();
      firstStop?.focus();
    }
  }

  return (
    <>
      <Button
        ref={triggerButtonRef}
        variant={triggerVariant}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        {triggerIcon}
        {triggerLabel}
      </Button>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onKeyDown={handleKeyDown}
            className="w-full max-w-sm rounded-card bg-surface p-5 shadow-lg"
          >
            <h2 id={titleId} className="text-lg font-bold text-ink">
              {title}
            </h2>
            <p id={descriptionId} className="mt-2 text-ink-soft">
              {description}
            </p>
            <form action={confirm} className="mt-5 flex flex-col gap-5">
              {children}
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button ref={cancelButtonRef} variant="secondary" onClick={closeDialog}>
                  {texts.dialog.cancel}
                </Button>
                <ConfirmButton label={confirmLabel} tone={tone} />
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
