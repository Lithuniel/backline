import Link from 'next/link';
import { texts } from '@/shared/messages/texts';
import { EQUIPMENT_LIST_PATH } from '@/shared/navigation/paths';
import { EmptyState } from '@/shared/ui/empty-state';
import { EquipmentCard } from './equipment-card';
import { hasFilters, type ListFilters, listHref } from './list-filters';
import type { EquipmentSummary, Page } from './types';

const linkButton =
  'inline-flex min-h-touch items-center justify-center rounded-control px-5 font-semibold';

type EquipmentListProps = {
  page: Page<EquipmentSummary>;
  filters: ListFilters;
  readOnly?: boolean;
};

export function EquipmentList({ page, filters, readOnly = false }: EquipmentListProps) {
  if (page.totalElements === 0) {
    return hasFilters(filters) ? (
      <EmptyState
        title={texts.equipment.noResultsTitle}
        description={texts.equipment.noResultsBody}
        action={
          <Link
            href={EQUIPMENT_LIST_PATH}
            className={`${linkButton} border border-line bg-surface text-ink`}
          >
            {texts.equipment.clearFilters}
          </Link>
        }
      />
    ) : (
      <EmptyState
        title={texts.home.emptyTitle}
        description={texts.home.emptyBody}
        action={
          !readOnly && (
            <Link href="/equipment/new" className={`${linkButton} bg-primary text-on-primary`}>
              {texts.equipment.addFirst}
            </Link>
          )
        }
      />
    );
  }

  if (page.content.length === 0) {
    return (
      <EmptyState
        title={texts.equipment.pageGoneTitle}
        description={texts.equipment.pageGoneBody}
        action={
          <Link
            href={listHref(filters, 1)}
            className={`${linkButton} border border-line bg-surface text-ink`}
          >
            {texts.equipment.firstPage}
          </Link>
        }
      />
    );
  }

  const currentPage = page.page + 1;
  return (
    <div className="flex flex-col gap-6">
      <ul
        aria-label={texts.equipment.listLabel}
        className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3"
      >
        {page.content.map((equipment) => (
          <EquipmentCard key={equipment.id} equipment={equipment} />
        ))}
      </ul>
      {page.totalPages > 1 && (
        <nav
          aria-label={texts.equipment.paginationLabel}
          className="flex items-center justify-between gap-3"
        >
          {currentPage > 1 ? (
            <Link
              href={listHref(filters, currentPage - 1)}
              className={`${linkButton} border border-line`}
            >
              {texts.equipment.previousPage}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-ink-soft">
            {texts.equipment.pageOf(currentPage, page.totalPages)}
          </span>
          {currentPage < page.totalPages ? (
            <Link
              href={listHref(filters, currentPage + 1)}
              className={`${linkButton} border border-line`}
            >
              {texts.equipment.nextPage}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
