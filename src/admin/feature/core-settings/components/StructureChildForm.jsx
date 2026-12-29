import { Controller } from 'react-hook-form';
import { useDropdown } from '@/admin/feature/common/hooks/useDropdown';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Select } from '@/shared/components/forms/Select';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';

export function StructureChildForm({ label, register, control, errors, parentLabel }) {
  const employees = useDropdown('AllEmployee');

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
        <Controller
          name="headId"
          control={control}
          render={({ field }) => (
            <Select
              {...field}
              label="Head employee ID"
              placeholder="No head assigned"
              options={employees.data ?? []}
              selectedOption={
                field.value
                  ? { value: field.value, label: `Employee ID: ${field.value}` }
                  : undefined
              }
              disabled={employees.isLoading || employees.isError}
              hint={employees.isLoading ? 'Loading employees...' : 'Optional.'}
              error={errors.headId?.message}
            />
          )}
        />
      </div>
      {employees.isError ? (
        <div className="core-inline-notice" role="alert">
          <p>{employees.error.message}</p>
          <Button type="button" variant="secondary" onClick={() => employees.refetch()}>
            Retry employees
          </Button>
        </div>
      ) : null}
      <ToggleSwitch {...register('active')} label="Active" />
      <p className="core-field-hint">An unspecified status is retained unless you change Active.</p>
    </div>
  );
}
