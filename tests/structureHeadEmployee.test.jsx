import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EntitiesPage from '@/admin/feature/core-settings/pages/EntitiesPage';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';
import { useAuthStore } from '@/core/auth/authStore';
import { clearSessionProfile, storeSessionProfile } from '@/core/auth/sessionProfile';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

const structure = [
  {
    RDHR0000IID: 1,
    RDHR0000IID_Encrypted: 'organization',
    organizationName: 'Company',
    entities: [
      {
        entityId: 101,
        entityName: 'Parent Entity',
        RDHR0000IIID_Encrypted: 'entity',
        subEntities: [
          {
            subEntityId: 201,
            subEntityName: 'Sub-unit',
            RDHR0000IIIID_Encrypted: 'sub',
            cells: [{ cellId: 301, cellName: 'Cell unit', RDHR0000IVID_Encrypted: 'cell' }],
          },
        ],
      },
    ],
  },
];

const commonRecord = {
  RDHR0000IID: 1,
  RDHR0000IIID: 101,
  IsDefault: false,
  IsActive: true,
  IsDeactivated: false,
  CreatedByUser: null,
  CreatedDate: null,
  SourceID: null,
  HEAD_RDHR0000XIVID: 99,
};

const subRecord = {
  ...commonRecord,
  RDHR0000IIIID_Encrypted: 'sub',
  RDHR0000IIIName: 'Sub-unit',
  RDHR0000IIICode: null,
};
const cellRecord = {
  ...commonRecord,
  RDHR0000IVID_Encrypted: 'cell',
  RDHR0000IVName: 'Cell unit',
  RDHR0000IIIID: 201,
  CellCode: null,
};

const employees = {
  Success: true,
  Data: {
    AllEmployee: [
      { Id: 7, Name: 'Alex' },
      { Id: 8, Name: null },
    ],
  },
};

function renderPage() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <MemoryRouter initialEntries={['/entities']}>
          <Routes>
            <Route
              element={
                <Outlet context={{ selectedOrganization: { encryptedId: 'organization' } }} />
              }
            >
              <Route path="/entities" element={<EntitiesPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

function mockApi(dropdownResponse = employees) {
  vi.spyOn(apiClient, 'get').mockImplementation((url) => {
    if (url.includes('GetOrganizationStructure'))
      return Promise.resolve({ data: { organizations: structure } });
    if (url.includes('GetSubEntityByID')) return Promise.resolve({ data: subRecord });
    if (url.includes('GetCellByID')) return Promise.resolve({ data: cellRecord });
    throw new Error(`Unexpected request: ${url}`);
  });
  return vi.spyOn(apiClient, 'post').mockImplementation((url) => {
    if (url === '/payroll/Dropdown/GetDropdowns')
      return Promise.resolve({ data: dropdownResponse });
    if (/Create(SubEntity|Cell)/.test(url)) {
      return Promise.resolve({ data: { Message: 'Saved', Icon: 'success' } });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
}

async function openChild(user, kind) {
  const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
  await tree.findByRole('button', { name: 'Sub-unit' });
  if (kind === 'cell') await user.click(tree.getByRole('button', { name: 'Expand Sub-unit' }));
  await user.click(tree.getByRole('button', { name: kind === 'cell' ? 'Cell unit' : 'Sub-unit' }));
  await screen.findByRole('heading', { name: kind === 'cell' ? 'Cell unit' : 'Sub-unit' });
  await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
  await waitFor(() =>
    expect(screen.getByRole('combobox', { name: 'Head employee ID' })).toBeEnabled(),
  );
}

beforeEach(() => {
  const user = { employeeId: 42, name: 'Test User', sourceId: 'WEB' };
  useAuthStore.setState({ user });
  storeSessionProfile(user);
});

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null });
  clearSessionProfile();
  vi.restoreAllMocks();
});

describe('Sub-entity and Cell head employee', () => {
  it.each(['subEntity', 'cell'])('sends the selected employee when creating %s', async (kind) => {
    const user = userEvent.setup();
    const post = mockApi();
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    await tree.findByRole('button', { name: 'Sub-unit' });
    await user.click(
      tree.getByRole('button', {
        name: kind === 'cell' ? 'Add cell to Sub-unit' : 'Add sub-entity to Parent Entity',
      }),
    );
    await user.type(
      screen.getByLabelText(kind === 'cell' ? /Cell name/ : /Sub-entity name/),
      'New unit',
    );
    const select = screen.getByRole('combobox', { name: 'Head employee ID' });
    await waitFor(() => expect(select).toBeEnabled());
    await user.click(select);
    await user.click(screen.getByRole('option', { name: 'Employee ID: 8' }));
    await user.click(
      screen.getByRole('button', {
        name: kind === 'cell' ? 'Save cell' : 'Save sub-entity',
        exact: true,
      }),
    );
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        expect.stringContaining(
          kind === 'cell' ? '/Cell/CreateCell' : '/SubEntity/CreateSubEntity',
        ),
        expect.objectContaining({ HEAD_RDHR0000XIVID: 8 }),
        expect.any(Object),
      ),
    );
  });

  it.each(['subEntity', 'cell'])('updates the selected employee for %s', async (kind) => {
    const user = userEvent.setup();
    const post = mockApi();
    renderPage();
    await openChild(user, kind);
    const select = screen.getByRole('combobox', { name: 'Head employee ID' });
    expect(select).toHaveTextContent('Employee ID: 99');
    await user.click(select);
    await user.click(screen.getByRole('option', { name: 'Alex (ID: 7)' }));
    await user.click(
      screen.getByRole('button', {
        name: kind === 'cell' ? 'Save cell' : 'Save sub-entity',
        exact: true,
      }),
    );
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        expect.stringContaining(
          kind === 'cell' ? '/Cell/CreateCell' : '/SubEntity/CreateSubEntity',
        ),
        expect.objectContaining({ HEAD_RDHR0000XIVID: 7 }),
        expect.any(Object),
      ),
    );
  });

  it.each(['subEntity', 'cell'])('clears the existing employee for %s', async (kind) => {
    const user = userEvent.setup();
    const post = mockApi();
    renderPage();
    await openChild(user, kind);
    await user.click(screen.getByRole('combobox', { name: 'Head employee ID' }));
    await user.click(screen.getByRole('option', { name: 'No head assigned' }));
    await user.click(
      screen.getByRole('button', {
        name: kind === 'cell' ? 'Save cell' : 'Save sub-entity',
        exact: true,
      }),
    );
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        expect.stringContaining(
          kind === 'cell' ? '/Cell/CreateCell' : '/SubEntity/CreateSubEntity',
        ),
        expect.objectContaining({ HEAD_RDHR0000XIVID: null }),
        expect.any(Object),
      ),
    );
  });

  it('retains the current head if the employee lookup fails', async () => {
    const user = userEvent.setup();
    const post = mockApi({ Success: false, Message: 'Employee lookup unavailable' });
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    await user.click(await tree.findByRole('button', { name: 'Sub-unit' }));
    await screen.findByRole('heading', { name: 'Sub-unit' });
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Employee lookup unavailable');
    expect(screen.getByRole('combobox', { name: 'Head employee ID' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Save sub-entity', exact: true }));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        expect.stringContaining('/SubEntity/CreateSubEntity'),
        expect.objectContaining({ HEAD_RDHR0000XIVID: 99 }),
        expect.any(Object),
      ),
    );
  });

  it('allows retrying a failed employee lookup', async () => {
    const user = userEvent.setup();
    const post = mockApi({ Success: false, Message: 'Employee lookup unavailable' });
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    await user.click(await tree.findByRole('button', { name: 'Sub-unit' }));
    await screen.findByRole('heading', { name: 'Sub-unit' });
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Employee lookup unavailable');
    post.mockResolvedValueOnce({ data: employees });
    await user.click(screen.getByRole('button', { name: 'Retry employees' }));
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Head employee ID' })).toBeEnabled(),
    );
    await user.click(screen.getByRole('combobox', { name: 'Head employee ID' }));
    expect(screen.getByRole('option', { name: 'Alex (ID: 7)' })).toBeVisible();
  });
});
