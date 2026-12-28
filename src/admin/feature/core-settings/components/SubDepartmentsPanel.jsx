import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import { DataTable } from '@/shared/components/tables/DataTable';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { useCreateSubDepartment } from '@/admin/feature/core-settings/hooks/useCreateSubDepartment';
import { subDepartmentSchema } from '@/admin/validations/core-settings/schemas';

const columns = [
  { key: 'name', header: 'Sub-department', accessor: 'name' },
  { key: 'people', header: 'People', accessor: 'people' },
];

export function SubDepartmentsPanel({ department, focusAdd = false, onAddFocused }) {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const save = useCreateSubDepartment(department);
  const addInputRef = useRef(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(subDepartmentSchema),
    defaultValues: { name: '' },
  });
  const addInputRegistration = register('name');
  useEffect(() => {
    if (!focusAdd) return;
    addInputRef.current?.focus();
    onAddFocused?.();
  }, [focusAdd, onAddFocused]);
  const onSubmit = handleSubmit((values) => {
    if (save.isPending) return;
    save.mutate(values, {
      onSuccess: () => {
        setRows((current) => [...current, { name: values.name, people: 0 }]);
        reset();
        showToast({ type: 'success', title: 'Sub-department created' });
      },
    });
  });

  return (
    <section className="core-panel core-department-subdepartments">
      <header className="core-panel__header">
        <div>
          <h2>Sub-departments</h2>
          <p>Type a name in the last row to add one under {department.name}.</p>
        </div>
      </header>
      <p className="core-inline-notice">
        Only sub-departments added in this view are shown. Existing records and editing will be
        available when the list API is connected.
      </p>
      <DataTable
        columns={columns}
        rows={rows}
        caption="Sub-departments added in this view"
        emptyMessage="No sub-departments added in this view."
      />
      <form className="core-subdepartment-add" onSubmit={onSubmit} noValidate>
        <TextInput
          {...addInputRegistration}
          ref={(element) => {
            addInputRegistration.ref(element);
            addInputRef.current = element;
          }}
          aria-label="New sub-department name"
          placeholder="New sub-department name"
          disabled={save.isPending}
          error={errors.name?.message}
        />
        <span aria-label="People count">0</span>
        <Button type="submit" size="small" loading={save.isPending}>
          Add
        </Button>
      </form>
      {save.isError ? (
        <p className="core-inline-notice" role="alert">
          {save.error.message}
        </p>
      ) : null}
    </section>
  );
}
