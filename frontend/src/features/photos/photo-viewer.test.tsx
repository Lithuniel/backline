import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  changeCaptionAction,
  deletePhotoAction,
  reorderPhotosAction,
} from '@/features/photos/actions';
import { PhotoViewer } from '@/features/photos/photo-viewer';
import type { Photo } from '@/features/photos/types';

vi.mock('@/features/photos/actions', () => ({
  changeCaptionAction: vi.fn(),
  deletePhotoAction: vi.fn(),
  reorderPhotosAction: vi.fn(),
}));

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

function photo(id: string, sortOrder: number, caption: string | null = null): Photo {
  return {
    id,
    originalFilename: `${id}.jpg`,
    contentType: 'image/jpeg',
    sizeBytes: 1000,
    caption,
    sortOrder,
    createdAt: '2026-12-24T10:00:00Z',
  };
}

const A = photo('a', 0, 'Golpe en el clavijero');
const B = photo('b', 1);
const C = photo('c', 2);
const PHOTOS = [A, B, C];

function renderViewer(photoId = 'b', photos = PHOTOS) {
  const onClose = vi.fn();
  const view = render(
    <PhotoViewer equipmentId={EQUIPMENT} photos={photos} photoId={photoId} onClose={onClose} />,
  );
  return { onClose, ...view };
}

beforeEach(() => {
  vi.mocked(changeCaptionAction).mockReset().mockResolvedValue({ ok: true });
  vi.mocked(reorderPhotosAction).mockReset().mockResolvedValue({ ok: true });
  vi.mocked(deletePhotoAction).mockReset().mockResolvedValue({ ok: true });
});

describe('PhotoViewer', () => {
  test('It shows the full photo in a modal dialog with its position', () => {
    renderViewer('a');

    const dialog = screen.getByRole('dialog', { name: 'Foto 1 de 3' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const image = within(dialog).getByRole('img', { name: 'Foto 1: Golpe en el clavijero' });
    expect(image).toHaveAttribute('src', `/photos/${EQUIPMENT}/a?size=full`);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus();
  });

  test('It goes to the next and previous photo with the buttons and the arrow keys', async () => {
    renderViewer('b');

    await userEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }));
    expect(screen.getByRole('dialog', { name: 'Foto 3 de 3' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Foto siguiente' })).toBeDisabled();

    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('dialog', { name: 'Foto 2 de 3' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Foto anterior' }));
    expect(screen.getByRole('dialog', { name: 'Foto 1 de 3' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Foto anterior' })).toBeDisabled();
  });

  test('It goes to the next and previous photo with a horizontal swipe', () => {
    renderViewer('b');
    const area = screen.getByRole('img').parentElement as HTMLElement;

    fireEvent.touchStart(area, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 100, clientY: 210 }] });
    expect(screen.getByRole('dialog', { name: 'Foto 3 de 3' })).toBeInTheDocument();

    fireEvent.touchStart(area, { touches: [{ clientX: 100, clientY: 200 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 300, clientY: 190 }] });
    expect(screen.getByRole('dialog', { name: 'Foto 2 de 3' })).toBeInTheDocument();
  });

  test('It ignores short and vertical swipes', () => {
    renderViewer('b');
    const area = screen.getByRole('img').parentElement as HTMLElement;

    fireEvent.touchStart(area, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 270, clientY: 200 }] });
    fireEvent.touchStart(area, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 200, clientY: 400 }] });

    expect(screen.getByRole('dialog', { name: 'Foto 2 de 3' })).toBeInTheDocument();
  });

  test('It loads the neighbour photos in advance', () => {
    const loaded: string[] = [];
    vi.stubGlobal(
      'Image',
      class {
        set src(value: string) {
          loaded.push(value);
        }
      },
    );

    renderViewer('b');

    expect(loaded).toEqual([
      `/photos/${EQUIPMENT}/a?size=full`,
      `/photos/${EQUIPMENT}/c?size=full`,
    ]);
  });

  test('It stops the page behind from scrolling while it is open', () => {
    const { unmount } = renderViewer('b');

    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  test('It closes with Escape and with the close button, saying which photo was shown', async () => {
    const { onClose } = renderViewer('b');

    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(onClose).toHaveBeenNthCalledWith(1, 'b');
    expect(onClose).toHaveBeenNthCalledWith(2, 'b');
  });

  test('It saves the caption of the photo shown', async () => {
    renderViewer('b');

    const caption = screen.getByLabelText('Pie de foto');
    expect(caption).toHaveAttribute('maxlength', '255');
    await userEvent.type(caption, 'Rayón en la tapa');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar pie' }));

    expect(changeCaptionAction).toHaveBeenCalledWith(EQUIPMENT, 'b', 'Rayón en la tapa');
    expect(await screen.findByText('Pie guardado.')).toBeInTheDocument();
  });

  test('It starts the caption field with the current caption', () => {
    renderViewer('a');

    expect(screen.getByLabelText('Pie de foto')).toHaveValue('Golpe en el clavijero');
  });

  test('It shows the message of a failed action', async () => {
    vi.mocked(changeCaptionAction).mockResolvedValue({ ok: false, message: 'Algo ha fallado.' });
    renderViewer('b');

    await userEvent.click(screen.getByRole('button', { name: 'Guardar pie' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo ha fallado.');
  });

  test('It moves the photo one place before or after', async () => {
    renderViewer('b');

    await userEvent.click(screen.getByRole('button', { name: 'Mover antes' }));
    expect(reorderPhotosAction).toHaveBeenLastCalledWith(EQUIPMENT, ['b', 'a', 'c']);
    expect(await screen.findByText('Orden guardado.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Mover después' }));
    expect(reorderPhotosAction).toHaveBeenLastCalledWith(EQUIPMENT, ['a', 'c', 'b']);
  });

  test('It makes the photo the cover', async () => {
    renderViewer('c');

    await userEvent.click(screen.getByRole('button', { name: 'Hacer portada' }));

    expect(reorderPhotosAction).toHaveBeenCalledWith(EQUIPMENT, ['c', 'a', 'b']);
  });

  test('It disables the moves that are not possible', () => {
    const { unmount } = renderViewer('a');
    expect(screen.getByRole('button', { name: 'Mover antes' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Hacer portada' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover después' })).toBeEnabled();
    unmount();

    renderViewer('c');
    expect(screen.getByRole('button', { name: 'Mover después' })).toBeDisabled();
  });

  test('It follows the photo when the new order arrives', () => {
    const { rerender, onClose } = renderViewer('b');

    rerender(
      <PhotoViewer equipmentId={EQUIPMENT} photos={[B, A, C]} photoId="b" onClose={onClose} />,
    );

    expect(screen.getByRole('dialog', { name: 'Foto 1 de 3' })).toBeInTheDocument();
  });

  test('It deletes the photo after confirmation and closes on the next photo', async () => {
    const { onClose } = renderViewer('b');

    await userEvent.click(screen.getByRole('button', { name: 'Borrar foto' }));
    const confirm = screen.getByRole('dialog', { name: '¿Borrar esta foto?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Borrar foto' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledWith('c'));
    expect(deletePhotoAction).toHaveBeenCalledWith(EQUIPMENT, 'b');
  });

  test('It closes on the previous photo when the last one is deleted', async () => {
    const { onClose } = renderViewer('c');

    await userEvent.click(screen.getByRole('button', { name: 'Borrar foto' }));
    const confirm = screen.getByRole('dialog', { name: '¿Borrar esta foto?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Borrar foto' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledWith('b'));
  });

  test('It closes the confirmation and shows the error when the deletion fails', async () => {
    vi.mocked(deletePhotoAction).mockResolvedValue({ ok: false, message: 'Algo ha fallado.' });
    const { onClose } = renderViewer('b');

    await userEvent.click(screen.getByRole('button', { name: 'Borrar foto' }));
    const confirm = screen.getByRole('dialog', { name: '¿Borrar esta foto?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Borrar foto' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo ha fallado.');
    expect(screen.queryByRole('dialog', { name: '¿Borrar esta foto?' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Borrar foto' })).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('It closes only the confirmation with Escape', async () => {
    const { onClose } = renderViewer('b');

    await userEvent.click(screen.getByRole('button', { name: 'Borrar foto' }));
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: '¿Borrar esta foto?' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Foto 2 de 3' })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('It does not change the photo with the arrow keys while the deletion is being confirmed', async () => {
    renderViewer('b');

    await userEvent.click(screen.getByRole('button', { name: 'Borrar foto' }));
    await userEvent.keyboard('{ArrowRight}');
    const confirm = screen.getByRole('dialog', { name: '¿Borrar esta foto?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Borrar foto' }));

    await waitFor(() => expect(deletePhotoAction).toHaveBeenCalledWith(EQUIPMENT, 'b'));
  });

  test('It closes when the photo shown is no longer in the list', async () => {
    const { rerender, onClose } = renderViewer('b');

    rerender(<PhotoViewer equipmentId={EQUIPMENT} photos={[A, C]} photoId="b" onClose={onClose} />);

    await waitFor(() => expect(onClose).toHaveBeenCalledWith('b'));
  });

  test('It shows the caption and only the browsing buttons in read-only mode', () => {
    render(
      <PhotoViewer
        equipmentId={EQUIPMENT}
        photos={PHOTOS}
        photoId="a"
        onClose={vi.fn()}
        readOnly
      />,
    );

    expect(screen.getByText('Golpe en el clavijero')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Cerrar',
      'Foto anterior',
      'Foto siguiente',
    ]);
  });
});
