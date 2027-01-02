import { texts } from '@/shared/messages/texts';
import { formatMoney } from '@/shared/money/format-money';
import { Datum } from './datum';
import { formatDate, formatKilos } from './formats';
import type { Equipment } from './types';

function LongText({ label, value }: { label: string; value: string | null }) {
  if (!value) {
    return null;
  }
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h2 className="font-mono text-[0.6875rem] tracking-widest text-ink-soft uppercase">
        {label}
      </h2>
      <p className="wrap-break-word whitespace-pre-line text-ink">{value}</p>
    </div>
  );
}

export function GeneralPanel({ equipment }: { equipment: Equipment }) {
  const strings = equipment.stringDetails;

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-x-5 sm:grid-cols-3">
        <Datum
          label={texts.equipment.type}
          value={texts.equipment.typesShort[equipment.equipmentType]}
        />
        <Datum label={texts.equipment.year} value={equipment.manufactureYear} />
        <Datum label={texts.equipment.color} value={equipment.color} />
        <Datum label={texts.equipment.strings} value={strings?.numberOfStrings ?? null} />
        <Datum
          label={texts.equipment.handedness}
          value={strings?.handedness ? texts.equipment.handednessValues[strings.handedness] : null}
        />
        <Datum label={texts.equipment.country} value={equipment.countryOfManufacture} />
      </dl>
      <LongText label={texts.equipment.notes} value={equipment.notes} />
    </div>
  );
}

export function DetailsPanel({ equipment }: { equipment: Equipment }) {
  const { physicalCondition, weightKg, usualLocation, hasCase, caseNotes } = equipment;
  const finishType = equipment.stringDetails?.finishType ?? null;
  const finishNotes = equipment.stringDetails?.finishNotes ?? null;

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-x-5 sm:grid-cols-3">
        <Datum
          label={texts.equipment.physicalCondition}
          value={physicalCondition && texts.equipment.physicalConditions[physicalCondition]}
        />
        <Datum
          label={texts.equipment.finishType}
          value={finishType ? texts.equipment.finishTypes[finishType] : finishNotes}
          note={finishType && finishNotes}
        />
        <Datum
          label={texts.equipment.weight}
          value={weightKg === null ? null : formatKilos(weightKg)}
        />
        <Datum label={texts.equipment.location} value={usualLocation} />
        <Datum
          label={texts.equipment.caseIncluded}
          value={hasCase ? texts.equipment.yes : texts.equipment.no}
        />
        <Datum label={texts.equipment.caseNotes} value={caseNotes} />
      </dl>
      <LongText label={texts.equipment.modifications} value={equipment.modifications} />
      <LongText label={texts.equipment.distinguishingMarks} value={equipment.distinguishingMarks} />
    </div>
  );
}

export function AcquisitionPanel({ equipment }: { equipment: Equipment }) {
  const { acquisitionType, acquisitionDate, acquisitionValue, acquisitionCondition } = equipment;

  return (
    <dl className="grid grid-cols-2 gap-x-5 sm:grid-cols-3">
      <Datum
        label={texts.equipment.acquisitionType}
        value={acquisitionType && texts.equipment.acquisitionTypes[acquisitionType]}
      />
      <Datum
        label={texts.equipment.acquisitionDate}
        value={acquisitionDate && formatDate(acquisitionDate)}
      />
      <Datum
        label={
          acquisitionType
            ? texts.equipment.acquisitionValues[acquisitionType]
            : texts.equipment.acquisitionValueUnknown
        }
        value={
          acquisitionValue === null
            ? null
            : formatMoney(acquisitionValue, equipment.acquisitionCurrency)
        }
      />
      <Datum
        label={texts.equipment.acquisitionCondition}
        value={acquisitionCondition && texts.equipment.acquisitionConditions[acquisitionCondition]}
      />
      <Datum
        label={texts.equipment.invoice}
        value={equipment.invoiceNumber}
        className="col-span-2"
      />
    </dl>
  );
}
