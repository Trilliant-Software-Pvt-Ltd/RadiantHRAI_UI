import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearSessionProfile();
});

describe('department API list', () => {
  it('displays departments with a null status and omits that status on update', async () => {
    const user = userEvent.setup();
    const records = [
      { ...departments[0], IsDeactivated: null, RDHR0000XIId: undefined },
      { ...departments[1], IsDeactivated: null, RDHR0000XIId: undefined },
    ];
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      Promise.resolve({ data: url.includes('GetAllEntity') ? [] : records }),
    );
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Record created successfully', Icon: 'success' },
    });
    renderPage();
    expect(await screen.findByRole('button', { name: /Engineering API/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /Operations API/ })).toBeVisible();
    expect(screen.getByText('Status unknown')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Save department' }));
    expect(await screen.findByText('Department updated')).toBeVisible();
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
    const get = vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      Promise.resolve({
        data: url.includes('GetAllEntity') ? [] : departments,
      }),
    );
    renderPage();
    expect(await screen.findByRole('button', { name: /Engineering API/ })).toBeVisible();
    expect(get).toHaveBeenCalledWith(
      '/core-settings/Department/GetAllDepartment',
      expect.objectContaining({ signal: expect.any(AbortSignal), withCredentials: false }),
    );
    expect(screen.getByLabelText(/Department name/)).toHaveValue('Engineering API');
    expect(screen.getByLabelText('Cost center')).toHaveValue('CC100');
    expect(screen.getByLabelText('Head of department')).toHaveValue('3');
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search departments' }), {
      target: { value: 'operations' },
    });
    expect(screen.queryByRole('button', { name: /Engineering API/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Operations API/ }));
    expect(screen.getByLabelText(/Department name/)).toHaveValue('Operations API');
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
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      Promise.resolve({ data: url.includes('GetAllEntity') ? [] : departments }),
    );
    renderPage();
    await screen.findByRole('button', { name: /Engineering API/ });

    await user.click(
      within(screen.getByRole('group', { name: 'Operations API actions' })).getByRole('button', {
        name: 'Edit department',
      }),
    );
    expect(screen.getByLabelText(/Department name/)).toHaveValue('Operations API');

    await user.click(
      within(screen.getByRole('group', { name: 'Engineering API actions' })).getByRole('button', {
        name: 'Add sub-department',
      }),
    );
    expect(screen.getByRole('textbox', { name: 'New sub-department name' })).toHaveFocus();
  });

  it('shows delete confirmation without removing or posting the department', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      Promise.resolve({ data: url.includes('GetAllEntity') ? [] : departments }),
    );
    const post = vi.spyOn(apiClient, 'post');
    renderPage();
    await screen.findByRole('button', { name: /Engineering API/ });

    await user.click(
      within(screen.getByRole('group', { name: 'Engineering API actions' })).getByRole('button', {
        name: 'Delete department',
      }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Delete Engineering API?' });
    expect(
      within(dialog).getByText('Are you sure? Linked sub-departments and people may be affected.'),
    ).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));

    expect(await screen.findByText('Department not deleted')).toBeVisible();
    expect(screen.getByRole('button', { name: /Engineering API/ })).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  describe('department saves', () => {
    function mockLists() {
      return vi.spyOn(apiClient, 'get').mockImplementation((url) =>
        Promise.resolve({
          data: url.includes('GetAllEntity')
            ? [{ RDHR0000IIID: 2, RDHR0000IIName: 'Pune Entity' }]
            : departments,
        }),
      );
    }

    it('updates with session metadata and status but omits the selected entity', async () => {
      const user = userEvent.setup();
      const get = mockLists();
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      await screen.findByRole('button', { name: /Engineering API/ });
      await user.clear(screen.getByLabelText(/Department name/));
      await user.type(screen.getByLabelText(/Department name/), 'Updated Engineering');
      await user.clear(screen.getByLabelText('Head of department'));
      await user.click(screen.getByRole('combobox', { name: 'Applies to entities' }));
      await user.click(screen.getByRole('option', { name: 'Pune Entity' }));
      const saveStartedAt = Date.now();
      await user.click(screen.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText('Department updated')).toBeVisible();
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
        { withCredentials: false },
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
      await screen.findByRole('button', { name: /Engineering API/ });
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
      expect(await screen.findByText('Department created')).toBeVisible();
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
      await screen.findByRole('button', { name: /Engineering API/ });
      await user.clear(screen.getByLabelText('Head of department'));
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

    it('preserves deactivation and saves without an entity when its dropdown fails', async () => {
      const user = userEvent.setup();
      vi.spyOn(apiClient, 'get').mockImplementation((url) =>
        url.includes('GetAllEntity')
          ? Promise.reject(new Error('Entities unavailable'))
          : Promise.resolve({ data: departments }),
      );
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      await screen.findByRole('button', { name: /Operations API/ });
      await user.click(screen.getByRole('button', { name: /Operations API/ }));
      expect(
        JSON.parse(localStorage.getItem(JSON.stringify(tenantQueryKey('selected-department')))),
      ).toEqual({ RDHR0000XIID_Encrypted: 'second', RDHR0000XIId: 12 });
      await user.type(screen.getByLabelText(/Department code/), 'OPS');
      await user.click(screen.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText('Department updated')).toBeVisible();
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
      await screen.findByRole('button', { name: /Engineering API/ });
      clearSessionProfile();
      await user.click(screen.getByRole('combobox', { name: 'Applies to entities' }));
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
      await screen.findByRole('button', { name: /Engineering API/ });
      await user.click(screen.getByRole('button', { name: /Add department/ }));
      const draft = within(screen.getByRole('dialog', { name: 'Add department' }));
      await user.type(draft.getByLabelText(/Department name/), 'New Department');
      await user.type(draft.getByLabelText(/Department code/), 'NEW');
      await user.click(draft.getByRole('button', { name: 'Save department' }));
      expect(await screen.findByText(/Department save was not confirmed/)).toBeVisible();
      expect(draft.getByLabelText(/Department name/)).toHaveValue('New Department');
    });
  });

  describe('sub-department Add', () => {
    function mockLists(records = departments) {
      vi.spyOn(apiClient, 'get').mockImplementation((url) =>
        Promise.resolve({ data: url.includes('GetAllEntity') ? [] : records }),
      );
    }

    it('stores the default selection before Add and reports blocked storage without posting', async () => {
      const user = userEvent.setup();
      mockLists();
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      await screen.findByRole('button', { name: /Engineering API/ });
      const name = screen.getByRole('textbox', { name: 'New sub-department name' });
      await user.type(name, 'Platform');
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByText('Sub-department created')).toBeVisible();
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
      mockLists();
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      await screen.findByRole('button', { name: /Operations API/ });
      await user.click(screen.getByRole('button', { name: /Operations API/ }));
      const name = screen.getByRole('textbox', { name: 'New sub-department name' });
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByText('Enter a sub-department name.')).toBeVisible();
      expect(post).not.toHaveBeenCalled();
      await user.type(name, '  Platform  ');
      const saveStartedAt = Date.now();
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByText('Sub-department created')).toBeVisible();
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
        { withCredentials: false },
      );
      const createdDate = post.mock.calls[0][1].CreatedDate;
      expect(new Date(createdDate).toISOString()).toBe(createdDate);
      expect(Date.parse(createdDate)).toBeGreaterThanOrEqual(saveStartedAt);
      expect(Date.parse(createdDate)).toBeLessThanOrEqual(Date.now());
      const table = within(
        screen.getByRole('table', { name: 'Sub-departments added in this view' }),
      );
      expect(table.getByRole('cell', { name: 'Platform' })).toBeVisible();
      expect(table.getByRole('cell', { name: '0' })).toBeVisible();
      expect(table.queryByRole('columnheader', { name: 'Head' })).not.toBeInTheDocument();
      expect(table.queryByRole('columnheader', { name: 'Status' })).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: 'Search employee' })).not.toBeInTheDocument();
      expect(name).toHaveValue('');
      await user.click(screen.getByRole('button', { name: /Engineering API/ }));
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
      await screen.findByRole('button', { name: /Engineering API/ });
      await user.type(screen.getByRole('textbox', { name: 'New sub-department name' }), 'Platform');
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(screen.getByRole('textbox', { name: 'New sub-department name' })).toHaveValue(
        'Platform',
      );
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('blocks Add without a numeric department ID or current session metadata', async () => {
      const user = userEvent.setup();
      mockLists(
        departments.map((record, index) => ({ ...record, RDHR0000XIId: index ? 12 : null })),
      );
      const post = vi.spyOn(apiClient, 'post');
      renderPage();
      await screen.findByRole('button', { name: /Engineering API/ });
      await user.type(screen.getByRole('textbox', { name: 'New sub-department name' }), 'Platform');
      await user.click(screen.getByRole('button', { name: 'Add', exact: true }));
      expect(await screen.findByRole('alert')).toHaveTextContent('missing a valid numeric ID');
      expect(post).not.toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: /Operations API/ }));
      clearSessionProfile();
      await user.type(
        screen.getByRole('textbox', { name: 'New sub-department name' }),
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
      await screen.findByRole('button', { name: /Engineering API/ });
      const name = screen.getByRole('textbox', { name: 'New sub-department name' });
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
