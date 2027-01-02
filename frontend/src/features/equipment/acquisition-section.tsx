import { texts } from '@/shared/messages/texts';
import { currencyOptions, DEFAULT_CURRENCY } from '@/shared/money/currencies';
import { Field } from '@/shared/ui/field';
import { FormSection } from '@/shared/ui/form-section';
import { SelectField } from '@/shared/ui/select-field';
import type { EquipmentFormState, EquipmentFormValues } from './actions';
import { ACQUISITION_FIELDS } from './schemas';
import { ACQUISITION_CONDITIONS, ACQUISITION_TYPES } from './types';

const typeOptions = ACQUISITION_TYPES.map((value) => ({
  value,
  label: texts.equipment.acquisitionTypes[value],
}));
const conditionOptions = ACQUISITION_CONDITIONS.map((value) => ({
  value,
  label: texts.equipment.acquisitionConditions[value],
}));

type AcquisitionSectionProps = {
  values: EquipmentFormValues;
  errors: NonNullable<EquipmentFormState['fieldErrors']>;
};

export function AcquisitionSection({ values, errors }: AcquisitionSectionProps) {
  return (
    <FormSection
      title={texts.equipment.sectionAcquisition}
      hint={texts.equipment.sectionAcquisitionHint}
      defaultOpen={
        Boolean(errors.acquisitionCurrency) ||
        ACQUISITION_FIELDS.some((field) => values[field] || errors[field])
      }
    >
      <SelectField
        label={texts.equipment.acquisitionType}
        name="acquisitionType"
        options={typeOptions}
        placeholder={texts.equipment.notSpecified}
        defaultValue={values.acquisitionType ?? ''}
        error={errors.acquisitionType}
      />
      <Field
        label={texts.equipment.acquisitionDate}
        name="acquisitionDate"
        type="date"
        min="1800-01-01"
        defaultValue={values.acquisitionDate}
        error={errors.acquisitionDate}
      />
      <Field
        label={texts.equipment.acquisitionValue}
        name="acquisitionValue"
        inputMode="decimal"
        maxLength={16}
        autoComplete="off"
        hint={texts.equipment.acquisitionValueHint}
        defaultValue={values.acquisitionValue}
        error={errors.acquisitionValue}
      />
      <SelectField
        label={texts.equipment.acquisitionCurrency}
        name="acquisitionCurrency"
        options={currencyOptions}
        defaultValue={values.acquisitionCurrency || DEFAULT_CURRENCY}
        error={errors.acquisitionCurrency}
      />
      <SelectField
        label={texts.equipment.acquisitionCondition}
        name="acquisitionCondition"
        options={conditionOptions}
        placeholder={texts.equipment.notSpecified}
        defaultValue={values.acquisitionCondition ?? ''}
        error={errors.acquisitionCondition}
      />
      <Field
        label={texts.equipment.invoiceNumber}
        name="invoiceNumber"
        maxLength={60}
        autoComplete="off"
        className="font-mono"
        defaultValue={values.invoiceNumber}
        error={errors.invoiceNumber}
      />
    </FormSection>
  );
}
