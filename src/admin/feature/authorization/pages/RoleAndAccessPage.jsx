import { useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import usersIcon from '@iconify-icons/lucide/users';
import shieldIcon from '@iconify-icons/lucide/shield';
import searchIcon from '@iconify-icons/lucide/search';
import pencilIcon from '@iconify-icons/lucide/pencil';
import trashIcon from '@iconify-icons/lucide/trash-2';
import plusIcon from '@iconify-icons/lucide/plus';
import { AuthorizationPageHeader } from '@/admin/feature/authorization/components/AuthorizationPageHeader';
import { ModuleAccess } from '@/admin/feature/authorization/components/ModuleAccess';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Tabs } from '@/shared/components/ui/Tabs';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { previewEmployees } from '@/admin/feature/authorization/data/roleAccessPreviewData';
import {
  useCreateRole,
  useDeleteRole,
  useRoleList,
  useUpdateRole,
} from '@/admin/feature/authorization/hooks/useRoles';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import '@/admin/feature/authorization/components/role-access.css';

const roleSchema = z.object({
  name: z.string().trim().min(1, 'Enter a role name.').max(80),
  description: z.string().trim().max(160),
  active: z.boolean(),
});

function RoleEditor({ role, onCancel, onSave, saving, saveError }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: role?.name ?? '',
      description: role?.description ?? '',
      active: role?.permissionEnabled ?? true,
    },
  });

  const submit = handleSubmit(onSave);

  return (
    <form className="role-editor" onSubmit={submit} noValidate>
      <TextInput
        {...register('name')}
        label="Role name"
        required
        disabled={saving}
        error={errors.name?.message}
      />
      <TextInput
        {...register('description')}
        label="Description"
        disabled={saving}
        error={errors.description?.message}
      />
      <ToggleSwitch {...register('active')} label="Active role" disabled={saving} />
      <p className="role-access__info">
        This toggle sets role permission. The server determines the role status shown in the list.
      </p>
      {saveError ? <p role="alert">{saveError}</p> : null}
      <div className="role-editor__actions">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {role ? 'Update role' : 'Create role'}
        </Button>
      </div>
    </form>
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

export default function RoleAndAccessPage() {
  const { showToast } = useToast();
  const roleList = useRoleList();
  const create = useCreateRole();
  const update = useUpdateRole();
  const remove = useDeleteRole();
  const creating = useRef(false);
  const updating = useRef(false);
  const removing = useRef(false);
  const [previewOverrides, setPreviewOverrides] = useState({});
  const [drafts, setDrafts] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState('modules');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [editor, setEditor] = useState(null);
  const [editingTarget, setEditingTarget] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [formError, setFormError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const roleScope = () => JSON.stringify(tenantQueryKey('roles'));
  const roleKey = (id) => JSON.stringify(tenantQueryKey('roles', [id]));
  const roles = (roleList.data ?? []).map((item) => ({
    ...item,
    ...previewOverrides[roleKey(item.id)],
  }));
  const savedRole = roles.find((item) => item.id === selectedId) ?? roles[0];
  const currentId = savedRole?.id;
  const currentKey = roleKey(currentId);
  const draft = drafts[currentKey];
  const role =
    savedRole && draft
      ? {
          ...savedRole,
          permission: draft.permission,
          employees: draft.employees,
        }
      : savedRole;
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
    setDrafts((current) => ({ ...current, [roleKey(next.id)]: next }));
  };

  const saveDraft = () => {
    if (!role) return;
    setPreviewOverrides((current) => ({
      ...current,
      [currentKey]: {
        ...current[currentKey],
        permission: role.permission,
        employees: role.employees,
      },
    }));
    setDrafts((current) => {
      const next = { ...current };
      delete next[currentKey];
      return next;
    });
    showToast({
      type: 'information',
      title: 'Preview changes saved',
      description: 'Changes are temporary. Actual access has not changed.',
    });
  };

  const saveRole = async (values) => {
    if (editor === 'new') {
      if (creating.current) return;
      creating.current = true;
      try {
        await create.mutateAsync(values);
      } catch {
        creating.current = false;
        return;
      }
      setEditor(null);
      creating.current = false;
      setSearch('');
      setStatus('all');
      setTab('modules');
      const refreshed = await roleList.refetch();
      showToast(
        refreshed.isError
          ? {
              type: 'error',
              title: 'Role created, but the list could not be refreshed',
              description: 'Retry loading the role list before creating it again.',
            }
          : { type: 'success', title: 'Role created' },
      );
      return;
    }
    if (!editingTarget || editingTarget.scope !== roleScope()) {
      setFormError(
        'The account or organization changed. Close this form and select the role again.',
      );
      return;
    }
    if (updating.current) return;
    updating.current = true;
    try {
      await update.mutateAsync({ roleId: editingTarget.role.id, values });
    } catch {
      updating.current = false;
      return;
    }
    setEditor(null);
    updating.current = false;
    if (editingTarget.scope !== roleScope()) {
      showToast({
        type: 'information',
        title: 'Role updated',
        description: 'Refresh the role list in the original account or organization.',
      });
      return;
    }
    const refreshed = await roleList.refetch();
    showToast(
      refreshed.isError
        ? {
            type: 'error',
            title: 'Role updated, but the list could not be refreshed',
            description: 'Retry loading the role list before updating it again.',
          }
        : { type: 'success', title: 'Role updated' },
    );
  };

  const deleteRole = async () => {
    if (!deleting || deleting.scope !== roleScope()) {
      setDeleteError(
        'The account or organization changed. Close this dialog and select the role again.',
      );
      return;
    }
    if (removing.current) return;
    removing.current = true;
    try {
      await remove.mutateAsync(deleting.id);
    } catch {
      removing.current = false;
      return;
    }
    setDrafts((current) => {
      const next = { ...current };
      delete next[deleting.key];
      return next;
    });
    setPreviewOverrides((current) => {
      const next = { ...current };
      delete next[deleting.key];
      return next;
    });
    if (deleting.scope === roleScope()) {
      setSelectedId((id) => (id === deleting.id ? null : id));
    }
    setDeleting(null);
    removing.current = false;
    if (deleting.scope !== roleScope()) {
      showToast({
        type: 'information',
        title: 'Role deleted',
        description: 'Refresh the role list in the original account or organization.',
      });
      return;
    }
    const refreshed = await roleList.refetch();
    showToast(
      refreshed.isError
        ? {
            type: 'error',
            title: 'Role deleted, but the list could not be refreshed',
            description: 'Retry loading the role list before deleting it again.',
          }
        : { type: 'success', title: 'Role deleted' },
    );
  };

  return (
    <div className="role-access">
      {/* <div className="role-access__breadcrumb">
        <Link to="/core-settings/setup">Home</Link> <span>/</span> Role and Access
      </div> */}
      <AuthorizationPageHeader
        currentTab="roles"
        title="Role and Access"
        description="Create roles, assign module access and manage permissions with ease."
        icon={<Icon icon={usersIcon} />}
        actions={
          <Button
            size="small"
            icon={<Icon icon={plusIcon} />}
            onClick={() => {
              create.reset();
              setEditor('new');
            }}
          >
            Create New Role
          </Button>
        }
      />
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
            <Select
              aria-label="Filter roles by status"
              placeholder={null}
              value={status}
              onChange={setStatus}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </div>
          <div className="role-access__role-list">
            {roleList.isLoading ? <p role="status">Loading roles...</p> : null}
            {roleList.isError ? (
              <div role="alert">
                <p>{roleList.error.message}</p>
                <Button variant="secondary" onClick={() => roleList.refetch()}>
                  Retry roles
                </Button>
              </div>
            ) : null}
            {filteredRoles.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`role-access__role${item.id === currentId ? ' is-selected' : ''}`}
                aria-pressed={item.id === currentId}
                onClick={() => {
                  setSelectedId(item.id);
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
                  <small>{item.employeeCount} users</small>
                  <StatusChip variant={item.active ? 'success' : 'error'}>
                    {item.active ? 'Active' : 'Inactive'}
                  </StatusChip>
                </span>
                <span aria-hidden="true">›</span>
              </button>
            ))}
            {!roleList.isLoading && !roleList.isError && !filteredRoles.length ? (
              <p>No roles found.</p>
            ) : null}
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
                    disabled={roleList.isError || roleList.isFetching}
                    onClick={() => {
                      update.reset();
                      setFormError('');
                      setEditingTarget({ role: savedRole, scope: roleScope() });
                      setEditor('edit');
                    }}
                  >
                    Edit Role
                  </Button>
                  <Button
                    variant="danger"
                    size="small"
                    icon={<Icon icon={trashIcon} />}
                    disabled={roleList.isError || roleList.isFetching}
                    onClick={() => {
                      remove.reset();
                      setDeleteError('');
                      setDeleting({
                        id: savedRole.id,
                        name: savedRole.name,
                        scope: roleScope(),
                        key: roleKey(savedRole.id),
                      });
                    }}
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
                  <strong>{role.employeeCount}</strong>
                </div>
                <div>
                  <small>Status</small>
                  <StatusChip variant={role.active ? 'success' : 'error'}>
                    {role.active ? 'Active' : 'Inactive'}
                  </StatusChip>
                </div>
              </div>
              {tab !== 'modules' ? (
                <p className="role-access__info">
                  Permission and user assignment settings are a local preview.
                </p>
              ) : null}
              <Tabs tabs={tabs} value={tab} onChange={setTab} label="Role configuration" />
              <div className="role-access__tab-content">
                <div hidden={tab !== 'modules'}>
                  <ModuleAccess roleId={role.id} active={tab === 'modules'} />
                </div>
                {tab === 'permissions' ? (
                  <Permissions role={role} onChange={updateDraft} />
                ) : tab === 'users' ? (
                  <UserAssignment role={role} onChange={updateDraft} />
                ) : null}
              </div>
              {tab !== 'modules' ? (
                <footer className="role-access__footer">
                  <span>{drafts[currentKey] ? 'Unsaved changes' : 'Changes are temporary'}</span>
                  <div>
                    {drafts[currentKey] ? (
                      <Button
                        variant="secondary"
                        size="small"
                        onClick={() => {
                          setDrafts((current) => {
                            const next = { ...current };
                            delete next[currentKey];
                            return next;
                          });
                          showToast({ type: 'information', title: 'Unsaved changes discarded' });
                        }}
                      >
                        Discard
                      </Button>
                    ) : null}
                    <Button size="small" disabled={!drafts[currentKey]} onClick={saveDraft}>
                      Save Changes
                    </Button>
                  </div>
                </footer>
              ) : null}
            </>
          ) : (
            <div className="role-access__empty">Create a role to configure sample access.</div>
          )}
        </section>
      </div>
      <Drawer
        open={Boolean(editor)}
        title={editor === 'new' ? 'Create New Role' : 'Edit Role'}
        onClose={() => {
          if (!create.isPending && !update.isPending) setEditor(null);
        }}
      >
        {editor ? (
          <RoleEditor
            key={`${editor}-${selectedId}`}
            role={editor === 'edit' ? editingTarget?.role : null}
            saving={create.isPending || update.isPending}
            saveError={
              editor === 'new' ? create.error?.message : formError || update.error?.message
            }
            onCancel={() => setEditor(null)}
            onSave={saveRole}
          />
        ) : null}
      </Drawer>
      <ConfirmationDialog
        open={Boolean(deleting)}
        title="Delete role?"
        description={`Are you sure you want to delete ${deleting?.name ?? 'this role'}?`}
        confirmText="Delete role"
        confirmVariant="danger"
        busy={remove.isPending}
        onConfirm={deleteRole}
        onCancel={() => setDeleting(null)}
      >
        {deleteError || remove.error?.message ? (
          <p role="alert">{deleteError || remove.error.message}</p>
        ) : null}
      </ConfirmationDialog>
    </div>
  );
}
