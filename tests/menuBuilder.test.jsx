import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@/core/api/queryClient';
import { apiClient } from '@/core/api/apiClient';
import { useTenantStore } from '@/core/tenant/tenantStore';
import MenuBuilderPage from '@/admin/feature/menu-builder/MenuBuilderPage';

const modules = [
  { ModuleId: 1, name: 'Core Setting', Icon: null, AuthScreens: null },
  { ModuleId: 2, name: 'Authorization', Icon: null, AuthScreens: null },
];
const root = {
  ScreenId: 1,
  ScreenSubId: 0,
  RDHR0000Id: 1,
  ScreenSequence: 1,
  ScreenTitle: 'Core Settings',
  FormType: 'Menu',
  ScreenType: 'Admin',
  ScreenName: '/core',
  IsDeactivated: false,
};
const child = {
  ...root,
  ScreenId: 2,
  ScreenSubId: 1,
  ScreenSequence: 1,
  ScreenTitle: 'Employees',
  FormType: 'Form',
  ScreenName: '/core/employees',
};

function renderPage() {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MenuBuilderPage />
    </QueryClientProvider>,
  );
}

function mockLists(screens = [root, child]) {
  return vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
    if (url === '/authorization/Menu/GetAllModulesList') return { data: modules };
    if (url === '/screen-config/ScreenConfig/GetAllScreenConfig') return { data: screens };
    throw new Error(`Unexpected request: ${url}`);
  });
}

async function selectOption(user, label, option) {
  await user.click(screen.getByRole('combobox', { name: new RegExp(`^${label}`) }));
  await user.click(screen.getByRole('option', { name: option }));
}

async function fillScreen(user) {
  await selectOption(user, 'Module', 'Core Setting');
  await user.type(screen.getByLabelText(/Screen title/), 'Details');
  await user.type(screen.getByLabelText(/Screen route \/ path/), '/core/employees/details');
  await selectOption(user, 'Screen category', 'Inner subform');
  await selectOption(user, 'Parent screen', 'Employees (ID: 2)');
}

describe('menu builder', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    useTenantStore.getState().clearTenant();
  });

  it('loads the hierarchy, creates a nested screen and refreshes it from the server', async () => {
    const user = userEvent.setup();
    const records = [root, child];
    const get = mockLists(records);
    const post = vi.spyOn(apiClient, 'post').mockImplementation(async (_url, payload) => {
      records.push({ ...payload, IsDeactivated: false });
      return { data: { Message: 'Record Saved Successfully', Icon: 'success' } };
    });
    renderPage();
    await screen.findByRole('combobox', { name: /^Module/ });
    expect(await screen.findByDisplayValue(3)).toHaveAttribute('readonly');
    await fillScreen(user);
    const hierarchy = screen.getByRole('region', { name: 'Screen hierarchy' });
    expect(
      within(within(hierarchy).getByText('Core Settings').closest('li')).getByText('Employees'),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Create screen' }));
    expect(await screen.findByText('Details saved successfully.')).toBeVisible();
    expect(post).toHaveBeenCalledWith('/screen-config/ScreenConfig/CreateScreenConfig', {
      ScreenId: 3,
      ScreenSubId: 2,
      RDHR0000Id: 1,
      ScreenSequence: 1,
      ScreenTitle: 'Details',
      FormType: 'InnerSubForm',
      ScreenType: 'Admin',
      Icon: 'fa fa-folder',
      IsSideMenu: false,
      ProjectName: 'Core Setting',
      ScreenName: '/core/employees/details',
      IsApp: false,
    });
    expect(await within(hierarchy).findByText('Details')).toBeVisible();
    expect(get.mock.calls.filter(([url]) => url.includes('GetAllScreenConfig'))).toHaveLength(3);
    expect(screen.getByLabelText(/Screen ID/)).toHaveValue(4);
  });

  it('keeps the parent list scoped to the module', async () => {
    const user = userEvent.setup();
    mockLists();
    renderPage();
    await screen.findByRole('combobox', { name: /^Module/ });
    await selectOption(user, 'Module', 'Core Setting');
    expect(screen.getByText('2 screens')).toBeVisible();
    await selectOption(user, 'Module', 'Authorization');
    expect(screen.getByText('0 screens')).toBeVisible();
    await user.click(screen.getByRole('combobox', { name: 'Parent screen' }));
    expect(screen.queryByRole('option', { name: 'Employees (ID: 2)' })).not.toBeInTheDocument();
  });

  it('uses the highest ID across modules and deactivated records and makes it read-only', async () => {
    const user = userEvent.setup();
    mockLists([root, child, { ...root, ScreenId: 42, RDHR0000Id: 2, IsDeactivated: true }]);
    renderPage();
    const input = await screen.findByDisplayValue(43);
    expect(input).toHaveAttribute('readonly');
    await user.type(input, '99');
    expect(input).toHaveValue(43);
    await selectOption(user, 'Module', 'Core Setting');
    expect(input).toHaveValue(43);
  });

  it('uses ID 1 for an empty list and blocks creation if the ID limit is reached', async () => {
    mockLists([]);
    const { unmount } = renderPage();
    expect(await screen.findByDisplayValue(1)).toHaveAttribute('readonly');
    unmount();
    vi.restoreAllMocks();
    mockLists([{ ...root, ScreenId: Number.MAX_SAFE_INTEGER }]);
    renderPage();
    expect(await screen.findByText(/maximum supported ID has been reached/i)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Create screen' })).toBeDisabled();
  });

  it('refreshes IDs before saving and submits the latest maximum plus one', async () => {
    const user = userEvent.setup();
    const records = [root, child];
    mockLists(records);
    const post = vi.spyOn(apiClient, 'post').mockImplementation(async (_url, payload) => {
      records.push({ ...payload, IsDeactivated: false });
      return { data: { Message: 'Record Saved Successfully', Icon: 'success' } };
    });
    renderPage();
    expect(await screen.findByDisplayValue(3)).toBeVisible();
    await fillScreen(user);
    records.push({ ...root, ScreenId: 10, RDHR0000Id: 2 });
    await user.click(screen.getByRole('button', { name: 'Create screen' }));
    expect(await screen.findByText('Details saved successfully.')).toBeVisible();
    expect(post.mock.calls[0][1].ScreenId).toBe(11);
    expect(await screen.findByDisplayValue(12)).toBeVisible();
  });

  it('does not save when refreshing IDs before submission fails', async () => {
    const user = userEvent.setup();
    const get = mockLists();
    const post = vi.spyOn(apiClient, 'post');
    renderPage();
    await screen.findByDisplayValue(3);
    await fillScreen(user);
    get.mockImplementation(async (url) => {
      if (url.includes('GetAllModulesList')) return { data: modules };
      throw new Error('Unavailable');
    });
    await user.click(screen.getByRole('button', { name: 'Create screen' }));
    expect(await screen.findByText(/No screen was created/)).toBeVisible();
    expect(post).not.toHaveBeenCalled();
  });

  it('does not save under a parent deactivated before the ID refresh', async () => {
    const user = userEvent.setup();
    const records = [root, { ...child }];
    mockLists(records);
    const post = vi.spyOn(apiClient, 'post');
    renderPage();
    await screen.findByDisplayValue(3);
    await fillScreen(user);
    records[1].IsDeactivated = true;
    await user.click(screen.getByRole('button', { name: 'Create screen' }));
    expect(await screen.findByText(/selected parent is no longer available/i)).toBeVisible();
    expect(post).not.toHaveBeenCalled();
  });

  it('blocks creation on list errors and allows a retry', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url.includes('GetAllModulesList')) return { data: modules };
      return { data: {} };
    });
    renderPage();
    expect(await screen.findByText(/screen configuration response is invalid/i)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Create screen' })).toBeDisabled();
    get.mockImplementation(async (url) => ({
      data: url.includes('GetAllModulesList') ? modules : [root],
    }));
    await user.click(screen.getByRole('button', { name: 'Retry loading' }));
    expect(await screen.findByRole('button', { name: 'Create screen' })).toBeEnabled();
  });

  it('loads screens when the response contains an unassigned zero-ID record', async () => {
    const user = userEvent.setup();
    mockLists([
      root,
      child,
      {
        ...root,
        ScreenId: 0,
        RDHR0000Id: 0,
        ScreenTitle: 'string',
        FormType: 'string',
        ScreenSequence: 0,
      },
    ]);
    renderPage();
    expect(await screen.findByText(/A screen has ID 0/)).toBeVisible();
    expect(screen.getByText('Screen ID 0 · Module ID 0')).toBeVisible();
    await selectOption(user, 'Module', 'Core Setting');
    expect(screen.getByText('Core Settings')).toBeVisible();
    expect(screen.getByText('Employees')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Create screen' })).toBeEnabled();
  });

  it('does not treat a zero-ID screen as the parent of root screens', async () => {
    const user = userEvent.setup();
    mockLists([
      { ...root, ScreenId: 0, ScreenTitle: 'Zero screen', ScreenSequence: 0 },
      root,
      child,
    ]);
    renderPage();
    await screen.findByText(/A screen has ID 0/);
    await selectOption(user, 'Module', 'Core Setting');
    const hierarchy = screen.getByRole('region', { name: 'Screen hierarchy' });
    const zero = within(hierarchy).getByText('Zero screen').closest('li');
    expect(within(zero).queryByText('Core Settings')).not.toBeInTheDocument();
    expect(within(hierarchy).getByText('Employees')).toBeVisible();
    await user.click(screen.getByRole('combobox', { name: 'Parent screen' }));
    expect(screen.queryByRole('option', { name: 'Zero screen (ID: 0)' })).not.toBeInTheDocument();
  });

  it('does not report success for an unconfirmed save and requires a refresh before retry', async () => {
    const user = userEvent.setup();
    mockLists();
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { Message: 'Rejected', Icon: 'error' } });
    renderPage();
    await screen.findByRole('combobox', { name: /^Module/ });
    await fillScreen(user);
    await user.click(screen.getByRole('button', { name: 'Create screen' }));
    expect(await screen.findByText(/save result could not be confirmed/i)).toBeVisible();
    expect(screen.queryByText('Details saved successfully.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create screen' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Refresh hierarchy' }));
    expect(await screen.findByRole('button', { name: 'Create screen' })).toBeEnabled();
    expect(screen.getByLabelText(/Screen title/)).toHaveValue('Details');
  });

  it('does not refresh the previous tenant cache when a pending save finishes after a tenant change', async () => {
    const user = userEvent.setup();
    const get = mockLists();
    let finishSave;
    vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          finishSave = resolve;
        }),
    );
    renderPage();
    await screen.findByRole('combobox', { name: /^Module/ });
    await fillScreen(user);
    await user.click(screen.getByRole('button', { name: 'Create screen' }));
    await waitFor(() => expect(finishSave).toBeTypeOf('function'));
    act(() => useTenantStore.getState().setTenant('another-tenant'));
    await waitFor(() =>
      expect(get.mock.calls.filter(([url]) => url.includes('GetAllScreenConfig'))).toHaveLength(3),
    );
    await act(async () =>
      finishSave({ data: { Message: 'Record Saved Successfully', Icon: 'success' } }),
    );
    expect(get.mock.calls.filter(([url]) => url.includes('GetAllScreenConfig'))).toHaveLength(3);
    expect(screen.queryByText('Details saved successfully.')).not.toBeInTheDocument();
  });
});
