import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RoleAndAccessPage from '@/admin/feature/authorization/pages/RoleAndAccessPage';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';
import { useAuthStore } from '@/core/auth/authStore';
import { useTenantStore } from '@/core/tenant/tenantStore';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

const roles = [1, 2].map((id) => ({
  RDHR0000LIVID: id,
  RDHR0000LIVName: id === 1 ? 'Manager' : 'Auditor',
  RDHR0000LIVDescription: '',
  EmployeeCount: 0,
  IsDeactivated: false,
  RDHR0000LIVPermission: false,
}));
const modules = [
  { ModuleId: 1, name: 'Core Setting', AuthScreens: '2/1' },
  { ModuleId: 2, name: 'Authorization', AuthScreens: '1/0' },
];
const screens = {
  1: [
    { ScreenID: 1, ScreenTitle: 'Core Menu', FormType: 'Menu', IsAssigned: true },
    { ScreenID: 2, ScreenTitle: 'Entities', FormType: 'Form', IsAssigned: false },
  ],
  2: [{ ScreenID: 3, ScreenTitle: 'Roles', FormType: 'Form', IsAssigned: false }],
};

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

function mockReads() {
  return vi.spyOn(apiClient, 'get').mockImplementation((url) => {
    if (url === '/authorization/Menu/GetAllRole') return Promise.resolve({ data: roles });
    if (url.startsWith('/authorization/Menu/GetAllModules/'))
      return Promise.resolve({ data: modules });
    if (url.startsWith('/authorization/Menu/GetScreenByID/')) {
      return Promise.resolve({ data: screens[Number(url.split('/').pop())] });
    }
    return Promise.reject(new Error(`Unexpected request: ${url}`));
  });
}

beforeEach(() => {
  useAuthStore.setState({ user: { employeeId: 42, name: 'Test User' } });
});

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null });
  useTenantStore.setState({ tenantId: null });
  vi.restoreAllMocks();
});

describe('module access API integration', () => {
  it('loads the selected role and module, keeps drafts separate, and saves selected IDs', async () => {
    const user = userEvent.setup();
    const get = mockReads();
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(() => {
      get.mockImplementation((url) => {
        if (url === '/authorization/Menu/GetAllRole') return Promise.resolve({ data: roles });
        if (url.startsWith('/authorization/Menu/GetAllModules/')) {
          return Promise.resolve({ data: modules });
        }
        return Promise.resolve({
          data: screens[Number(url.split('/').pop())].map((item) => ({
            ...item,
            IsAssigned: item.ScreenID === 1 || item.ScreenID === 2,
          })),
        });
      });
      return Promise.resolve({
        data: { Message: 'Module permissions updated successfully.', Icon: 'success', Status: 200 },
      });
    });
    renderPage();
    expect(await screen.findByRole('checkbox', { name: 'Core Menu' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Entities' })).not.toBeChecked();
    expect(get).toHaveBeenCalledWith(
      '/authorization/Menu/GetScreenByID/1',
      expect.objectContaining({ params: { RoleId: 1 } }),
    );
    expect(
      screen.queryByRole('switch', { name: /module|forms|permissions/i }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Entities' }));
    await user.click(screen.getByRole('button', { name: /Authorization/ }));
    expect(await screen.findByRole('checkbox', { name: 'Roles' })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: /Core Setting/ }));
    expect(screen.getByRole('checkbox', { name: 'Entities' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: /^Auditor/ }));
    await screen.findByRole('checkbox', { name: 'Entities' });
    expect(screen.getByRole('checkbox', { name: 'Entities' })).not.toBeChecked();
    expect(get).toHaveBeenCalledWith(
      '/authorization/Menu/GetAllModules/2',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    await user.click(screen.getByRole('button', { name: /^Manager/ }));
    expect(await screen.findByRole('checkbox', { name: 'Entities' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Module permissions updated successfully.')).toBeVisible();
    expect(screen.getByRole('checkbox', { name: 'Entities' })).toBeChecked();
    expect(patch).toHaveBeenCalledExactlyOnceWith(
      '/authorization/Menu/UpdateFormAccess',
      { ModuleID: 1, Dto: { RDHR0000LIVID: 1, ScreenIDs: [1, 2] } },
      { withCredentials: false },
    );
  });

  it('keeps unsaved selections on rejection and permits sending an empty selection', async () => {
    const user = userEvent.setup();
    mockReads();
    const patch = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValueOnce({ data: { Message: 'Not allowed', Icon: 'error' } })
      .mockResolvedValueOnce({ data: { Message: 'Record save successfully', Icon: 'success' } });
    renderPage();
    await user.click(await screen.findByRole('checkbox', { name: 'Core Menu' }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Not allowed');
    expect(screen.getByRole('checkbox', { name: 'Core Menu' })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Record save successfully')).toBeVisible();
    expect(patch).toHaveBeenLastCalledWith(
      '/authorization/Menu/UpdateFormAccess',
      { ModuleID: 1, Dto: { RDHR0000LIVID: 1, ScreenIDs: [] } },
      { withCredentials: false },
    );
  });

  it('reports read failures without showing or saving fabricated access', async () => {
    const get = mockReads();
    get.mockImplementation((url) => {
      if (url === '/authorization/Menu/GetAllRole') return Promise.resolve({ data: roles });
      return Promise.reject(new Error('Modules unavailable'));
    });
    const patch = vi.spyOn(apiClient, 'patch');
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Modules unavailable');
    expect(screen.getByRole('button', { name: 'Retry modules' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it('distinguishes a confirmed save from a failed screen refresh', async () => {
    const user = userEvent.setup();
    const get = mockReads();
    vi.spyOn(apiClient, 'patch').mockImplementation(() => {
      get.mockImplementation((url) => {
        if (url === '/authorization/Menu/GetAllRole') return Promise.resolve({ data: roles });
        if (url.startsWith('/authorization/Menu/GetAllModules/')) {
          return Promise.resolve({ data: modules });
        }
        return Promise.reject(new Error('Screens unavailable'));
      });
      return Promise.resolve({ data: { Message: 'Record save successfully', Icon: 'success' } });
    });
    renderPage();
    await user.click(await screen.findByRole('checkbox', { name: 'Entities' }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(
      await screen.findByText('Access saved, but the list could not be refreshed'),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Record save successfully Retry loading access before making further changes.',
      ),
    ).toBeVisible();
    expect(screen.getByText('Screens unavailable')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
  });
});
