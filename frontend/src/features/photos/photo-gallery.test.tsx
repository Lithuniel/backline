import type { DragEndEvent } from '@dnd-kit/core';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { deletePhotoAction, reorderPhotosAction } from '@/features/photos/actions';
import { PhotoGallery } from '@/features/photos/photo-gallery';
import type { Photo } from '@/features/photos/types';

let dragEnd: ((event: DragEndEvent) => void) | undefined;

vi.mock('@dnd-kit/core', async (importOriginal) => {
  const original = await importOriginal<typeof import('@dnd-kit/core')>();
  return {
    ...original,
    DndContext: (props: Parameters<typeof original.DndContext>[0]) => {
      dragEnd = props.onDragEnd;
      return <original.DndContext {...props} />;
    },
  };
});

vi.mock('@/features/photos/actions', () => ({
  changeCaptionAction: vi.fn(),
  deletePhotoAction: vi.fn(),
  reorderPhotosAction: vi.fn(),
}));

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

function photo(id: string, sortOrder: number): Photo {
  return {
    id,
    originalFilename: `${id}.jpg`,
    contentType: 'image/jpeg',
    sizeBytes: 1000,
    caption: null,
    sortOrder,
    createdAt: '2026-12-24T10:00:00Z',
  };
}

const PHOTOS = [photo('a', 0), photo('b', 1)];
const THREE = [photo('a', 0), photo('b', 1), photo('c', 2)];

function drop(active: string, over: string | null) {
  act(() => {
    dragEnd?.({ active: { id: active }, over: over ? { id: over } : null } as DragEndEvent);
  });
}

function shownOrder(): string[] {
  return screen
    .getAllByRole('listitem')
    .map(
      (item) => item.querySelector('img')?.getAttribute('src')?.split('/')[3]?.split('?')[0] ?? '',
    );
}

beforeEach(() => {
  vi.mocked(reorderPhotosAction).mockReset().mockResolvedValue({ ok: true });
});

describe('PhotoGallery', () => {
  test('It says so when the equipment has no photos', () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={[]} />);

    expect(screen.getByText('Este equipo aún no tiene fotos.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  test('It shows a thumbnail button for each photo, in order', () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={PHOTOS} />);

    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0] as HTMLElement).getByRole('button')).toHaveAccessibleName(
      'Abrir foto 1',
    );
    expect(items[0]?.querySelector('img')).toHaveAttribute(
      'src',
      `/photos/${EQUIPMENT}/a?size=thumb`,
    );
    expect(items[1]?.querySelector('img')).toHaveAttribute(
      'src',
      `/photos/${EQUIPMENT}/b?size=thumb`,
    );
  });

  test('It marks the first photo as the cover', () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={PHOTOS} />);

    const [first, second] = screen.getAllByRole('listitem');
    expect(within(first as HTMLElement).getByText('Portada')).toBeInTheDocument();
    expect(within(second as HTMLElement).queryByText('Portada')).not.toBeInTheDocument();
  });

  test('It opens the viewer on the chosen photo and gives the focus back on close', async () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={PHOTOS} />);
    const second = screen.getByRole('button', { name: 'Abrir foto 2' });

    await userEvent.click(second);
    expect(screen.getByRole('dialog', { name: 'Foto 2 de 2' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(second).toHaveFocus();
  });

  test('It gives the focus to the photo that was shown last', async () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={PHOTOS} />);

    await userEvent.click(screen.getByRole('button', { name: 'Abrir foto 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }));
    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: 'Abrir foto 2' })).toHaveFocus();
  });

  test('It gives the focus to the next photo after a deletion', async () => {
    vi.mocked(deletePhotoAction).mockResolvedValue({ ok: true });
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={PHOTOS} />);

    await userEvent.click(screen.getByRole('button', { name: 'Abrir foto 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Borrar foto' }));
    const confirm = screen.getByRole('dialog', { name: '¿Borrar esta foto?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Borrar foto' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Abrir foto 2' })).toHaveFocus();
  });

  test('It explains how to reorder by dragging', () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={PHOTOS} />);

    expect(
      screen.getByText('Mantén pulsada una foto y arrástrala para cambiar el orden.'),
    ).toBeInTheDocument();
  });

  test('It does not explain how to reorder a single photo', () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={[photo('a', 0)]} />);

    expect(screen.queryByText(/arrástrala/)).not.toBeInTheDocument();
  });

  test('It saves the new order when a photo is dropped on another one', async () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={THREE} />);

    drop('c', 'a');

    expect(shownOrder()).toEqual(['c', 'a', 'b']);
    await waitFor(() =>
      expect(reorderPhotosAction).toHaveBeenCalledWith(EQUIPMENT, ['c', 'a', 'b']),
    );
    expect(
      within(screen.getAllByRole('listitem')[0] as HTMLElement).getByText('Portada'),
    ).toBeInTheDocument();
  });

  test('It does nothing when a photo is dropped on itself or outside', () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={THREE} />);

    drop('b', 'b');
    drop('b', null);

    expect(shownOrder()).toEqual(['a', 'b', 'c']);
    expect(reorderPhotosAction).not.toHaveBeenCalled();
  });

  test('It puts the photos back and shows the error when the order cannot be saved', async () => {
    vi.mocked(reorderPhotosAction).mockResolvedValue({
      ok: false,
      message: 'Las fotos han cambiado en otra sesión. Recarga la página.',
    });
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={THREE} />);

    drop('c', 'a');

    expect(await screen.findByRole('alert')).toHaveTextContent('Las fotos han cambiado');
    expect(shownOrder()).toEqual(['a', 'b', 'c']);
  });

  test('It shows the order that arrives from the server', () => {
    const { rerender } = render(<PhotoGallery equipmentId={EQUIPMENT} photos={THREE} />);

    drop('c', 'a');
    rerender(
      <PhotoGallery
        equipmentId={EQUIPMENT}
        photos={[photo('b', 0), photo('a', 1), photo('c', 2)]}
      />,
    );

    expect(shownOrder()).toEqual(['b', 'a', 'c']);
  });

  test('It opens photos but offers no changes in read-only mode', async () => {
    render(<PhotoGallery equipmentId={EQUIPMENT} photos={PHOTOS} readOnly />);

    expect(screen.queryByText(/arrástrala/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir foto 1' }));

    const dialog = screen.getByRole('dialog', { name: 'Foto 1 de 2' });
    expect(within(dialog).queryByRole('button', { name: 'Borrar foto' })).not.toBeInTheDocument();
  });
});
