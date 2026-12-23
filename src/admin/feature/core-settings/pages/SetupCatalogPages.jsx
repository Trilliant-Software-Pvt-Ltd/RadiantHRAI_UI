import { useId, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { Select } from '@/shared/components/forms/Select';
import { SearchableSelect } from '@/shared/components/forms/AdvancedSelect';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Textarea } from '@/shared/components/forms/Textarea';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { DataTable } from '@/shared/components/tables/DataTable';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { GradesSection } from '@/admin/feature/core-settings/components/GradesSection';
import {
  departments,
  designationGroups,
  operatingStates,
} from '@/admin/feature/core-settings/data/coreSettingsData';

import {
  departmentSchema,
  designationSchema,
  locationSchema,
} from '@/admin/validations/core-settings/schemas';

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.25"
      aria-hidden="true"
    >
      <path d="m3 13 .7-3L11 2.7l2.3 2.3L6 12.3 3 13Zm7.1-9.1 2.3 2.3" />
    </svg>
  );
}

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

export function DepartmentsPage() {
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

function RangeField({
  label,
  minimumName,
  maximumName,
  register,
  type = 'number',
  prefix,
  suffix,
  helper,
  error,
  minimumError,
  maximumError,
  className = '',
}) {
  const id = useId();
  const helperId = helper ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const minimumErrorId = minimumError ? `${id}-minimum-error` : undefined;
  const maximumErrorId = maximumError ? `${id}-maximum-error` : undefined;
  const renderControl = (name, end, fieldError, fieldErrorId) => (
    <div className="core-range-input">
      {prefix ? <span aria-hidden="true">{prefix}</span> : null}
      <TextInput
        {...register(name)}
        aria-label={`${label} ${end}`}
        inputMode={type === 'text' ? 'numeric' : undefined}
        type={type}
        aria-invalid={Boolean(fieldError || error)}
        aria-describedby={[helperId, errorId, fieldErrorId].filter(Boolean).join(' ') || undefined}
      />
      {suffix ? <span>{suffix}</span> : null}
    </div>
  );

  return (
    <div className={`core-range-field ${className}`.trim()}>
      <span className="field__label">{label}</span>
      <div className="core-range-field__controls">
        {renderControl(minimumName, 'minimum', minimumError, minimumErrorId)}
        <span className="core-range-field__separator">to</span>
        {renderControl(maximumName, 'maximum', maximumError, maximumErrorId)}
      </div>
      {helper ? (
        <p id={helperId} className="core-field-hint">
          {helper}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field__error">
          {error}
        </p>
      ) : null}
      {minimumError ? (
        <p id={minimumErrorId} className="field__error">
          {minimumError}
        </p>
      ) : null}
      {maximumError ? (
        <p id={maximumErrorId} className="field__error">
          {maximumError}
        </p>
      ) : null}
    </div>
  );
}

function DesignationEditor({ designation, grades, isNew = false, notice, onNotice, onCancel }) {
  const { showToast } = useToast();
  const [eligibilityEnabled, setEligibilityEnabled] = useState(true);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(designationSchema),
    defaultValues: {
      name: designation.name,
      code: designation.code,
      department: 'Engineering',
      level: designation.level,
      minimum: '12,00,000',
      maximum: '22,00,000',
      minimumAge: 23,
      maximumAge: 45,
      minimumExperience: 5,
      maximumExperience: 9,
      hiringBudgetMinimum: '14,00,000',
      hiringBudgetMaximum: '20,00,000',
      referralBonus: '50,000',
      referralLimit: 3,
      responsibilities:
        '• Design, build and review services for the core HR platform. • Mentor 2 to 4 engineers and run code reviews. • Own reliability for core services.',
    },
  });
  const onSubmit = handleSubmit(() =>
    showToast({
      type: 'warning',
      title: 'Designation not saved',
      description: 'Saving designations is not available in this preview.',
    }),
  );

  return (
    <form className="core-designation-form" onSubmit={onSubmit} noValidate>
      <section className="core-panel core-catalog-editor">
        <header className="core-panel__header">
          <div>
            <h2>Designation details</h2>
            <p>
              {designation.name} ·{' '}
              {designation.name === 'Senior Software Engineer'
                ? 'used by 18 employees'
                : 'sample role'}
            </p>
          </div>
        </header>
        <div className="core-form-grid">
          <TextInput
            {...register('name')}
            label="Designation name"
            required
            error={errors.name?.message}
          />
          <TextInput
            {...register('code')}
            label="Designation code"
            required
            hint="Short code for reports."
            error={errors.code?.message}
          />
          <Controller
            name="department"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Department"
                options={[
                  { value: 'Engineering', label: 'Engineering' },
                  { value: 'Human Resources', label: 'Human Resources' },
                  { value: 'Finance', label: 'Finance' },
                ]}
              />
            )}
          />
          <Controller
            name="level"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Level (grade)"
                options={grades.map((grade) => ({ value: grade.id, label: grade.name }))}
                hint="Pick from the preview grades below."
              />
            )}
          />
        </div>
        <RangeField
          label="Salary range (CTC per year)"
          minimumName="minimum"
          maximumName="maximum"
          register={register}
          type="text"
          prefix="₹"
          minimumError={errors.minimum?.message}
          maximumError={errors.maximum?.message}
          className="core-designation-salary-range"
        />
        <div className="core-salary-band">
          <span>L4 band: ₹8L to ₹28L</span>
          <span>Current median: ₹16.4L</span>
          <div>
            <i />
          </div>
        </div>
        <p className="core-field-hint core-designation-salary-hint">
          Offers outside this range need approval from HR head.
        </p>
        <div className="core-editor-section core-designation-responsibilities">
          <div className="core-editor-section__heading">
            <div>
              <h3>Key responsibilities</h3>
            </div>
            <Button
              variant="ai"
              size="small"
              onClick={() => onNotice('AI drafting is not connected in this preview.')}
            >
              ✦ Draft with AI
            </Button>
          </div>
          <Textarea {...register('responsibilities')} aria-label="Key responsibilities" rows={4} />
          <p className="core-field-hint">
            Shown on job posts and offer letters. Drafts use the name, level and department above.
          </p>
        </div>
      </section>
      <section className="core-panel core-designation-eligibility">
        <header className="core-panel__header">
          <div>
            <h2>Eligibility criteria</h2>
            <p>Rules checked when someone is hired or promoted.</p>
          </div>
          <ToggleSwitch
            aria-label="Enable eligibility criteria"
            checked={eligibilityEnabled}
            onChange={(event) => setEligibilityEnabled(event.target.checked)}
          />
        </header>
        {eligibilityEnabled ? (
          <div className="core-eligibility-grid">
            <RangeField
              label="Age"
              minimumName="minimumAge"
              maximumName="maximumAge"
              register={register}
              suffix="years"
              helper="Must be 18 or older. Leave blank for no limit."
              className="core-eligibility-field--age"
            />
            <RangeField
              label="Experience"
              minimumName="minimumExperience"
              maximumName="maximumExperience"
              register={register}
              suffix="years"
              className="core-eligibility-field--experience"
            />
            <RangeField
              label="Hiring budget per position"
              minimumName="hiringBudgetMinimum"
              maximumName="hiringBudgetMaximum"
              register={register}
              type="text"
              prefix="₹"
              helper="Must sit inside the salary range."
              className="core-eligibility-field--budget"
            />
            <div className="core-range-field core-eligibility-field--bonus">
              <span className="field__label">Referral bonus</span>
              <div className="core-range-input">
                <span aria-hidden="true">₹</span>
                <TextInput
                  {...register('referralBonus')}
                  aria-label="Referral bonus"
                  type="text"
                  inputMode="numeric"
                />
              </div>
              <p className="core-field-hint">Paid to the employee who refers a hire.</p>
            </div>
            <div className="core-range-field core-eligibility-field--limit">
              <span className="field__label">Referral limit</span>
              <div className="core-range-input">
                <TextInput
                  {...register('referralLimit')}
                  aria-label="Referral limit"
                  type="number"
                />
                <span>per year</span>
              </div>
              <p className="core-field-hint">Referral bonus one employee can earn per year.</p>
            </div>
          </div>
        ) : null}
      </section>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
      <footer className={isNew ? 'core-drawer-footer' : 'core-form-footer'}>
        <Button variant="secondary" onClick={isNew ? onCancel : undefined}>
          {isNew ? 'Cancel' : 'Discard'}
        </Button>
        <Button type="submit">Save designation</Button>
      </footer>
    </form>
  );
}

export function DesignationsPage() {
  const [grades, setGrades] = useState(() =>
    designationGroups.map((group) => ({
      id: group.level,
      name: `${group.level} · ${group.name}`,
      description: group.description,
      designationCount: group.titles.length,
    })),
  );
  const nextGradeId = useRef(1);
  const [selected, setSelected] = useState({
    name: 'Senior Software Engineer',
    code: 'SSE',
    level: 'L4',
  });
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');
  const saveGrade = (id, values) => {
    if (id) {
      setGrades((current) =>
        current.map((grade) => (grade.id === id ? { ...grade, ...values } : grade)),
      );
    } else {
      const newGrade = {
        id: `preview-grade-${nextGradeId.current++}`,
        ...values,
        designationCount: 0,
      };
      setGrades((current) => [...current, newGrade]);
    }
  };
  const groups = designationGroups
    .map((group) => ({
      ...group,
      titles: group.titles.filter((title) => title.toLowerCase().includes(query.toLowerCase())),
    }))
    .filter((group) => group.titles.length);

  return (
    <section className="core-page core-page--designations">
      <SetupProgress step={4} icon="▣" />
      <PageHeader
        title="Designations"
        description="Job titles grouped by level. Each one carries its pay range and hiring rules."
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
              ＋ Add designation
            </Button>
          </>
        }
      />
      <div className="core-catalog-layout">
        <section className="core-panel core-catalog-list">
          <SearchInput
            className="core-search-field"
            label="Search designations"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search designations"
          />
          {groups.map((group) => (
            <div className="core-designation-group" key={group.level}>
              <p>{grades.find((grade) => grade.id === group.level)?.name}</p>
              {group.titles.map((title) => (
                <button
                  className={`core-designation-choice${selected.name === title ? ' is-selected' : ''}`}
                  type="button"
                  key={title}
                  onClick={() => {
                    setSelected({
                      name: title,
                      code: title === 'Senior Software Engineer' ? 'SSE' : 'ROLE',
                      level: group.level,
                    });
                    setNotice('');
                  }}
                >
                  <span>{title}</span>
                </button>
              ))}
            </div>
          ))}
          {!groups.length ? (
            <p className="core-empty-message">No designations match your search.</p>
          ) : null}
        </section>
        <div className="core-designation-details">
          <DesignationEditor
            key={`${selected.name}-${selected.code}`}
            designation={selected}
            grades={grades}
            notice={creating ? '' : notice}
            onNotice={setNotice}
          />
          <GradesSection grades={grades} onSave={saveGrade} />
        </div>
      </div>
      <Drawer
        open={creating}
        title="Add designation"
        description="Under Northwind Logistics"
        onClose={() => {
          setCreating(false);
          setNotice('');
        }}
      >
        {creating ? (
          <DesignationEditor
            designation={{ name: '', code: '', level: 'L2' }}
            grades={grades}
            isNew
            notice={notice}
            onNotice={setNotice}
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

function LocationEditor({ kind, onCancel }) {
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(locationSchema), defaultValues: { name: '', code: '' } });
  const isState = kind === 'state';

  return (
    <form
      className="core-drawer-form"
      onSubmit={handleSubmit(() =>
        showToast({
          type: 'warning',
          title: `${isState ? 'State' : 'Country'} not saved`,
          description: 'Saving locations is not available in this preview.',
        }),
      )}
      noValidate
    >
      <p className="core-drawer-section-title">{isState ? 'State details' : 'Country details'}</p>
      <TextInput
        {...register('name')}
        label={isState ? 'State name' : 'Country name'}
        required
        error={errors.name?.message}
      />
      <TextInput
        {...register('code')}
        label={isState ? 'Short code' : 'Country code'}
        required
        error={errors.code?.message}
      />
      {isState ? (
        <>
          {/* <TextInput {...register('gst')} label="GST code" /> */}
          <ToggleSwitch {...register('professionalTax')} label="Professional tax" />
          <ToggleSwitch {...register('lwf')} label="LWF" />
        </>
      ) : (
        <>
          <TextInput {...register('nationality')} label="Nationality" />
          <TextInput {...register('currency')} label="Currency" />
          <TextInput {...register('currencySymbol')} label="Currency symbol" />
          <TextInput {...register('timeZone')} label="Time zone" />
        </>
      )}
      <footer className="core-drawer-footer">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save {kind}</Button>
      </footer>
    </form>
  );
}

export function CountriesStatesPage() {
  const [states, setStates] = useState(operatingStates);
  const [notice, setNotice] = useState('');
  const [adding, setAdding] = useState(null);
  const [isDefaultCountry, setIsDefaultCountry] = useState(true);

  const updateTax = (shortCode, key, value) => {
    setStates((current) =>
      current.map((state) => (state.shortCode === shortCode ? { ...state, [key]: value } : state)),
    );
  };
  const columns = [
    {
      key: 'name',
      header: 'State',
      render: (state) => (
        <span className="core-state-name">
          {state.name}
          {state.shortCode === 'MH' ? <StatusChip variant="info">Default</StatusChip> : null}
        </span>
      ),
    },
    { key: 'gst', header: 'GST code', accessor: 'gstCode' },
    { key: 'short', header: 'Short code', accessor: 'shortCode' },
    {
      key: 'pt',
      header: 'Professional tax',
      render: (state) => (
        <ToggleSwitch
          className="core-inline-toggle"
          aria-label={`Professional tax for ${state.name}`}
          checked={state.pt}
          onChange={(event) => updateTax(state.shortCode, 'pt', event.target.checked)}
        />
      ),
    },
    {
      key: 'lwf',
      header: 'LWF',
      render: (state) => (
        <ToggleSwitch
          className="core-inline-toggle"
          aria-label={`LWF for ${state.name}`}
          checked={state.lwf}
          onChange={(event) => updateTax(state.shortCode, 'lwf', event.target.checked)}
        />
      ),
    },
    { key: 'employees', header: 'Employees', accessor: 'employees' },
    {
      key: 'edit',
      header: '',
      render: (state) => (
        <Button
          variant="text"
          size="small"
          className="core-catalog-table-edit"
          aria-label={`Edit ${state.name}`}
          onClick={() => {}}
        >
          <PencilIcon />
        </Button>
      ),
    },
  ];

  return (
    <section className="core-page core-page--countries">
      <SetupProgress step={5} icon="◎" />
      <PageHeader
        title="Countries and states"
        description="Where you operate. State rules decide Professional Tax and Labour Welfare Fund deductions in payroll."
        actions={<Button onClick={() => setAdding('country')}>＋ Add country</Button>}
      />
      <div className="core-country-tabs" aria-label="Countries">
        <button className="core-country-tab is-active" type="button" aria-current="page">
          India <StatusChip variant="info">Default</StatusChip>
        </button>
        <Button
          size="small"
          variant="secondary"
          className="core-country-tab-add"
          onClick={() => setAdding('country')}
        >
          ＋ Another country
        </Button>
      </div>
      <section className="core-panel core-country-card">
        <header className="core-panel__header">
          <div>
            <h2>Country details</h2>
            <p>Used for currency, nationality and date and time across your workspace.</p>
          </div>
          <div className="core-country-default">
            <Checkbox
              label="Default country"
              checked={isDefaultCountry}
              onChange={(event) => {
                setIsDefaultCountry(event.target.checked);
              }}
            />
          </div>
        </header>
        <div className="core-form-grid core-country-details">
          <TextInput label="Country" defaultValue="India" required />
          <TextInput label="Country code" defaultValue="IN" required hint="ISO 2-letter code." />
          <TextInput label="Nationality" defaultValue="Indian" required />
          <TextInput label="Currency" defaultValue="Indian Rupee (INR)" required />
          <TextInput label="Currency symbol" defaultValue="₹" required />
          <TextInput label="Time zone" defaultValue="(UTC+05:30) Asia/Kolkata" required />
        </div>
      </section>
      <section className="core-panel core-state-panel">
        <header className="core-panel__header">
          <div>
            <h2>States you operate in</h2>
            <p>{states.length} of 36 states and union territories added.</p>
          </div>
          <div className="core-button-row">
            <Button
              size="small"
              variant="secondary"
              onClick={() => setNotice('The full state catalog is not available in this preview.')}
            >
              Add all 36
            </Button>
            <Button size="small" onClick={() => setAdding('state')}>
              ＋ Add state
            </Button>
          </div>
        </header>
        <DataTable
          caption="States, tax settings and employee totals"
          columns={columns}
          rows={states}
          rowKey="shortCode"
        />
        <p className="core-muted core-state-note">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6" />
            <path d="M8 7v4m0-6h.01" />
          </svg>
          PT and LWF are switched on from the latest state rules. Change them only if your payroll
          team advises.
        </p>
      </section>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
      <Drawer
        open={adding !== null}
        title={adding === 'state' ? 'Add state' : 'Add country'}
        onClose={() => setAdding(null)}
      >
        {adding ? <LocationEditor kind={adding} onCancel={() => setAdding(null)} /> : null}
      </Drawer>
    </section>
  );
}
