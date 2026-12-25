import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';

function renderDialog(action = vi.fn()) {
  render(
    <ConfirmDialog
      triggerLabel="Cerrar sesión"
      title="¿Cerrar sesión?"
      description="Tendrás que volver a entrar."
      confirmLabel="Cerrar sesión"
      action={action}
    />,
  );
  return action;
}

describe('ConfirmDialog', () => {
  test('It is closed until the trigger is pressed', async () => {
    renderDialog();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    const dialog = screen.getByRole('dialog', { name: '¿Cerrar sesión?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('Tendrás que volver a entrar.');
  });

  test('It puts the focus on Cancel, the safe option', async () => {
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  test('It closes with Cancel and gives the focus back to the trigger', async () => {
    const action = renderDialog();
    const trigger = screen.getByRole('button', { name: 'Cerrar sesión' });

    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(action).not.toHaveBeenCalled();
  });

  test('It closes with Escape', async () => {
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('It keeps the focus inside the dialog', async () => {
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();

    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  test('It runs the action when confirmed', async () => {
    const action = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    const dialog = screen.getByRole('dialog');
    const confirm = Array.from(dialog.querySelectorAll('button')).find(
      (button) => button.type === 'submit',
    );
    await userEvent.click(confirm!);

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
  });

  test('It closes and gives the focus back when the action ends without leaving the page', async () => {
    renderDialog(vi.fn().mockResolvedValue(undefined));
    const trigger = screen.getByRole('button', { name: 'Cerrar sesión' });

    await userEvent.click(trigger);
    const confirm = Array.from(screen.getByRole('dialog').querySelectorAll('button')).find(
      (button) => button.type === 'submit',
    );
    await userEvent.click(confirm!);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  test('It can show a quieter trigger than the confirmation', () => {
    render(
      <ConfirmDialog
        triggerLabel="Marcar como «Robado»"
        title="¿Marcar como «Robado»?"
        description="Podrás volver a cambiarlo cuando quieras."
        confirmLabel="Confirmar"
        tone="primary"
        triggerVariant="secondary"
        action={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Marcar como «Robado»' })).toHaveClass('bg-surface');
  });
});
