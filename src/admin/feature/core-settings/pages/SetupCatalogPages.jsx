import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Select } from '@/shared/components/forms/Select';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Textarea } from '@/shared/components/forms/Textarea';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { AICopilotButton } from '@/shared/components/ui/AICopilotButton';
import { DataTable } from '@/shared/components/tables/DataTable';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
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

function DepartmentEditor({ department, isNew, notice, onNotice, onCancel }) {
  const {
    register,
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
    onNotice('Preview only: department changes were not sent or saved.'),
  );

  return (
    <form className="core-panel core-catalog-editor" onSubmit={onSubmit} noValidate>
      <header className="core-panel__header">
        <div>
          <h2>{isNew ? 'New department' : department.name}</h2>
          <p>Department details</p>
        </div>
        {!isNew ? <span className="core-pill core-pill--success">Active</span> : null}
      </header>
      {isNew ? <p className="core-muted">Preview only: changes are not saved.</p> : null}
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
        <Select
          {...register('head')}
          label="Head of department"
          options={[
            { value: 'Unassigned', label: 'No head assigned' },
            { value: 'Company administrator', label: 'Company administrator' },
          ]}
        />
        <Select
          {...register('entities')}
          label="Applies to entities"
          options={[
            { value: 'all', label: 'All entities (3)' },
            { value: 'specific', label: 'Pick specific entities' },
          ]}
          hint="Pick specific entities if this department exists only in some."
        />
        <TextInput
          {...register('costCenter')}
          label="Cost center"
          placeholder="e.g. CC-1040"
          hint="Optional. Used for payroll cost reports."
        />
        <Select
          label="Parent department"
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
        <Button
          variant="secondary"
          onClick={
            isNew
              ? onCancel
              : () =>
                  onNotice(
                    'Discard is available in the connected product; no changes have been saved.',
                  )
          }
        >
          {isNew ? 'Cancel' : 'Discard'}
        </Button>
        <Button type="submit">Save department</Button>
      </footer>
    </form>
  );
}

function SubDepartmentsPanel({ department }) {
  const [name, setName] = useState('');
  const [notice, setNotice] = useState('');
  const rows =
    department.id === 'engineering'
      ? ['Frontend', 'Backend', 'DevOps'].map((name) => ({ name }))
      : [];
  const columns = [
    { key: 'name', header: 'Sub-department', accessor: 'name' },
    { key: 'head', header: 'Head', render: () => '—' },
    { key: 'people', header: 'People', render: () => '—' },
    {
      key: 'status',
      header: 'Status',
      render: () => <span className="core-pill core-pill--success">Active</span>,
    },
  ];

  return (
    <section className="core-panel core-department-subdepartments">
      <header className="core-panel__header">
        <div>
          <h2>Sub-departments</h2>
          <p>Sample data only. Changes are not saved.</p>
        </div>
      </header>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey="name"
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
          disabled
          title="Employee search is unavailable in this preview"
        />
        <span aria-hidden="true">0</span>
        <Button
          size="small"
          onClick={() =>
            setNotice(
              name.trim()
                ? 'Preview only: the sub-department was not added or saved.'
                : 'Enter a sub-department name.',
            )
          }
        >
          Add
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
        next={{ label: 'Cells', to: '/core-settings/setup#cells' }}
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
                  {department.subs} sub-departments · {department.people} people
                </small>
              </span>
              {department.head === 'Unassigned' ? (
                <span className="core-pill core-pill--warning">No head</span>
              ) : null}
            </button>
          ))}
          {!filtered.length ? (
            <p className="core-empty-message">No departments match your search.</p>
          ) : null}
        </section>
        <div className="core-department-content">
          <DepartmentEditor
            key={selected.id}
            department={selected}
            isNew={false}
            notice={creating ? '' : notice}
            onNotice={setNotice}
          />
          <SubDepartmentsPanel key={`${selected.id}-subdepartments`} department={selected} />
          {showSuggestion ? (
            <AlertBanner
              variant="ai"
              className="core-department-suggestion"
              icon="✦"
              title="AI assist"
              description="Example suggestions: QA and Data Engineering. AI recommendations are unavailable in this preview."
              action={
                <>
                  <Button
                    variant="secondary"
                    size="small"
                    disabled
                    title="AI suggestions are unavailable in this preview"
                  >
                    Add both
                  </Button>
                  <Button variant="text" size="small" onClick={() => setShowSuggestion(false)}>
                    Dismiss
                  </Button>
                </>
              }
            />
          ) : null}
        </div>
      </div>
      <AICopilotButton onClick={() => setNotice('AI Copilot is not available in this preview.')} />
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

function DesignationEditor({ designation, isNew = false, notice, onNotice, onCancel }) {
  const [eligibilityEnabled, setEligibilityEnabled] = useState(true);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(designationSchema),
    defaultValues: {
      name: designation.name,
      code: designation.code,
      department: 'Engineering',
      level: designation.level,
      minimum: 1200000,
      maximum: 2200000,
    },
  });
  const onSubmit = handleSubmit(() =>
    onNotice('Preview only: designation changes were not sent or saved.'),
  );

  return (
    <form className="core-panel core-catalog-editor" onSubmit={onSubmit} noValidate>
      <header className="core-panel__header">
        <div>
          <h2>Designation details</h2>
          <p>{designation.name} · sample role details</p>
        </div>
      </header>
      {isNew ? <p className="core-muted">Preview only: changes are not saved.</p> : null}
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
        <Select
          {...register('department')}
          label="Department"
          options={[
            { value: 'Engineering', label: 'Engineering' },
            { value: 'Human Resources', label: 'Human Resources' },
            { value: 'Finance', label: 'Finance' },
          ]}
        />
        <Select
          {...register('level')}
          label="Level (grade)"
          options={[
            { value: 'L5', label: 'L5 · Lead' },
            { value: 'L4', label: 'L4 · Senior' },
            { value: 'L3', label: 'L3 · Mid' },
            { value: 'L2', label: 'L2 · Junior' },
          ]}
          hint="Grades are managed under Job architecture → Grades."
        />
        <TextInput
          {...register('minimum')}
          label="Salary range (CTC per year) · minimum (₹)"
          type="number"
          error={errors.minimum?.message}
        />
        <TextInput
          {...register('maximum')}
          label="Salary range (CTC per year) · maximum (₹)"
          type="number"
          error={errors.maximum?.message}
        />
      </div>
      <div className="core-salary-band" id="grades">
        <span>L4 band: ₹8L to ₹28L</span>
        <span>Current median: ₹16.4L</span>
        <div>
          <i />
        </div>
      </div>
      <div className="core-editor-section">
        <div className="core-editor-section__heading">
          <div>
            <h3>Key responsibilities</h3>
            <p>Shown on job posts and offer letters.</p>
          </div>
          <Button
            variant="ai"
            size="small"
            onClick={() => onNotice('AI drafting is not connected in this preview.')}
          >
            ✦ Draft with AI
          </Button>
        </div>
        <Textarea
          label="Responsibilities"
          rows={4}
          placeholder="Describe the key responsibilities for this role."
        />
      </div>
      <div className="core-editor-section">
        <div className="core-editor-section__heading">
          <div>
            <h3>Eligibility criteria</h3>
            <p>Rules checked when someone is hired or promoted.</p>
          </div>
          <ToggleSwitch
            aria-label="Enable eligibility criteria"
            checked={eligibilityEnabled}
            onChange={(event) => setEligibilityEnabled(event.target.checked)}
          />
        </div>
        {eligibilityEnabled ? (
          <div className="core-form-grid">
            <TextInput label="Minimum age" type="number" placeholder="18 years" />
            <TextInput label="Maximum age" type="number" placeholder="45 years" />
            <TextInput label="Experience" placeholder="5 to 9 years" />
            <TextInput
              label="Hiring budget per position"
              type="number"
              placeholder="₹14,00,000 to ₹20,00,000"
            />
          </div>
        ) : null}
      </div>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
      <footer className={isNew ? 'core-drawer-footer' : 'core-form-footer'}>
        <Button
          variant="secondary"
          onClick={
            isNew
              ? onCancel
              : () =>
                  onNotice(
                    'Discard is available in the connected product; no changes have been saved.',
                  )
          }
        >
          {isNew ? 'Cancel' : 'Discard'}
        </Button>
        <Button type="submit">Save designation</Button>
      </footer>
    </form>
  );
}

export function DesignationsPage() {
  const [selected, setSelected] = useState({
    name: 'Senior Software Engineer',
    code: 'SSE',
    level: 'L4',
  });
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');
  const groups = designationGroups
    .map((group) => ({
      ...group,
      titles: group.titles.filter((title) => title.toLowerCase().includes(query.toLowerCase())),
    }))
    .filter((group) => group.titles.length);

  return (
    <section className="core-page">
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
      <p className="core-step-caption">Step 5 of 6 · Career architect · +100 pts · 300 / 600 pts</p>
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
              <p>
                {group.level} · {group.name}
              </p>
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
                  <small>
                    {title === 'Senior Software Engineer' ? '18 employees' : 'Sample role'}
                  </small>
                </button>
              ))}
            </div>
          ))}
          {!groups.length ? (
            <p className="core-empty-message">No designations match your search.</p>
          ) : null}
        </section>
        <DesignationEditor
          key={`${selected.name}-${selected.code}`}
          designation={selected}
          notice={creating ? '' : notice}
          onNotice={setNotice}
        />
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
  const [notice, setNotice] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(locationSchema), defaultValues: { name: '', code: '' } });
  const isState = kind === 'state';

  return (
    <form
      className="core-drawer-form"
      onSubmit={handleSubmit(() => setNotice(`Preview only: this ${kind} was not added or saved.`))}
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
          <TextInput {...register('gst')} label="GST code" />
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
      <p className="core-muted">Preview only: changes are not saved.</p>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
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

  const updateTax = (shortCode, key, value) => {
    setStates((current) =>
      current.map((state) => (state.shortCode === shortCode ? { ...state, [key]: value } : state)),
    );
    setNotice('Preview only: tax settings are changed in this view and are not saved.');
  };
  const columns = [
    { key: 'name', header: 'State', accessor: 'name' },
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
          aria-label={`Edit ${state.name}`}
          onClick={() =>
            setNotice(`${state.name} details are visible in preview; no changes were saved.`)
          }
        >
          Edit
        </Button>
      ),
    },
  ];

  return (
    <section className="core-page">
      <PageHeader
        title="Countries and states"
        description="Where you operate. State rules decide Professional Tax and Labour Welfare Fund deductions in payroll."
        actions={
          <>
            <Button variant="secondary" onClick={() => setAdding('country')}>
              ＋ Another country
            </Button>
            <Button onClick={() => setAdding('country')}>＋ Add country</Button>
          </>
        }
      />
      <p className="core-step-caption">Step 6 of 6 · Compliance ready · 300 / 600 pts</p>
      <section className="core-panel core-country-card">
        <header className="core-panel__header">
          <div>
            <h2>
              India <span className="core-pill core-pill--blue">Default</span>
            </h2>
            <p>
              Country details · Used for currency, nationality, date and time across your workspace.
            </p>
          </div>
          <Button
            size="small"
            variant="secondary"
            onClick={() => setNotice('Country setup cannot be saved from this preview.')}
          >
            Edit country
          </Button>
        </header>
        <div className="core-form-grid core-country-details">
          <TextInput label="Default country" value="India" readOnly />
          <TextInput label="Country code" value="IN" readOnly hint="ISO 2-letter code." />
          <TextInput label="Nationality" value="Indian" readOnly />
          <TextInput label="Currency" value="Indian Rupee (INR)" readOnly />
          <TextInput label="Currency symbol" value="₹" readOnly />
          <TextInput label="Time zone" value="(UTC+05:30) Asia/Kolkata" readOnly />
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
        <p className="core-muted">
          PT and LWF settings below are preview toggles only; payroll rules are not updated.
        </p>
        <DataTable
          caption="States, tax settings and employee totals"
          columns={columns}
          rows={states}
          rowKey="shortCode"
        />
      </section>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
      <div className="core-ai-note">
        <strong>AI assist check</strong>
        <span>2 departments still have no head. Assign one before continuing.</span>
        <button
          type="button"
          onClick={() =>
            setNotice('Department head recommendations are not connected in this preview.')
          }
        >
          Assign heads
        </button>
      </div>
      <Drawer
        open={adding !== null}
        title={adding === 'state' ? 'Add state' : 'Add country'}
        description="Preview only"
        onClose={() => setAdding(null)}
      >
        {adding ? <LocationEditor kind={adding} onCancel={() => setAdding(null)} /> : null}
      </Drawer>
    </section>
  );
}
