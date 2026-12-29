import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DepartmentsPage from '@/admin/feature/core-settings/pages/DepartmentPage';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';
import { useAuthStore } from '@/core/auth/authStore';
import { storeSessionProfile, clearSessionProfile } from '@/core/auth/sessionProfile';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { normalizeApiError } from '@/core/errors/apiError';

beforeEach(() => {
  const user = { employeeId: 42, name: 'Test User', sourceId: 'WEB' };
  useAuthStore.setState({ user });
  storeSessionProfile(user);
  localStorage.clear();
});

function renderPage() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <MemoryRouter>
          <DepartmentsPage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

async function openDepartment(name) {
  const actions = await screen.findByRole('group', { name: `${name} actions` });
  fireEvent.click(within(actions).getByRole('button', { name: 'Edit department' }));
}

const departments = [
  {
    RDHR0000XIID_Encrypted: 'first',
    RDHR0000XIId: 9,
    RDHR0000XIName: 'Engineering API',
    DepartmentCode: 'ENG',
    CostCenter: 'CC100',
    HeadOfDepartment: 3,
    IsDeactivated: false,
  },
  {
    RDHR0000XIID_Encrypted: 'second',
    RDHR0000XIId: 12,
    RDHR0000XIName: 'Operations API',
    DepartmentCode: null,
    CostCenter: null,
    HeadOfDepartment: null,
    IsDeactivated: true,
  },
];

function detailFor(record) {
  const original = departments.find(
    (department) => department.RDHR0000XIID_Encrypted === record.RDHR0000XIID_Encrypted,
  );
  return {
    ...record,
    RDHR0000XIID: String(record.RDHR0000XIId ?? original.RDHR0000XIId),
    SubDepartments: record.SubDepartments ?? [],
  };
}

function getResponse(url, records = departments, entities = []) {
  if (url.includes('GetAllEntity')) return { data: entities };
  if (url.includes('GetDepartmentByID/')) {
    const id = decodeURIComponent(url.split('/').pop());
    const record = records.find((item) => item.RDHR0000XIID_Encrypted === id);
    if (!record) throw new Error('Department not found');
    return { data: detailFor(record) };
  }
  return { data: records };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearSessionProfile();
});

describe('department API list', () => {
  it('opens details only from the edit icon, not the department name', async () => {
    const user = userEvent.setup();
    const get = vi
      .spyOn(apiClient, 'get')
      .mockImplementation((url) => Promise.resolve(getResponse(url)));
    renderPage();
    await user.click(await screen.findByText('Engineering API'));
    expect(screen.queryByLabelText(/Department name/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: 'New sub-department name' }),
    ).not.toBeInTheDocument();
    expect(get.mock.calls.some(([url]) => url.includes('GetDepartmentByID/'))).toBe(false);
    await openDepartment('Engineering API');
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Engineering API');
    expect(get).toHaveBeenCalledWith(
      '/core-settings/Department/GetDepartmentByID/first',
      expect.objectContaining({ signal: expect.any(AbortSignal), withCredentials: false }),
    );
  });

  it('loads the selected department details and its sub-departments by encrypted ID', async () => {
    const records = [
      { ...departments[0] },
      { ...departments[1], RDHR0000XIID_Encrypted: 'second/id' },
    ];
    const get = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.endsWith('GetDepartmentByID/second%2Fid')) {
        return Promise.resolve({
          data: {
            ...detailFor(departments[1]),
            RDHR0000XIID_Encrypted: 'second/id',
            RDHR0000XIName: 'Operations detail',
            SubDepartments: [
              { RDHR0000XVID_Encrypted: 'sub-one', RDHR0000XVName: 'Support', RDHR0000XIId: 12 },
              { RDHR0000XVID_Encrypted: 'sub-two', RDHR0000XVName: 'Facilities', RDHR0000XIId: 12 },
            ],
          },
        });
      }
      return Promise.resolve(getResponse(url, records));
    });
    renderPage();
    await openDepartment('Engineering API');
    await screen.findByLabelText(/Department name/);
    await openDepartment('Operations API');
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Operations detail');
    expect(screen.getByRole('cell', { name: 'Support' })).toBeVisible();
    expect(screen.getByRole('cell', { name: 'Facilities' })).toBeVisible();
    expect(get).toHaveBeenCalledWith(
      '/core-settings/Department/GetDepartmentByID/second%2Fid',
      expect.objectContaining({ signal: expect.any(AbortSignal), withCredentials: false }),
    );
    await openDepartment('Engineering API');
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Engineering API');
    await waitFor(() =>
      expect(
        get.mock.calls.filter(([url]) => url.endsWith('/GetDepartmentByID/first')),
      ).toHaveLength(2),
    );
    expect(screen.queryByRole('cell', { name: 'Support' })).not.toBeInTheDocument();
    expect(screen.getByText('No sub-departments found.')).toBeVisible();
  });

  it('shows detail failures without substituting list data and allows retry', async () => {
    const user = userEvent.setup();
    let fail = true;
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.endsWith('/GetDepartmentByID/first') && fail) {
        return Promise.reject(new Error('Details unavailable'));
      }
      return Promise.resolve(getResponse(url));
    });
    renderPage();
    await openDepartment('Engineering API');
    expect(await screen.findByRole('alert')).toHaveTextContent('Details unavailable');
    expect(screen.queryByLabelText(/Department name/)).not.toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Retry department details' }));
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Engineering API');
  });

  it('does not display a late response from a previously selected department', async () => {
    let resolveFirst;
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.endsWith('/GetDepartmentByID/first')) {
        return new Promise((resolve) => {
          resolveFirst = resolve;
        });
      }
      return Promise.resolve(getResponse(url));
    });
    renderPage();
    await openDepartment('Engineering API');
    await screen.findByRole('group', { name: 'Engineering API actions' });
    await openDepartment('Operations API');
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Operations API');
    await act(async () => resolveFirst({ data: detailFor(departments[0]) }));
    expect(screen.getByLabelText(/Department name/)).toHaveValue('Operations API');
  });

  it('updates a clean editor when revisiting a cached department returns newer details', async () => {
    let firstLoads = 0;
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      const response = getResponse(url);
      if (url.endsWith('/GetDepartmentByID/first')) {
        firstLoads += 1;
        if (firstLoads > 1) response.data.RDHR0000XIName = 'Updated detail';
      }
      return Promise.resolve(response);
    });
    renderPage();
    await openDepartment('Engineering API');
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Engineering API');
    await openDepartment('Operations API');
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Operations API');
    await openDepartment('Engineering API');
    await waitFor(() =>
      expect(screen.getByLabelText(/Department name/)).toHaveValue('Updated detail'),
    );
  });

  it('preserves unsaved department changes when reloading its details', async () => {
    const user = userEvent.setup();
    let firstLoads = 0;
    const get = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      const response = getResponse(url);
      if (url.endsWith('/GetDepartmentByID/first')) {
        firstLoads += 1;
        if (firstLoads > 1) response.data.RDHR0000XIName = 'Updated detail';
      }
      return Promise.resolve(response);
    });
    renderPage();
    await openDepartment('Engineering API');
    const name = await screen.findByLabelText(/Department name/);
    await user.clear(name);
    await user.type(name, 'My draft');
    await openDepartment('Engineering API');
    await waitFor(() =>
      expect(
        get.mock.calls.filter(([url]) => url.endsWith('/GetDepartmentByID/first')),
      ).toHaveLength(2),
    );
    expect(name).toHaveValue('My draft');
  });

  it.each([
    ['wrong department', { RDHR0000XIID_Encrypted: 'other' }],
    [
      'invalid sub-department parent',
      {
        SubDepartments: [
          { RDHR0000XVID_Encrypted: 'sub', RDHR0000XVName: 'Support', RDHR0000XIId: 12 },
        ],
      },
    ],
  ])('rejects details with %s', async (_, overrides) => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.endsWith('/GetDepartmentByID/first')) {
        return Promise.resolve({ data: { ...detailFor(departments[0]), ...overrides } });
      }
      return Promise.resolve(getResponse(url));
    });
    renderPage();
    await openDepartment('Engineering API');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid department details response.',
    );
    expect(
      screen.queryByRole('textbox', { name: 'New sub-department name' }),
    ).not.toBeInTheDocument();
  });

  it('uses the numeric ID from details when the list does not contain it', async () => {
    const user = userEvent.setup();
    const records = [{ ...departments[0], RDHR0000XIId: undefined }];
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      Promise.resolve(getResponse(url, records)),
    );
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Record created successfully', Icon: 'success' },
    });
    renderPage();
    await openDepartment('Engineering API');
    await user.type(
      await screen.findByRole('textbox', { name: 'New sub-department name' }),
      'Platform',
    );
    await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
    await screen.findByText('Record created successfully');
    expect(post).toHaveBeenCalledWith(
      '/core-settings/SubDepartment/CreateSubDepartment',
      expect.objectContaining({ RDHR0000XIId: 9 }),
      { withCredentials: false, errorMessageField: 'Message' },
    );
  });

  it('displays departments with a null status and omits that status on update', async () => {
    const user = userEvent.setup();
    const records = [
      { ...departments[0], IsDeactivated: null, RDHR0000XIId: undefined },
      { ...departments[1], IsDeactivated: null, RDHR0000XIId: undefined },
    ];
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      Promise.resolve(getResponse(url, records)),
    );
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Record created successfully', Icon: 'success' },
    });
    renderPage();
    await openDepartment('Engineering API');
    expect(await screen.findByRole('group', { name: 'Engineering API actions' })).toBeVisible();
    expect(screen.getByRole('group', { name: 'Operations API actions' })).toBeVisible();
    expect(await screen.findByText('Status unknown')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Save department' }));
    expect(await screen.findByText('Record created successfully')).toBeVisible();
    expect(post.mock.calls[0][1]).toEqual({
      RDHR0000XIID_Encrypted: 'first',
      RDHR0000XIName: 'Engineering API',
      DepartmentCode: 'ENG',
      CostCenter: 'CC100',
      HeadOfDepartment: 3,
      CreatedByUser: 'Test User',
      CreatedDate: expect.any(String),
      SourceID: 'WEB',
    });
  });

  it('binds results, searches and selects nullable department details', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockImplementation((url) => Promise.resolve(getResponse(url)));
    renderPage();
    await openDepartment('Engineering API');
    expect(await screen.findByRole('group', { name: 'Engineering API actions' })).toBeVisible();
    expect(get).toHaveBeenCalledWith(
      '/core-settings/Department/GetAllDepartment',
      expect.objectContaining({ signal: expect.any(AbortSignal), withCredentials: false }),
    );
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Engineering API');
    expect(screen.getByLabelText('Cost center')).toHaveValue('CC100');
    expect(screen.getByLabelText('Head of department')).toHaveValue('3');
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search departments' }), {
      target: { value: 'operations' },
    });
    expect(
      screen.queryByRole('group', { name: 'Engineering API actions' }),
    ).not.toBeInTheDocument();
    await openDepartment('Operations API');
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Operations API');
    expect(screen.getByLabelText(/Department code/)).toHaveValue('');
    expect(screen.getByLabelText('Head of department')).toHaveValue('');
    expect(screen.getByText('Deactivated')).toBeVisible();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search departments' }), {
      target: { value: 'missing' },
    });

    expect(screen.getByText('No departments match your search.')).toBeVisible();
  });

  it('uses row actions to select a department and focus its sub-department form', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => Promise.resolve(getResponse(url)));
    renderPage();
    await screen.findByRole('group', { name: 'Engineering API actions' });

    await user.click(
      within(screen.getByRole('group', { name: 'Operations API actions' })).getByRole('button', {
        name: 'Edit department',
      }),
    );
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Operations API');

    await user.click(
      within(screen.getByRole('group', { name: 'Engineering API actions' })).getByRole('button', {
        name: 'Add sub-department',
      }),
    );
    expect(await screen.findByRole('textbox', { name: 'New sub-department name' })).toHaveFocus();
    expect(screen.queryByLabelText(/Department name/)).not.toBeInTheDocument();
  });

  it('cancels a department deletion without calling the API', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => Promise.resolve(getResponse(url)));
    const patch = vi.spyOn(apiClient, 'patch');
    renderPage();
    await screen.findByRole('group', { name: 'Engineering API actions' });

    await user.click(
      within(screen.getByRole('group', { name: 'Engineering API actions' })).getByRole('button', {
        name: 'Delete department',
      }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Delete Engineering API?' });
    expect(
      within(dialog).getByText('Are you sure? Linked sub-departments and people may be affected.'),
    ).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('group', { name: 'Engineering API actions' })).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it('deletes by encoded ID and refreshes the list and selected department', async () => {
    const user = userEvent.setup();
    let records = [{ ...departments[0], RDHR0000XIID_Encrypted: 'first/id' }, departments[1]];
    const get = vi
      .spyOn(apiClient, 'get')
      .mockImplementation((url) => Promise.resolve(getResponse(url, records)));
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(() => {
      records = [departments[1]];
      return Promise.resolve({ data: { Message: 'Record deleted successfully', Icon: 'success' } });
    });
    renderPage();
    await openDepartment('Engineering API');
    expect(await screen.findByLabelText(/Department name/)).toHaveValue('Engineering API');
    await user.click(
      within(screen.getByRole('group', { name: 'Engineering API actions' })).getByRole('button', {
        name: 'Delete department',
      }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, delete' }),
    );
    expect(await screen.findByText('Record deleted successfully')).toBeVisible();
    expect(patch).toHaveBeenCalledWith(
      '/core-settings/Department/DeleteDepartment/first%2Fid',
      undefined,
      { withCredentials: false },
    );
    expect(get.mock.calls.filter(([url]) => url.endsWith('/GetAllDepartment'))).toHaveLength(2);
    expect(get.mock.calls.filter(([url]) => url.includes('/GetDepartmentByID/'))).toHaveLength(1);
    expect(
      screen.queryByRole('group', { name: 'Engineering API actions' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Department name/)).not.toBeInTheDocument();
    expect(localStorage.getItem(JSON.stringify(tenantQueryKey('selected-department')))).toBeNull();
    expect(screen.getByRole('group', { name: 'Operations API actions' })).toBeVisible();
  });

  it.each([
    [{ data: { Message: 'Department is in use', Icon: 'error' } }, 'Department is in use'],
    [{ data: {} }, 'Department deletion was not confirmed'],
  ])(
    'keeps the department and dialog when deletion is rejected or unconfirmed',
    async (response, message) => {
      const user = userEvent.setup();
      vi.spyOn(apiClient, 'get').mockImplementation((url) => Promise.resolve(getResponse(url)));
      vi.spyOn(apiClient, 'patch').mockResolvedValue(response);
      renderPage();
      await openDepartment('Engineering API');
      await screen.findByLabelText(/Department name/);
      await user.click(
        within(screen.getByRole('group', { name: 'Engineering API actions' })).getByRole('button', {
          name: 'Delete department',
        }),
      );
      const dialog = screen.getByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(message);
      expect(screen.getByLabelText(/Department name/)).toHaveValue('Engineering API');
      expect(screen.getByRole('group', { name: 'Engineering API actions' })).toBeVisible();
      expect(screen.queryByText('Record deleted successfully')).not.toBeInTheDocument();
    },
  );

  it('blocks duplicate requests and reports network errors without closing the dialog', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => Promise.resolve(getResponse(url)));
    let rejectDelete;
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectDelete = reject;
        }),
    );
    renderPage();
    const actions = await screen.findByRole('group', { name: 'Engineering API actions' });
    await user.click(within(actions).getByRole('button', { name: 'Delete department' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(within(dialog).getByRole('button', { name: 'Please wait...' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(patch).toHaveBeenCalledTimes(1);
    rejectDelete(new Error('Delete unavailable'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Delete unavailable');
    expect(within(dialog).getByRole('button', { name: 'Yes, delete' })).toBeEnabled();
  });

  it('reports a list refresh error after a confirmed deletion', async () => {
    const user = userEvent.setup();
    let deleted = false;
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      deleted && url.endsWith('/GetAllDepartment')
        ? Promise.reject(new Error('Department refresh failed'))
        : Promise.resolve(getResponse(url)),
    );
    vi.spyOn(apiClient, 'patch').mockImplementation(() => {
      deleted = true;
      return Promise.resolve({ data: { Message: 'Record deleted successfully', Icon: 'success' } });
    });

    renderPage();
    await openDepartment('Engineering API');
    await screen.findByLabelText(/Department name/);
    await user.click(
      within(screen.getByRole('group', { name: 'Engineering API actions' })).getByRole('button', {
        name: 'Delete department',
      }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, delete' }),
    );
    expect(await screen.findByText('Record deleted successfully')).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Department refresh failed');
    expect(screen.queryByLabelText(/Department name/)).not.toBeInTheDocument();
  });

  it('reports a storage error without treating a confirmed deletion as failed', async () => {
    const user = userEvent.setup();
    let records = [...departments];
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      Promise.resolve(getResponse(url, records)),
    );
    vi.spyOn(apiClient, 'patch').mockImplementation(() => {
      records = [departments[1]];
      return Promise.resolve({
        data: { Message: 'Record deleted successfully', Icon: 'success' },
      });
    });
    renderPage();
    await openDepartment('Engineering API');
    await screen.findByLabelText(/Department name/);
    await user.click(
      within(screen.getByRole('group', { name: 'Engineering API actions' })).getByRole('button', {
        name: 'Delete department',
      }),
    );
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'SecurityError');
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, delete' }),
    );
    expect(await screen.findByText('Record deleted successfully')).toBeVisible();
    expect(screen.getByText('Department selection not cleared')).toBeVisible();
    expect(
      screen.queryByRole('group', { name: 'Engineering API actions' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the selected department when deleting a different department', async () => {
    const user = userEvent.setup();
    let records = [...departments];
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      Promise.resolve(getResponse(url, records)),
    );
    vi.spyOn(apiClient, 'patch').mockImplementation(() => {
      records = [departments[0]];
      return Promise.resolve({ data: { Message: 'Record deleted successfully', Icon: 'success' } });
    });
    renderPage();
    await openDepartment('Engineering API');
    await screen.findByLabelText(/Department name/);
    await user.click(
      within(screen.getByRole('group', { name: 'Operations API actions' })).getByRole('button', {
        name: 'Delete department',
      }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, delete' }),
    );
    expect(await screen.findByText('Record deleted successfully')).toBeVisible();
    expect(screen.getByLabelText(/Department name/)).toHaveValue('Engineering API');
    expect(
      JSON.parse(localStorage.getItem(JSON.stringify(tenantQueryKey('selected-department')))),
    ).toEqual({ RDHR0000XIID_Encrypted: 'first', RDHR0000XIId: 9 });
  });

  describe('department saves', () => {
    function mockLists() {
      return vi
        .spyOn(apiClient, 'get')
        .mockImplementation((url) =>
          Promise.resolve(
            getResponse(url, departments, [{ RDHR0000IIID: 2, RDHR0000IIName: 'Pune Entity' }]),
          ),
        );
    }

    it('updates with session metadata and status but omits the selected entity', async () => {
      const user = userEvent.setup();
      const get = mockLists();
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      await openDepartment('Engineering API');
      await screen.findByRole('group', { name: 'Engineering API actions' });
      await user.clear(await screen.findByLabelText(/Department name/));
      await user.type(screen.getByLabelText(/Department name/), 'Updated Engineering');
      await user.clear(await screen.findByLabelText('Head of department'));
      await user.click(await screen.findByRole('combobox', { name: 'Applies to entities' }));
      await user.click(screen.getByRole('option', { name: 'Pune Entity' }));
      const saveStartedAt = Date.now();
      await user.click(screen.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText('Record created successfully')).toBeVisible();
      expect(post).toHaveBeenCalledWith(
        '/core-settings/Department/CreateDepartment',
        {
          RDHR0000XIID_Encrypted: 'first',
          IsDeactivated: false,
          RDHR0000XIName: 'Updated Engineering',
          DepartmentCode: 'ENG',
          CostCenter: 'CC100',
          HeadOfDepartment: null,
          CreatedByUser: 'Test User',
          CreatedDate: expect.any(String),
          SourceID: 'WEB',
        },
        { withCredentials: false, errorMessageField: 'Message' },
      );
      const createdDate = post.mock.calls[0][1].CreatedDate;
      expect(new Date(createdDate).toISOString()).toBe(createdDate);
      expect(Date.parse(createdDate)).toBeGreaterThanOrEqual(saveStartedAt);
      expect(Date.parse(createdDate)).toBeLessThanOrEqual(Date.now());
      expect(get.mock.calls.filter(([url]) => url.includes('GetAllDepartment'))).toHaveLength(2);
    });

    it('creates a blank department draft with all entities and no encrypted ID', async () => {
      const user = userEvent.setup();
      mockLists();
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      await screen.findByRole('group', { name: 'Engineering API actions' });
      await user.click(screen.getByRole('button', { name: /Add department/ }));
      const draft = within(screen.getByRole('dialog', { name: 'Add department' }));
      expect(draft.getByLabelText(/Department name/)).toHaveValue('');
      expect(draft.getByLabelText('Head of department')).toHaveValue('');
      await user.click(draft.getByRole('button', { name: 'Save department' }));
      expect(post).not.toHaveBeenCalled();
      await user.type(draft.getByLabelText(/Department name/), 'New Department');
      await user.type(draft.getByLabelText(/Department code/), 'NEW');
      await user.type(draft.getByLabelText('Head of department'), '7');
      const saveStartedAt = Date.now();
      await user.click(draft.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText('Record created successfully')).toBeVisible();
      expect(post.mock.calls[0][1]).toEqual({
        IsDeactivated: false,
        RDHR0000XIName: 'New Department',
        DepartmentCode: 'NEW',
        CostCenter: '',
        HeadOfDepartment: 7,
        CreatedByUser: 'Test User',
        CreatedDate: expect.any(String),
        SourceID: 'WEB',
      });
      const createdDate = post.mock.calls[0][1].CreatedDate;
      expect(new Date(createdDate).toISOString()).toBe(createdDate);
      expect(Date.parse(createdDate)).toBeGreaterThanOrEqual(saveStartedAt);
      expect(Date.parse(createdDate)).toBeLessThanOrEqual(Date.now());
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('validates head ID without requiring an entity and retains edits on rejection', async () => {
      const user = userEvent.setup();
      mockLists();
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Department rejected', Icon: 'error' },
      });
      renderPage();
      await openDepartment('Engineering API');
      await screen.findByRole('group', { name: 'Engineering API actions' });
      await user.clear(await screen.findByLabelText('Head of department'));
      await user.type(screen.getByLabelText('Head of department'), 'abc');
      await user.click(screen.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText('Enter a valid employee ID.')).toBeVisible();
      expect(screen.queryByText('Select All entities or an entity.')).not.toBeInTheDocument();
      expect(post).not.toHaveBeenCalled();
      await user.clear(screen.getByLabelText('Head of department'));
      await user.click(screen.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText('Department rejected')).toBeVisible();
      expect(screen.getByLabelText(/Department name/)).toHaveValue('Engineering API');
      expect(screen.getByLabelText('Head of department')).toHaveValue('');
      expect(screen.getByRole('combobox', { name: 'Applies to entities' })).toHaveTextContent(
        'Select entities',
      );
    });

    it.each(['create', 'update'])(
      'shows a 400 %s error in a toast without losing the draft',
      async (action) => {
        const user = userEvent.setup();
        mockLists();
        vi.spyOn(apiClient, 'post').mockRejectedValue(
          normalizeApiError({
            config: { errorMessageField: 'Message' },
            response: {
              status: 400,
              data: { Message: 'Department already exists', Icon: 'error' },
            },
          }),
        );
        renderPage();
        await screen.findByRole('group', { name: 'Engineering API actions' });
        if (action === 'create') {
          await user.click(screen.getByRole('button', { name: /Add department/ }));
          const dialog = within(screen.getByRole('dialog', { name: 'Add department' }));
          await user.type(dialog.getByLabelText(/Department name/), 'Draft department');
          await user.type(dialog.getByLabelText(/Department code/), 'DRAFT');
          await user.click(dialog.getByRole('button', { name: 'Save department' }));
          expect(dialog.getByLabelText(/Department name/)).toHaveValue('Draft department');
          expect(dialog.queryByRole('alert')).not.toBeInTheDocument();
        } else {
          await openDepartment('Engineering API');
          const name = await screen.findByLabelText(/Department name/);
          await user.clear(name);
          await user.type(name, 'Draft department');
          await user.click(screen.getByRole('button', { name: 'Save department' }));
          expect(name).toHaveValue('Draft department');
          expect(within(name.closest('form')).queryByRole('alert')).not.toBeInTheDocument();
        }
        expect(
          await within(screen.getByLabelText('Notifications')).findByRole('alert'),
        ).toHaveTextContent('Department already exists');
      },
    );

    it('preserves deactivation and saves without an entity when its dropdown fails', async () => {
      const user = userEvent.setup();
      vi.spyOn(apiClient, 'get').mockImplementation((url) =>
        url.includes('GetAllEntity')
          ? Promise.reject(new Error('Entities unavailable'))
          : Promise.resolve(getResponse(url)),
      );
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      await screen.findByRole('group', { name: 'Operations API actions' });
      await openDepartment('Operations API');
      expect(
        JSON.parse(localStorage.getItem(JSON.stringify(tenantQueryKey('selected-department')))),
      ).toEqual({ RDHR0000XIID_Encrypted: 'second', RDHR0000XIId: 12 });
      await user.type(await screen.findByLabelText(/Department code/), 'OPS');
      await user.click(screen.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText('Record created successfully')).toBeVisible();
      expect(post.mock.calls[0][1]).toEqual({
        RDHR0000XIID_Encrypted: 'second',
        IsDeactivated: true,
        RDHR0000XIName: 'Operations API',
        DepartmentCode: 'OPS',
        CostCenter: '',
        HeadOfDepartment: null,
        CreatedByUser: 'Test User',
        CreatedDate: expect.any(String),
        SourceID: 'WEB',
      });
    });

    it('blocks saves when the session audit profile is missing', async () => {
      const user = userEvent.setup();
      mockLists();
      const post = vi.spyOn(apiClient, 'post');
      renderPage();
      await openDepartment('Engineering API');
      await screen.findByRole('group', { name: 'Engineering API actions' });
      clearSessionProfile();
      await user.click(await screen.findByRole('combobox', { name: 'Applies to entities' }));
      await user.click(screen.getByRole('option', { name: 'All entities' }));
      await user.click(screen.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText(/saved session profile is missing or outdated/)).toBeVisible();
      expect(post).not.toHaveBeenCalled();
    });

    it('keeps the new draft open when the API does not confirm success', async () => {
      const user = userEvent.setup();
      mockLists();
      vi.spyOn(apiClient, 'post').mockResolvedValue({ data: {} });
      renderPage();
      await screen.findByRole('group', { name: 'Engineering API actions' });
      await user.click(screen.getByRole('button', { name: /Add department/ }));
      const draft = within(screen.getByRole('dialog', { name: 'Add department' }));
      await user.type(draft.getByLabelText(/Department name/), 'New Department');
      await user.type(draft.getByLabelText(/Department code/), 'NEW');
      await user.click(draft.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText(/Department save was not confirmed/)).toBeVisible();
      expect(draft.getByLabelText(/Department name/)).toHaveValue('New Department');
    });
  });

  describe('sub-department editing', () => {
    function setup(status = false) {
      const sub = {
        RDHR0000XVID_Encrypted: 'sub/one',
        RDHR0000XVName: 'Platform',
        RDHR0000XIId: 9,
        IsDeactivated: status,
      };
      const records = [{ ...departments[0], SubDepartments: [sub] }, departments[1]];
      const get = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
        if (url.includes('GetSubDepartmentByID/')) {
          return Promise.resolve({ data: { ...sub } });
        }
        return Promise.resolve(getResponse(url, records));
      });
      return { sub, get };
    }

    it.each([true, false, null])(
      'fetches details, saves and refreshes the selected department with status %s',
      async (status) => {
        const user = userEvent.setup();
        const { sub, get } = setup(status);
        const post = vi.spyOn(apiClient, 'post').mockImplementation((url, body) => {
          sub.RDHR0000XVName = body.RDHR0000XVName;
          return Promise.resolve({
            data: { Message: 'Record updated successfully', Icon: 'success' },
          });
        });
        renderPage();
        await openDepartment('Engineering API');
        await user.click(
          await screen.findByRole('button', { name: 'Edit sub-department Platform' }),
        );
        const name = await screen.findByRole('textbox', { name: 'Edit sub-department name' });
        expect(name).toHaveValue('Platform');
        expect(get).toHaveBeenCalledWith(
          '/core-settings/SubDepartment/GetSubDepartmentByID/sub%2Fone',
          expect.objectContaining({ signal: expect.any(AbortSignal), withCredentials: false }),
        );
        await user.clear(name);
        await user.type(name, '  Updated platform  ');
        await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
        expect(await screen.findByText('Record updated successfully')).toBeVisible();
        const payload = post.mock.calls[0][1];
        expect(post.mock.calls[0][0]).toBe('/core-settings/SubDepartment/CreateSubDepartment');
        expect(payload).toEqual({
          RDHR0000XVID_Encrypted: 'sub/one',
          ...(status == null ? {} : { IsDeactivated: status }),
          CreatedByUser: 'Test User',
          CreatedDate: expect.any(String),
          SourceID: 'WEB',
          RDHR0000XVName: 'Updated platform',
          RDHR0000XIId: 9,
        });
        expect(screen.getByRole('cell', { name: 'Updated platform' })).toBeVisible();
        const table = within(screen.getByRole('table', { name: 'Sub-departments' }));
        expect(table.getByRole('cell', { name: '0' })).toBeVisible();
        expect(table.queryByRole('columnheader', { name: 'Head' })).not.toBeInTheDocument();
        expect(table.queryByRole('columnheader', { name: 'Status' })).not.toBeInTheDocument();
        expect(
          get.mock.calls.filter(([url]) => url.endsWith('/GetDepartmentByID/first')),
        ).toHaveLength(2);
      },
    );

    it('shows a 400 update error only in a toast and retains the edit', async () => {
      const user = userEvent.setup();
      setup();
      vi.spyOn(apiClient, 'post').mockRejectedValue(
        normalizeApiError({
          config: { errorMessageField: 'Message' },
          response: {
            status: 400,
            data: { Message: 'Sub-department already exists', Icon: 'error' },
          },
        }),
      );
      renderPage();
      await openDepartment('Engineering API');
      await user.click(await screen.findByRole('button', { name: 'Edit sub-department Platform' }));
      const name = await screen.findByRole('textbox', { name: 'Edit sub-department name' });
      await user.clear(name);
      await user.type(name, 'Draft sub-department');
      await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
      expect(
        await within(screen.getByLabelText('Notifications')).findByRole('alert'),
      ).toHaveTextContent('Sub-department already exists');
      expect(within(name.closest('form')).queryByRole('alert')).not.toBeInTheDocument();
      expect(name).toHaveValue('Draft sub-department');
    });

    it('rejects mismatched detail data and allows retry or cancellation', async () => {
      const user = userEvent.setup();
      const { get, sub } = setup();
      let invalid = true;
      get.mockImplementation((url) => {
        if (url.includes('GetSubDepartmentByID/')) {
          return Promise.resolve({ data: { ...sub, RDHR0000XIId: invalid ? 12 : 9 } });
        }
        return Promise.resolve(
          getResponse(url, [{ ...departments[0], SubDepartments: [sub] }, departments[1]]),
        );
      });
      const post = vi.spyOn(apiClient, 'post');
      renderPage();
      await openDepartment('Engineering API');
      await user.click(await screen.findByRole('button', { name: 'Edit sub-department Platform' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Invalid sub-department details response.',
      );
      expect(
        screen.queryByRole('textbox', { name: 'Edit sub-department name' }),
      ).not.toBeInTheDocument();
      invalid = false;
      await user.click(screen.getByRole('button', { name: 'Retry sub-department' }));
      const name = await screen.findByRole('textbox', { name: 'Edit sub-department name' });
      await user.clear(name);
      await user.type(name, 'Discarded draft');
      await user.click(screen.getByRole('button', { name: 'Cancel', exact: true }));
      expect(screen.getByRole('cell', { name: 'Platform' })).toBeVisible();
      expect(post).not.toHaveBeenCalled();
    });

    it('prevents duplicate updates and retains the draft on failure', async () => {
      const user = userEvent.setup();
      setup();
      let rejectSave;
      const post = vi.spyOn(apiClient, 'post').mockImplementation(
        () =>
          new Promise((_, reject) => {
            rejectSave = reject;
          }),
      );
      renderPage();
      await openDepartment('Engineering API');
      await user.click(await screen.findByRole('button', { name: 'Edit sub-department Platform' }));
      const name = await screen.findByRole('textbox', { name: 'Edit sub-department name' });
      await user.clear(name);
      await user.type(name, 'Draft name');
      await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
      expect(name).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
      expect(post).toHaveBeenCalledTimes(1);
      rejectSave(new Error('Update failed'));
      expect(await screen.findByRole('alert')).toHaveTextContent('Update failed');
      expect(name).toHaveValue('Draft name');
      expect(name).not.toBeDisabled();
    });
  });

  describe('sub-department Add', () => {
    function mockLists(records = departments) {
      return vi
        .spyOn(apiClient, 'get')
        .mockImplementation((url) => Promise.resolve(getResponse(url, records)));
    }

    it('shows a 400 add error only in a toast and retains the draft', async () => {
      const user = userEvent.setup();
      mockLists();
      vi.spyOn(apiClient, 'post').mockRejectedValue(
        normalizeApiError({
          config: { errorMessageField: 'Message' },
          response: {
            status: 400,
            data: { Message: 'Sub-department already exists', Icon: 'error' },
          },
        }),
      );
      renderPage();
      await openDepartment('Engineering API');
      const name = await screen.findByRole('textbox', { name: 'New sub-department name' });
      await user.type(name, 'Draft sub-department');
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(
        await within(screen.getByLabelText('Notifications')).findByRole('alert'),
      ).toHaveTextContent('Sub-department already exists');
      expect(
        screen.queryByText('Sub-department already exists', { selector: 'p' }),
      ).not.toBeInTheDocument();
      expect(name).toHaveValue('Draft sub-department');
    });

    it('stores the default selection before Add and reports blocked storage without posting', async () => {
      const user = userEvent.setup();
      mockLists();
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      await openDepartment('Engineering API');
      await screen.findByRole('group', { name: 'Engineering API actions' });
      const name = await screen.findByRole('textbox', { name: 'New sub-department name' });
      await user.type(name, 'Platform');
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByText('Record created successfully')).toBeVisible();
      expect(
        JSON.parse(localStorage.getItem(JSON.stringify(tenantQueryKey('selected-department')))),
      ).toEqual({ RDHR0000XIID_Encrypted: 'first', RDHR0000XIId: 9 });
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Storage blocked', 'SecurityError');
      });
      vi.spyOn(console, 'error').mockImplementation(() => {});
      await user.type(name, 'Backend');
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByRole('alert')).toHaveTextContent('could not be stored');
      expect(post).toHaveBeenCalledTimes(1);
      expect(name).toHaveValue('Backend');
    });

    it('adds under the selected numeric department ID with audit fields and People 0', async () => {
      const user = userEvent.setup();
      const records = departments.map((record) => ({ ...record, SubDepartments: [] }));
      const get = mockLists(records);
      const post = vi.spyOn(apiClient, 'post').mockImplementation(() => {
        records[1].SubDepartments = [
          { RDHR0000XVID_Encrypted: 'sub-1', RDHR0000XVName: 'Platform', RDHR0000XIId: 12 },
        ];
        return Promise.resolve({
          data: { Message: 'Record created successfully', Icon: 'success' },
        });
      });
      renderPage();
      await screen.findByRole('group', { name: 'Operations API actions' });
      await openDepartment('Operations API');
      const name = await screen.findByRole('textbox', { name: 'New sub-department name' });
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByText('Enter a sub-department name.')).toBeVisible();
      expect(post).not.toHaveBeenCalled();
      await user.type(name, '  Platform  ');
      const saveStartedAt = Date.now();
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByText('Record created successfully')).toBeVisible();
      expect(post).toHaveBeenCalledWith(
        '/core-settings/SubDepartment/CreateSubDepartment',
        {
          IsDeactivated: false,
          CreatedByUser: 'Test User',
          CreatedDate: expect.any(String),
          SourceID: 'WEB',
          RDHR0000XVName: 'Platform',
          RDHR0000XIId: 12,
        },
        { withCredentials: false, errorMessageField: 'Message' },
      );
      const createdDate = post.mock.calls[0][1].CreatedDate;
      expect(new Date(createdDate).toISOString()).toBe(createdDate);
      expect(Date.parse(createdDate)).toBeGreaterThanOrEqual(saveStartedAt);
      expect(Date.parse(createdDate)).toBeLessThanOrEqual(Date.now());
      const table = within(screen.getByRole('table', { name: 'Sub-departments' }));
      expect(
        get.mock.calls.filter(([url]) => url.endsWith('/GetDepartmentByID/second')),
      ).toHaveLength(2);
      expect(table.getByRole('cell', { name: 'Platform' })).toBeVisible();
      expect(table.getByRole('cell', { name: '0' })).toBeVisible();
      expect(table.queryByRole('columnheader', { name: 'Head' })).not.toBeInTheDocument();
      expect(table.queryByRole('columnheader', { name: 'Status' })).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: 'Search employee' })).not.toBeInTheDocument();
      expect(name).toHaveValue('');
      await openDepartment('Engineering API');
      expect(screen.queryByRole('cell', { name: 'Platform' })).not.toBeInTheDocument();
    });

    it('reports refresh failure after a confirmed add without inventing a list row', async () => {
      const user = userEvent.setup();
      const get = mockLists();
      let saved = false;
      get.mockImplementation((url) =>
        saved && url.endsWith('/GetDepartmentByID/first')
          ? Promise.reject(new Error('Details refresh failed'))
          : Promise.resolve(getResponse(url)),
      );
      vi.spyOn(apiClient, 'post').mockImplementation(() => {
        saved = true;
        return Promise.resolve({
          data: { Message: 'Record created successfully', Icon: 'success' },
        });
      });
      renderPage();
      await openDepartment('Engineering API');
      await user.type(
        await screen.findByRole('textbox', { name: 'New sub-department name' }),
        'Platform',
      );
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByText('Record created successfully')).toBeVisible();
      expect(await screen.findByRole('alert')).toHaveTextContent('Details refresh failed');
      expect(screen.queryByRole('cell', { name: 'Platform' })).not.toBeInTheDocument();
    });

    it.each([
      [
        'rejected',
        { data: { Message: 'Sub-department rejected', Icon: 'error' } },
        'Sub-department rejected',
      ],
      ['unconfirmed', { data: {} }, 'Sub-department save was not confirmed'],
    ])('keeps the draft on %s save without showing a saved row', async (_, response, message) => {
      const user = userEvent.setup();
      mockLists();
      vi.spyOn(apiClient, 'post').mockResolvedValue(response);
      renderPage();
      await openDepartment('Engineering API');
      await screen.findByRole('group', { name: 'Engineering API actions' });
      await user.type(
        await screen.findByRole('textbox', { name: 'New sub-department name' }),
        'Platform',
      );
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(screen.getByRole('textbox', { name: 'New sub-department name' })).toHaveValue(
        'Platform',
      );
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('blocks Add for invalid detail IDs or missing session metadata', async () => {
      const user = userEvent.setup();
      const get = mockLists();
      get.mockImplementation((url) => {
        const response = getResponse(url);
        if (url.endsWith('/GetDepartmentByID/first')) response.data.RDHR0000XIID = null;
        return Promise.resolve(response);
      });
      const post = vi.spyOn(apiClient, 'post');
      renderPage();
      await openDepartment('Engineering API');
      await screen.findByRole('group', { name: 'Engineering API actions' });
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Invalid department details response.',
      );
      expect(
        screen.queryByRole('textbox', { name: 'New sub-department name' }),
      ).not.toBeInTheDocument();
      expect(post).not.toHaveBeenCalled();
      await openDepartment('Operations API');
      clearSessionProfile();
      await user.type(
        await screen.findByRole('textbox', { name: 'New sub-department name' }),
        'Operations',
      );
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'saved session profile is missing or outdated',
      );
      expect(post).not.toHaveBeenCalled();
    });

    it('blocks duplicate Add requests and retains the draft after a server error', async () => {
      const user = userEvent.setup();
      mockLists();
      let rejectSave;
      const post = vi.spyOn(apiClient, 'post').mockImplementation(
        () =>
          new Promise((_, reject) => {
            rejectSave = reject;
          }),
      );
      renderPage();
      await openDepartment('Engineering API');
      await screen.findByRole('group', { name: 'Engineering API actions' });
      const name = await screen.findByRole('textbox', { name: 'New sub-department name' });
      await user.type(name, 'Platform');
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(name).toBeDisabled();
      const add = screen.getByRole('button', { name: 'Please wait...' });
      expect(add).toBeDisabled();
      await user.click(add);
      expect(post).toHaveBeenCalledTimes(1);
      rejectSave(new Error('An unexpected server error occurred.'));
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'An unexpected server error occurred.',
      );
      expect(name).toHaveValue('Platform');
      expect(name).not.toBeDisabled();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });
  });

  it('shows loading and request failure, then retries to an empty list', async () => {
    let reject;
    const get = vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      url.includes('GetAllEntity')
        ? Promise.resolve({ data: [] })
        : new Promise((_, rejectRequest) => {
            reject = rejectRequest;
          }),
    );
    renderPage();
    expect(
      screen.getByText('Loading departments...', { selector: '[role="status"]' }),
    ).toBeVisible();
    reject(new Error('Departments unavailable'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Departments unavailable');
    expect(screen.queryByLabelText('Department name')).not.toBeInTheDocument();
    get.mockResolvedValue({ data: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No departments found.')).toBeVisible();
  });

  it('reports malformed responses instead of showing an empty success state', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: {} });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid department list response.');
    expect(screen.queryByText('No departments found.')).not.toBeInTheDocument();
  });
});
