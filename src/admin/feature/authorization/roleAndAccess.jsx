import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import usersIcon from '@iconify-icons/lucide/users';
import gridIcon from '@iconify-icons/lucide/layout-grid';
import shieldIcon from '@iconify-icons/lucide/shield';
import userIcon from '@iconify-icons/lucide/user-round';
import searchIcon from '@iconify-icons/lucide/search';
import pencilIcon from '@iconify-icons/lucide/pencil';
import trashIcon from '@iconify-icons/lucide/trash-2';
import plusIcon from '@iconify-icons/lucide/plus';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Tabs } from '@/shared/components/ui/Tabs';
import {
  previewEmployees,
  previewModules,
  previewRoles,
} from '@/admin/feature/authorization/roleAccessPreviewData';
import './role-access.css';

const emptyAccess = { enabled: false, menu: false, formsEnabled: false, forms: [] };
const roleSchema = z.object({
  name: z.string().trim().min(1, 'Enter a role name.').max(80),
  description: z.string().trim().max(160),
  active: z.boolean(),
});

function RoleEditor({ role, onCancel, onSave, existingRoles }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: role?.name ?? '',
      description: role?.description ?? '',
      active: role?.active ?? true,
    },
  });

  const submit = handleSubmit((values) => {
    if (
      existingRoles.some(
        (item) => item.id !== role?.id && item.name.toLowerCase() === values.name.toLowerCase(),
      )
    ) {
      setError('name', { message: 'A role with this name already exists.' });
      return;
    }
    onSave(values);
  });

  return (
    <form className="role-editor" onSubmit={submit} noValidate>
      <TextInput {...register('name')} label="Role name" required error={errors.name?.message} />
      <TextInput
        {...register('description')}
        label="Description"
        error={errors.description?.message}
      />
      <ToggleSwitch {...register('active')} label="Active role" />
      <div className="role-editor__actions">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{role ? 'Update role' : 'Create role'}</Button>
      </div>
    </form>
  );
}

function ModuleAccess({ role, moduleId, setModuleId, onChange }) {
  const module = previewModules.find((item) => item.id === moduleId);
  const access = role.access?.[moduleId] ?? emptyAccess;
  const updateAccess = (changes) =>
    onChange({ ...role, access: { ...role.access, [moduleId]: { ...access, ...changes } } });

  return (
    <div className="role-access__modules">
      <nav className="role-access__module-list" aria-label="Modules">
        {previewModules.map((item) => {
          const itemAccess = role.access?.[item.id] ?? emptyAccess;
          const count = itemAccess.enabled && itemAccess.formsEnabled ? itemAccess.forms.length : 0;
          return (
            <button
              key={item.id}
              type="button"
              className={item.id === moduleId ? 'is-active' : undefined}
              aria-current={item.id === moduleId ? 'true' : undefined}
              onClick={() => setModuleId(item.id)}
            >
              <Icon icon={gridIcon} aria-hidden="true" />
              <span>{item.name}</span>
              <small>
                {count}/{item.screens.length}
              </small>
            </button>
          );
        })}
      </nav>
      <section className="role-access__module-detail" aria-label={`${module.name} access`}>
        <div className="role-access__module-heading">
          <span className="role-access__icon">
            <Icon icon={gridIcon} aria-hidden="true" />
          </span>
          <div>
            <h3>{module.name}</h3>
            <p>Sample module</p>
          </div>
          <ToggleSwitch
            aria-label={`Enable ${module.name} module`}
            checked={access.enabled}
            onChange={(event) => updateAccess({ enabled: event.target.checked })}
          />
        </div>
        <div className="role-access__permission-group">
          <div className="role-access__group-heading">
            <div>
              <h4>Menu Permissions</h4>
              <p>Manage menu access for this role.</p>
            </div>
            <ToggleSwitch
              aria-label={`${module.name} menu permissions`}
              checked={access.menu}
              disabled={!access.enabled}
              onChange={(event) => updateAccess({ menu: event.target.checked })}
            />
          </div>
          <Checkbox
            label={`${module.name} Dashboard`}
            checked={access.menu}
            disabled={!access.enabled}
            onChange={(event) => updateAccess({ menu: event.target.checked })}
          />
        </div>
        <div className="role-access__permission-group">
          <div className="role-access__group-heading">
            <div>
              <h4>Sub Modules / Forms</h4>
              <p>Manage screen and form access.</p>
            </div>
            <ToggleSwitch
              aria-label={`${module.name} forms`}
              checked={access.formsEnabled}
              disabled={!access.enabled}
              onChange={(event) => updateAccess({ formsEnabled: event.target.checked })}
            />
          </div>
          <div className="role-access__screen-list">
            {module.screens.map((screen) => (
              <Checkbox
                key={screen}
                label={screen}
                checked={access.forms.includes(screen)}
                disabled={!access.enabled || !access.formsEnabled}
                onChange={(event) =>
                  updateAccess({
                    forms: event.target.checked
                      ? [...access.forms, screen]
                      : access.forms.filter((item) => item !== screen),
                  })
                }
              />
            ))}
          </div>
        </div>
        <p className="role-access__info">
          {access.enabled && access.formsEnabled ? access.forms.length : 0} of{' '}
          {module.screens.length} screens selected. Save changes to keep selections locally.
        </p>
      </section>
    </div>
  );
}

function Permissions({ role, onChange }) {
  const groupName = useId();
  return (
    <fieldset className="role-access__permissions">
      <legend>Role Permissions</legend>
      <p>Select one sample access level for this role.</p>
      {[
        ['read-write', 'Read and Write', 'View and modify records within permitted modules.'],
        ['owner', 'Owner', 'Ownership-level access over assigned records.'],
      ].map(([value, label, description]) => (
        <label
          key={value}
          className={`role-access__permission-option${role.permission === value ? ' is-selected' : ''}`}
        >
          <span className="role-access__icon">
            <Icon icon={shieldIcon} aria-hidden="true" />
          </span>
          <span>
            <strong>{label}</strong>
            <small>{description}</small>
          </span>
          <input
            type="radio"
            name={groupName}
            value={value}
            checked={role.permission === value}
            onChange={() => onChange({ ...role, permission: value })}
          />
        </label>
      ))}
    </fieldset>
  );
}

function UserAssignment({ role, onChange }) {
  const [query, setQuery] = useState('');
  const employees = role.employees ?? [];
  const filtered = previewEmployees.filter((employee) =>
    `${employee.name} ${employee.role}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const allSelected = filtered.length > 0 && filtered.every((item) => employees.includes(item.id));

  return (
    <section className="role-access__assignment" aria-label="Assign employees">
      <h3>Assign Employees</h3>
      <p>Select sample employees to assign to {role.name}.</p>
      <div className="role-access__assignment-search">
        <SearchInput
          label="Search sample employees"
          placeholder="Search employees by name or role..."
          icon={<Icon icon={searchIcon} />}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button
          variant="secondary"
          size="small"
          disabled={!filtered.length}
          onClick={() =>
            onChange({
              ...role,
              employees: allSelected
                ? employees.filter((id) => !filtered.some((item) => item.id === id))
                : [...new Set([...employees, ...filtered.map((item) => item.id)])],
            })
          }
        >
          {allSelected ? 'Deselect all' : 'Select all'}
        </Button>
      </div>
      <div className="role-access__table-wrap">
        <table className="role-access__table">
          <thead>
            <tr>
              <th scope="col">Employee</th>
              <th scope="col">Sample current role</th>
              <th scope="col">Assignment</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((employee) => {
              const assigned = employees.includes(employee.id);
              return (
                <tr key={employee.id}>
                  <td>
                    <Checkbox
                      label={employee.name}
                      checked={assigned}
                      onChange={(event) =>
                        onChange({
                          ...role,
                          employees: event.target.checked
                            ? [...employees, employee.id]
                            : employees.filter((id) => id !== employee.id),
                        })
                      }
                    />
                  </td>
                  <td>{employee.role}</td>
                  <td>
                    <StatusChip variant={assigned ? 'success' : 'neutral'}>
                      {assigned ? 'Assigned' : 'Not assigned'}
                    </StatusChip>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!filtered.length ? <p>No sample employees found.</p> : null}
      </div>
      <p className="role-access__info">{employees.length} sample employees selected.</p>
    </section>
  );
}

export default function RoleAndAccess() {
  const [roles, setRoles] = useState(previewRoles);
  const [drafts, setDrafts] = useState({});
  const [selectedId, setSelectedId] = useState('manager');
  const [moduleId, setModuleId] = useState('core');
  const [tab, setTab] = useState('modules');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');
  const savedRole = roles.find((role) => role.id === selectedId);
  const role = drafts[selectedId] ?? savedRole;
  const filteredRoles = roles.filter(
    (item) =>
      `${item.name} ${item.description}`.toLowerCase().includes(search.trim().toLowerCase()) &&
      (status === 'all' || item.active === (status === 'active')),
  );
  const tabs = [
    { id: 'modules', label: 'Module Access' },
    { id: 'permissions', label: 'Permissions' },
    { id: 'users', label: `User Assignment (${role?.employees?.length ?? 0})` },
  ];

  const updateDraft = (next) => {
    setDrafts((current) => ({ ...current, [next.id]: next }));
    setNotice('');
  };

  const saveDraft = () => {
    if (!role) return;
    setRoles((current) => current.map((item) => (item.id === role.id ? role : item)));
    setDrafts((current) => {
      const next = { ...current };
      delete next[role.id];
      return next;
    });
    setNotice('Changes kept locally. Actual access has not changed.');
  };

  const saveRole = (values) => {
    if (editor === 'new') {
      const newRole = { id: crypto.randomUUID(), ...values };
      setRoles((current) => [...current, newRole]);
      setSelectedId(newRole.id);
      setSearch('');
      setStatus('all');
      setModuleId('core');
      setTab('modules');
    } else {
      setRoles((current) =>
        current.map((item) => (item.id === selectedId ? { ...item, ...values } : item)),
      );
      setDrafts((current) =>
        current[selectedId]
          ? { ...current, [selectedId]: { ...current[selectedId], ...values } }
          : current,
      );
    }
    setEditor(null);
    setNotice('Role updated locally. Actual access has not changed.');
  };

  const deleteRole = () => {
    const remaining = roles.filter((item) => item.id !== selectedId);
    setRoles(remaining);
    setDrafts((current) => {
      const next = { ...current };
      delete next[selectedId];
      return next;
    });
    setSelectedId(remaining[0]?.id ?? '');
    setDeleting(false);
    setNotice('Role removed locally. Actual access has not changed.');
  };

  return (
    <div className="role-access">
      {/* <div className="role-access__breadcrumb">
        <Link to="/core-settings/setup">Home</Link> <span>/</span> Role and Access
      </div> */}
      <header className="role-access__header">
        <div>
          <h1>Role and Access</h1>
          <p>Create roles, assign module access and manage permissions with ease.</p>
          <p role="note">Sample data; changes are temporary and do not affect actual access.</p>
        </div>
        <Button icon={<Icon icon={plusIcon} />} onClick={() => setEditor('new')}>
          Create New Role
        </Button>
      </header>
      <div className="role-access__stats" aria-label="Sample summary">
        {[
          ['Total Roles', roles.length, usersIcon],
          ['Total Users', previewEmployees.length, userIcon],
          ['Total Modules', previewModules.length, gridIcon],
          ['Permission Levels', 2, shieldIcon],
        ].map(([label, count, icon], index) => (
          <div className="role-access__stat" key={label}>
            <span className={`role-access__icon role-access__icon--${index}`}>
              <Icon icon={icon} aria-hidden="true" />
            </span>
            <span>
              <small>{label}</small>
              <strong>{count}</strong>
              <small>Sample data</small>
            </span>
          </div>
        ))}
      </div>
      {notice ? (
        <p className="role-access__notice" role="status">
          {notice}
        </p>
      ) : null}
      <div className="role-access__layout">
        <section className="role-access__card role-access__roles" aria-labelledby="preview-roles">
          <h2 id="preview-roles">Roles</h2>
          <div className="role-access__filters">
            <SearchInput
              label="Search roles"
              placeholder="Search roles..."
              icon={<Icon icon={searchIcon} />}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <label>
              <span className="sr-only">Filter roles by status</span>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
          <div className="role-access__role-list">
            {filteredRoles.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`role-access__role${item.id === selectedId ? ' is-selected' : ''}`}
                aria-pressed={item.id === selectedId}
                onClick={() => {
                  setSelectedId(item.id);
                  setModuleId('core');
                  setNotice('');
                }}
              >
                <span className="role-access__icon">
                  <Icon icon={usersIcon} aria-hidden="true" />
                </span>
                <span className="role-access__role-name">
                  <strong>{item.name}</strong>
                  <small>{item.description || 'No description'}</small>
                </span>
                <span className="role-access__role-status">
                  <small>{item.employees?.length ?? 0} users</small>
                  <StatusChip variant={item.active ? 'success' : 'error'}>
                    {item.active ? 'Active' : 'Inactive'}
                  </StatusChip>
                </span>
                <span aria-hidden="true">›</span>
              </button>
            ))}
            {!filteredRoles.length ? <p>No roles found.</p> : null}
          </div>
        </section>
        <section className="role-access__card role-access__configuration">
          {role ? (
            <>
              <header className="role-access__configuration-header">
                <span className="role-access__icon">
                  <Icon icon={usersIcon} aria-hidden="true" />
                </span>
                <div>
                  <h2>Role Configuration</h2>
                  <p>{role.name}</p>
                </div>
                <div className="role-access__header-actions">
                  <Button
                    variant="secondary"
                    size="small"
                    icon={<Icon icon={pencilIcon} />}
                    onClick={() => setEditor('edit')}
                  >
                    Edit Role
                  </Button>
                  <Button
                    variant="danger"
                    size="small"
                    icon={<Icon icon={trashIcon} />}
                    onClick={() => setDeleting(true)}
                  >
                    Delete Role
                  </Button>
                </div>
              </header>
              <div className="role-access__details">
                <div>
                  <small>Role Name</small>
                  <strong>{role.name}</strong>
                </div>
                <div>
                  <small>Description</small>
                  <strong>{role.description || '—'}</strong>
                </div>
                <div>
                  <small>Users Assigned</small>
                  <strong>{role.employees?.length ?? 0}</strong>
                </div>
                <div>
                  <small>Status</small>
                  <StatusChip variant={role.active ? 'success' : 'error'}>
                    {role.active ? 'Active' : 'Inactive'}
                  </StatusChip>
                </div>
              </div>
              <Tabs tabs={tabs} value={tab} onChange={setTab} label="Role configuration" />
              <div className="role-access__tab-content">
                {tab === 'modules' ? (
                  <ModuleAccess
                    role={role}
                    moduleId={moduleId}
                    setModuleId={setModuleId}
                    onChange={updateDraft}
                  />
                ) : tab === 'permissions' ? (
                  <Permissions role={role} onChange={updateDraft} />
                ) : (
                  <UserAssignment role={role} onChange={updateDraft} />
                )}
              </div>
              <footer className="role-access__footer">
                <span>{drafts[selectedId] ? 'Unsaved changes' : 'Changes are temporary'}</span>
                <div>
                  {drafts[selectedId] ? (
                    <Button
                      variant="secondary"
                      size="small"
                      onClick={() => {
                        setDrafts((current) => {
                          const next = { ...current };
                          delete next[selectedId];
                          return next;
                        });
                        setNotice('Unsaved changes discarded.');
                      }}
                    >
                      Discard
                    </Button>
                  ) : null}
                  <Button size="small" disabled={!drafts[selectedId]} onClick={saveDraft}>
                    Save Changes
                  </Button>
                </div>
              </footer>
            </>
          ) : (
            <div className="role-access__empty">Create a role to configure sample access.</div>
          )}
        </section>
      </div>
      <Drawer
        open={Boolean(editor)}
        title={editor === 'new' ? 'Create New Role' : 'Edit Role'}
        onClose={() => setEditor(null)}
      >
        {editor ? (
          <RoleEditor
            key={`${editor}-${selectedId}`}
            role={editor === 'edit' ? role : null}
            existingRoles={roles}
            onCancel={() => setEditor(null)}
            onSave={saveRole}
          />
        ) : null}
      </Drawer>
      <ConfirmationDialog
        open={deleting}
        title="Delete role?"
        description={`Remove ${role?.name ?? 'this role'} from the sample data? Actual access will not change.`}
        confirmText="Delete role"
        onConfirm={deleteRole}
        onCancel={() => setDeleting(false)}
      />
    </div>
  );
}
