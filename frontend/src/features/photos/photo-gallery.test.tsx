import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { deletePhotoAction } from '@/features/photos/actions';
import { PhotoGallery } from '@/features/photos/photo-gallery';
import type { Photo } from '@/features/photos/types';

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
});
