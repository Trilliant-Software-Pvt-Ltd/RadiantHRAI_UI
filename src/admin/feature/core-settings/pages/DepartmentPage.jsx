import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Select } from '@/shared/components/forms/Select';
import { SearchableSelect } from '@/shared/components/forms/AdvancedSelect';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { DataTable } from '@/shared/components/tables/DataTable';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { PencilIcon } from '@/admin/feature/core-settings/components/PencilIcon';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { departments } from '@/admin/feature/core-settings/data/coreSettingsData';
import { departmentSchema } from '@/admin/validations/core-settings/schemas';

function DepartmentEditor({ department, isNew, notice, onCancel }) {
  const { showToast } = useToast();
  const [parentDepartment, setParentDepartment] = useState('');
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: department.name,
      code: department.code,
      head: department.head,
      entities: 'all',
      costCenter: '',
    },
  });
  const onSubmit = handleSubmit(() =>
    showToast({
      type: 'warning',
      title: 'Department not saved',
      description: 'Saving departments is not available in this preview.',
    }),
  );

  return (
    <form className="core-panel core-catalog-editor" onSubmit={onSubmit} noValidate>
      <header className="core-panel__header">
        <div>
          <h2>{isNew ? 'New department' : department.name}</h2>
          <p>Department details</p>
        </div>
        {!isNew ? <StatusChip variant="success">Active</StatusChip> : null}
      </header>
      <div className="core-form-grid">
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
        <Controller
          name="head"
          control={control}
          render={({ field }) => (
            <SearchableSelect
              {...field}
              label="Head of department"
              options={[
                { value: 'Unassigned', label: 'No head assigned' },
                {
                  value: 'Ananya Rao · Director, Engineering',
                  label: 'Ananya Rao · Director, Engineering',
                },
                { value: 'Organization administrator', label: 'Organization administrator' },
              ]}
              hint="Receives approvals for this department."
            />
          )}
        />
        <Controller
          name="entities"
          control={control}
          render={({ field }) => (
            <Select
              {...field}
              label="Applies to entities"
              options={[
                { value: 'all', label: 'All entities (3)' },
                { value: 'specific', label: 'Pick specific entities' },
              ]}
              hint="Pick specific entities if this department exists only in some."
            />
          )}
        />
        <TextInput
          {...register('costCenter')}
          label="Cost center"
          placeholder="e.g. CC-1040"
          hint="Optional. Used for payroll cost reports."
        />
        <Select
          label="Parent department"
          value={parentDepartment}
          onChange={setParentDepartment}
          options={[
            { value: '', label: 'None (top level)' },
            { value: 'engineering', label: 'Engineering' },
            { value: 'operations', label: 'Operations' },
          ]}
        />
      </div>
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
        <Button variant="secondary" onClick={isNew ? onCancel : undefined}>
          {isNew ? 'Cancel' : 'Discard'}
        </Button>
        <Button type="submit">Save department</Button>
      </footer>
    </form>
  );
}

function SubDepartmentsPanel({ department }) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [head, setHead] = useState('');
  const [notice, setNotice] = useState('');
  const [editingRow, setEditingRow] = useState(null);
  const [rows, setRows] = useState(() =>
    department.id === 'engineering'
      ? [
          { id: 'frontend', name: 'Frontend', head: 'Sneha Patil', people: 34 },
          { id: 'backend', name: 'Backend', head: 'Vikram Joshi', people: 46 },
          { id: 'devops', name: 'DevOps', head: 'Not assigned', people: 32 },
        ]
      : [],
  );
  const saveSubDepartment = () => {
    if (editingRow) {
      const trimmedName = name.trim();
      if (!trimmedName) {
        setNotice('Enter a sub-department name.');
        return;
      }
      if (
        rows.some(
          (row) => row.id !== editingRow && row.name.toLowerCase() === trimmedName.toLowerCase(),
        )
      ) {
        setNotice('A sub-department with this name already exists.');
        return;
      }

      setRows((current) =>
        current.map((row) =>
          row.id === editingRow
            ? { ...row, name: trimmedName, head: head.trim() || 'Not assigned' }
            : row,
        ),
      );
      setEditingRow(null);
      setName('');
      setHead('');
      setNotice('');
      showToast({
        type: 'information',
        title: 'Sub-department preview updated',
        description: 'Changes are temporary and are not saved to the server.',
      });
      return;
    }

    if (!name.trim()) {
      setNotice('Enter a sub-department name.');
      return;
    }
    showToast({
      type: 'warning',
      title: 'Sub-department not added',
      description: 'Adding sub-departments is not available in this preview.',
    });
  };
  const columns = [
    { key: 'name', header: 'Sub-department', accessor: 'name' },
    { key: 'head', header: 'Head', accessor: 'head' },
    { key: 'people', header: 'People', accessor: 'people' },
    {
      key: 'status',
      header: 'Status',
      render: () => <StatusChip variant="success">Active</StatusChip>,
    },
    {
      key: 'edit',
      header: '',
      render: (row) => (
        <Button
          variant="text"
          size="small"
          className="core-catalog-table-edit"
          aria-label={`Edit ${row.name}`}
          title={`Edit ${row.name}`}
          onClick={() => {
            setEditingRow(row.id);
            setName(row.name);
            setHead(row.head);
            setNotice('');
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
          <p>Type a name in the last row to add one without leaving the page.</p>
        </div>
      </header>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey="id"
        caption="Sample sub-departments"
        emptyMessage="Sub-department details are unavailable in this preview."
      />
      <div className="core-subdepartment-add">
        <TextInput
          aria-label="New sub-department name"
          placeholder="New sub-department name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextInput
          aria-label="Search employee"
          placeholder="Search employee"
          value={head}
          onChange={(event) => setHead(event.target.value)}
        />
        <span aria-hidden="true">0</span>
        <Button size="small" onClick={saveSubDepartment}>
          {editingRow ? 'Save' : 'Add'}
        </Button>
      </div>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
    </section>
  );
}

export default function DepartmentsPage() {
  const [selectedId, setSelectedId] = useState(departments[0].id);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [showSuggestion, setShowSuggestion] = useState(true);
  const selected = departments.find((department) => department.id === selectedId) ?? departments[0];
  const unassignedCount = departments.filter(
    (department) => department.head === 'Unassigned',
  ).length;
  const subDepartmentCount = departments.reduce((total, department) => total + department.subs, 0);
  const filtered = useMemo(
    () =>
      departments.filter((department) =>
        department.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [query],
  );

  return (
    <section className="core-page core-page--departments">
      <SetupProgress
        step={3}
        icon="▱"
        previous={{ label: 'Entities', to: '/core-settings/entities' }}
        next={{ label: 'Designations', to: '/core-settings/designations' }}
      />
      <PageHeader
        title="Departments and sub-departments"
        description={`${departments.length} departments · ${subDepartmentCount} sub-departments · ${unassignedCount} departments need a head`}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setNotice('Spreadsheet import is not connected in this preview.')}
            >
              Import
            </Button>
            <Button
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
        <section className="core-panel core-catalog-list">
          <SearchInput
            className="core-search-field"
            label="Search departments"
            icon={<span className="core-search-icon" />}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search departments"
          />
          {filtered.map((department) => (
            <button
              className={`core-list-choice${selectedId === department.id ? ' is-selected' : ''}`}
              key={department.id}
              type="button"
              onClick={() => {
                setCreating(false);
                setSelectedId(department.id);
                setNotice('');
              }}
            >
              <span>
                <strong>{department.name}</strong>
                <small>
                  {department.subs} {department.subs === 1 ? 'sub-department' : 'sub-departments'} ·{' '}
                  {department.people} people
                </small>
              </span>
              {department.head === 'Unassigned' ? (
                <StatusChip variant="warning">No head</StatusChip>
              ) : null}
            </button>
          ))}
          {!filtered.length ? (
            <p className="core-empty-message">No departments match your search.</p>
          ) : null}
        </section>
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
          <DepartmentEditor
            key={selected.id}
            department={selected}
            isNew={false}
            notice={creating ? '' : notice}
          />
          <SubDepartmentsPanel key={`${selected.id}-subdepartments`} department={selected} />
        </div>
      </div>
      <Drawer
        open={creating}
        title="Add department"
        description="Under Northwind Logistics"
        onClose={() => {
          setCreating(false);
          setNotice('');
        }}
      >
        {creating ? (
          <DepartmentEditor
            department={{ name: '', code: '', head: 'Unassigned', subs: 0, people: 0 }}
            isNew
            notice={notice}
            onCancel={() => {
              setCreating(false);
              setNotice('');
            }}
          />
        ) : null}
      </Drawer>
    </section>
  );
}
