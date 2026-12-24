import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';

export function StructureChildForm({ label, register, errors, parentLabel, headId }) {
  return (
    <div className="core-structure-card__form">
      <div className="core-entity-form-grid">
        <TextInput
          {...register('name')}
          label={`${label} name`}
          required
          error={errors.name?.message}
        />
        <TextInput
          {...register('code')}
          label={`${label} code`}
          hint="Optional."
          error={errors.code?.message}
        />
        <TextInput
          label={label === 'Cell' ? 'Sub-entity' : 'Entity'}
          value={parentLabel}
          disabled
        />
        <TextInput
          label="Head employee ID"
          value={headId ?? ''}
          disabled
          hint="Existing head assignments are retained. Employee lookup is not connected."
        />
      </div>
      <ToggleSwitch {...register('active')} label="Active" />
      <p className="core-field-hint">An unspecified status is retained unless you change Active.</p>
    </div>
  );
}
