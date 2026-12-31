import { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Icon } from '@iconify/react';
import plus from '@iconify-icons/lucide/plus';
import trash2 from '@iconify-icons/lucide/trash-2';
import { Select } from '@/shared/components/forms/Select';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import { StickySidebar } from '@/shared/components/ui/StickySidebar';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { SubDepartmentsPanel } from '@/admin/feature/core-settings/components/SubDepartmentsPanel';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { PencilIcon } from '@/admin/feature/core-settings/components/PencilIcon';
import {
  useDepartmentList,
  useDepartmentDetail,
  useDepartmentEntities,
  useSaveDepartment,
  useDeleteDepartment,
  storeSelectedDepartment,
  clearStoredDepartment,
} from '@/admin/feature/core-settings/hooks/useDepartmentList';
import { departmentSaveSchema } from '@/admin/validations/core-settings/schemas';

const emptyDepartments = [];

function DepartmentEditor({ department, isNew, notice, onCancel, entities, saving, onSave }) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(departmentSaveSchema),
    defaultValues: {
      name: department.name,
      code: department.code,
      headId: department.headId == null ? '' : String(department.headId),
      entityId: isNew ? '0' : department.entityId == null ? '' : String(department.entityId),
      costCenter: department.costCenter ?? '',
    },
  });
  useEffect(() => {
    if (isNew || isDirty) return;
    reset({
      name: department.name,
      code: department.code,
      headId: department.headId == null ? '' : String(department.headId),
      entityId: department.entityId == null ? '' : String(department.entityId),
      costCenter: department.costCenter ?? '',
    });
  }, [
    isNew,
    isDirty,
    reset,
    department.name,
    department.code,
    department.headId,
    department.entityId,
    department.costCenter,
  ]);
  const onSubmit = handleSubmit((values) => {
    if (saving) return;
    onSave(
      {
        encryptedId: isNew ? null : department.id,
        deactivated: isNew ? false : department.deactivated,
        values,
      },
      () =>
        reset({
          ...values,
          headId: values.headId == null ? '' : String(values.headId),
        }),
    );
  });

  return (
    <form className="core-panel core-catalog-editor" onSubmit={onSubmit} noValidate>
      <header className="core-panel__header">
        <div>
          <h2>{isNew ? 'New department' : department.name}</h2>
          <p>Department details</p>
        </div>
        {!isNew ? (
          <StatusChip variant={department.deactivated === false ? 'success' : 'neutral'}>
            {department.deactivated == null
              ? 'Status unknown'
              : department.deactivated
                ? 'Deactivated'
                : 'Active'}
          </StatusChip>
        ) : null}
      </header>
      <fieldset
        className="core-form-grid"
        disabled={saving}
        style={{ border: 0, paddingInline: 0, paddingBottom: 0, margin: 0, minWidth: 0 }}
      >
        <TextInput
          {...register('name')}
          label="Department name"
          required
          error={errors.name?.message}
        />
        <TextInput
          {...register('code')}
          label="Department code"
          required
          hint="Used in reports and integrations."
          error={errors.code?.message}
        />
        <TextInput
          {...register('headId')}
          label="Head of department"
          inputMode="numeric"
          hint="Enter an employee ID, or leave blank for no head."
          error={errors.headId?.message}
        />
        <Controller
          name="entityId"
          control={control}
          render={({ field }) => (
            <Select
              {...field}
              label="Applies to entities"
              options={[{ value: '0', label: 'All entities' }, ...(entities.data ?? [])]}
              placeholder="Select entities"
              disabled={entities.isPending || entities.isError || saving}
              hint={
                entities.isPending
                  ? 'Loading entities...'
                  : 'Optional. Entity selection is temporarily not included in department saves.'
              }
              error={errors.entityId?.message}
            />
          )}
        />
        <TextInput
          {...register('costCenter')}
          label="Cost center"
          placeholder="e.g. CC-1040"
          hint="Optional. Used for payroll cost reports."
        />
      </fieldset>
      {entities.isError ? (
        <div>
          <p className="core-inline-notice" role="alert">
            {entities.error.message}
          </p>
          <Button variant="secondary" onClick={() => entities.refetch()}>
            Retry entities
          </Button>
        </div>
      ) : null}
      {isNew ? (
        <section className="core-subdepartment-list">
          <div>
            <h3>Sub-departments</h3>
            <p>Type a name in the last row to add one without leaving the page.</p>
          </div>
          {['Platform', 'Frontend', 'Backend']
            .slice(0, Math.min(department.subs, 3))
            .map((name) => (
              <span className="core-subdepartment" key={name}>
                {name}
              </span>
            ))}
          <TextInput aria-label="New sub-department name" placeholder="New sub-department name" />
        </section>
      ) : null}
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
      <footer className={isNew ? 'core-drawer-footer' : 'core-form-footer'}>
        <Button variant="secondary" disabled={saving} onClick={isNew ? onCancel : () => reset()}>
          {isNew ? 'Cancel' : 'Discard'}
        </Button>
        <Button type="submit" loading={saving}>
          Save department
        </Button>
      </footer>
    </form>
  );
}

export default function DepartmentsPage() {
  const { showToast } = useToast();
  const { data, isLoading, isError, error, refetch } = useDepartmentList();
  const entities = useDepartmentEntities();
  const save = useSaveDepartment();
  const remove = useDeleteDepartment();
  const isBusy = save.isPending || remove.isPending;
  const departments = isError ? emptyDepartments : (data ?? emptyDepartments);
  const [selectedId, setSelectedId] = useState(null);
  const [editingDepartmentId, setEditingDepartmentId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showSuggestion, setShowSuggestion] = useState(true);
  const [focusSubDepartmentId, setFocusSubDepartmentId] = useState(null);
  const [deletingDepartment, setDeletingDepartment] = useState(null);
  const clearSubDepartmentFocus = useCallback(() => setFocusSubDepartmentId(null), []);
  const selected = departments.find((department) => department.id === selectedId);
  const detail = useDepartmentDetail(selected?.id);
  const unassignedCount = departments.filter((department) => department.headId == null).length;
  const filtered = useMemo(
    () =>
      departments.filter((department) =>
        department.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [departments, query],
  );
  function selectDepartment(department, focusSubDepartment = false) {
    if (department.id === selected?.id) detail.refetch();
    setCreating(false);
    setSelectedId(department.id);
    setEditingDepartmentId((current) =>
      focusSubDepartment ? (department.id === selected?.id ? current : null) : department.id,
    );
    setNotice('');
    setFocusSubDepartmentId(focusSubDepartment ? department.id : null);
    try {
      storeSelectedDepartment(department);
    } catch (storageError) {
      showToast({
        type: 'error',
        title: 'Department selection not stored',
        description: storageError.message,
      });
    }
  }
  function confirmDeleteDepartment() {
    if (!deletingDepartment || isBusy) return;
    const { id } = deletingDepartment;
    remove.mutate(id, {
      onSuccess: (message) => {
        setSelectedId((current) => (current === id ? null : current));
        setEditingDepartmentId((current) => (current === id ? null : current));
        setFocusSubDepartmentId((current) => (current === id ? null : current));
        setDeletingDepartment(null);
        showToast({ type: 'success', title: message });
        try {
          clearStoredDepartment(id);
        } catch (storageError) {
          showToast({
            type: 'error',
            title: 'Department selection not cleared',
            description: storageError.message,
          });
        }
      },
    });
  }
  function onSave(request, onSuccess) {
    if (isBusy) return;
    const { encryptedId } = request;
    save.mutate(request, {
      onSuccess: (message) => {
        onSuccess();
        if (encryptedId == null) setCreating(false);
        showToast({ type: 'success', title: message });
      },
      onError: (saveError) =>
        showToast(
          saveError.status === 400
            ? { type: 'error', title: saveError.message }
            : { type: 'error', title: 'Department not saved', description: saveError.message },
        ),
    });
  }

  return (
    <section className="core-page core-page--departments">
      <SetupProgress
        step={3}
        icon="▱"
        previous={{ label: 'Entities', to: '/core-settings/entities' }}
        next={{ label: 'Grades', to: '/core-settings/grades' }}
      />
      <PageHeader
        title="Departments and sub-departments"
        description={
          isLoading
            ? 'Loading departments...'
            : isError
              ? 'Department list is unavailable.'
              : `${departments.length} departments · ${unassignedCount} departments need a head`
        }
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setNotice('Spreadsheet import is not connected in this preview.')}
            >
              Import
            </Button>
            <Button
              disabled={isBusy}
              onClick={() => {
                setCreating(true);
                setNotice('');
              }}
            >
              ＋ Add department
            </Button>
          </>
        }
      />
      <div className="core-catalog-layout">
        <StickySidebar
          as="section"
          className="core-panel core-catalog-list"
          constrainToContent={Boolean(detail.data)}
        >
          <SearchInput
            className="core-search-field"
            label="Search departments"
            icon={<span className="core-search-icon" />}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search departments"
          />
          {isLoading ? (
            <p className="core-empty-message" role="status">
              Loading departments...
            </p>
          ) : isError ? (
            <div>
              <p className="core-inline-notice" role="alert">
                {error.message}
              </p>
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            filtered.map((department) => (
              <div
                className={`core-department-row${selected?.id === department.id ? ' is-selected' : ''}`}
                key={department.id}
              >
                <div className="core-list-choice">
                  <span>
                    <strong>{department.name}</strong>
                    <small>
                      {[department.code, department.costCenter].filter(Boolean).join(' · ') ||
                        'No code or cost center'}
                    </small>
                  </span>
                  {department.headId == null ? (
                    <StatusChip variant="warning">No head</StatusChip>
                  ) : null}
                </div>
                <div
                  className="core-department-row__actions"
                  role="group"
                  aria-label={`${department.name} actions`}
                >
                  <Button
                    variant="text"
                    size="small"
                    className="core-department-row__action"
                    aria-label="Edit department"
                    title="Edit department"
                    disabled={isBusy}
                    onClick={() => selectDepartment(department)}
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    variant="text"
                    size="small"
                    className="core-department-row__action"
                    aria-label="Add sub-department"
                    title="Add sub-department"
                    disabled={isBusy}
                    onClick={() => selectDepartment(department, true)}
                  >
                    <Icon icon={plus} aria-hidden="true" />
                  </Button>
                  <Button
                    variant="text"
                    size="small"
                    className="core-department-row__action core-department-row__action--delete"
                    aria-label="Delete department"
                    title="Delete department"
                    disabled={isBusy}
                    onClick={() => {
                      remove.reset();
                      setDeletingDepartment(department);
                    }}
                  >
                    <Icon icon={trash2} className="action-icon--delete" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))
          )}
          {!isLoading && !isError && !filtered.length ? (
            <p className="core-empty-message">
              {departments.length ? 'No departments match your search.' : 'No departments found.'}
            </p>
          ) : null}
        </StickySidebar>
        <div className="core-department-content">
          {showSuggestion ? (
            <AlertBanner
              variant="ai"
              className="core-department-suggestion"
              icon="✦"
              title="AI assist"
              description="Companies in IT services often add QA and Data Engineering under Engineering."
              action={
                <>
                  <Button variant="secondary" size="small" onClick={() => undefined}>
                    Add both
                  </Button>
                  <Button variant="text" size="small" onClick={() => setShowSuggestion(false)}>
                    Dismiss
                  </Button>
                </>
              }
            />
          ) : null}
          {!selected && !isLoading && !isError && departments.length ? (
            <p className="core-empty-message">
              Select a department&apos;s edit icon to view details.
            </p>
          ) : null}
          {selected && detail.isLoading ? (
            <p className="core-empty-message" role="status">
              Loading department details...
            </p>
          ) : null}
          {selected && detail.isError ? (
            <div>
              <p className="core-inline-notice" role="alert">
                {detail.error.message}
              </p>
              <Button variant="secondary" onClick={() => detail.refetch()}>
                Retry department details
              </Button>
            </div>
          ) : null}
          {selected && detail.data ? (
            <>
              {editingDepartmentId === selected.id ? (
                <DepartmentEditor
                  key={selected.id}
                  department={{ ...detail.data, entityId: selected.entityId }}
                  isNew={false}
                  notice={creating ? '' : notice}
                  entities={entities}
                  saving={isBusy}
                  onSave={onSave}
                />
              ) : null}
              <SubDepartmentsPanel
                key={`${selected.id}-subdepartments`}
                department={detail.data}
                focusAdd={focusSubDepartmentId === selected.id}
                onAddFocused={clearSubDepartmentFocus}
              />
            </>
          ) : null}
        </div>
      </div>
      <Drawer
        open={creating}
        title="Add department"
        description="Under Northwind Logistics"
        onClose={() => {
          if (save.isPending) return;
          setCreating(false);
          setNotice('');
        }}
      >
        {creating ? (
          <DepartmentEditor
            department={{ name: '', code: '', headId: null, subs: 0, people: 0 }}
            isNew
            notice={notice}
            entities={entities}
            saving={isBusy}
            onSave={onSave}
            onCancel={() => {
              setCreating(false);
              setNotice('');
            }}
          />
        ) : null}
      </Drawer>
      <ConfirmationDialog
        open={Boolean(deletingDepartment)}
        title={`Delete ${deletingDepartment?.name ?? 'department'}?`}
        description={
          <>
            Are you sure? Linked sub-departments and people may be affected.
            {remove.isError ? (
              <span className="core-inline-notice" role="alert">
                {' '}
                {remove.error.message}
              </span>
            ) : null}
          </>
        }
        confirmText="Yes, delete"
        confirmVariant="danger"
        onConfirm={confirmDeleteDepartment}
        onCancel={() => {
          setDeletingDepartment(null);
          remove.reset();
        }}
        busy={remove.isPending}
      />
    </section>
  );
}
