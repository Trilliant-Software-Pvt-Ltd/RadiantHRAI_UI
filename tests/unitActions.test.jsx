import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EntitiesPage from '@/admin/feature/core-settings/pages/EntitiesPage';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

const entityRecord = {
  RDHR0000IIID_Encrypted: 'entity/id',
  RDHR0000IIID: 101,
  RDHR0000IID: 1,
  RDHR0000IName: 'Company',
  RDHR0000IIName: 'Fetched Entity',
  RDHR0000IIShortName: 'ENT',
  RDHR0000IIAddress: 'Address',
  PhoneNo: '1234567890',
  Email: 'entity@example.test',
  CreatedDate: '2026-01-02T03:04:05',
  CreatedByUser: null,
  SourceID: null,
  IsActive: true,
  IsDeactivated: false,
  LogoSameAsOrganization: true,
  Logo: null,
  Stamp: null,
};
const childFields = {
  RDHR0000IID: 1,
  RDHR0000IIID: 101,
  IsDefault: false,
  IsActive: true,
  IsDeactivated: false,
  CreatedByUser: null,
  CreatedDate: null,
  SourceID: null,
  HEAD_RDHR0000XIVID: null,
};
const subRecord = {
  ...childFields,
  RDHR0000IIIID_Encrypted: 'sub/id',
  RDHR0000IIIName: 'Fetched Sub',
  RDHR0000IIICode: null,
};
const cellRecord = {
  ...childFields,
  RDHR0000IVID_Encrypted: 'cell/id',
  RDHR0000IVName: 'Fetched Cell',
  RDHR0000IIIID: 201,
  CellCode: null,
};
const originalStructure = {
  RDHR0000IID: 1,
  organizationName: 'Company',
  entities: [
    {
      entityId: 101,
      entityName: 'Entity A',
      RDHR0000IIID_Encrypted: 'entity/id',
      subEntities: [
        {
          subEntityId: 201,
          subEntityName: 'Sub A',
          RDHR0000IIIID_Encrypted: 'sub/id',
          cells: [{ cellId: 301, cellName: 'Cell A', RDHR0000IVID_Encrypted: 'cell/id' }],
        },
      ],
    },
  ],
};

function renderPage() {
  const client = createQueryClient();
  const page = (organization) => (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter initialEntries={['/entities']}>
          <Routes>
            <Route
              element={<Outlet context={{ selectedOrganization: { encryptedId: organization } }} />}
            >
              <Route path="/entities" element={<EntitiesPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
  const result = render(page('org'));
  return { changeOrganization: (organization) => result.rerender(page(organization)) };
}

function mockBackend() {
  const state = { structure: structuredClone(originalStructure) };
  const get = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
    if (url.includes('GetOrganizationStructure')) {
      return Promise.resolve({ data: { organizations: [structuredClone(state.structure)] } });
    }
    if (url.includes('GetEntityByID')) return Promise.resolve({ data: entityRecord });
    if (url.includes('GetSubEntityByID')) return Promise.resolve({ data: subRecord });
    if (url.includes('GetCellByID')) return Promise.resolve({ data: cellRecord });
    throw new Error(`Unexpected request: ${url}`);
  });
  return { state, get };
}

async function treeFor(user, kind) {
  const search = await screen.findByRole('searchbox', { name: 'Search units' });
  const tree = within(search.closest('aside'));
  await tree.findByRole('button', { name: 'Entity A', exact: true });
  if (kind === 'Cell') {
    await user.click(tree.getByRole('button', { name: 'Expand Sub A' }));
  }
  return tree;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

const types = [
  {
    kind: 'Entity',
    name: 'Entity A',
    path: 'Entity/DeleteEntity/entity%2Fid',
    field: /Entity name/,
    value: 'Fetched Entity',
  },
  {
    kind: 'Sub-entity',
    name: 'Sub A',
    path: 'SubEntity/DeleteSubEntity/sub%2Fid',
    field: /Sub-entity name/,
    value: 'Fetched Sub',
  },
  {
    kind: 'Cell',
    name: 'Cell A',
    path: 'Cell/DeleteCell/cell%2Fid',
    field: /Cell name/,
    value: 'Fetched Cell',
  },
];

describe('entity structure actions', () => {
  it.each(types)('displays the $kind creation date as day-month-year', async (type) => {
    const user = userEvent.setup();
    const { get } = mockBackend();
    const getRecord = get.getMockImplementation();
    get.mockImplementation(async (...args) => {
      const response = await getRecord(...args);
      if (args[0].includes('GetEntityByID') || /Get(SubEntity|Cell)ByID/.test(args[0])) {
        return { data: { ...response.data, CreatedDate: '2026-01-02T23:59:59-08:00' } };
      }
      return response;
    });
    renderPage();
    const tree = await treeFor(user, type.kind);
    await user.click(tree.getByRole('button', { name: type.name, exact: true }));
    const date = await screen.findByText('02-01-2026');
    expect(date.previousElementSibling).toHaveTextContent('Created');
  });

  it('keeps the existing placeholder when a child creation date is missing', async () => {
    const user = userEvent.setup();
    mockBackend();
    renderPage();
    const tree = await treeFor(user, 'Sub-entity');
    await user.click(tree.getByRole('button', { name: 'Sub A', exact: true }));
    const date = await screen.findByText('Not provided');
    expect(date.previousElementSibling).toHaveTextContent('Created');
  });

  it('shows an unrecognized creation date unchanged', async () => {
    const user = userEvent.setup();
    const { get } = mockBackend();
    const getRecord = get.getMockImplementation();
    get.mockImplementation(async (...args) => {
      const response = await getRecord(...args);
      return args[0].includes('GetSubEntityByID')
        ? { data: { ...response.data, CreatedDate: 'unknown date' } }
        : response;
    });
    renderPage();
    const tree = await treeFor(user, 'Sub-entity');
    await user.click(tree.getByRole('button', { name: 'Sub A', exact: true }));
    const date = await screen.findByText('unknown date');
    expect(date.previousElementSibling).toHaveTextContent('Created');
  });

  it.each(types)(
    'loads and opens the existing editor directly from the $kind icon',
    async (type) => {
      const user = userEvent.setup();
      const { get } = mockBackend();
      renderPage();
      const tree = await treeFor(user, type.kind);
      await user.click(tree.getByRole('button', { name: `Edit ${type.name}` }));
      expect(await screen.findByLabelText(type.field)).toHaveValue(type.value);
      const getPath = {
        Entity: '/core-settings/Entity/GetEntityByID/entity%2Fid',
        'Sub-entity': '/core-settings/SubEntity/GetSubEntityByID/sub%2Fid',
        Cell: '/core-settings/Cell/GetCellByID/cell%2Fid',
      }[type.kind];
      expect(get).toHaveBeenCalledWith(
        getPath,
        expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
      );
    },
  );

  it.each(types)('confirms and deletes the $kind using its encrypted ID', async (type) => {
    const user = userEvent.setup();
    const { state, get } = mockBackend();
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(() => {
      if (type.kind === 'Entity') state.structure.entities = [];
      if (type.kind === 'Sub-entity') state.structure.entities[0].subEntities = [];
      if (type.kind === 'Cell') state.structure.entities[0].subEntities[0].cells = [];
      return Promise.resolve({ data: { Message: 'Record deleted successfully', Icon: 'success' } });
    });
    renderPage();
    const tree = await treeFor(user, type.kind);
    await user.click(tree.getByRole('button', { name: `Delete ${type.name}` }));
    const dialog = screen.getByRole('dialog', { name: `Delete ${type.name}?` });
    expect(patch).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await screen.findByText(`${type.kind} deleted`)).toBeVisible();
    expect(patch).toHaveBeenCalledExactlyOnceWith(`/core-settings/${type.path}`, undefined, {
      withCredentials: false,
    });
    await waitFor(() =>
      expect(tree.queryByRole('button', { name: type.name, exact: true })).not.toBeInTheDocument(),
    );
    expect(get.mock.calls.filter(([url]) => url.includes('GetOrganizationStructure'))).toHaveLength(
      2,
    );
  });

  it('keeps the confirmation open after an unconfirmed response', async () => {
    const user = userEvent.setup();
    mockBackend();
    vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: {} });
    renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Delete Entity A' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'deletion was not confirmed',
    );
    expect(tree.getByRole('button', { name: 'Entity A', exact: true })).toBeVisible();
  });

  it('displays the backend rejection and leaves the unit intact', async () => {
    const user = userEvent.setup();
    mockBackend();
    vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { Message: 'Cannot delete this unit', Icon: 'error' },
    });
    renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Delete Entity A' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Cannot delete this unit');
    expect(tree.getByRole('button', { name: 'Entity A', exact: true })).toBeVisible();
  });

  it('cancels deletion and reports missing encrypted IDs without a request', async () => {
    const user = userEvent.setup();
    const { state } = mockBackend();
    delete state.structure.entities[0].RDHR0000IIID_Encrypted;
    const patch = vi.spyOn(apiClient, 'patch');
    renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Delete Entity A' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(patch).not.toHaveBeenCalled();
    await user.click(tree.getByRole('button', { name: 'Delete Entity A' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('no valid encrypted ID');
    expect(patch).not.toHaveBeenCalled();
  });

  it('blocks duplicate delete requests and keeps the dialog on transport failure', async () => {
    const user = userEvent.setup();
    mockBackend();
    let rejectDelete;
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectDelete = reject;
        }),
    );
    renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Delete Entity A' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(within(dialog).getByRole('button', { name: 'Please wait...' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(patch).toHaveBeenCalledTimes(1);
    rejectDelete(new Error('Delete unavailable'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Delete unavailable');
    expect(within(dialog).getByRole('button', { name: 'Yes, delete' })).toBeEnabled();
  });

  it('reports refresh failure after a confirmed deletion without claiming deletion failed', async () => {
    const user = userEvent.setup();
    const { get } = mockBackend();
    const getImpl = get.getMockImplementation();
    let deleted = false;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    get.mockImplementation((url, options) =>
      deleted && url.includes('GetOrganizationStructure')
        ? Promise.reject(new Error('Refresh unavailable'))
        : getImpl(url, options),
    );
    vi.spyOn(apiClient, 'patch').mockImplementation(() => {
      deleted = true;
      return Promise.resolve({ data: { Message: 'Record deleted successfully', Icon: 'success' } });
    });
    renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Delete Entity A' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, delete' }),
    );
    expect(await screen.findByText('Entity deleted')).toBeVisible();
    expect(
      await screen.findByText(/deleted, but the structure could not be refreshed/),
    ).toBeVisible();
    expect(screen.queryByText('Entity not deleted')).not.toBeInTheDocument();
  });

  it('preserves an unsaved draft before opening deletion confirmation', async () => {
    const user = userEvent.setup();
    mockBackend();
    const patch = vi.spyOn(apiClient, 'patch');
    renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Edit Entity A' }));
    const name = await screen.findByLabelText(/Entity name/);
    await user.clear(name);
    await user.type(name, 'Unsaved name');
    await user.click(tree.getByRole('button', { name: 'Delete Sub A' }));
    expect(screen.getByText(/Save or discard your changes/)).toBeVisible();
    expect(name).toHaveValue('Unsaved name');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(screen.getByRole('dialog', { name: 'Delete Sub A?' })).toBeVisible();
  });

  it('keeps the existing asset safeguard when editing from the tree', async () => {
    const user = userEvent.setup();
    const { get } = mockBackend();
    const getImpl = get.getMockImplementation();
    get.mockImplementation((url, options) =>
      url.includes('GetEntityByID')
        ? Promise.resolve({ data: { ...entityRecord, Logo: 'existing-logo' } })
        : getImpl(url, options),
    );
    renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Edit Entity A' }));
    expect(
      await screen.findAllByText(/requires a verified asset-retention contract/),
    ).not.toHaveLength(0);
    expect(screen.queryByRole('heading', { name: 'Edit entity' })).not.toBeInTheDocument();
  });

  it('does not open a stale edit after selecting a different unit', async () => {
    const user = userEvent.setup();
    const { get } = mockBackend();
    const getImpl = get.getMockImplementation();
    let resolveEntity;
    get.mockImplementation((url, options) =>
      url.includes('GetEntityByID')
        ? new Promise((resolve) => {
            resolveEntity = resolve;
          })
        : getImpl(url, options),
    );
    renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Edit Entity A' }));
    await user.click(tree.getByRole('button', { name: 'Sub A', exact: true }));
    resolveEntity({ data: entityRecord });
    await screen.findByText('Fetched Sub');
    expect(screen.queryByRole('heading', { name: 'Edit entity' })).not.toBeInTheDocument();
  });

  it('does not open an edit from a previous organization', async () => {
    const user = userEvent.setup();
    const { get } = mockBackend();
    const getImpl = get.getMockImplementation();
    let resolveEntity;
    get.mockImplementation((url, options) =>
      url.includes('GetEntityByID')
        ? new Promise((resolve) => {
            resolveEntity = resolve;
          })
        : getImpl(url, options),
    );
    const { changeOrganization } = renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Edit Entity A' }));
    changeOrganization('other-org');
    await waitFor(() =>
      expect(get.mock.calls.some(([url]) => url.includes('other-org'))).toBe(true),
    );
    await act(async () => resolveEntity({ data: entityRecord }));
    expect(screen.queryByRole('heading', { name: 'Edit entity' })).not.toBeInTheDocument();
  });

  it('does not refresh the new organization after an earlier delete completes', async () => {
    const user = userEvent.setup();
    const { get } = mockBackend();
    let resolveDelete;
    vi.spyOn(apiClient, 'patch').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDelete = resolve;
        }),
    );
    const { changeOrganization } = renderPage();
    const tree = await treeFor(user, 'Entity');
    await user.click(tree.getByRole('button', { name: 'Delete Entity A' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, delete' }),
    );
    changeOrganization('other-org');
    await waitFor(() =>
      expect(get.mock.calls.some(([url]) => url.includes('other-org'))).toBe(true),
    );
    await act(async () =>
      resolveDelete({ data: { Message: 'Record deleted successfully', Icon: 'success' } }),
    );
    expect(get.mock.calls.filter(([url]) => url.includes('GetOrganizationStructure'))).toHaveLength(
      2,
    );
    expect(tree.getByRole('button', { name: 'Entity A', exact: true })).toBeVisible();
  });
});
