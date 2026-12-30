import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RoleAndAccessPage from '@/admin/feature/authorization/pages/RoleAndAccessPage';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';
import { useAuthStore } from '@/core/auth/authStore';
import { clearSessionProfile, storeSessionProfile } from '@/core/auth/sessionProfile';
import { useTenantStore } from '@/core/tenant/tenantStore';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

vi.mock('@/admin/feature/authorization/components/ModuleAccess', () => ({
  ModuleAccess: () => null,
}));

const records = [
  {
    RDHR0000LIVID: 1,
    RDHR0000LIVName: 'Manager',
    RDHR0000LIVDescription: 'Manages work',
    EmployeeCount: 4,
    IsDeactivated: false,
    RDHR0000LIVPermission: false,
  },
  {
    RDHR0000LIVID: 2,
    RDHR0000LIVName: 'Auditor',
    RDHR0000LIVDescription: '',
    EmployeeCount: 0,
    IsDeactivated: true,
    RDHR0000LIVPermission: true,
  },
];

const users = [
  { EmployeeId: 1, EmployeeName: 'Deep', RoleName: 'Manager', IsAssigned: 1 },
  { EmployeeId: 2, EmployeeName: 'Sourabh', RoleName: 'Auditor', IsAssigned: 0 },
];

function mockRolesAndUsers() {
  return vi
    .spyOn(apiClient, 'get')
    .mockImplementation((url) =>
      Promise.resolve({ data: url.includes('GetUsers') ? users : records }),
    );
}

function renderPage() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <MemoryRouter>
          <RoleAndAccessPage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

async function openCreate(user) {
  await user.click(screen.getByRole('button', { name: 'Create New Role' }));
  return within(screen.getByRole('dialog', { name: 'Create New Role' }));
}

beforeEach(() => {
  const user = { employeeId: 42, name: 'Test User', sourceId: 'WEB' };
  useAuthStore.setState({ user });
  storeSessionProfile(user);
});

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null });
  useTenantStore.setState({ tenantId: null });
  clearSessionProfile();
  vi.restoreAllMocks();
});

describe('role API integration', () => {
  it.each([
    [1, 'Manager', 'Read and Write', 'Owner', true],
    [2, 'Auditor', 'Owner', 'Read and Write', false],
  ])(
    'saves permission for role %i using the server mapping',
    async (id, name, initial, choice, value) => {
      const user = userEvent.setup();
      let updated = false;
      vi.spyOn(apiClient, 'get').mockImplementation(() =>
        Promise.resolve({
          data: records.map((record) =>
            updated && record.RDHR0000LIVID === id
              ? { ...record, RDHR0000LIVPermission: value }
              : record,
          ),
        }),
      );
      const patch = vi.spyOn(apiClient, 'patch').mockImplementation(() => {
        updated = true;
        return Promise.resolve({
          data: { Message: 'Role permission updated successfully.', Icon: 'success' },
        });
      });
      renderPage();
      await user.click(await screen.findByRole('button', { name: new RegExp(`^${name}`) }));
      await user.click(screen.getByRole('tab', { name: 'Permissions' }));
      expect(screen.getByRole('radio', { name: new RegExp(initial) })).toBeChecked();
      expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
      await user.click(screen.getByRole('radio', { name: new RegExp(choice) }));
      await user.click(screen.getByRole('button', { name: 'Save Changes' }));
      expect(await screen.findByText('Role permission updated successfully.')).toBeVisible();
      expect(patch).toHaveBeenCalledExactlyOnceWith(
        `/authorization/UserAssigment/UpdatePermissions/${id}`,
        { RoleID: id, Permission: value },
        { withCredentials: false },
      );
      expect(screen.getByRole('radio', { name: new RegExp(choice) })).toBeChecked();
      expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    },
  );

  it.each([
    [{ Message: 'Permission denied', Icon: 'error' }, 'Permission denied'],
    [{}, 'Role permission update was not confirmed'],
  ])(
    'retains the permission draft when saving is rejected or unconfirmed',
    async (response, message) => {
      const user = userEvent.setup();
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: response });
      renderPage();
      await screen.findByRole('button', { name: /^Manager/ });
      await user.click(screen.getByRole('tab', { name: 'Permissions' }));
      await user.click(screen.getByRole('radio', { name: /Owner/ }));
      await user.click(screen.getByRole('button', { name: 'Save Changes' }));
      expect(
        await within(screen.getByLabelText('Notifications')).findByRole('alert'),
      ).toHaveTextContent(message);
      expect(screen.getByRole('radio', { name: /Owner/ })).toBeChecked();
      expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
    },
  );

  it('keeps unsaved user assignment separate from a permission save', async () => {
    const user = userEvent.setup();
    mockRolesAndUsers();
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { Message: 'Role permission updated successfully.', Icon: 'success' },
    });
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    await user.click(screen.getByRole('tab', { name: /User Assignment/ }));
    await user.click(await screen.findByRole('checkbox', { name: 'Sourabh' }));
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    await user.click(screen.getByRole('radio', { name: /Owner/ }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    await screen.findByText('Role permission updated successfully.');
    await user.click(screen.getByRole('tab', { name: /User Assignment/ }));
    expect(screen.getByRole('checkbox', { name: 'Sourabh' })).toBeChecked();
    expect(screen.getByText('Unsaved changes')).toBeVisible();
    expect(patch).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['adds a checked employee and keeps those hidden by search', ['Sourabh'], [1, 2]],
    ['sends an empty list when everyone is unchecked', ['Deep'], []],
  ])('%s', async (_name, toggled, employeeIds) => {
    const user = userEvent.setup();
    const get = mockRolesAndUsers();
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { Message: 'Employees assigned.', Icon: 'success' },
    });
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    await user.click(screen.getByRole('tab', { name: /User Assignment/ }));
    expect(await screen.findByRole('checkbox', { name: 'Deep' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    for (const name of toggled) {
      await user.type(screen.getByRole('searchbox', { name: 'Search employees' }), name);
      await user.click(screen.getByRole('checkbox', { name }));
      await user.clear(screen.getByRole('searchbox', { name: 'Search employees' }));
    }
    get.mockClear();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Employees assigned.')).toBeVisible();
    expect(patch).toHaveBeenCalledExactlyOnceWith(
      '/authorization/UserAssigment/AssignEmployees/1',
      { RoleID: 1, EmployeeIDs: employeeIds },
      { withCredentials: false },
    );
    expect(get.mock.calls.map(([url]) => url).sort()).toEqual([
      '/authorization/Menu/GetAllRole',
      '/authorization/UserAssigment/GetUsers/1',
    ]);
  });

  it('retains the employee selection when assignment is rejected', async () => {
    const user = userEvent.setup();
    mockRolesAndUsers();
    vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { Message: 'Assignment denied', Icon: 'error' },
    });
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    await user.click(screen.getByRole('tab', { name: /User Assignment/ }));
    await user.click(await screen.findByRole('checkbox', { name: 'Sourabh' }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(
      await within(screen.getByLabelText('Notifications')).findByRole('alert'),
    ).toHaveTextContent('Assignment denied');
    expect(screen.getByRole('checkbox', { name: 'Sourabh' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
  });

  it('prevents duplicate saves and reports refresh failure after a confirmed update', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: records });
    get.mockRejectedValue(new Error('Roles unavailable'));
    let resolveSave;
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    await user.click(screen.getByRole('radio', { name: /Owner/ }));
    await user.dblClick(screen.getByRole('button', { name: 'Save Changes' }));
    expect(patch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    resolveSave({ data: { Message: 'Role permission updated successfully.', Icon: 'success' } });
    expect(
      await screen.findByText('The role list could not be refreshed. Retry loading roles.'),
    ).toBeVisible();
    await waitFor(() => expect(screen.getByRole('radio', { name: /Owner/ })).toBeChecked());
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
  });

  it('keeps permission drafts with their roles and discards them independently', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
    const patch = vi.spyOn(apiClient, 'patch');
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    await user.click(screen.getByRole('radio', { name: /Owner/ }));
    await user.click(screen.getByRole('button', { name: /^Auditor/ }));
    expect(screen.getByRole('radio', { name: /Owner/ })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    await user.click(screen.getByRole('radio', { name: /Read and Write/ }));
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(screen.getByRole('radio', { name: /Owner/ })).toBeChecked();
    await user.click(screen.getByRole('button', { name: /^Manager/ }));
    expect(screen.getByRole('radio', { name: /Owner/ })).toBeChecked();
    expect(screen.getByText('Unsaved changes')).toBeVisible();
    expect(patch).not.toHaveBeenCalled();
  });

  it('keeps a pending save scoped to its original account and role', async () => {
    const user = userEvent.setup();
    useTenantStore.setState({ tenantId: 'original' });
    vi.spyOn(apiClient, 'get').mockImplementation(() =>
      Promise.resolve({
        data:
          useTenantStore.getState().tenantId === 'other'
            ? [{ ...records[0], RDHR0000LIVName: 'Other tenant role' }]
            : records,
      }),
    );
    let resolveSave;
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    await user.click(screen.getByRole('radio', { name: /Owner/ }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    act(() => useTenantStore.setState({ tenantId: 'other' }));
    await screen.findByRole('button', { name: /^Other tenant role/ });
    await act(async () => {
      resolveSave({ data: { Message: 'Role permission updated successfully.', Icon: 'success' } });
    });
    expect(
      await screen.findByText('Refresh roles in the original account or organization.'),
    ).toBeVisible();
    expect(screen.getByRole('radio', { name: /Read and Write/ })).toBeChecked();
    expect(patch).toHaveBeenCalledExactlyOnceWith(
      '/authorization/UserAssigment/UpdatePermissions/1',
      { RoleID: 1, Permission: true },
      { withCredentials: false },
    );
  });

  it('loads all server roles, counts and statuses and supports filtering', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
    renderPage();
    const manager = await screen.findByRole('button', { name: /^Manager/ });
    const auditor = screen.getByRole('button', { name: /^Auditor/ });
    expect(manager).toHaveTextContent('4 users');
    expect(manager).toHaveTextContent('Active');
    expect(auditor).toHaveTextContent('Inactive');
    expect(get).toHaveBeenCalledWith(
      '/authorization/Menu/GetAllRole',
      expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
    );
    await user.click(screen.getByRole('combobox', { name: 'Filter roles by status' }));
    await user.click(screen.getByRole('option', { name: 'Inactive' }));
    expect(screen.queryByRole('button', { name: /^Manager/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Auditor/ })).toBeVisible();
  });

  it('keeps roles with the same name when their IDs differ', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [records[0], { ...records[0], RDHR0000LIVID: 3, RDHR0000LIVName: 'manager' }],
    });
    renderPage();
    expect(await screen.findAllByRole('button', { name: /^manager/i })).toHaveLength(2);
  });

  it.each([true, false])(
    'creates a role with toggle %s and refreshes the list',
    async (enabled) => {
      const user = userEvent.setup();
      const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: records });
      get.mockResolvedValue({
        data: [
          ...records,
          {
            ...records[0],
            RDHR0000LIVID: 3,
            RDHR0000LIVName: 'Reviewer',
            RDHR0000LIVDescription: 'Reviews work',
            RDHR0000LIVPermission: enabled,
          },
        ],
      });
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      await screen.findByRole('button', { name: /^Manager/ });
      const dialog = await openCreate(user);
      await user.type(dialog.getByRole('textbox', { name: /Role name/ }), 'Reviewer');
      await user.type(dialog.getByRole('textbox', { name: 'Description' }), 'Reviews work');
      if (!enabled) await user.click(dialog.getByRole('switch', { name: 'Active role' }));
      await user.click(dialog.getByRole('button', { name: 'Create role' }));
      expect(await screen.findByRole('button', { name: /^Reviewer/ })).toBeVisible();
      expect(post).toHaveBeenCalledExactlyOnceWith(
        '/authorization/Role/CreateRole',
        {
          CreatedByUser: 'Test User',
          SourceID: 'WEB',
          RDHR0000LIVName: 'Reviewer',
          RDHR0000LIVDescription: 'Reviews work',
          RDHR0000LIVPermission: enabled,
        },
        { withCredentials: false },
      );
      expect(get).toHaveBeenCalledTimes(2);
      expect(screen.getByText('Role created')).toBeVisible();
    },
  );

  it('keeps entered values and reports rejected or unconfirmed saves', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: { Message: 'Role rejected', Icon: 'error' },
    });
    post.mockResolvedValueOnce({ data: {} });
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    const dialog = await openCreate(user);
    await user.type(dialog.getByRole('textbox', { name: /Role name/ }), 'Reviewer');
    await user.click(dialog.getByRole('button', { name: 'Create role' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Role rejected');
    expect(dialog.getByRole('textbox', { name: /Role name/ })).toHaveValue('Reviewer');
    await user.click(dialog.getByRole('button', { name: 'Create role' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Role creation was not confirmed');
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('prevents duplicate submissions while the create request is pending', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
    let resolveSave;
    const post = vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    const dialog = await openCreate(user);
    await user.type(dialog.getByRole('textbox', { name: /Role name/ }), 'Reviewer');
    await user.dblClick(dialog.getByRole('button', { name: 'Create role' }));
    expect(post).toHaveBeenCalledTimes(1);
    expect(dialog.getByRole('button', { name: 'Please wait...' })).toBeDisabled();
    resolveSave({ data: { Message: 'Record created successfully', Icon: 'success' } });
    expect(await screen.findByText('Role created')).toBeVisible();
  });

  it('does not send a create request when session audit fields are unavailable', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
    const post = vi.spyOn(apiClient, 'post');
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    const dialog = await openCreate(user);
    await user.type(dialog.getByRole('textbox', { name: /Role name/ }), 'Reviewer');
    clearSessionProfile();
    await user.click(dialog.getByRole('button', { name: 'Create role' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('session profile');
    expect(post).not.toHaveBeenCalled();
  });

  it('reports a confirmed save separately when refreshing the role list fails', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: records });
    get.mockRejectedValue(new Error('List unavailable'));
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Record created successfully', Icon: 'success' },
    });
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    const dialog = await openCreate(user);
    await user.type(dialog.getByRole('textbox', { name: /Role name/ }), 'Reviewer');
    await user.click(dialog.getByRole('button', { name: 'Create role' }));
    expect(
      await screen.findByText('Role created, but the list could not be refreshed'),
    ).toBeVisible();
    expect(screen.getByText('Retry loading the role list before creating it again.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Retry roles' })).toBeVisible();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('reports a malformed list response and retries', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: {} });
    get.mockResolvedValueOnce({ data: records });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid role list response.');
    await user.click(screen.getByRole('button', { name: 'Retry roles' }));
    expect(await screen.findByRole('button', { name: /^Manager/ })).toBeVisible();
  });

  it('updates the selected role ID and keeps preview drafts separate from refreshed details', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: records });
    get.mockResolvedValue({
      data: [
        records[0],
        {
          ...records[1],
          RDHR0000LIVName: 'Senior Auditor',
          RDHR0000LIVDescription: 'Audit reviews',
          RDHR0000LIVPermission: false,
        },
      ],
    });
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { Message: 'Record created successfully', Icon: 'success' },
    });
    renderPage();
    await user.click(await screen.findByRole('button', { name: /^Auditor/ }));
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    await user.click(screen.getByRole('radio', { name: /Read and Write/ }));
    await user.click(screen.getByRole('button', { name: 'Edit Role' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Edit Role' }));
    const name = dialog.getByRole('textbox', { name: /Role name/ });
    expect(name).toHaveValue('Auditor');
    expect(dialog.getByRole('switch', { name: 'Active role' })).toBeChecked();
    await user.clear(name);
    await user.type(name, 'Senior Auditor');
    await user.type(dialog.getByRole('textbox', { name: 'Description' }), 'Audit reviews');
    await user.click(dialog.getByRole('switch', { name: 'Active role' }));
    await user.click(dialog.getByRole('button', { name: 'Update role' }));
    expect(await screen.findByRole('button', { name: /^Senior Auditor/ })).toBeVisible();
    expect(screen.getByText('Unsaved changes')).toBeVisible();
    expect(screen.getByRole('radio', { name: /Read and Write/ })).toBeChecked();
    expect(patch).toHaveBeenCalledExactlyOnceWith(
      '/authorization/Role/UpdateRole/2',
      {
        RoleId: 2,
        Dto: {
          CreatedByUser: 'Test User',
          SourceID: 'WEB',
          RDHR0000LIVName: 'Senior Auditor',
          RDHR0000LIVDescription: 'Audit reviews',
          RDHR0000LIVPermission: false,
        },
      },
      { withCredentials: false },
    );
    expect(get).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Role updated')).toBeVisible();
  });

  it('preserves the returned permission when updating without changing the toggle', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { Message: 'Record created successfully', Icon: 'success' },
    });
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    await user.click(screen.getByRole('button', { name: 'Edit Role' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Edit Role' }));
    expect(dialog.getByRole('switch', { name: 'Active role' })).not.toBeChecked();
    await user.click(dialog.getByRole('button', { name: 'Update role' }));
    expect(await screen.findByText('Role updated')).toBeVisible();
    expect(patch).toHaveBeenCalledWith(
      '/authorization/Role/UpdateRole/1',
      expect.objectContaining({
        RoleId: 1,
        Dto: expect.objectContaining({ RDHR0000LIVPermission: false }),
      }),
      { withCredentials: false },
    );
  });

  it('keeps the edit form open when the update is rejected or unconfirmed', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValueOnce({
      data: { Message: 'Update rejected', Icon: 'error' },
    });
    patch.mockResolvedValueOnce({ data: {} });
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    await user.click(screen.getByRole('button', { name: 'Edit Role' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Edit Role' }));
    await user.type(dialog.getByRole('textbox', { name: /Role name/ }), ' updated');
    await user.click(dialog.getByRole('button', { name: 'Update role' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Update rejected');
    expect(dialog.getByRole('textbox', { name: /Role name/ })).toHaveValue('Manager updated');
    await user.click(dialog.getByRole('button', { name: 'Update role' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Role update was not confirmed');
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('deletes only the confirmed selected role and refreshes the list', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: records });
    get.mockResolvedValue({ data: [records[0]] });
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { Message: 'Record deleted successfully', Icon: 'success' },
    });
    renderPage();
    await user.click(await screen.findByRole('button', { name: /^Auditor/ }));
    await user.click(screen.getByRole('button', { name: 'Delete Role' }));
    let dialog = within(screen.getByRole('dialog', { name: 'Delete role?' }));
    expect(dialog.getByText('Are you sure you want to delete Auditor?')).toBeVisible();
    await user.click(dialog.getByRole('button', { name: 'Cancel' }));
    expect(patch).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Delete Role' }));
    dialog = within(screen.getByRole('dialog', { name: 'Delete role?' }));
    await user.click(dialog.getByRole('button', { name: 'Delete role' }));
    expect(await screen.findByText('Role deleted')).toBeVisible();
    expect(patch).toHaveBeenCalledExactlyOnceWith('/authorization/Role/DeleteRole/2', undefined, {
      withCredentials: false,
    });
    expect(screen.queryByRole('button', { name: /^Auditor/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Manager/ })).toBeVisible();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('keeps the role and confirmation open when deletion is rejected or unconfirmed', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValueOnce({
      data: { Message: 'Delete rejected', Icon: 'error' },
    });
    patch.mockResolvedValueOnce({ data: {} });
    renderPage();
    await screen.findByRole('button', { name: /^Manager/ });
    await user.click(screen.getByRole('button', { name: 'Delete Role' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Delete role?' }));
    await user.click(dialog.getByRole('button', { name: 'Delete role' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Delete rejected');
    await user.click(dialog.getByRole('button', { name: 'Delete role' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Role deletion was not confirmed');
    expect(screen.getByRole('button', { name: /^Manager/ })).toBeVisible();
    expect(get).toHaveBeenCalledTimes(1);
  });

  it.each(['update', 'delete'])(
    'prevents duplicate %s requests while one is pending',
    async (operation) => {
      const user = userEvent.setup();
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
      let resolveRequest;
      const patch = vi.spyOn(apiClient, 'patch').mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveRequest = resolve;
          }),
      );
      renderPage();
      await screen.findByRole('button', { name: /^Manager/ });
      await user.click(
        screen.getByRole('button', { name: operation === 'update' ? 'Edit Role' : 'Delete Role' }),
      );
      const dialog = within(
        screen.getByRole('dialog', { name: operation === 'update' ? 'Edit Role' : 'Delete role?' }),
      );
      await user.dblClick(
        dialog.getByRole('button', {
          name: operation === 'update' ? 'Update role' : 'Delete role',
        }),
      );
      expect(patch).toHaveBeenCalledTimes(1);
      expect(dialog.getByRole('button', { name: 'Please wait...' })).toBeDisabled();
      resolveRequest({ data: { Message: 'Success', Icon: 'success' } });
      expect(
        await screen.findByText(operation === 'update' ? 'Role updated' : 'Role deleted'),
      ).toBeVisible();
    },
  );

  it.each(['update', 'delete'])(
    'reports a confirmed %s separately when refreshing fails',
    async (operation) => {
      const user = userEvent.setup();
      const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: records });
      get.mockRejectedValue(new Error('List unavailable'));
      const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({
        data: { Message: 'Success', Icon: 'success' },
      });
      renderPage();
      await screen.findByRole('button', { name: /^Manager/ });
      await user.click(
        screen.getByRole('button', { name: operation === 'update' ? 'Edit Role' : 'Delete Role' }),
      );
      const dialog = within(
        screen.getByRole('dialog', { name: operation === 'update' ? 'Edit Role' : 'Delete role?' }),
      );
      await user.click(
        dialog.getByRole('button', {
          name: operation === 'update' ? 'Update role' : 'Delete role',
        }),
      );
      expect(
        await screen.findByText(
          `Role ${operation === 'update' ? 'updated' : 'deleted'}, but the list could not be refreshed`,
        ),
      ).toBeVisible();
      expect(screen.getByRole('button', { name: 'Retry roles' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Delete Role' })).toBeDisabled();
      expect(patch).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['update', 'delete'])(
    'does not %s a role after the tenant changes',
    async (operation) => {
      const user = userEvent.setup();
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
      const patch = vi.spyOn(apiClient, 'patch');
      renderPage();
      await screen.findByRole('button', { name: /^Manager/ });
      await user.click(
        screen.getByRole('button', { name: operation === 'update' ? 'Edit Role' : 'Delete Role' }),
      );
      const dialog = within(
        screen.getByRole('dialog', { name: operation === 'update' ? 'Edit Role' : 'Delete role?' }),
      );
      useTenantStore.setState({ tenantId: 'other-tenant' });
      await user.click(
        dialog.getByRole('button', {
          name: operation === 'update' ? 'Update role' : 'Delete role',
        }),
      );
      expect(await dialog.findByRole('alert')).toHaveTextContent('account or organization changed');
      expect(patch).not.toHaveBeenCalled();
    },
  );
});
