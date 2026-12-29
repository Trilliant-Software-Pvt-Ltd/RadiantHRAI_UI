import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import { DataTable } from '@/shared/components/tables/DataTable';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { PencilIcon } from '@/admin/feature/core-settings/components/PencilIcon';
import {
  useSaveSubDepartment,
  useSubDepartmentDetail,
} from '@/admin/feature/core-settings/hooks/useSubDepartment';
import { subDepartmentSchema } from '@/admin/validations/core-settings/schemas';

function SubDepartmentEditForm({ detail, save, onCancel, onSave }) {
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(subDepartmentSchema),
    defaultValues: { name: detail.name },
  });
  useEffect(() => {
    setFocus('name');
  }, [setFocus]);

  return (
    <form
      className="core-subdepartment-edit"
      onSubmit={handleSubmit((values) => onSave(values, detail))}
      noValidate
    >
      <TextInput
        {...register('name')}
        aria-label="Edit sub-department name"
        disabled={save.isPending}
        error={errors.name?.message}
      />
      {save.isError && save.error.status !== 400 && save.variables?.encryptedId === detail.id ? (
        <p className="core-inline-notice" role="alert">
          {save.error.message}
        </p>
      ) : null}
      <div className="core-subdepartment-edit__actions">
        <Button type="submit" size="small" loading={save.isPending}>
          Save
        </Button>
        <Button variant="secondary" size="small" onClick={onCancel} disabled={save.isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function SubDepartmentEditor({ departmentId, subDepartment, save, onCancel, onSave }) {
  const detail = useSubDepartmentDetail(subDepartment.id, departmentId);
  if (detail.isFetching) return <p role="status">Loading sub-department...</p>;
  if (detail.isError) {
    return (
      <div>
        <p className="core-inline-notice" role="alert">
          {detail.error.message}
        </p>
        <Button variant="secondary" size="small" onClick={() => detail.refetch()}>
          Retry sub-department
        </Button>
        <Button variant="text" size="small" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    );
  }
  return (
    <SubDepartmentEditForm detail={detail.data} save={save} onCancel={onCancel} onSave={onSave} />
  );
}

export function SubDepartmentsPanel({ department, focusAdd = false, onAddFocused }) {
  const { showToast } = useToast();
  const save = useSaveSubDepartment(department);
  const [editingId, setEditingId] = useState(null);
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
    save.mutate(
      { values },
      {
        onSuccess: (message) => {
          reset();
          showToast({ type: 'success', title: message });
        },
        onError: (saveError) => {
          if (saveError.status === 400) showToast({ type: 'error', title: saveError.message });
        },
      },
    );
  });
  const onSaveEdit = (values, detail) => {
    if (save.isPending) return;
    save.mutate(
      { values, encryptedId: detail.id, deactivated: detail.deactivated },
      {
        onSuccess: (message) => {
          setEditingId(null);
          showToast({ type: 'success', title: message });
        },
        onError: (saveError) => {
          if (saveError.status === 400) showToast({ type: 'error', title: saveError.message });
        },
      },
    );
  };
  const activeEditingId = department.subDepartments.some((item) => item.id === editingId)
    ? editingId
    : null;
  const columns = [
    {
      key: 'name',
      header: 'Sub-department',
      render: (row) =>
        activeEditingId === row.id ? (
          <SubDepartmentEditor
            departmentId={department.numericId}
            subDepartment={row}
            save={save}
            onCancel={() => {
              setEditingId(null);
              save.reset();
            }}
            onSave={onSaveEdit}
          />
        ) : (
          row.name
        ),
    },
    { key: 'people', header: 'People', accessor: 'people' },
    {
      key: 'edit',
      header: '',
      render: (row) =>
        activeEditingId === row.id ? null : (
          <Button
            variant="text"
            size="small"
            className="core-subdepartment-edit-button"
            aria-label={`Edit sub-department ${row.name}`}
            title="Edit sub-department"
            disabled={save.isPending || activeEditingId !== null}
            onClick={() => {
              save.reset();
              setEditingId(row.id);
            }}
          >
            <PencilIcon />
          </Button>
        ),
    },
  ];

  return (
    <section className="core-panel core-department-subdepartments">
      <header className="core-panel__header">
        <div>
          <h2>Sub-departments</h2>
          <p>Type a name in the last row to add one under {department.name}.</p>
        </div>
      </header>
      <DataTable
        columns={columns}
        rows={department.subDepartments}
        rowKey="id"
        caption="Sub-departments"
        emptyMessage="No sub-departments found."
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
      {save.isError && save.error.status !== 400 && !save.variables?.encryptedId ? (
        <p className="core-inline-notice" role="alert">
          {save.error.message}
        </p>
      ) : null}
    </section>
  );
}
