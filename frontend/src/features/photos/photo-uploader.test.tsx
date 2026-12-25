import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { PhotoUploader } from '@/features/photos/photo-uploader';
import { prepareImage, UnreadableImageError } from '@/features/photos/resize-image';
import { uploadPhoto } from '@/features/photos/upload-photo';

vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));
vi.mock('@/features/photos/upload-photo', () => ({ uploadPhoto: vi.fn() }));
vi.mock('@/features/photos/resize-image', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/photos/resize-image')>()),
  prepareImage: vi.fn(),
}));

const EQUIPMENT = '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const refresh = vi.fn();
const replace = vi.fn();

function photo(name: string): File {
  return new File(['jpeg'], name, { type: 'image/jpeg' });
}

beforeEach(() => {
  refresh.mockReset();
  replace.mockReset();
  vi.mocked(useRouter).mockReturnValue({ refresh, replace } as never);
  vi.mocked(prepareImage)
    .mockReset()
    .mockImplementation(async (file) => file);
  vi.mocked(uploadPhoto)
    .mockReset()
    .mockResolvedValue({ ok: true, photo: {} as never });
});

describe('PhotoUploader', () => {
  test('It offers to choose photos and to take one with the camera', () => {
    render(<PhotoUploader equipmentId={EQUIPMENT} photoCount={0} />);

    const choose = screen.getByLabelText('Añadir fotos');
    const camera = screen.getByLabelText('Hacer una foto');
    expect(choose).toHaveAttribute('accept', 'image/*');
    expect(choose).toHaveAttribute('multiple');
    expect(camera).toHaveAttribute('capture', 'environment');
    expect(camera).not.toHaveAttribute('multiple');
    expect(screen.getByText('0 de 15')).toBeInTheDocument();
  });

  test('It uploads the chosen photos one after another and refreshes the page', async () => {
    const order: string[] = [];
    vi.mocked(uploadPhoto).mockImplementation(async (_id, file) => {
      order.push(file.name);
      return { ok: true, photo: {} as never };
    });
    render(<PhotoUploader equipmentId={EQUIPMENT} photoCount={0} />);

    await userEvent.upload(screen.getByLabelText('Añadir fotos'), [photo('a.jpg'), photo('b.jpg')]);

    await waitFor(() => expect(screen.getAllByText('Subida')).toHaveLength(2));
    expect(order).toEqual(['a.jpg', 'b.jpg']);
    expect(uploadPhoto).toHaveBeenCalledWith(EQUIPMENT, expect.any(File), expect.any(Object));
    expect(refresh).toHaveBeenCalled();
  });

  test('It shows the progress of the photo being uploaded', async () => {
    let finish: (value: { ok: true; photo: never }) => void = () => {};
    vi.mocked(uploadPhoto).mockImplementation((_id, _file, options) => {
      options?.onProgress?.(42);
      return new Promise((resolve) => {
        finish = resolve;
      });
    });
    render(<PhotoUploader equipmentId={EQUIPMENT} photoCount={0} />);

    await userEvent.upload(screen.getByLabelText('Añadir fotos'), photo('a.jpg'));

    expect(await screen.findByText('Subiendo… 42 %')).toBeInTheDocument();
    finish({ ok: true, photo: {} as never });
    expect(await screen.findByText('Subida')).toBeInTheDocument();
  });

  test('It only takes the photos that still fit and says so', async () => {
    render(<PhotoUploader equipmentId={EQUIPMENT} photoCount={13} />);

    await userEvent.upload(screen.getByLabelText('Añadir fotos'), [
      photo('a.jpg'),
      photo('b.jpg'),
      photo('c.jpg'),
    ]);

    expect(await screen.findByText('Solo caben 2 fotos más.')).toBeInTheDocument();
    await waitFor(() => expect(uploadPhoto).toHaveBeenCalledTimes(2));
  });

  test('It shows the error of one photo and goes on with the next', async () => {
    vi.mocked(uploadPhoto)
      .mockResolvedValueOnce({ ok: false, code: 'UNSUPPORTED_IMAGE' })
      .mockResolvedValueOnce({ ok: true, photo: {} as never });
    render(<PhotoUploader equipmentId={EQUIPMENT} photoCount={0} />);

    await userEvent.upload(screen.getByLabelText('Añadir fotos'), [photo('a.jpg'), photo('b.jpg')]);

    expect(
      await screen.findByText('Formato no admitido. Sube una foto JPEG o PNG.'),
    ).toBeInTheDocument();
    expect(await screen.findByText('Subida')).toBeInTheDocument();
  });

  test('It explains when the browser cannot read a photo', async () => {
    vi.mocked(prepareImage).mockRejectedValue(new UnreadableImageError());
    render(<PhotoUploader equipmentId={EQUIPMENT} photoCount={0} />);

    await userEvent.upload(screen.getByLabelText('Añadir fotos'), photo('a.heic'));

    expect(
      await screen.findByText('No se ha podido leer esta foto. Prueba con otra o hazla en JPEG.'),
    ).toBeInTheDocument();
    expect(uploadPhoto).not.toHaveBeenCalled();
  });

  test('It tells the user while the server is busy', async () => {
    vi.mocked(uploadPhoto).mockImplementation(async (_id, _file, options) => {
      options?.onRetry?.();
      return new Promise(() => {});
    });
    render(<PhotoUploader equipmentId={EQUIPMENT} photoCount={0} />);

    await userEvent.upload(screen.getByLabelText('Añadir fotos'), photo('a.jpg'));

    expect(await screen.findByText('Servidor ocupado, reintentando…')).toBeInTheDocument();
  });

  test('It goes to the session expiry page when the session is gone', async () => {
    vi.mocked(uploadPhoto).mockResolvedValue({ ok: false, code: 'UNAUTHENTICATED' });
    render(<PhotoUploader equipmentId={EQUIPMENT} photoCount={0} />);

    await userEvent.upload(screen.getByLabelText('Añadir fotos'), [photo('a.jpg'), photo('b.jpg')]);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/session-expired'));
    expect(uploadPhoto).toHaveBeenCalledTimes(1);
  });

  test('It disables both buttons when the equipment has 15 photos', () => {
    render(<PhotoUploader equipmentId={EQUIPMENT} photoCount={15} />);

    expect(screen.getByLabelText('Añadir fotos')).toBeDisabled();
    expect(screen.getByLabelText('Hacer una foto')).toBeDisabled();
    expect(screen.getByText('Has llegado al máximo de fotos de este equipo.')).toBeInTheDocument();
  });
});
