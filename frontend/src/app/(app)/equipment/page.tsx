import type { Metadata } from 'next';
import { isReadOnlySession } from '@/features/auth/demo-session';
import { EquipmentList } from '@/features/equipment/equipment-list';
import { type SearchParams, parseListFilters } from '@/features/equipment/list-filters';
import { ListToolbar } from '@/features/equipment/list-toolbar';
import { loadEquipmentPage } from '@/features/equipment/queries';
import { texts } from '@/shared/messages/texts';

export const metadata: Metadata = { title: texts.home.title };

type EquipmentListPageProps = { searchParams: Promise<SearchParams> };

export default async function EquipmentListPage({ searchParams }: EquipmentListPageProps) {
  const filters = parseListFilters(await searchParams);
  const [page, readOnly] = await Promise.all([loadEquipmentPage(filters), isReadOnlySession()]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold text-ink">{texts.home.title}</h1>
        <p className="text-ink-soft">{texts.equipment.count(page.totalElements)}</p>
      </div>
      <ListToolbar filters={filters} />
      <EquipmentList page={page} filters={filters} readOnly={readOnly} />
    </div>
  );
}
