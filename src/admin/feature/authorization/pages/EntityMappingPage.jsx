import { useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import buildingIcon from '@iconify-icons/lucide/building-2';
import usersIcon from '@iconify-icons/lucide/users';
import eyeIcon from '@iconify-icons/lucide/eye';
import pencilIcon from '@iconify-icons/lucide/pencil';
import trashIcon from '@iconify-icons/lucide/trash-2';
import searchIcon from '@iconify-icons/lucide/search';
import refreshIcon from '@iconify-icons/lucide/refresh-cw';
import mapPinIcon from '@iconify-icons/lucide/map-pin';
import networkIcon from '@iconify-icons/lucide/network';
import downloadIcon from '@iconify-icons/lucide/download';
import saveIcon from '@iconify-icons/lucide/save';
import shieldIcon from '@iconify-icons/lucide/shield';
import zapIcon from '@iconify-icons/lucide/zap';
import chevronLeftIcon from '@iconify-icons/lucide/chevron-left';
import chevronRightIcon from '@iconify-icons/lucide/chevron-right';
import arrowRightIcon from '@iconify-icons/lucide/arrow-right';
import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Select } from '@/shared/components/forms/Select';
import { MultiSelect } from '@/shared/components/forms/AdvancedSelect';
import { CalendarPicker } from '@/shared/components/forms/CalendarPicker';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { AuthorizationPageHeader } from '@/admin/feature/authorization/components/AuthorizationPageHeader';
import '@/admin/feature/authorization/components/role-access.css';

const previewEntities = [
  {
    id: 1,
    type: 'Company',
    name: 'Radiant Technologies Pvt. Ltd.',
    users: 248,
    status: 'Active',
    description: 'Head Office Entity for all business operations',
  },
  {
    id: 2,
    type: 'Business Unit',
    name: 'Product Development',
    users: 120,
    status: 'Active',
    description: 'Product engineering and development teams',
  },
  {
    id: 3,
    type: 'Business Unit',
    name: 'Sales & Marketing',
    users: 85,
    status: 'Active',
    description: 'Sales and marketing operations',
  },
  {
    id: 4,
    type: 'Location',
    name: 'Pune Head Office',
    users: 210,
    status: 'Active',
    description: 'Primary office location in Pune',
  },
  {
    id: 5,
    type: 'Location',
    name: 'Bangalore Office',
    users: 78,
    status: 'Active',
    description: 'Regional office in Bangalore',
  },
  {
    id: 6,
    type: 'Department',
    name: 'Engineering',
    users: 150,
    status: 'Active',
    description: 'Engineering department',
  },
  {
    id: 7,
    type: 'Department',
    name: 'HR',
    users: 60,
    status: 'Active',
    description: 'Human Resources department',
  },
  {
    id: 8,
    type: 'Department',
    name: 'Finance',
    users: 55,
    status: 'Inactive',
    description: 'Finance department',
  },
  {
    id: 9,
    type: 'Project',
    name: 'HRMS Next Gen',
    users: 72,
    status: 'Active',
    description: 'HRMS Next Gen project team',
  },
  {
    id: 10,
    type: 'Project',
    name: 'AI Transformation',
    users: 65,
    status: 'Active',
    description: 'AI Transformation project team',
  },
  {
    id: 11,
    type: 'Department',
    name: 'Operations',
    users: 42,
    status: 'Active',
    description: 'Business operations department',
  },
  {
    id: 12,
    type: 'Project',
    name: 'Compliance Review',
    users: 34,
    status: 'Inactive',
    description: 'Compliance review project team',
  },
];

const previewUsers = [
  { initials: 'AM', name: 'Alex Morgan' },
  { initials: 'JW', name: 'Jamie Wilson' },
  { initials: 'SK', name: 'Sam Kim' },
  { initials: 'PR', name: 'Priya Rao' },
  { initials: 'TC', name: 'Taylor Chen' },
];

const previewOrganizations = ['Northwind Logistics', 'Northwind Freight'];

const typeIcons = {
  Company: buildingIcon,
  'Business Unit': buildingIcon,
  Location: mapPinIcon,
  Department: networkIcon,
  Project: networkIcon,
};

const entityTypeOrder = ['Company', 'Business Unit', 'Location', 'Department', 'Project'];
const initialFilters = { type: '', entity: '', user: 'all', status: 'Active', query: '' };
const pageSize = 10;

function EntityMappingPreview() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [selectedId, setSelectedId] = useState(previewEntities[0].id);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ key: 'type', direction: 'asc' });
  const [mappingEditor, setMappingEditor] = useState(null);
  const [mappingForm, setMappingForm] = useState({
    employees: [],
    organization: '',
    entity: previewEntities[0].name,
    accessRole: 'View Access',
    isDefault: true,
    effectiveFrom: '2027-01-01',
    effectiveTo: '2027-12-31',
    indefinite: false,
  });

  const filteredEntities = useMemo(() => {
    let rows = [...previewEntities];
    if (appliedFilters) {
      const { type, entity, user, status, query } = appliedFilters;
      if (type) rows = rows.filter((row) => row.type === type);
      if (entity) rows = rows.filter((row) => row.name === entity);
      if (user === 'under-100') rows = rows.filter((row) => row.users < 100);
      if (user === '100-plus') rows = rows.filter((row) => row.users >= 100);
      if (status) rows = rows.filter((row) => row.status === status);
      if (query.trim()) {
        const normalizedQuery = query.trim().toLowerCase();
        rows = rows.filter(
          (row) =>
            row.type.toLowerCase().includes(normalizedQuery) ||
            row.name.toLowerCase().includes(normalizedQuery),
        );
      }
    }

    return rows.sort((left, right) => {
      const leftValue =
        sort.key === 'type' ? entityTypeOrder.indexOf(left.type) : left[sort.key].toLowerCase();
      const rightValue =
        sort.key === 'type' ? entityTypeOrder.indexOf(right.type) : right[sort.key].toLowerCase();
      if (leftValue < rightValue) return sort.direction === 'asc' ? -1 : 1;
      if (leftValue > rightValue) return sort.direction === 'asc' ? 1 : -1;
      return left.id - right.id;
    });
  }, [appliedFilters, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredEntities.length / pageSize));
  const visibleEntities = filteredEntities.slice((page - 1) * pageSize, page * pageSize);
  const selectedEntity =
    filteredEntities.find((entity) => entity.id === selectedId) ?? visibleEntities[0] ?? null;
  const firstVisible = filteredEntities.length ? (page - 1) * pageSize + 1 : 0;
  const lastVisible = Math.min(page * pageSize, filteredEntities.length);

  function applyFilters(event) {
    event.preventDefault();
    setAppliedFilters(filters);
    setPage(1);
    const firstMatch = previewEntities.find((entity) => {
      if (filters.type && entity.type !== filters.type) return false;
      if (filters.entity && entity.name !== filters.entity) return false;
      if (filters.user === 'under-100' && entity.users >= 100) return false;
      if (filters.user === '100-plus' && entity.users < 100) return false;
      if (filters.status && entity.status !== filters.status) return false;
      const query = filters.query.trim().toLowerCase();
      return (
        !query ||
        entity.type.toLowerCase().includes(query) ||
        entity.name.toLowerCase().includes(query)
      );
    });
    if (firstMatch) setSelectedId(firstMatch.id);
  }

  function resetFilters() {
    setFilters({ ...initialFilters, status: '' });
    setAppliedFilters(null);
    setPage(1);
    setSelectedId(previewEntities[0].id);
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function toggleSort(key) {
    setSort((current) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  }

  function openMappingEditor(entity) {
    setSelectedId(entity.id);
    setMappingForm({
      employees: [],
      organization: '',
      entity: entity.name,
      accessRole: 'View Access',
      isDefault: true,
      effectiveFrom: '2027-01-01',
      effectiveTo: '2027-12-31',
      indefinite: false,
    });
    setMappingEditor(entity);
  }

  function resetMappingForm() {
    setMappingForm({
      employees: [],
      organization: '',
      entity: mappingEditor?.name ?? previewEntities[0].name,
      accessRole: 'View Access',
      isDefault: true,
      effectiveFrom: '2027-01-01',
      effectiveTo: '2027-12-31',
      indefinite: false,
    });
  }

  function updateMappingForm(key, value) {
    setMappingForm((current) => ({ ...current, [key]: value }));
  }

  function saveMapping(event) {
    event.preventDefault();
    previewAction(`Mapping for ${mappingEditor?.name ?? 'entity'} updated in preview`);
    setMappingEditor(null);
  }

  function previewAction(title) {
    showToast({
      type: 'information',
      title,
      description: 'This action is a preview and does not change saved authorization settings.',
    });
  }

  const mappingEntity = previewEntities.find((entity) => entity.name === mappingForm.entity);
  const entityOptions = previewEntities.filter(
    (entity) => !filters.type || entity.type === filters.type,
  );

  return (
    <div className="entity-mapping">
      <form className="entity-mapping__filters" onSubmit={applyFilters}>
        <div className="entity-mapping__filter">
          <Select
            label="Entity Type"
            aria-label="Entity Type"
            placeholder={null}
            value={filters.type}
            onChange={(value) => {
              updateFilter('type', value);
              updateFilter('entity', '');
            }}
            options={[
              { value: '', label: 'All Entities' },
              ...Object.keys(typeIcons).map((type) => ({ value: type, label: type })),
            ]}
          />
        </div>
        <div className="entity-mapping__filter">
          <Select
            label="Entity"
            aria-label="Entity"
            placeholder={null}
            value={filters.entity}
            onChange={(value) => updateFilter('entity', value)}
            options={[
              { value: '', label: 'All Entities' },
              ...entityOptions.map((entity) => ({ value: entity.name, label: entity.name })),
            ]}
          />
        </div>
        <div className="entity-mapping__filter">
          <Select
            label="User"
            aria-label="User"
            placeholder={null}
            value={filters.user}
            onChange={(value) => updateFilter('user', value)}
            options={[
              { value: 'all', label: 'All Users' },
              { value: 'under-100', label: 'Under 100 Users' },
              { value: '100-plus', label: '100+ Users' },
            ]}
          />
        </div>
        <div className="entity-mapping__filter">
          <Select
            label="Status"
            aria-label="Status"
            placeholder={null}
            value={filters.status}
            onChange={(value) => updateFilter('status', value)}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'Active', label: 'Active' },
              { value: 'Inactive', label: 'Inactive' },
            ]}
          />
        </div>
        <label className="entity-mapping__search">
          <span className="sr-only">Search entity mappings</span>
          <Icon icon={searchIcon} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search entity mappings"
            placeholder="Search entities"
            value={filters.query}
            onChange={(event) => updateFilter('query', event.target.value)}
          />
        </label>
        <Button type="submit" icon={<Icon icon={searchIcon} />}>
          Search
        </Button>
        <Button variant="secondary" icon={<Icon icon={refreshIcon} />} onClick={resetFilters}>
          Reset
        </Button>
      </form>

      <div className="entity-mapping__layout">
        <Card className="entity-mapping__list-card">
          <div className="entity-mapping__table-scroll">
            <table aria-label="Entity mappings" className="entity-mapping__table">
              <thead>
                <tr>
                  <th scope="col">
                    <button type="button" onClick={() => toggleSort('type')}>
                      Entity Type{' '}
                      <span aria-hidden="true">
                        {sort.key === 'type' ? (sort.direction === 'asc' ? '↗' : '↙') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th scope="col">
                    <button type="button" onClick={() => toggleSort('name')}>
                      Entity Name{' '}
                      <span aria-hidden="true">
                        {sort.key === 'name' ? (sort.direction === 'asc' ? '↗' : '↙') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th scope="col">Mapped Users</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleEntities.map((entity) => (
                  <tr
                    key={entity.id}
                    className={entity.id === selectedEntity?.id ? 'is-selected' : undefined}
                    onClick={() => setSelectedId(entity.id)}
                  >
                    <td>
                      <Icon
                        className={`entity-mapping__type-icon entity-mapping__type-icon--${entity.type.toLowerCase().replaceAll(' ', '-')}`}
                        icon={typeIcons[entity.type]}
                        aria-hidden="true"
                      />
                      {entity.type}
                    </td>
                    <td>{entity.name}</td>
                    <td>{entity.users} Users</td>
                    <td>
                      <StatusChip variant={entity.status === 'Active' ? 'success' : 'error'}>
                        {entity.status}
                      </StatusChip>
                    </td>
                    <td>
                      <div className="entity-mapping__row-actions">
                        <button
                          type="button"
                          aria-label={`View ${entity.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedId(entity.id);
                          }}
                        >
                          <Icon icon={eyeIcon} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit ${entity.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            openMappingEditor(entity);
                          }}
                        >
                          <Icon
                            icon={pencilIcon}
                            className="action-icon--edit"
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          className="entity-mapping__delete-action"
                          aria-label={`Delete ${entity.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            previewAction('Delete is unavailable in preview');
                          }}
                        >
                          <Icon
                            icon={trashIcon}
                            className="action-icon--delete"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!visibleEntities.length ? (
                  <tr>
                    <td className="entity-mapping__no-results" colSpan="5">
                      No entities match these filters.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <footer className="entity-mapping__table-footer">
            <span>
              Showing {firstVisible} to {lastVisible} of {filteredEntities.length} entries
            </span>
            <nav aria-label="Entity mapping pages" className="entity-mapping__pagination">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page === 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <Icon icon={chevronLeftIcon} aria-hidden="true" />
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                <button
                  type="button"
                  key={pageNumber}
                  aria-label={`Page ${pageNumber}`}
                  aria-current={pageNumber === page ? 'page' : undefined}
                  className={pageNumber === page ? 'is-current' : undefined}
                  onClick={() => setPage(pageNumber)}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                aria-label="Next page"
                disabled={page === totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                <Icon icon={chevronRightIcon} aria-hidden="true" />
              </button>
            </nav>
          </footer>
        </Card>

        <Card className="entity-mapping__details-card">
          {selectedEntity ? (
            <>
              <header className="entity-mapping__details-heading">
                <span className="entity-mapping__details-icon">
                  <Icon icon={buildingIcon} aria-hidden="true" />
                </span>
                <h2>Entity Details</h2>
                <Button
                  variant="secondary"
                  size="small"
                  icon={<Icon icon={pencilIcon} className="action-icon--edit" />}
                  onClick={() => openMappingEditor(selectedEntity)}
                >
                  Edit
                </Button>
              </header>
              <dl className="entity-mapping__details">
                <div>
                  <dt>Entity Type</dt>
                  <dd>{selectedEntity.type}</dd>
                </div>
                <div>
                  <dt>Entity Name</dt>
                  <dd>{selectedEntity.name}</dd>
                </div>
                <div>
                  <dt>Description</dt>
                  <dd>{selectedEntity.description}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    <StatusChip variant={selectedEntity.status === 'Active' ? 'success' : 'error'}>
                      {selectedEntity.status}
                    </StatusChip>
                  </dd>
                </div>
              </dl>
              <section className="entity-mapping__mapped-users">
                <header>
                  <h3>
                    <Icon icon={usersIcon} aria-hidden="true" /> Mapped Users (
                    {selectedEntity.users})
                  </h3>
                  <button
                    type="button"
                    onClick={() => previewAction('View all users is unavailable in preview')}
                  >
                    View All <Icon icon={arrowRightIcon} aria-hidden="true" />
                  </button>
                </header>
                <div
                  className="entity-mapping__avatars"
                  aria-label={`Sample of ${selectedEntity.users} mapped users`}
                >
                  {previewUsers.map((user, index) => (
                    <span
                      className={`entity-mapping__avatar entity-mapping__avatar--${index + 1}`}
                      key={user.name}
                      title={user.name}
                    >
                      {user.initials}
                    </span>
                  ))}
                  {selectedEntity.users > previewUsers.length ? (
                    <span className="entity-mapping__avatar-count">
                      +{selectedEntity.users - previewUsers.length}
                    </span>
                  ) : null}
                </div>
              </section>
              <section className="entity-mapping__quick-actions">
                <h3>
                  <Icon icon={zapIcon} aria-hidden="true" /> Quick Actions
                </h3>
                <div>
                  <Button
                    variant="secondary"
                    icon={<Icon icon={usersIcon} />}
                    onClick={() => previewAction('Map Users is unavailable in preview')}
                  >
                    Map Users
                  </Button>
                  <Button
                    variant="secondary"
                    icon={<Icon icon={shieldIcon} />}
                    onClick={() => previewAction('Manage Access is unavailable in preview')}
                  >
                    Manage Access
                  </Button>
                  <Button
                    variant="secondary"
                    icon={<Icon icon={networkIcon} />}
                    onClick={() => previewAction('View Hierarchy is unavailable in preview')}
                  >
                    View Hierarchy
                  </Button>
                  <Button
                    variant="secondary"
                    icon={<Icon icon={downloadIcon} />}
                    onClick={() => previewAction('Export is unavailable in preview')}
                  >
                    Export
                  </Button>
                </div>
              </section>
            </>
          ) : (
            <EmptyState
              title="No entity selected"
              description="Choose an entity to see its details."
            />
          )}
        </Card>
      </div>
      <Drawer
        open={Boolean(mappingEditor)}
        title="Mapping Details"
        description="Preview only; entity options are not filtered by organization."
        onClose={() => setMappingEditor(null)}
      >
        {mappingEditor ? (
          <form className="entity-mapping__editor" onSubmit={saveMapping}>
            <div className="entity-mapping__editor-grid">
              <Select
                label="Organization"
                required
                placeholder="Select organization"
                value={mappingForm.organization}
                onChange={(value) => updateMappingForm('organization', value)}
                options={previewOrganizations.map((name) => ({ value: name, label: name }))}
              />
              <Select
                label="Entity"
                aria-label="Mapping Entity"
                required
                value={mappingForm.entity}
                onChange={(value) => updateMappingForm('entity', value)}
                options={previewEntities.map((entity) => ({
                  value: entity.name,
                  label: entity.name,
                }))}
              />
            </div>

            <MultiSelect
              label="Select Employee(s)"
              aria-label="Select Employee(s)"
              required
              value={mappingForm.employees}
              onChange={(value) => updateMappingForm('employees', value)}
              options={previewUsers.map((user) => ({ value: user.name, label: user.name }))}
            />

            <section
              className="entity-mapping__selected-details"
              aria-label="Selected Entity Details"
            >
              <span className="entity-mapping__selected-details-icon">
                <Icon icon={shieldIcon} aria-hidden="true" />
              </span>
              <div>
                <strong>Selected Entity Details</strong>
                <span>{mappingForm.entity}</span>
              </div>
              <div className="entity-mapping__total-users">
                <Icon icon={usersIcon} aria-hidden="true" />
                <span>
                  <small>Total Users in Entity</small>
                  <strong>{mappingEntity?.users}</strong>
                </span>
              </div>
            </section>

            <div className="entity-mapping__editor-grid">
              <Select
                label="Access Role"
                aria-label="Access Role"
                required
                value={mappingForm.accessRole}
                onChange={(value) => updateMappingForm('accessRole', value)}
                options={[
                  { value: 'View Access', label: 'View Access' },
                  { value: 'Edit Access', label: 'Edit Access' },
                  { value: 'Full Access', label: 'Full Access' },
                ]}
              />
              <div className="entity-mapping__default-field">
                <span className="field__label">Default Entity</span>
                <ToggleSwitch
                  label="This will be set as default entity for the selected users."
                  checked={mappingForm.isDefault}
                  onChange={(event) => updateMappingForm('isDefault', event.target.checked)}
                />
              </div>
            </div>

            <div className="entity-mapping__editor-grid entity-mapping__dates">
              <CalendarPicker
                mode="date"
                label="Effective From"
                required
                value={mappingForm.effectiveFrom}
                onChange={(value) => updateMappingForm('effectiveFrom', value)}
              />
              <CalendarPicker
                mode="date"
                label="Effective To"
                required={!mappingForm.indefinite}
                disabled={mappingForm.indefinite}
                value={mappingForm.effectiveTo}
                onChange={(value) => updateMappingForm('effectiveTo', value)}
              />
              <Checkbox
                label="Indefinite"
                checked={mappingForm.indefinite}
                onChange={(event) => updateMappingForm('indefinite', event.target.checked)}
              />
            </div>

            <footer className="entity-mapping__editor-actions">
              <Button
                variant="secondary"
                icon={<Icon icon={refreshIcon} />}
                onClick={resetMappingForm}
              >
                Reset
              </Button>
              <Button type="submit" icon={<Icon icon={saveIcon} />}>
                Save Mapping
              </Button>
            </footer>
          </form>
        ) : null}
      </Drawer>
    </div>
  );
}

export default function EntityMappingPage() {
  return (
    <div className="authorization-mapping authorization-mapping--entity">
      <AuthorizationPageHeader
        currentTab="entity"
        title="Entity Mapping"
        description="Map roles and permissions to organization entities."
        icon={<Icon icon={buildingIcon} />}
      />
      <EntityMappingPreview />
    </div>
  );
}
