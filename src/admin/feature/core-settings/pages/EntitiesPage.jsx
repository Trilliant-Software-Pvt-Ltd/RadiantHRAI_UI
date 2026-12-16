import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput } from '@/shared/components/forms/TextInput';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { Select } from '@/shared/components/forms/Select';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { Button } from '@/shared/components/ui/Button';
import { AICopilotButton } from '@/shared/components/ui/AICopilotButton';
import { Tabs } from '@/shared/components/ui/Tabs';
import { DataTable } from '@/shared/components/tables/DataTable';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import {
  operatingStates,
  organizationUnits,
} from '@/admin/feature/core-settings/data/coreSettingsData';

import { entitySchema } from '@/admin/validations/core-settings/schemas';

function StructureIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="5" r="2" />
      <circle cx="5" cy="18" r="2" />
      <circle cx="19" cy="18" r="2" />
      <path d="M12 7v5M5 16v-4h14v4" />
    </svg>
  );
}

export default function EntitiesPage() {
  const [selectedId, setSelectedId] = useState(organizationUnits[0].id);
  const [search, setSearch] = useState('');
  const [selectedTab, setSelectedTab] = useState('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerKind, setDrawerKind] = useState('entity');
  const [notice, setNotice] = useState('');
  const selectedEntity =
    organizationUnits.find((unit) => unit.id === selectedId) ?? organizationUnits[0];
  const filteredUnits = useMemo(() => {
    const query = search.trim().toLowerCase();
    return organizationUnits.filter(
      (unit) =>
        !query ||
        unit.name.toLowerCase().includes(query) ||
        unit.children.some((child) => child.name.toLowerCase().includes(query)),
    );
  }, [search]);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(entitySchema),
    defaultValues: {
      name: '',
      code: '',
      sameAddress: false,
      address: '',
      pinCode: '',
      city: '',
      state: '',
      phone: '',
      email: '',
      useOrganizationBranding: true,
    },
  });
  const sameAddress = useWatch({ control, name: 'sameAddress' });
  const useOrganizationBranding = useWatch({ control, name: 'useOrganizationBranding' });

  const showPreviewNotice = handleSubmit(() => {
    setNotice('Preview only: this entity was not added or saved.');
  });

  const openDrawer = (kind) => {
    setNotice('');
    reset();
    setDrawerKind(kind);
    setDrawerOpen(true);
  };
  const subEntities = selectedEntity.children.filter((child) => child.kind === 'Sub-entity');
  const columns = [
    { key: 'name', header: 'Sub-entity', accessor: 'name' },
    { key: 'head', header: 'Head', render: () => '—' },
    { key: 'cells', header: 'Cells', render: () => '—' },
    { key: 'employees', header: 'Employees', render: () => '—' },
    {
      key: 'status',
      header: 'Status',
      render: () => <span className="core-pill core-pill--success">Active</span>,
    },
  ];

  return (
    <section className="core-page core-page--entity">
      <SetupProgress
        step={2}
        icon={<StructureIcon />}
        previous={{ label: 'Company profile', to: '/core-settings/company-profile' }}
        next={{ label: 'Departments', to: '/core-settings/departments' }}
      />
      <header className="core-page-heading">
        <div>
          <h1>Entities, sub-entities and cells</h1>
          <p>Build your structure as a tree. Select a unit to preview its details.</p>
        </div>
        <div className="core-button-row">
          <Button
            variant="secondary"
            onClick={() => setNotice('Export is not connected in this preview.')}
          >
            Export
          </Button>
          <Button onClick={() => openDrawer('entity')}>＋ Add entity</Button>
        </div>
      </header>

      <div className="core-entity-layout">
        <section className="core-panel core-entity-tree">
          <SearchInput
            className="core-search-field"
            label="Search units"
            icon={<span className="core-search-icon" />}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search units"
          />
          <div className="core-tree">
            <div className="core-tree-root">
              <span aria-hidden="true">⌄</span>
              <span className="core-tree-root__icon" aria-hidden="true">
                ▤
              </span>
              <strong>Northwind Logistics</strong>
            </div>
            {filteredUnits.map((unit) => (
              <div className="core-tree-group" key={unit.id}>
                <button
                  className={`core-tree-item${selectedId === unit.id ? ' is-selected' : ''}`}
                  type="button"
                  onClick={() => {
                    setSelectedId(unit.id);
                    setSelectedTab('overview');
                  }}
                >
                  <span className="core-tree-item__chevron" aria-hidden="true">
                    ⌄
                  </span>
                  <span className="core-tree-item__icon" aria-hidden="true">
                    <StructureIcon />
                  </span>
                  <strong>{unit.name}</strong>
                  <small>
                    {unit.children.filter((child) => child.kind === 'Sub-entity').length}
                  </small>
                </button>
                {unit.children.map((child) => (
                  <button
                    className={`core-tree-item core-tree-item--child${child.kind === 'Cell' ? ' core-tree-item--cell' : ''}`}
                    key={child.id}
                    type="button"
                    onClick={() =>
                      setNotice(`${child.name} is shown as a sample ${child.kind.toLowerCase()}.`)
                    }
                  >
                    <span className="core-tree-item__icon" aria-hidden="true">
                      {child.kind === 'Cell' ? '◈' : '▤'}
                    </span>
                    <span>{child.name}</span>
                  </button>
                ))}
              </div>
            ))}
            {!filteredUnits.length ? (
              <p className="core-empty-message">No units match your search.</p>
            ) : null}
          </div>
          <div className="core-legend">
            <span>Entity</span>
            <span>Sub-entity</span>
            <span>Cell</span>
          </div>
        </section>

        <div className="core-entity-content">
          <section className="core-panel core-entity-detail">
            <header className="core-panel__header">
              <div className="core-entity-heading">
                <span className="core-entity-heading__icon">
                  <StructureIcon />
                </span>
                <div>
                  <span className="core-entity-type">Entity</span>
                  <h2>{selectedEntity.name}</h2>
                </div>
              </div>
              <div className="core-button-row">
                <Button
                  size="small"
                  variant="secondary"
                  onClick={() => setNotice('Editing is not available in this preview.')}
                >
                  Edit
                </Button>
                <Button size="small" variant="secondary" onClick={() => openDrawer('sub-entity')}>
                  ＋ Add sub-entity
                </Button>
              </div>
            </header>
            <Tabs
              label="Entity details"
              value={selectedTab}
              onChange={setSelectedTab}
              tabs={[
                { id: 'overview', label: 'Overview' },
                {
                  id: 'sub-entities',
                  label: `Sub-entities (${selectedEntity.children.filter((child) => child.kind === 'Sub-entity').length})`,
                },
                {
                  id: 'cells',
                  label: `Cells (${selectedEntity.children.filter((child) => child.kind === 'Cell').length})`,
                },
                { id: 'history', label: 'History' },
              ]}
            />
            {selectedTab === 'overview' ? (
              <div className="core-detail-grid">
                <div>
                  <span>Organization</span>
                  <strong>Northwind Logistics</strong>
                </div>
                <div>
                  <span>Entity code</span>
                  <strong>{selectedEntity.code}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>
                    <span className="core-pill core-pill--success">Active</span>
                  </strong>
                </div>
                <div>
                  <span>Address</span>
                  <strong>{selectedEntity.address}</strong>
                </div>
                <div>
                  <span>Phone</span>
                  <strong>Not available in preview</strong>
                </div>
                <div>
                  <span>Email</span>
                  <strong>Not available in preview</strong>
                </div>
                <div>
                  <span>Website</span>
                  <strong>Not available in preview</strong>
                </div>
                <div>
                  <span>Logo</span>
                  <strong>Uses organization logo</strong>
                </div>
                <div>
                  <span>Employees</span>
                  <strong>Not available in preview</strong>
                </div>
              </div>
            ) : null}
            {selectedTab === 'sub-entities' || selectedTab === 'cells' ? (
              <div className="core-child-list">
                {selectedEntity.children
                  .filter(
                    (child) => child.kind === (selectedTab === 'cells' ? 'Cell' : 'Sub-entity'),
                  )
                  .map((child) => (
                    <div className="core-child-row" key={child.id}>
                      <span>{child.name}</span>
                      <span>{child.kind}</span>
                      <Button
                        variant="text"
                        size="small"
                        onClick={() =>
                          setNotice(`${child.name} is sample content. Changes are not saved.`)
                        }
                      >
                        Edit
                      </Button>
                    </div>
                  ))}
                {!selectedEntity.children.some(
                  (child) => child.kind === (selectedTab === 'cells' ? 'Cell' : 'Sub-entity'),
                ) ? (
                  <p className="core-empty-message">No units in this section.</p>
                ) : null}
              </div>
            ) : null}
            {selectedTab === 'history' ? (
              <p className="core-empty-message">No history is available in preview mode.</p>
            ) : null}
          </section>
          {selectedTab === 'overview' ? (
            <section className="core-panel core-entity-subentities">
              <header className="core-panel__header">
                <div>
                  <h2>Sub-entities</h2>
                  <p>Teams or sites that sit inside this entity. Sample data only.</p>
                </div>
                <Button size="small" variant="secondary" onClick={() => openDrawer('sub-entity')}>
                  ＋ Add
                </Button>
              </header>
              <DataTable
                columns={columns}
                rows={subEntities}
                rowKey="id"
                caption="Sample sub-entities"
                emptyMessage="No sub-entities in this preview."
              />
            </section>
          ) : null}
        </div>
      </div>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
      <AICopilotButton onClick={() => setNotice('AI Copilot is not available in this preview.')} />

      <Drawer
        open={drawerOpen}
        backdropClassName="core-entity-drawer-backdrop"
        title={`Add ${drawerKind}`}
        description={`Under ${drawerKind === 'entity' ? 'Northwind Logistics' : selectedEntity.name}`}
        onClose={() => setDrawerOpen(false)}
      >
        <form className="core-drawer-form" onSubmit={showPreviewNotice} noValidate>
          <p className="core-drawer-section-title">Entity details</p>
          <Select
            label="Organization"
            value="northwind"
            disabled
            options={[{ value: 'northwind', label: 'Northwind Logistics' }]}
            hint="Locked because you are adding from this organization."
          />
          <div className="core-drawer-grid">
            <TextInput
              {...register('name')}
              label={`${drawerKind === 'entity' ? 'Entity' : 'Sub-entity'} name`}
              required
              placeholder="e.g. Baner"
              error={errors.name?.message}
            />
            <TextInput
              {...register('code')}
              label={`${drawerKind === 'entity' ? 'Entity' : 'Sub-entity'} code`}
              required
              placeholder="e.g. NWL-PUN"
              hint="Editable code for this entity."
              error={errors.code?.message}
            />
          </div>
          <Checkbox {...register('sameAddress')} label="Same address as organization" />
          {sameAddress ? (
            <p className="core-muted">
              Organization address is not available in this preview; nothing is saved.
            </p>
          ) : (
            <>
              <TextInput
                {...register('address')}
                label="Address line 1"
                required
                placeholder="Building, street"
                error={errors.address?.message}
              />
              <div className="core-drawer-grid core-drawer-grid--three">
                <TextInput
                  {...register('pinCode')}
                  label="PIN code"
                  required
                  inputMode="numeric"
                  placeholder="411045"
                  error={errors.pinCode?.message}
                />
                <TextInput
                  {...register('city')}
                  label="City"
                  required
                  error={errors.city?.message}
                />
                <Select
                  {...register('state')}
                  label="State"
                  required
                  options={operatingStates.map((state) => ({
                    value: state.shortCode,
                    label: state.name,
                  }))}
                  error={errors.state?.message}
                />
              </div>
            </>
          )}
          <p className="core-drawer-section-title">Contact</p>
          <div className="core-drawer-grid">
            <TextInput
              {...register('phone')}
              label="Phone number"
              required
              type="tel"
              placeholder="+91"
              error={errors.phone?.message}
            />
            <TextInput
              {...register('email')}
              label="Email"
              required
              type="email"
              placeholder="name@company.com"
              error={errors.email?.message}
            />
          </div>
          <p className="core-drawer-section-title">Branding</p>
          <div className="core-drawer-branding">
            <Checkbox
              {...register('useOrganizationBranding')}
              label="Use organization logo and website"
            />
            <p>Untick to add a separate logo and website for this entity.</p>
          </div>
          {!useOrganizationBranding ? (
            <>
              <TextInput
                label="Logo"
                type="file"
                accept="image/png,image/jpeg"
                disabled
                hint="Logo upload is unavailable in this preview."
              />
              <TextInput
                {...register('website')}
                label="Website"
                type="url"
                placeholder="https://"
              />
            </>
          ) : null}
          <p className="core-muted">Preview only: changes are not saved.</p>
          {notice ? (
            <p className="core-inline-notice" role="status">
              {notice}
            </p>
          ) : null}
          <footer className="core-drawer-footer">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            {drawerKind === 'entity' ? (
              <Button
                variant="secondary"
                onClick={() =>
                  setNotice('Preview only: save the entity before adding a sub-entity.')
                }
              >
                Save and add sub-entity
              </Button>
            ) : null}
            <Button type="submit">Save {drawerKind}</Button>
          </footer>
        </form>
      </Drawer>
    </section>
  );
}
