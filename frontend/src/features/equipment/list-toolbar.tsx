import { texts } from '@/shared/messages/texts';
import { EQUIPMENT_LIST_PATH } from '@/shared/navigation/paths';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { SelectField } from '@/shared/ui/select-field';
import type { ListFilters } from './list-filters';
import { EQUIPMENT_TYPES, OWNERSHIP_STATUSES } from './types';

const typeOptions = EQUIPMENT_TYPES.map((type) => ({
  value: type,
  label: texts.equipment.types[type],
}));
const statusOptions = OWNERSHIP_STATUSES.map((status) => ({
  value: status,
  label: texts.equipment.statuses[status],
}));

export function ListToolbar({ filters }: { filters: ListFilters }) {
  return (
    <form
      role="search"
      aria-label={texts.equipment.filtersLabel}
      action={EQUIPMENT_LIST_PATH}
      className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]"
    >
      <div className="col-span-2 sm:col-span-1">
        <Field
          label={texts.equipment.search}
          name="q"
          type="search"
          maxLength={100}
          placeholder={texts.equipment.searchPlaceholder}
          defaultValue={filters.q}
        />
      </div>
      <SelectField
        label={texts.equipment.type}
        name="type"
        options={typeOptions}
        placeholder={texts.equipment.allTypes}
        defaultValue={filters.type ?? ''}
      />
      <SelectField
        label={texts.equipment.status}
        name="status"
        options={statusOptions}
        placeholder={texts.equipment.allStatuses}
        defaultValue={filters.status ?? ''}
      />
      <Button type="submit" variant="secondary" className="col-span-2 sm:col-span-1">
        {texts.equipment.applyFilters}
      </Button>
    </form>
  );
}
