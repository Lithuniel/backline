import { useId, useState } from 'react';
import { texts } from '@/shared/messages/texts';
import { CheckboxField } from '@/shared/ui/checkbox-field';
import { Field } from '@/shared/ui/field';
import { FormSection } from '@/shared/ui/form-section';
import { SelectField } from '@/shared/ui/select-field';
import { TextAreaField } from '@/shared/ui/textarea-field';
import type { EquipmentFormState, EquipmentFormValues } from './actions';
import { DETAILS_FIELDS } from './schemas';
import { FINISH_TYPES, PHYSICAL_CONDITIONS } from './types';

const conditionOptions = PHYSICAL_CONDITIONS.map((value) => ({
  value,
  label: texts.equipment.physicalConditions[value],
}));
const finishOptions = FINISH_TYPES.map((value) => ({
  value,
  label: texts.equipment.finishTypes[value],
}));

type DetailsSectionProps = {
  values: EquipmentFormValues;
  errors: NonNullable<EquipmentFormState['fieldErrors']>;
};

export function DetailsSection({ values, errors }: DetailsSectionProps) {
  const locationsId = useId();
  const [hasCase, setHasCase] = useState(Boolean(values.hasCase));

  return (
    <FormSection
      title={texts.equipment.sectionDetails}
      hint={texts.equipment.sectionDetailsHint}
      defaultOpen={DETAILS_FIELDS.some((field) => values[field] || errors[field])}
    >
      <SelectField
        label={texts.equipment.physicalCondition}
        name="physicalCondition"
        options={conditionOptions}
        placeholder={texts.equipment.notSpecified}
        defaultValue={values.physicalCondition ?? ''}
        error={errors.physicalCondition}
      />
      <SelectField
        label={texts.equipment.finishType}
        name="finishType"
        options={finishOptions}
        placeholder={texts.equipment.notSpecified}
        defaultValue={values.finishType ?? ''}
        error={errors.finishType}
      />
      <Field
        label={texts.equipment.finishNotes}
        name="finishNotes"
        maxLength={255}
        defaultValue={values.finishNotes}
        error={errors.finishNotes}
      />
      <Field
        label={texts.equipment.weightKg}
        name="weightKg"
        inputMode="decimal"
        maxLength={6}
        autoComplete="off"
        hint={texts.equipment.weightHint}
        defaultValue={values.weightKg}
        error={errors.weightKg}
      />
      <Field
        label={texts.equipment.usualLocation}
        name="usualLocation"
        maxLength={100}
        autoComplete="off"
        list={locationsId}
        hint={texts.equipment.usualLocationHint}
        defaultValue={values.usualLocation}
        error={errors.usualLocation}
      />
      <datalist id={locationsId}>
        {texts.equipment.usualLocationSuggestions.map((location) => (
          <option key={location} value={location} />
        ))}
      </datalist>
      <CheckboxField
        label={texts.equipment.hasCase}
        name="hasCase"
        checked={hasCase}
        onChange={(event) => setHasCase(event.target.checked)}
      />
      {hasCase && (
        <Field
          label={texts.equipment.caseNotes}
          name="caseNotes"
          maxLength={255}
          defaultValue={values.caseNotes}
          error={errors.caseNotes}
        />
      )}
      <TextAreaField
        label={texts.equipment.modifications}
        name="modifications"
        hint={texts.equipment.modificationsHint}
        defaultValue={values.modifications}
        error={errors.modifications}
      />
      <TextAreaField
        label={texts.equipment.distinguishingMarks}
        name="distinguishingMarks"
        hint={texts.equipment.distinguishingMarksHint}
        defaultValue={values.distinguishingMarks}
        error={errors.distinguishingMarks}
      />
    </FormSection>
  );
}
