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
import { UserAssignment } from '@/admin/feature/authorization/components/UserAssignment';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StickySidebar } from '@/shared/components/ui/StickySidebar';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Tabs } from '@/shared/components/ui/Tabs';
import { useToast } from '@/shared/components/feedback/ToastContext';
import {
  useAssignRoleEmployees,
  useCreateRole,
  useDeleteRole,
  useRefreshRoleUsers,
  useRoleList,
  useRoleUsers,
  useUpdateRole,
  useUpdateRolePermission,
} from '@/admin/feature/authorization/hooks/useRoles';
import { useAuthStore } from '@/core/auth/authStore';
import { useTenantStore } from '@/core/tenant/tenantStore';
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

function Permissions({ permission, onChange, disabled }) {
  const groupName = useId();
  return (
    <fieldset className="role-access__permissions">
      <legend>Role Permissions</legend>
      <p>Select an access level for this role.</p>
      {[
        ['read-write', 'Read and Write', 'View and modify records within permitted modules.'],
        ['owner', 'Owner', 'Ownership-level access over assigned records.'],
      ].map(([value, label, description]) => (
        <label
          key={value}
          className={`role-access__permission-option${permission === (value === 'owner') ? ' is-selected' : ''}`}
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
            checked={permission === (value === 'owner')}
            disabled={disabled}
            onChange={() => onChange(value === 'owner')}
          />
        </label>
      ))}
    </fieldset>
  );
}

export default function RoleAndAccessPage() {
  const { showToast } = useToast();
  useAuthStore((state) => state.sessionGeneration);
  useAuthStore((state) => state.user);
  useTenantStore((state) => state.tenantId);
  const roleList = useRoleList();
  const create = useCreateRole();
  const update = useUpdateRole();
  const remove = useDeleteRole();
  const permissionUpdate = useUpdateRolePermission();
  const creating = useRef(false);
  const updating = useRef(false);
  const removing = useRef(false);
  const savingPermission = useRef(false);
  const [permissionBusy, setPermissionBusy] = useState(false);
  const [permissionDrafts, setPermissionDrafts] = useState({});
  const assignment = useAssignRoleEmployees();
  const refreshRoleUsers = useRefreshRoleUsers();
  const savingAssignment = useRef(false);
  const [assignmentBusy, setAssignmentBusy] = useState(false);
  const [assignmentDrafts, setAssignmentDrafts] = useState({});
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
  const roles = roleList.data ?? [];
  const role = roles.find((item) => item.id === selectedId) ?? roles[0];
  const currentId = role?.id;
  const currentKey = roleKey(currentId);
  const roleUsers = useRoleUsers(currentId, tab === 'users');
  const employees = roleUsers.data ?? [];
  const assignmentDraft = assignmentDrafts[currentKey] ?? {};
  const selectedEmployeeIds = new Set(
    employees.filter((item) => assignmentDraft[item.id] ?? item.assigned).map((item) => item.id),
  );
  const assignmentDirty = employees.some(
    (item) => selectedEmployeeIds.has(item.id) !== item.assigned,
  );
  const assignmentBlocked =
    assignmentBusy || roleUsers.isError || roleUsers.isFetching || roleList.isError;
  const filteredRoles = roles.filter(
    (item) =>
      `${item.name} ${item.description}`.toLowerCase().includes(search.trim().toLowerCase()) &&
      (status === 'all' || item.active === (status === 'active')),
  );
  const tabs = [
    { id: 'modules', label: 'Module Access' },
    { id: 'permissions', label: 'Permissions' },
    {
      id: 'users',
      label: `User Assignment (${roleUsers.data ? selectedEmployeeIds.size : (role?.employeeCount ?? 0)})`,
    },
  ];

  const selectEmployees = (ids, checked) => {
    setAssignmentDrafts((current) => {
      const next = { ...current[currentKey] };
      ids.forEach((id) => {
        if (employees.find((item) => item.id === id)?.assigned === checked) delete next[id];
        else next[id] = checked;
      });
      return { ...current, [currentKey]: next };
    });
  };
  const discardAssignment = (key) => {
    setAssignmentDrafts((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const saveAssignment = async () => {
    if (!role || !assignmentDirty || assignmentBlocked || savingAssignment.current) return;
    savingAssignment.current = true;
    setAssignmentBusy(true);
    const scope = roleScope();
    const key = currentKey;
    const queryKey = tenantQueryKey('role-users', [role.id]);
    let message;
    try {
      message = await assignment.mutateAsync({
        roleId: role.id,
        employeeIds: [...selectedEmployeeIds],
        queryKey,
      });
    } catch (error) {
      showToast({ type: 'error', title: error.message });
      savingAssignment.current = false;
      setAssignmentBusy(false);
      return;
    }
    discardAssignment(key);
    if (scope !== roleScope()) {
      showToast({
        type: 'information',
        title: message,
        description: 'Refresh roles in the original account or organization.',
      });
    } else {
      const [users, refreshed] = await Promise.allSettled([
        refreshRoleUsers(queryKey),
        roleList.refetch(),
      ]);
      showToast(
        users.status === 'rejected' || refreshed.value?.isError
          ? {
              type: 'error',
              title: message,
              description: 'The latest assignments could not be loaded. Reload the page.',
            }
          : { type: 'success', title: message },
      );
    }
    savingAssignment.current = false;
    setAssignmentBusy(false);
  };
  const permission = permissionDrafts[currentKey] ?? role?.permissionEnabled;
  const permissionDirty = Object.hasOwn(permissionDrafts, currentKey);
  const changePermission = (value) => {
    setPermissionDrafts((current) => {
      const next = { ...current };
      if (value === role.permissionEnabled) delete next[currentKey];
      else next[currentKey] = value;
      return next;
    });
  };

  const savePermission = async () => {
    if (!role || !permissionDirty || savingPermission.current || roleList.isError) return;
    savingPermission.current = true;
    setPermissionBusy(true);
    const scope = roleScope();
    const key = currentKey;
    const queryKey = tenantQueryKey('roles');
    let message;
    try {
      message = await permissionUpdate.mutateAsync({
        roleId: role.id,
        permission,
        queryKey,
      });
    } catch (error) {
      showToast({ type: 'error', title: error.message });
      savingPermission.current = false;
      setPermissionBusy(false);
      return;
    }
    setPermissionDrafts((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    if (scope !== roleScope()) {
      showToast({
        type: 'information',
        title: message,
        description: 'Refresh roles in the original account or organization.',
      });
    } else {
      const refreshed = await roleList.refetch();
      showToast(
        refreshed.isError
          ? {
              type: 'error',
              title: message,
              description: 'The role list could not be refreshed. Retry loading roles.',
            }
          : { type: 'success', title: message },
      );
    }
    savingPermission.current = false;
    setPermissionBusy(false);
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
    discardAssignment(deleting.key);
    setPermissionDrafts((current) => {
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
        <StickySidebar
          as="section"
          breakpoint={1000}
          constrainToContent={Boolean(role)}
          className="role-access__card role-access__roles"
          aria-labelledby="preview-roles"
        >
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
        </StickySidebar>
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
                    icon={<Icon icon={pencilIcon} className="action-icon--edit" />}
                    disabled={
                      roleList.isError || roleList.isFetching || permissionBusy || assignmentBusy
                    }
                    onClick={() => {
                      update.reset();
                      setFormError('');
                      setEditingTarget({ role, scope: roleScope() });
                      setEditor('edit');
                    }}
                  >
                    Edit Role
                  </Button>
                  <Button
                    variant="text"
                    size="small"
                    aria-label="Delete Role"
                    title="Delete Role"
                    disabled={
                      roleList.isError || roleList.isFetching || permissionBusy || assignmentBusy
                    }
                    onClick={() => {
                      remove.reset();
                      setDeleteError('');
                      setDeleting({
                        id: role.id,
                        name: role.name,
                        scope: roleScope(),
                        key: roleKey(role.id),
                      });
                    }}
                  >
                    <Icon
                      icon={trashIcon}
                      className="action-icon--delete"
                      width={16}
                      height={16}
                      aria-hidden="true"
                    />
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
              <Tabs tabs={tabs} value={tab} onChange={setTab} label="Role configuration" />
              <div className="role-access__tab-content">
                <div hidden={tab !== 'modules'}>
                  <ModuleAccess roleId={role.id} active={tab === 'modules'} />
                </div>
                {tab === 'permissions' ? (
                  <Permissions
                    permission={permission}
                    onChange={changePermission}
                    disabled={permissionBusy || roleList.isError || roleList.isFetching}
                  />
                ) : tab === 'users' ? (
                  <UserAssignment
                    roleName={role.name}
                    employees={employees}
                    selectedIds={selectedEmployeeIds}
                    loading={roleUsers.isLoading}
                    error={roleUsers.error}
                    disabled={assignmentBlocked}
                    onRetry={() => roleUsers.refetch()}
                    onSelect={selectEmployees}
                  />
                ) : null}
              </div>
              {tab === 'permissions' ? (
                <footer className="role-access__footer">
                  <span>{permissionDirty ? 'Unsaved changes' : 'Permissions are up to date'}</span>
                  <div>
                    {permissionDirty ? (
                      <Button
                        variant="secondary"
                        size="small"
                        disabled={permissionBusy}
                        onClick={() => changePermission(role.permissionEnabled)}
                      >
                        Discard
                      </Button>
                    ) : null}
                    <Button
                      size="small"
                      disabled={
                        !permissionDirty ||
                        permissionBusy ||
                        roleList.isError ||
                        roleList.isFetching
                      }
                      onClick={savePermission}
                    >
                      Save Changes
                    </Button>
                  </div>
                </footer>
              ) : tab === 'users' ? (
                <footer className="role-access__footer">
                  <span>{assignmentDirty ? 'Unsaved changes' : 'Assignments are up to date'}</span>
                  <div>
                    {assignmentDirty ? (
                      <Button
                        variant="secondary"
                        size="small"
                        disabled={assignmentBusy}
                        onClick={() => {
                          discardAssignment(currentKey);
                          showToast({ type: 'information', title: 'Unsaved changes discarded' });
                        }}
                      >
                        Discard
                      </Button>
                    ) : null}
                    <Button
                      size="small"
                      disabled={!assignmentDirty || assignmentBlocked}
                      onClick={saveAssignment}
                    >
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
