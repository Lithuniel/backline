import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { EquipmentList } from '@/features/equipment/equipment-list';
import type { EquipmentSummary, Page } from '@/features/equipment/types';

function summary(overrides: Partial<EquipmentSummary> = {}): EquipmentSummary {
  return {
    id: '0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e',
    equipmentType: 'ELECTRIC_GUITAR',
    brand: 'Gibson Custom Shop',
    model: 'R9 1959 Les Paul Reissue',
    manufactureYear: 2008,
    ownershipStatus: 'OWNED',
    createdAt: '2026-12-01T10:00:00Z',
    coverPhotoId: null,
    ...overrides,
  };
}

function pageOf(content: EquipmentSummary[], page = 0, totalPages = 1): Page<EquipmentSummary> {
  return { content, page, size: 20, totalElements: content.length, totalPages };
}

describe('EquipmentList', () => {
  test('It shows each card with brand, model, type and year, linked to its detail', () => {
    render(<EquipmentList page={pageOf([summary()])} filters={{ page: 1 }} />);

    const list = screen.getByRole('list', { name: 'Instrumentos' });
    const card = within(list).getByRole('link');
    expect(card).toHaveAttribute('href', '/equipment/0192f5a4-7c1e-7a3b-9d2e-5f6a7b8c9d0e');
    expect(card).toHaveTextContent('Gibson Custom Shop');
    expect(card).toHaveTextContent('R9 1959 Les Paul Reissue');
    expect(card).toHaveTextContent('Eléctrica · 2008');
  });

  test('It shows the cover thumbnail of the equipment that has one', () => {
    const photoId = '9a8b7c6d-5e4f-4a3b-9c1d-0e9f8a7b6c5d';
    render(
      <EquipmentList
        page={pageOf([
          summary({ id: 'a', coverPhotoId: photoId }),
          summary({ id: 'b', coverPhotoId: null }),
        ])}
        filters={{ page: 1 }}
      />,
    );

    const [withCover, withoutCover] = screen.getAllByRole('link');
    expect(withCover?.querySelector('img')).toHaveAttribute(
      'src',
      `/photos/a/${photoId}?size=thumb`,
    );
    expect(withCover).not.toHaveTextContent('Sin fotos');
    expect(withoutCover?.querySelector('img')).toBeNull();
    expect(withoutCover).toHaveTextContent('Sin fotos');
  });

  test('It marks only the equipment that is not owned', () => {
    render(
      <EquipmentList
        page={pageOf([
          summary({ id: 'a', model: 'Owned' }),
          summary({ id: 'b', model: 'Gone', ownershipStatus: 'STOLEN' }),
        ])}
        filters={{ page: 1 }}
      />,
    );

    expect(screen.getAllByRole('link')[0]).not.toHaveTextContent('En posesión');
    expect(screen.getAllByRole('link')[1]).toHaveTextContent('Robado');
  });

  test('It invites to add the first equipment when there is none', () => {
    render(<EquipmentList page={pageOf([])} filters={{ page: 1 }} />);

    expect(screen.getByRole('link', { name: 'Añadir el primero' })).toHaveAttribute(
      'href',
      '/equipment/new',
    );
  });

  test('It offers to clear the filters when nothing matches', () => {
    render(<EquipmentList page={pageOf([])} filters={{ q: 'zzz', page: 1 }} />);

    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quitar filtros' })).toHaveAttribute(
      'href',
      '/equipment',
    );
  });

  test('It paginates keeping the filters', () => {
    render(
      <EquipmentList
        page={{ ...pageOf([summary()], 1, 3), totalElements: 41 }}
        filters={{ type: 'BASS_GUITAR', page: 2 }}
      />,
    );

    const pagination = screen.getByRole('navigation', { name: 'Páginas' });
    expect(within(pagination).getByText('Página 2 de 3')).toBeInTheDocument();
    expect(within(pagination).getByRole('link', { name: 'Anterior' })).toHaveAttribute(
      'href',
      '/equipment?type=BASS_GUITAR',
    );
    expect(within(pagination).getByRole('link', { name: 'Siguiente' })).toHaveAttribute(
      'href',
      '/equipment?type=BASS_GUITAR&page=3',
    );
  });

  test('It hides the pagination with a single page', () => {
    render(<EquipmentList page={pageOf([summary()])} filters={{ page: 1 }} />);

    expect(screen.queryByRole('navigation', { name: 'Páginas' })).not.toBeInTheDocument();
  });

  test('It offers the first page when the page is past the end', () => {
    render(
      <EquipmentList
        page={{ ...pageOf([], 4, 2), totalElements: 25 }}
        filters={{ type: 'BASS_GUITAR', page: 5 }}
      />,
    );

    expect(screen.getByText('Esta página no existe')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a la primera página' })).toHaveAttribute(
      'href',
      '/equipment?type=BASS_GUITAR',
    );
  });

  test('It does not offer to add equipment in read-only mode', () => {
    render(<EquipmentList page={pageOf([])} filters={{ page: 1 }} readOnly />);

    expect(screen.getByText('Todavía no hay nada aquí')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
