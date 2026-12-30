import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CoreSettingsLayout from '@/admin/feature/core-settings/components/CoreSettingsLayout';
import { getScreenRoute } from '@/admin/feature/core-settings/data/screenRoutes';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';
import { useAuthStore } from '@/core/auth/authStore';

vi.mock('@/admin/feature/core-settings/hooks/useOrganizationList', () => ({
  useOrganizationList: () => ({ organizations: [], loading: false, error: null }),
}));

const signedInUser = {
  employeeId: 1,
  name: 'Deep',
  roleId: 12,
  menus: [
    { id: 1, name: 'Core Setting' },
    { id: 2, name: 'Authorization' },
  ],
};

const screenRecord = (ScreenID, ScreenTitle, ScreenName, extra) => ({
  ScreenID,
  ScreenSequence: ScreenID,
  ScreenTitle,
  FormType: 'Form',
  ScreenName,
  IsAssigned: true,
  ...extra,
});

const subMenus = {
  1: [
    screenRecord(1, 'Core Setting', '/admin/feature/core-settings', { FormType: 'Menu' }),
    screenRecord(6, 'Grades', '/admin/feature/core-settings/pages/grades'),
    screenRecord(5, 'Department', '/core-settings/departments'),
    screenRecord(7, 'Designations', '/core-settings/designations', { IsAssigned: false }),
  ],
  2: [screenRecord(20, 'Role and Access', '/admin/feature/authorization/pages/role-access')],
};

function CurrentPath() {
  return <p>Path: {useLocation().pathname}</p>;
}

function renderLayout(path = '/core-settings/grades') {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<CoreSettingsLayout />}>
            <Route path="*" element={<CurrentPath />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

let get;

beforeEach(() => {
  useAuthStore.getState().setAuthenticated(signedInUser);
  get = vi
    .spyOn(apiClient, 'get')
    .mockImplementation((url) => Promise.resolve({ data: subMenus[url.split('/').pop()] }));
});

afterEach(() => {
  cleanup();
  useAuthStore.getState().setUnauthenticated();
  vi.restoreAllMocks();
});

describe('screen routes', () => {
  it.each([
    ['/admin/feature/authorization/pages/employee-mapping', '/authorization/employee-mapping'],
    ['/admin/feature/core-settings/pages/department', '/core-settings/departments'],
    ['/admin/feature/core-settings/pages/organization-profile', '/core-settings/company-profile'],
    ['/admin/feature/attendance/pages/Configuration', '/attendance/configuration'],
    ['/admin/feature/payroll/pages/salary', null],
    [null, null],
  ])('maps %s to %s', (screenName, route) => {
    expect(getScreenRoute(screenName)).toBe(route);
  });
});

describe('dynamic navigation', () => {
  it('shows login menus and the assigned submenus of the first menu in order', async () => {
    renderLayout();
    const menu = screen.getByRole('navigation', { name: 'Application areas' });
    expect(within(menu).getAllByRole('button')).toHaveLength(2);
    const sections = screen.getByRole('navigation', { name: 'Core settings sections' });
    await within(sections).findByRole('link', { name: 'Grades' });
    expect(
      within(sections)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Department', 'Grades']);
    expect(get).toHaveBeenCalledExactlyOnceWith(
      '/authorization/Menu/GetMenuByID/1',
      expect.objectContaining({ params: { RoleId: 12 }, withCredentials: false }),
    );
  });

  it('loads a clicked menu and opens its first submenu', async () => {
    const user = userEvent.setup();
    renderLayout();
    await user.click(screen.getByRole('button', { name: 'Authorization' }));
    expect(await screen.findByText('Path: /authorization/roles')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Role and Access' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Authorization' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('keeps the menus when the restored session omits them', async () => {
    useAuthStore
      .getState()
      .setAuthenticated({ employeeId: 1, name: 'Deep' }, null, { restore: true });
    renderLayout();
    expect(await screen.findByRole('link', { name: 'Grades' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Authorization' })).toBeVisible();
  });

  it('does not reuse the menus of another employee', () => {
    useAuthStore
      .getState()
      .setAuthenticated({ employeeId: 2, name: 'Other' }, null, { restore: true });
    renderLayout();
    expect(screen.getByText('Menu unavailable. Sign in again to load it.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Core Setting' })).not.toBeInTheDocument();
    expect(get).not.toHaveBeenCalled();
  });
});
