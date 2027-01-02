'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { texts } from '@/shared/messages/texts';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { SelectField } from '@/shared/ui/select-field';
import { TextAreaField } from '@/shared/ui/textarea-field';
import { AcquisitionSection } from './acquisition-section';
import type { EquipmentFormState, EquipmentFormValues } from './actions';
import { BrandField } from './brand-field';
import { DetailsSection } from './details-section';
import { EQUIPMENT_TYPES, HANDEDNESS_VALUES } from './types';

const typeOptions = EQUIPMENT_TYPES.map((type) => ({
  value: type,
  label: texts.equipment.types[type],
}));
const handednessOptions = HANDEDNESS_VALUES.map((value) => ({
  value,
  label: texts.equipment.handednessValues[value],
}));

type EquipmentFormProps = {
  action: (state: EquipmentFormState, formData: FormData) => Promise<EquipmentFormState>;
  initialValues?: EquipmentFormValues;
  version?: number;
  cancelHref: string;
};

type SubmittedState = EquipmentFormState & { submissions: number };

const initialState: SubmittedState = { submissions: 0 };

export function EquipmentForm({
  action,
  initialValues = {},
  version,
  cancelHref,
}: EquipmentFormProps) {
  const [state, formAction, isPending] = useActionState(
    async (previous: SubmittedState, formData: FormData): Promise<SubmittedState> => ({
      ...(await action(previous, formData)),
      submissions: previous.submissions + 1,
    }),
    initialState,
  );
  const values = state.values ?? initialValues;
  const errors = state.fieldErrors ?? {};
  const currentVersion = state.version ?? version;

  return (
    <form key={state.submissions} action={formAction} noValidate className="flex flex-col gap-6">
      {state.message && <Alert tone="error">{state.message}</Alert>}
      {currentVersion !== undefined && (
        <input type="hidden" name="version" value={currentVersion} />
      )}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-lg font-bold text-ink">
          {texts.equipment.sectionIdentification}
        </legend>
        <SelectField
          label={texts.equipment.type}
          name="equipmentType"
          required
          options={typeOptions}
          placeholder={texts.equipment.chooseType}
          defaultValue={values.equipmentType ?? ''}
          error={errors.equipmentType}
        />
        <BrandField defaultValue={values.brand} error={errors.brand} />
        <Field
          label={texts.equipment.model}
          name="model"
          required
          maxLength={100}
          defaultValue={values.model}
          error={errors.model}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-lg font-bold text-ink">
          {texts.equipment.sectionCharacteristics}
        </legend>
        <Field
          label={texts.equipment.serialNumber}
          name="serialNumber"
          maxLength={100}
          autoComplete="off"
          className="font-mono"
          defaultValue={values.serialNumber}
          error={errors.serialNumber}
        />
        <div className="grid grid-cols-2 gap-4">
          <Field
            label={texts.equipment.manufactureYear}
            name="manufactureYear"
            inputMode="numeric"
            maxLength={4}
            defaultValue={values.manufactureYear}
            error={errors.manufactureYear}
          />
          <Field
            label={texts.equipment.numberOfStrings}
            name="numberOfStrings"
            inputMode="numeric"
            maxLength={2}
            defaultValue={values.numberOfStrings}
            error={errors.numberOfStrings}
          />
        </div>
        <Field
          label={texts.equipment.countryOfManufacture}
          name="countryOfManufacture"
          maxLength={60}
          defaultValue={values.countryOfManufacture}
          error={errors.countryOfManufacture}
        />
        <Field
          label={texts.equipment.color}
          name="color"
          maxLength={60}
          defaultValue={values.color}
          error={errors.color}
        />
        <SelectField
          label={texts.equipment.handedness}
          name="handedness"
          options={handednessOptions}
          placeholder={texts.equipment.notSpecified}
          defaultValue={values.handedness ?? ''}
          error={errors.handedness}
        />
        <TextAreaField
          label={texts.equipment.notes}
          name="notes"
          defaultValue={values.notes}
          error={errors.notes}
        />
      </fieldset>

      <DetailsSection values={values} errors={errors} />
      <AcquisitionSection values={values} errors={errors} />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={cancelHref}
          className="inline-flex min-h-touch items-center justify-center rounded-control border border-line bg-surface px-5 font-semibold text-ink"
        >
          {texts.equipment.cancel}
        </Link>
        <Button type="submit" pending={isPending} pendingLabel={texts.equipment.saving}>
          {texts.equipment.save}
        </Button>
      </div>
    </form>
  );
}
