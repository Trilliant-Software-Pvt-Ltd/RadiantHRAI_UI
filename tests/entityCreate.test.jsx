import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CoreSettingsLayout from '@/admin/feature/core-settings/components/CoreSettingsLayout';
import EntitiesPage from '@/admin/feature/core-settings/pages/EntitiesPage';
import { createQueryClient } from '@/core/api/queryClient';
import { apiClient } from '@/core/api/apiClient';
import { getOrganizationStructure } from '@/admin/services/core-settings/coresettingApi';
import { useOrganizationStructure } from '@/admin/feature/core-settings/hooks/useOrganizationStructure';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { normalizeApiError } from '@/core/errors/apiError';
import { useAuthStore } from '@/core/auth/authStore';
import { clearSessionProfile, storeSessionProfile } from '@/core/auth/sessionProfile';

vi.mock('@/admin/feature/common/hooks/useDropdown', async (importOriginal) => ({
  ...(await importOriginal()),
  useDropdown: () => ({ data: [], isLoading: false, isError: false }),
}));

vi.mock('@/admin/feature/core-settings/hooks/useNavigationMenu', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigationMenu: (await import('./navigationMenuMock')).useStaticNavigationMenu,
}));

const sessionUser = { employeeId: 77, name: 'Current User', sourceId: 'WEB' };

beforeEach(() => {
  useAuthStore.setState({ user: sessionUser });
  storeSessionProfile(sessionUser);
});

const organizations = [
  { RDHR0000IID_Encrypted: 'first-encrypted', RDHR0000IName: 'First Company' },
  { RDHR0000IID_Encrypted: 'second-encrypted', RDHR0000IName: 'Second Company' },
];
const structure = [
  {
    RDHR0000IID: 1,
    RDHR0000IID_Encrypted: 'first-structure-encrypted',
    organizationName: 'First Company',
    AddressLine1: 'First Road',
    PostalCode: '400001',
    City: 'Mumbai',
    State: 'Maharashtra',
    entities: [],
  },
  {
    RDHR0000IID: 2,
    RDHR0000IID_Encrypted: 'second-structure-encrypted',
    organizationName: 'Second Company',
    AddressLine1: 'Second Road',
    PostalCode: '560001',
    City: 'Bengaluru',
    State: 'Karnataka',
    entities: [],
  },
];

function renderPage() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <MemoryRouter initialEntries={['/core-settings/entities']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/entities" element={<EntitiesPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

function mockGet(nextStructure = structure, initialStructure = structure) {
  const structureCalls = new Map();
  return vi.spyOn(apiClient, 'get').mockImplementation((url) => {
    if (url.includes('GetOrganisationList')) return Promise.resolve({ data: organizations });
    if (url.includes('GetOrganizationStructure')) {
      const calls = (structureCalls.get(url) ?? 0) + 1;
      structureCalls.set(url, calls);
      const selectedId = url.endsWith('/first-encrypted') ? 1 : 2;
      return Promise.resolve({
        data: {
          organizations: (calls === 1 ? initialStructure : nextStructure).filter(
            (company) => company.RDHR0000IID === selectedId,
          ),
        },
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
}

async function openForm(user, enterAddress = true) {
  await user.click(
    await screen.findByRole('button', { name: 'Current organization: First Company' }),
  );
  await user.click(
    within(screen.getByRole('menu', { name: 'Organizations' })).getByText('Second Company'),
  );
  await waitFor(() =>
    expect(screen.queryByText('Loading organization structure...')).not.toBeInTheDocument(),
  );
  await user.click(await screen.findByRole('button', { name: '＋ Add entity' }));
  expect(screen.getByLabelText('Organization')).toHaveValue('Second Company');
  await user.type(screen.getByLabelText(/Entity name/), 'Baner');
  await user.type(screen.getByLabelText(/Entity code/), 'NWL-BNR');
  await user.type(screen.getByLabelText(/Phone number/), '+91 98220 41567');
  await user.type(screen.getByLabelText(/Email/), 'baner@northwindlogistics.in');
  if (enterAddress) {
    await user.type(screen.getByLabelText(/Address line 1/), 'Baner Road');
    await user.type(screen.getByLabelText(/PIN code/), '411045');
    await user.type(screen.getByLabelText(/City/), 'Pune');
    await user.selectOptions(screen.getByLabelText(/State/), 'MH');
  } else {
    await user.click(screen.getByLabelText('Same address as organization'));
  }
}

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null });
  clearSessionProfile();
  vi.restoreAllMocks();
});

describe('entity record view and edit', () => {
  const storageKey = () =>
    `radiant:entity-edit:${JSON.stringify(tenantQueryKey('entity-record', [1, 101]))}`;
  const record = {
    RDHR0000IIID_Encrypted: 'returned/entity+id=',
    IsDeactivated: true,
    CreatedByUser: 'test-user',
    SourceID: '1',
    IsActive: false,
    RDHR0000IID: 1,
    RDHR0000IIName: 'Fetched Entity',
    RDHR0000IIAddress: 'Example Road, Example City',
    PhoneNo: '1234567890',
    Email: 'entity@example.test',
    LogoSameAsOrganization: false,
    RDHR0000IIShortName: 'FETCHED',
    RDHR0000IIID: 101,
    CreatedDate: '2026-01-02T03:04:05',
    RDHR0000IName: 'First Company',
    Logo: null,
    Stamp: null,
  };
  const hierarchy = [
    {
      ...structure[0],
      entities: [
        {
          entityId: 101,
          entityName: 'Tree Entity',
          RDHR0000IIID_Encrypted: 'tree/entity+id=',
          subEntities: [
            {
              subEntityId: 101,
              subEntityName: 'Shared Sub-entity',
              cells: [{ cellId: 101, cellName: 'Shared Cell' }],
            },
          ],
        },
        {
          entityId: 102,
          entityName: 'Other Tree Entity',
          RDHR0000IIID_Encrypted: 'other-entity',
          subEntities: [],
        },
      ],
    },
    {
      ...structure[1],
      entities: [
        {
          entityId: 101,
          entityName: 'Second Tree Entity',
          RDHR0000IIID_Encrypted: 'second-entity',
          subEntities: [],
        },
      ],
    },
  ];

  function mockDetails(companies = hierarchy) {
    const get = mockGet(companies, companies);
    const baseGet = get.getMockImplementation();
    const details = vi.fn().mockResolvedValue({ data: record });
    get.mockImplementation((url, options) =>
      url.includes('GetEntityByID') ? details(url, options) : baseGet(url, options),
    );
    return { get, details };
  }

  async function selectEntity(user, name = 'Tree Entity') {
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    await user.click(await tree.findByRole('button', { name }));
    return tree;
  }

  it('fetches by encoded encrypted ID and edits the localStorage copy without another GET', async () => {
    const user = userEvent.setup();
    const { details } = mockDetails();
    renderPage();
    await selectEntity(user);
    expect(await screen.findByText('entity@example.test')).toBeVisible();
    expect(details).toHaveBeenCalledExactlyOnceWith(
      '/core-settings/Entity/GetEntityByID/tree%2Fentity%2Bid%3D',
      { withCredentials: false, signal: expect.objectContaining({ aborted: false }) },
    );
    expect(screen.getByRole('heading', { name: 'Fetched Entity' })).toBeVisible();
    expect(screen.getByText(record.RDHR0000IIAddress, { selector: 'dd' })).toBeVisible();
    expect(JSON.parse(window.localStorage.getItem(storageKey()))).toEqual(
      expect.objectContaining({ recordId: 101, organizationId: 1, name: 'Fetched Entity' }),
    );
    const readStorage = vi.spyOn(Storage.prototype, 'getItem');
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    expect(readStorage).toHaveBeenCalledWith(storageKey());
    expect(screen.getByLabelText(/Entity name/)).toHaveValue('Fetched Entity');
    expect(screen.getByLabelText(/Entity code/)).toHaveValue('FETCHED');
    expect(screen.getByLabelText(/^Address/)).toHaveValue(record.RDHR0000IIAddress);
    expect(screen.getByLabelText(/Phone number/)).toHaveValue(record.PhoneNo);
    expect(screen.getByLabelText(/Email/)).toHaveValue(record.Email);
    expect(screen.queryByLabelText(/PIN code/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Same address as organization')).not.toBeChecked();
    expect(screen.getByLabelText('Logo')).toBeDisabled();
    expect(screen.getByLabelText('Website')).toBeDisabled();
    expect(details).toHaveBeenCalledTimes(1);
  });

  it.each([
    [null, null],
    [null, '1'],
    ['test-user', null],
  ])(
    'keeps nullable detail metadata but uses the current session on updates (%s, %s)',
    async (createdByUser, sourceId) => {
      const user = userEvent.setup();
      const { details } = mockDetails();
      details.mockResolvedValue({
        data: { ...record, CreatedByUser: createdByUser, SourceID: sourceId },
      });
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Entity updated successfully', Icon: 'success' },
      });
      renderPage();
      await selectEntity(user);
      expect(await screen.findByText('entity@example.test')).toBeVisible();
      expect(JSON.parse(window.localStorage.getItem(storageKey()))).toEqual(
        expect.objectContaining({ createdByUser, sourceId }),
      );
      await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
      expect(screen.getByLabelText(/Entity name/)).toHaveValue('Fetched Entity');
      expect(details).toHaveBeenCalledTimes(1);
      await user.click(screen.getByRole('button', { name: 'Save entity', exact: true }));
      await screen.findByText('Entity updated successfully');
      const body = post.mock.calls[0][1];
      expect(body.get('CreatedByUser')).toBe(sessionUser.name);
      expect(body.get('SourceID')).toBe(sessionUser.sourceId);
    },
  );

  it.each(['malformed JSON', 'a different record'])(
    'rejects localStorage containing %s without another GET',
    async (invalidCopy) => {
      const user = userEvent.setup();
      const { details } = mockDetails();
      renderPage();
      await selectEntity(user);
      await screen.findByText('entity@example.test');
      const stored = JSON.parse(window.localStorage.getItem(storageKey()));
      window.localStorage.setItem(
        storageKey(),
        invalidCopy === 'malformed JSON' ? '{broken' : JSON.stringify({ ...stored, recordId: 102 }),
      );
      await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
      expect(
        await screen.findByText(
          /Could not read entity details|Stored entity details no longer match/,
        ),
      ).toBeVisible();
      expect(screen.queryByRole('heading', { name: 'Edit entity' })).not.toBeInTheDocument();
      expect(details).toHaveBeenCalledTimes(1);
    },
  );

  it('removes the selected stored copy on selection changes and screen unmount', async () => {
    const user = userEvent.setup();
    mockDetails();
    renderPage();
    const tree = await selectEntity(user);
    await screen.findByText('entity@example.test');
    expect(window.localStorage.getItem(storageKey())).not.toBeNull();
    await user.click(tree.getByRole('button', { name: 'Shared Sub-entity' }));
    expect(window.localStorage.getItem(storageKey())).toBeNull();
    await user.click(tree.getByRole('button', { name: 'Tree Entity' }));
    await screen.findByText('entity@example.test');
    expect(window.localStorage.getItem(storageKey())).not.toBeNull();
    cleanup();
    expect(window.localStorage.getItem(storageKey())).toBeNull();
  });

  it('reports blocked browser storage while still showing fetched entity details', async () => {
    const user = userEvent.setup();
    mockDetails();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'QuotaExceededError');
    });
    renderPage();
    await selectEntity(user);
    expect(
      await screen.findByText('Entity details could not be stored for editing.'),
    ).toBeVisible();
    expect(screen.getByText('entity@example.test')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    expect(await screen.findByText(/Stored entity details no longer match/)).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Edit entity' })).not.toBeInTheDocument();
  });

  it('updates through CreateEntity with returned identity and preserved status and metadata', async () => {
    const user = userEvent.setup();
    const { details } = mockDetails();
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Entity updated successfully', Icon: 'success' },
    });

    renderPage();
    const tree = await selectEntity(user);
    await screen.findByText('entity@example.test');
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    await user.clear(screen.getByLabelText(/Entity name/));
    await user.type(screen.getByLabelText(/Entity name/), 'Updated Entity');
    await user.clear(screen.getByLabelText(/^Address/));
    await user.type(screen.getByLabelText(/^Address/), 'Updated complete address');
    details.mockResolvedValue({
      data: {
        ...record,
        RDHR0000IIName: 'Updated Entity',
        RDHR0000IIAddress: 'Updated complete address',
      },
    });
    await user.click(screen.getByRole('button', { name: 'Save entity', exact: true }));
    expect(await screen.findByText('Entity updated successfully')).toBeVisible();
    expect(post).toHaveBeenCalledExactlyOnceWith(
      '/core-settings/Entity/CreateEntity',
      expect.any(FormData),
      { withCredentials: false },
    );
    const body = Object.fromEntries(post.mock.calls[0][1].entries());
    expect(body).toEqual({
      RDHR0000IIID_Encrypted: record.RDHR0000IIID_Encrypted,
      RDHR0000IIID: '101',
      IsDeactivated: 'true',
      CreatedByUser: sessionUser.name,
      SourceID: sessionUser.sourceId,
      CreatedDate: record.CreatedDate,
      RDHR0000IID: '1',
      RDHR0000IName: 'First Company',
      RDHR0000IIName: 'Updated Entity',
      RDHR0000IIShortName: 'FETCHED',
      RDHR0000IIAddress: 'Updated complete address',
      PhoneNo: record.PhoneNo,
      Email: record.Email,
      IsActive: 'false',
      LogoSameAsOrganization: 'false',
    });
    await waitFor(() => expect(details).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('heading', { name: 'Updated Entity' })).toBeVisible();
    expect(tree.getByRole('button', { name: 'Tree Entity' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('keeps address inheritance freely toggleable while editing a combined API address', async () => {
    const user = userEvent.setup();
    mockDetails();
    renderPage();
    await selectEntity(user);
    await screen.findByText('entity@example.test');
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    const checkbox = screen.getByLabelText('Same address as organization');
    await user.click(checkbox);
    expect(screen.getByLabelText(/^Address/)).toHaveValue(
      'First Road, 400001, Mumbai, Maharashtra',
    );
    expect(screen.getByLabelText(/^Address/)).toHaveAttribute('readonly');
    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();
    expect(screen.getByLabelText(/^Address/)).toHaveValue('');
    expect(screen.getByLabelText(/^Address/)).not.toHaveAttribute('readonly');
    await user.type(screen.getByLabelText(/^Address/), 'New manual address');
    expect(screen.getByLabelText(/^Address/)).toHaveValue('New manual address');
  });

  it.each([
    ['another organization', { ...record, RDHR0000IID: 2 }],
    ['another entity', { ...record, RDHR0000IIID: 102 }],
    ['a malformed record', { ...record, IsActive: 'true' }],
    ['an unverified wrapper', { data: record }],
  ])('rejects details for %s and prevents editing', async (_description, response) => {
    const user = userEvent.setup();
    const { details } = mockDetails();
    details.mockResolvedValue({ data: response });
    renderPage();
    await selectEntity(user);
    expect(await screen.findByText(/Invalid entity details response/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled();
    expect(screen.queryByText('entity@example.test')).not.toBeInTheDocument();
  });

  it('shows loading and request errors, then retries explicitly before allowing Edit', async () => {
    const user = userEvent.setup();
    const { details } = mockDetails();
    let reject;
    details.mockImplementationOnce(
      () =>
        new Promise((_resolve, rejectRequest) => {
          reject = rejectRequest;
        }),
    );
    renderPage();
    await selectEntity(user);
    expect(screen.getByText('Loading entity details...')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled();
    await act(async () => reject(new Error('Entity details unavailable')));
    expect(await screen.findByText('Entity details unavailable')).toBeVisible();
    expect(details).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Retry entity details' }));
    expect(await screen.findByText('entity@example.test')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit', exact: true })).toBeEnabled();
    expect(details).toHaveBeenCalledTimes(2);
  });

  it('does not request a numeric ID when the structure encrypted ID is missing', async () => {
    const user = userEvent.setup();
    const companies = [
      {
        ...hierarchy[0],
        entities: [{ ...hierarchy[0].entities[0], RDHR0000IIID_Encrypted: undefined }],
      },
    ];
    const { details } = mockDetails(companies);
    renderPage();
    await selectEntity(user);
    expect(await screen.findByText(/missing a valid ID or encrypted ID/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled();
    expect(details).not.toHaveBeenCalled();
  });

  it('ignores a late record response after a different entity is selected', async () => {
    const user = userEvent.setup();
    const { details } = mockDetails();
    let resolve;
    details
      .mockImplementationOnce(
        () =>
          new Promise((resolveRequest) => {
            resolve = resolveRequest;
          }),
      )
      .mockResolvedValue({
        data: {
          ...record,
          RDHR0000IIID: 102,
          RDHR0000IIName: 'Other fetched entity',
          Email: 'other@example.test',
        },
      });
    renderPage();
    const tree = await selectEntity(user);
    await user.click(tree.getByRole('button', { name: 'Other Tree Entity' }));
    expect(await screen.findByText('other@example.test')).toBeVisible();
    await act(async () => resolve({ data: record }));
    expect(screen.queryByText('entity@example.test')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    expect(screen.getByLabelText(/Entity name/)).toHaveValue('Other fetched entity');
    expect(details).toHaveBeenCalledTimes(2);
  });

  it('isolates cached records across organizations even when numeric entity IDs overlap', async () => {
    const user = userEvent.setup();
    const { details } = mockDetails();
    let resolve;
    details
      .mockImplementationOnce(
        () =>
          new Promise((resolveRequest) => {
            resolve = resolveRequest;
          }),
      )
      .mockResolvedValue({
        data: {
          ...record,
          RDHR0000IID: 2,
          RDHR0000IName: 'Second Company',
          RDHR0000IIName: 'Second fetched entity',
          Email: 'second@example.test',
        },
      });
    renderPage();
    await selectEntity(user);
    await user.click(screen.getByRole('button', { name: 'Current organization: First Company' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Organizations' })).getByText('Second Company'),
    );
    await selectEntity(user, 'Second Tree Entity');
    expect(await screen.findByText('second@example.test')).toBeVisible();
    expect(details.mock.calls[0][1].signal.aborted).toBe(true);
    await act(async () => resolve({ data: record }));
    expect(screen.queryByText('entity@example.test')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    expect(screen.getByLabelText('Organization')).toHaveValue('Second Company');
    expect(screen.getByLabelText(/Entity name/)).toHaveValue('Second fetched entity');
  });

  it('keeps entity, sub-entity and cell selections distinct when their numeric IDs overlap', async () => {
    const user = userEvent.setup();
    const { details } = mockDetails();
    renderPage();
    const tree = await selectEntity(user);
    await screen.findByText('entity@example.test');
    await user.click(tree.getByRole('button', { name: 'Shared Sub-entity' }));
    expect(screen.getByRole('heading', { name: 'Shared Sub-entity' })).toBeVisible();
    expect(tree.getByRole('button', { name: 'Tree Entity' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(tree.getByRole('button', { name: 'Shared Sub-entity' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(tree.getByRole('button', { name: 'Expand Shared Sub-entity' }));
    await user.click(tree.getByRole('button', { name: 'Shared Cell' }));
    expect(screen.getByRole('heading', { name: 'Shared Cell' })).toBeVisible();
    expect(tree.getByRole('button', { name: 'Shared Cell' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(details).toHaveBeenCalledTimes(1);
  });

  it('keeps non-null assets read-only until their update-retention contract is verified', async () => {
    const user = userEvent.setup();
    const { details } = mockDetails();
    details.mockResolvedValue({ data: { ...record, Logo: 'unverified-asset' } });
    renderPage();
    await selectEntity(user);
    expect(
      await screen.findByText(/Editing entities with an existing logo or stamp/),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled();
    expect(screen.getByText('entity@example.test')).toBeVisible();
  });
});

describe('entity creation', () => {
  it('starts each new entity with blank fields under the selected company', async () => {
    const user = userEvent.setup();
    mockGet();
    renderPage();
    await openForm(user);
    await user.click(screen.getByLabelText('Use organization logo and website'));
    await user.upload(
      screen.getByLabelText('Logo'),
      new File(['image'], 'previous.png', { type: 'image/png' }),
    );
    await user.click(screen.getByRole('button', { name: '＋ Add entity' }));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(screen.getByLabelText('Organization')).toHaveValue('Second Company');
    for (const label of [
      /Entity name/,
      /Entity code/,
      /Address line 1/,
      /PIN code/,
      /City/,
      /State/,
      /Phone number/,
      /Email/,
    ]) {
      expect(screen.getByLabelText(label)).toHaveValue('');
    }
    expect(screen.getByLabelText('Same address as organization')).not.toBeChecked();
    await user.click(screen.getByLabelText('Use organization logo and website'));
    expect(screen.getByLabelText('Logo')).toHaveValue('');
    expect(screen.getByLabelText('Website')).toHaveValue('');
  });

  it.each([
    ['no company is returned', []],
    ['the company has no numeric ID', [{ ...structure[0], RDHR0000IID: undefined }]],
    ['the company has an invalid numeric ID', [{ ...structure[0], RDHR0000IID: 'invalid' }]],
  ])('does not open a new entity when %s', async (_description, companies) => {
    const user = userEvent.setup();
    mockGet(companies, companies);
    const post = vi.spyOn(apiClient, 'post');
    renderPage();
    await screen.findByRole('button', { name: 'Current organization: First Company' });
    await waitFor(() =>
      expect(screen.queryByText('Loading organization structure...')).not.toBeInTheDocument(),
    );
    await user.click(screen.getByRole('button', { name: '＋ Add entity' }));
    expect(
      screen.getByText(
        'Select a company with a valid organization ID in Search units before adding an entity.',
      ),
    ).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Add entity' })).not.toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('clears manual address fields whenever organization address inheritance is unchecked', async () => {
    const user = userEvent.setup();
    mockGet();
    renderPage();
    await openForm(user);
    const checkbox = screen.getByLabelText('Same address as organization');
    await user.click(checkbox);
    expect(screen.getByLabelText(/Address line 1/)).toHaveValue('Second Road');
    expect(screen.getByLabelText(/PIN code/)).toHaveValue('560001');
    expect(screen.getByLabelText(/City/)).toHaveValue('Bengaluru');
    expect(screen.getByLabelText(/State/)).toHaveValue('Karnataka');
    await user.click(checkbox);
    for (const label of [/Address line 1/, /PIN code/, /City/, /State/]) {
      expect(screen.getByLabelText(label)).toHaveValue('');
      expect(screen.getByLabelText(label)).toBeEnabled();
    }
  });

  it('binds an ID-less organization dropdown without selecting every entry', async () => {
    const user = userEvent.setup();
    const get = mockGet();
    get.mockImplementation((url) => {
      if (url.includes('GetOrganisationList')) {
        return Promise.resolve({
          data: [
            {
              RDHR0000IName: 'First Company',
              ShortName: 'FIRST',
              RDHR0000ILogo: null,
              EntityCount: 0,
            },
            {
              RDHR0000IName: 'Second Company',
              ShortName: 'SECOND',
              RDHR0000ILogo: null,
              EntityCount: 0,
            },
          ],
        });
      }
      if (url.includes('GetOrganizationStructure')) {
        return Promise.resolve({ data: { organizations: structure } });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const post = vi.spyOn(apiClient, 'post');
    renderPage();
    await user.click(
      await screen.findByRole('button', { name: 'Current organization: First Company' }),
    );
    expect(get).toHaveBeenCalledWith('/core-settings/Organization/GetOrganisationList', {
      withCredentials: false,
    });
    let menu = screen.getByRole('menu', { name: 'Organizations' });
    expect(within(menu).getAllByText('Current organization')).toHaveLength(1);
    await user.click(within(menu).getByText('Second Company'));
    expect(
      screen.getByRole('button', { name: 'Current organization: Second Company' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Current organization: Second Company' }));
    menu = screen.getByRole('menu', { name: 'Organizations' });
    expect(within(menu).getAllByText('Current organization')).toHaveLength(1);
    expect(within(menu).getByText('Current organization').closest('button')).toHaveTextContent(
      'Second Company',
    );
    await user.click(screen.getByRole('button', { name: 'Current organization: Second Company' }));
    await user.click(screen.getByRole('button', { name: '＋ Add entity' }));
    expect(
      screen.getByText(
        'Select a company with a valid organization ID in Search units before adding an entity.',
      ),
    ).toBeVisible();
    expect(post).not.toHaveBeenCalled();
    expect(get.mock.calls.filter(([url]) => url.includes('GetOrganizationStructure'))).toHaveLength(
      0,
    );
  });

  it('shows an error when the dropdown response is not an array', async () => {
    const user = userEvent.setup();
    const get = mockGet();
    get.mockImplementation((url) =>
      Promise.resolve({
        data: url.includes('GetOrganisationList') ? {} : { organizations: structure },
      }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderPage();
    await user.click(
      await screen.findByRole('button', { name: 'Current organization: Select Organization' }),
    );
    expect(await screen.findByText('Invalid organization dropdown response.')).toBeVisible();
    expect(screen.queryByText('No organizations found.')).not.toBeInTheDocument();
  });

  it('blocks inherited addresses that are incomplete, while allowing manual entry', async () => {
    const user = userEvent.setup();
    mockGet(structure, [structure[0], { ...structure[1], PostalCode: '' }]);
    const post = vi.spyOn(apiClient, 'post');
    renderPage();
    await openForm(user, false);
    const checkbox = screen.getByLabelText('Same address as organization');
    expect(checkbox).toBeEnabled();
    expect(checkbox).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Save entity' }));
    expect(
      await screen.findByText(
        'Organization address is incomplete. Uncheck this box and enter an address.',
      ),
    ).toBeVisible();
    expect(post).not.toHaveBeenCalled();
    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();
    expect(screen.getByLabelText(/Address line 1/)).toBeVisible();
    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(screen.getByLabelText(/Address line 1/)).toHaveValue('Second Road');
    expect(screen.getByLabelText(/Address line 1/)).toBeDisabled();
  });

  it('updates inherited address and organization when the navbar selection changes', async () => {
    const user = userEvent.setup();
    mockGet();
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { title: 'Record Saved Successfully', logo: 'success' },
    });
    renderPage();
    await openForm(user, false);
    expect(screen.getByLabelText(/Address line 1/)).toHaveValue('Second Road');
    expect(screen.getByLabelText(/PIN code/)).toHaveValue('560001');
    expect(screen.getByLabelText(/City/)).toHaveValue('Bengaluru');
    expect(screen.getByLabelText(/State/)).toHaveValue('Karnataka');

    await user.click(screen.getByRole('button', { name: 'Current organization: Second Company' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Organizations' })).getByText('First Company'),
    );
    expect(screen.getByLabelText('Organization')).toHaveValue('First Company');
    expect(screen.getByLabelText(/Address line 1/)).toHaveValue('First Road');
    expect(screen.getByLabelText(/PIN code/)).toHaveValue('400001');
    expect(screen.getByLabelText(/City/)).toHaveValue('Mumbai');
    expect(screen.getByLabelText(/State/)).toHaveValue('Maharashtra');
    await user.click(screen.getByRole('button', { name: 'Save entity' }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    const body = post.mock.calls[0][1];
    expect(body.get('RDHR0000IID')).toBe('1');
    expect(body.has('RDHR0000IID_Encrypted')).toBe(false);
    expect(body.get('RDHR0000IName')).toBe('First Company');
    expect(body.get('RDHR0000IIAddress')).toBe('First Road, 400001, Mumbai, Maharashtra');
  });

  it('submits the selected organization and selects the new entity after refresh', async () => {
    const user = userEvent.setup();
    const get = mockGet(
      [
        structure[0],
        { ...structure[1], entities: [{ entityId: 12, entityName: 'Baner', subEntities: [] }] },
      ],
      structure.map((company) => ({ ...company, RDHR0000IID_Encrypted: undefined })),
    );
    let resolveSave;
    const post = vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );
    renderPage();
    await openForm(user);
    await user.click(screen.getByRole('button', { name: 'Save and add sub-entity' }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    const [url, body] = post.mock.calls[0];
    expect(url).toBe('/core-settings/Entity/CreateEntity');
    expect(Object.fromEntries(body)).toEqual({
      CreatedByUser: sessionUser.name,
      SourceID: sessionUser.sourceId,
      RDHR0000IID: '2',
      RDHR0000IName: 'Second Company',
      RDHR0000IIName: 'Baner',
      RDHR0000IIShortName: 'NWL-BNR',
      RDHR0000IIAddress: 'Baner Road, 411045, Pune, Maharashtra',
      PhoneNo: '+91 98220 41567',
      Email: 'baner@northwindlogistics.in',
      IsActive: 'false',
      LogoSameAsOrganization: 'true',
    });
    expect(screen.getByRole('button', { name: 'Save entity' })).toBeDisabled();
    resolveSave({ data: { Message: 'Entity created successfully', Icon: 'success' } });
    expect(await screen.findByText('Entity created successfully')).toBeVisible();
    expect(
      screen.queryByText(
        'Entity creation was not confirmed. Check the entity list before retrying.',
      ),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByText('Entity saved. You can now add a sub-entity to the selected entity.'),
    ).toBeVisible();
    expect(get.mock.calls.filter(([url]) => url.includes('GetOrganizationStructure'))).toHaveLength(
      3,
    );
    expect(screen.getByRole('button', { name: 'Baner' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Baner' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('selects the new ID rather than an existing name match or the last response item', async () => {
    const user = userEvent.setup();
    const existing = [{ entityId: 100, entityName: 'Baner', subEntities: [] }];
    mockGet(
      [
        structure[0],
        {
          ...structure[1],
          entities: [
            { entityId: 5, entityName: 'Baner', subEntities: [] },
            ...existing,
            { entityId: 999, entityName: 'Another new entity', subEntities: [] },
          ],
        },
      ],
      [structure[0], { ...structure[1], entities: existing }],
    );
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Entity created successfully', Icon: 'success' },
    });
    renderPage();
    await openForm(user);
    await user.type(screen.getByRole('searchbox', { name: 'Search units' }), 'not matching');
    await user.click(screen.getByRole('button', { name: 'Save entity' }));
    await waitFor(() => {
      const buttons = screen.getAllByRole('button', { name: 'Baner' });
      expect(buttons).toHaveLength(2);
      expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
      expect(buttons[1]).toHaveAttribute('aria-pressed', 'false');
    });
    expect(screen.getByRole('searchbox', { name: 'Search units' })).toHaveValue('');
    expect(screen.getByRole('navigation', { name: 'Entity path' })).toHaveTextContent(
      'Second Company',
    );
    expect(screen.getByRole('navigation', { name: 'Entity path' })).toHaveTextContent('Baner');
  });

  it.each([
    ['missing', []],
    [
      'ambiguous',
      [
        { entityId: 5, entityName: 'Baner', subEntities: [] },
        { entityId: 6, entityName: 'Baner', subEntities: [] },
      ],
    ],
  ])('does not guess the new entity when its refreshed match is %s', async (_label, entities) => {
    const user = userEvent.setup();
    mockGet([structure[0], { ...structure[1], entities }]);
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Entity created successfully', Icon: 'success' },
    });
    renderPage();
    await openForm(user);
    await user.click(screen.getByRole('button', { name: 'Save entity' }));
    expect(
      await screen.findByText(
        'Entity saved, but it could not be uniquely identified in the refreshed list. Select it in Search units.',
      ),
    ).toBeVisible();
    for (const button of screen.queryAllByRole('button', { name: 'Baner' })) {
      expect(button).toHaveAttribute('aria-pressed', 'false');
    }
    expect(screen.queryByRole('heading', { name: 'Add entity' })).not.toBeInTheDocument();
  });

  it('does not select the saved entity in another organization if the navbar changes while saving', async () => {
    const user = userEvent.setup();
    const currentStructure = [
      {
        ...structure[0],
        entities: [{ entityId: 12, entityName: 'First entity', subEntities: [] }],
      },
      structure[1],
    ];
    mockGet(currentStructure, currentStructure);
    let resolveSave;
    vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );
    renderPage();
    await openForm(user);
    await user.click(screen.getByRole('button', { name: 'Save entity' }));
    await user.click(screen.getByRole('button', { name: 'Current organization: Second Company' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Organizations' })).getByText('First Company'),
    );
    expect(await screen.findByRole('button', { name: 'First entity' })).toBeVisible();
    await act(async () => {
      resolveSave({ data: { Message: 'Entity created successfully', Icon: 'success' } });
    });
    expect(screen.getByRole('button', { name: 'First entity' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('navigation', { name: 'Entity path' })).toHaveTextContent(
      'First Company',
    );
    expect(screen.queryByRole('heading', { name: 'Add entity' })).not.toBeInTheDocument();
  });

  it('uploads an optional entity logo and keeps the form open on a rejected save', async () => {
    const user = userEvent.setup();
    const get = mockGet();
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Failed to Save Record', Icon: 'error' },
    });
    renderPage();
    await openForm(user);
    await user.click(screen.getByLabelText('Use organization logo and website'));
    const logo = new File(['image'], 'logo.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('Logo'), logo);
    await user.click(screen.getByRole('button', { name: 'Save entity' }));
    expect(await screen.findByText('Failed to Save Record')).toBeVisible();
    const body = post.mock.calls[0][1];
    expect(body.get('Logo')).toEqual(logo);
    expect(body.get('LogoSameAsOrganization')).toBe('false');
    expect(screen.getByRole('heading', { name: 'Add entity' })).toBeVisible();
    expect(get.mock.calls.filter(([url]) => url.includes('GetOrganizationStructure'))).toHaveLength(
      2,
    );
  });

  it('keeps a manually entered address when the navbar selection changes', async () => {
    const user = userEvent.setup();
    mockGet();
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { title: 'Record Saved Successfully', logo: 'success' },
    });
    renderPage();
    await openForm(user);
    await user.click(screen.getByRole('button', { name: 'Current organization: Second Company' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Organizations' })).getByText('First Company'),
    );
    expect(screen.getByLabelText('Organization')).toHaveValue('First Company');
    expect(screen.getByLabelText(/Address line 1/)).toHaveValue('Baner Road');
    await user.click(screen.getByRole('button', { name: 'Save entity' }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    const body = post.mock.calls[0][1];
    expect(body.get('RDHR0000IID')).toBe('1');
    expect(body.has('RDHR0000IID_Encrypted')).toBe(false);
    expect(body.get('RDHR0000IIAddress')).toBe('Baner Road, 411045, Pune, Maharashtra');
  });

  it.each([{}, { Message: 'Entity created successfully' }])(
    'keeps the form open when the save response does not confirm success: %j',
    async (data) => {
      const user = userEvent.setup();
      mockGet();
      vi.spyOn(apiClient, 'post').mockResolvedValue({ data });
      renderPage();
      await openForm(user);
      await user.click(screen.getByRole('button', { name: 'Save entity' }));
      expect(
        await screen.findByText(
          'Entity creation was not confirmed. Check the entity list before retrying.',
        ),
      ).toBeVisible();
      expect(screen.getByRole('heading', { name: 'Add entity' })).toBeVisible();
    },
  );

  it('reports refresh failure separately after a confirmed save', async () => {
    const user = userEvent.setup();
    const get = mockGet();
    get.mockImplementation((url) => {
      if (url.includes('GetOrganisationList')) return Promise.resolve({ data: organizations });
      if (
        get.mock.calls.filter(([calledUrl]) => calledUrl.includes('GetOrganizationStructure'))
          .length <= 2
      ) {
        const selectedId = url.endsWith('/first-encrypted') ? 1 : 2;
        return Promise.resolve({
          data: {
            organizations: structure.filter((company) => company.RDHR0000IID === selectedId),
          },
        });
      }
      return Promise.reject(new Error('Refresh failed'));
    });
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { title: 'Record Saved Successfully', logo: 'success' },
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderPage();
    await openForm(user);
    await user.click(screen.getByRole('button', { name: 'Save entity' }));
    expect(await screen.findByText('Record Saved Successfully')).toBeVisible();
    expect(
      await screen.findByText(
        'Entity saved, but the structure could not be refreshed. Reload before retrying.',
      ),
    ).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Add entity' })).not.toBeInTheDocument();
  });

  it('continues a pending selection after the entity is saved', async () => {
    const user = userEvent.setup();
    const get = mockGet();
    const existing = [
      structure[0],
      { ...structure[1], entities: [{ entityId: 4, entityName: 'Existing', subEntities: [] }] },
    ];
    get.mockImplementation((url) =>
      Promise.resolve({
        data: url.includes('GetOrganisationList')
          ? organizations
          : {
              organizations: existing.filter(
                (company) => company.RDHR0000IID === (url.endsWith('/first-encrypted') ? 1 : 2),
              ),
            },
      }),
    );
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { title: 'Record Saved Successfully', logo: 'success' },
    });
    renderPage();
    await openForm(user);
    await user.click(screen.getByRole('button', { name: 'Existing' }));
    await user.click(screen.getByRole('button', { name: 'Save and continue' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Existing' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
  });
});

describe('Sub-Entity and Cell API bindings', () => {
  const subRecord = {
    RDHR0000IIIID_Encrypted: 'returned-sub',
    IsDeactivated: null,
    CreatedByUser: null,
    CreatedDate: null,
    SourceID: null,
    RDHR0000IID: 1,
    RDHR0000IIID: 101,
    RDHR0000IIIName: 'Fetched Sub-entity',
    IsDefault: false,
    HEAD_RDHR0000XIVID: null,
    IsActive: null,
    RDHR0000IIICode: null,
  };
  const cellRecord = {
    RDHR0000IVID_Encrypted: 'returned-cell',
    IsDeactivated: null,
    CreatedByUser: null,
    CreatedDate: null,
    SourceID: null,
    RDHR0000IID: 1,
    RDHR0000IIID: 101,
    RDHR0000IVName: 'Fetched Cell',
    RDHR0000IIIID: null,
    IsDefault: false,
    CellCode: null,
    HEAD_RDHR0000XIVID: null,
    IsActive: null,
  };
  const hierarchy = [
    {
      ...structure[0],
      entities: [
        {
          entityId: 101,
          entityName: 'Parent Entity',
          RDHR0000IIID_Encrypted: 'parent-entity',
          subEntities: [
            {
              subEntityId: 201,
              subEntityName: 'Tree Sub-entity',
              RDHR0000IIIID_Encrypted: 'sub/id+value=',
              cells: [
                {
                  cellId: 301,
                  cellName: 'Tree Cell',
                  RDHR0000IVID_Encrypted: 'cell/id+value=',
                },
              ],
            },
          ],
        },
      ],
    },
  ];
  const types = [
    {
      kind: 'subEntity',
      label: 'Sub-entity',
      id: 201,
      record: subRecord,
      nameField: 'RDHR0000IIIName',
      codeField: 'RDHR0000IIICode',
      encryptedField: 'RDHR0000IIIID_Encrypted',
      route: 'SubEntity',
      getMethod: 'GetSubEntityByID',
      saveMethod: 'CreateSubEntity',
    },
    {
      kind: 'cell',
      label: 'Cell',
      id: 301,
      record: cellRecord,
      nameField: 'RDHR0000IVName',
      codeField: 'CellCode',
      encryptedField: 'RDHR0000IVID_Encrypted',
      route: 'Cell',
      getMethod: 'GetCellByID',
      saveMethod: 'CreateCell',
    },
  ];
  const storageKey = ({ kind, id }) =>
    `radiant:${kind}-edit:${JSON.stringify(tenantQueryKey(`${kind}-record`, [1, id]))}`;

  function mockChildDetails(next = hierarchy, initial = next) {
    const get = mockGet(next, initial);
    const base = get.getMockImplementation();
    const details = vi.fn((url) => {
      if (url.includes('GetSubEntityByID')) {
        return Promise.resolve({
          data: url.endsWith('created-sub')
            ? {
                ...subRecord,
                RDHR0000IIIID_Encrypted: 'created-sub',
                RDHR0000IIIName: 'New Sub-entity',
              }
            : subRecord,
        });
      }
      if (url.includes('GetCellByID')) {
        return Promise.resolve({
          data: url.endsWith('created-cell')
            ? {
                ...cellRecord,
                RDHR0000IVID_Encrypted: 'created-cell',
                RDHR0000IVName: 'New Cell',
                RDHR0000IIIID: 201,
              }
            : cellRecord,
        });
      }
      if (url.includes('GetEntityByID')) {
        return Promise.resolve({
          data: {
            RDHR0000IIID_Encrypted: 'parent-entity',
            IsDeactivated: false,
            CreatedByUser: null,
            SourceID: null,
            IsActive: true,
            RDHR0000IID: 1,
            RDHR0000IIID: 101,
            RDHR0000IIName: 'Parent Entity',
            RDHR0000IIAddress: 'Example address',
            PhoneNo: '1234567890',
            Email: 'parent@example.test',
            LogoSameAsOrganization: true,
            RDHR0000IIShortName: 'PARENT',
            CreatedDate: '2026-01-02T03:04:05',
            RDHR0000IName: 'First Company',
            Logo: null,
            Stamp: null,
          },
        });
      }
      throw new Error(`Unexpected detail request: ${url}`);
    });
    get.mockImplementation((url, options) =>
      /Get(Entity|SubEntity|Cell)ByID/.test(url) ? details(url, options) : base(url, options),
    );
    return { get, details };
  }

  async function selectChild(user, type) {
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    await tree.findByRole('button', { name: 'Tree Sub-entity' });
    if (type.kind === 'cell') {
      await user.click(tree.getByRole('button', { name: 'Expand Tree Sub-entity' }));
    }
    await user.click(
      tree.getByRole('button', { name: type.kind === 'cell' ? 'Tree Cell' : 'Tree Sub-entity' }),
    );
    return tree;
  }

  it.each(types)(
    'loads, stores and edits $label without a second GET, then updates via JSON',
    async (type) => {
      const user = userEvent.setup();
      const { details } = mockChildDetails();
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      const tree = await selectChild(user, type);
      await screen.findByRole('heading', { name: type.record[type.nameField] });
      expect(details).toHaveBeenCalledExactlyOnceWith(
        `/core-settings/${type.route}/${type.getMethod}/${type.kind === 'cell' ? 'cell' : 'sub'}%2Fid%2Bvalue%3D`,
        { withCredentials: false, signal: expect.objectContaining({ aborted: false }) },
      );
      expect(JSON.parse(window.localStorage.getItem(storageKey(type)))).toEqual(
        expect.objectContaining({
          recordId: type.id,
          organizationId: 1,
          entityId: 101,
          active: null,
          code: null,
        }),
      );
      await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
      expect(screen.getByLabelText(new RegExp(`${type.label} name`))).toHaveValue(
        type.record[type.nameField],
      );
      expect(screen.getByLabelText(new RegExp(`${type.label} code`))).toHaveValue('');
      expect(screen.getByLabelText('Head employee ID')).toBeEnabled();
      expect(details).toHaveBeenCalledTimes(1);
      await user.clear(screen.getByLabelText(new RegExp(`${type.label} name`)));
      await user.type(
        screen.getByLabelText(new RegExp(`${type.label} name`)),
        `Updated ${type.label}`,
      );
      details.mockResolvedValue({
        data: { ...type.record, [type.nameField]: `Updated ${type.label}` },
      });
      await user.click(
        screen.getByRole('button', { name: `Save ${type.label.toLowerCase()}`, exact: true }),
      );
      await screen.findByText('Record created successfully');
      expect(post).toHaveBeenCalledExactlyOnceWith(
        `/core-settings/${type.route}/${type.saveMethod}`,
        {
          [type.encryptedField]: type.record[type.encryptedField],
          RDHR0000IID: 1,
          RDHR0000IIID: 101,
          [type.nameField]: `Updated ${type.label}`,
          [type.codeField]: null,
          IsDefault: false,
          IsActive: null,
          IsDeactivated: null,
          HEAD_RDHR0000XIVID: null,
          CreatedByUser: sessionUser.name,
          CreatedDate: null,
          SourceID: sessionUser.sourceId,
          ...(type.kind === 'cell' ? { RDHR0000IIIID: null } : {}),
        },
        {
          withCredentials: false,
          ...(type.kind === 'cell' ? { params: { encryptedId: 'returned-cell' } } : {}),
        },
      );
      await waitFor(() => expect(details).toHaveBeenCalledTimes(2));
      expect(await screen.findByRole('heading', { name: `Updated ${type.label}` })).toBeVisible();
      expect(
        tree.getByRole('button', { name: type.kind === 'cell' ? 'Tree Cell' : 'Tree Sub-entity' }),
      ).toHaveAttribute('aria-pressed', 'true');
    },
  );

  it.each(types)(
    'creates a $label under the selected numeric parent and selects the saved record',
    async (type) => {
      const user = userEvent.setup();
      const next = structuredClone(hierarchy);
      if (type.kind === 'subEntity') {
        next[0].entities[0].subEntities.push({
          subEntityId: 202,
          subEntityName: 'New Sub-entity',
          RDHR0000IIIID_Encrypted: 'created-sub',
          cells: [],
        });
      } else {
        next[0].entities[0].subEntities[0].cells.push({
          cellId: 302,
          cellName: 'New Cell',
          RDHR0000IVID_Encrypted: 'created-cell',
        });
      }
      mockChildDetails(next, hierarchy);
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
        data: { Message: 'Record created successfully', Icon: 'success' },
      });
      renderPage();
      const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
      if (type.kind === 'subEntity') {
        await user.click(await tree.findByRole('button', { name: 'Parent Entity' }));
        await screen.findByText('parent@example.test');
        await user.click(screen.getByRole('button', { name: '＋ Add sub-entity' }));
      } else {
        await selectChild(user, types[0]);
        await screen.findByRole('heading', { name: 'Fetched Sub-entity' });
        await user.click(screen.getByRole('button', { name: '＋ Add cell' }));
      }
      expect(screen.getByLabelText(new RegExp(`${type.label} name`))).toHaveValue('');
      expect(screen.getByLabelText(new RegExp(`${type.label} code`))).toHaveValue('');
      expect(screen.getByLabelText('Active')).toBeChecked();
      await user.type(screen.getByLabelText(new RegExp(`${type.label} name`)), `New ${type.label}`);
      await user.type(screen.getByLabelText(new RegExp(`${type.label} code`)), 'NEW');
      await user.click(
        screen.getByRole('button', { name: `Save ${type.label.toLowerCase()}`, exact: true }),
      );
      await screen.findByText('Record created successfully');
      expect(post).toHaveBeenCalledExactlyOnceWith(
        `/core-settings/${type.route}/${type.saveMethod}`,
        {
          RDHR0000IID: 1,
          RDHR0000IIID: 101,
          [type.nameField]: `New ${type.label}`,
          [type.codeField]: 'NEW',
          IsDefault: false,
          IsActive: true,
          IsDeactivated: null,
          HEAD_RDHR0000XIVID: null,
          CreatedByUser: sessionUser.name,
          CreatedDate: null,
          SourceID: sessionUser.sourceId,
          ...(type.kind === 'cell' ? { RDHR0000IIIID: 201 } : {}),
        },
        { withCredentials: false },
      );
      await waitFor(() =>
        expect(tree.getByRole('button', { name: `New ${type.label}` })).toHaveAttribute(
          'aria-pressed',
          'true',
        ),
      );
      expect(await screen.findByRole('heading', { name: `New ${type.label}` })).toBeVisible();
    },
  );

  it.each([
    { type: types[0], response: { ...subRecord, RDHR0000IID: 2 } },
    { type: types[1], response: { ...cellRecord, RDHR0000IIID: 999 } },
    { type: types[1], response: { ...cellRecord, RDHR0000IIIID: 999 } },
    { type: types[0], response: { ...subRecord, IsActive: 'false' } },
  ])('rejects mismatched or malformed $type.label details', async ({ type, response }) => {
    const user = userEvent.setup();
    const { details } = mockChildDetails();
    details.mockResolvedValue({ data: response });
    renderPage();
    await selectChild(user, type);
    expect(await screen.findByText(/Invalid (unit|cell) details response/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled();
    expect(window.localStorage.getItem(storageKey(type))).toBeNull();
  });

  it.each(types)(
    'does not use a numeric ID when a $label encrypted ID is missing',
    async (type) => {
      const user = userEvent.setup();
      const companies = structuredClone(hierarchy);
      const sub = companies[0].entities[0].subEntities[0];
      delete (type.kind === 'cell' ? sub.cells[0] : sub)[type.encryptedField];
      const { details } = mockChildDetails(companies);
      renderPage();
      await selectChild(user, type);
      expect(await screen.findByText(/missing a valid ID or encrypted ID/)).toBeVisible();
      expect(screen.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled();
      expect(details).not.toHaveBeenCalled();
    },
  );

  it.each(types)('keeps unsaved $label edits when the server rejects Save', async (type) => {
    const user = userEvent.setup();
    mockChildDetails();
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Save rejected', Icon: 'error' },
    });
    renderPage();
    await selectChild(user, type);
    await screen.findByRole('heading', { name: type.record[type.nameField] });
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    await user.type(screen.getByLabelText(new RegExp(`${type.label} code`)), 'KEEP');
    await user.click(
      screen.getByRole('button', { name: `Save ${type.label.toLowerCase()}`, exact: true }),
    );
    expect(await screen.findByText('Save rejected')).toBeVisible();
    expect(screen.getByLabelText(new RegExp(`${type.label} code`))).toHaveValue('KEEP');
    expect(screen.queryByText('Record created successfully')).not.toBeInTheDocument();
  });

  it('preserves non-null Cell metadata and head IDs while allowing an explicit status change', async () => {
    const user = userEvent.setup();
    const { details } = mockChildDetails();
    const record = {
      ...cellRecord,
      IsActive: false,
      IsDeactivated: true,
      IsDefault: true,
      HEAD_RDHR0000XIVID: 901,
      CreatedByUser: 'test-user',
      CreatedDate: '2026-01-02T03:04:05',
      SourceID: '1',
      CellCode: 'OLD',
      RDHR0000IIIID: 201,
    };
    details.mockResolvedValue({ data: record });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Record created successfully', Icon: 'success' },
    });
    renderPage();
    await selectChild(user, types[1]);
    await screen.findByRole('heading', { name: 'Fetched Cell' });
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    expect(screen.getByLabelText('Head employee ID')).toHaveTextContent('Employee ID: 901');
    await user.click(screen.getByLabelText('Active'));
    await user.clear(screen.getByLabelText(/Cell code/));
    await user.type(screen.getByLabelText(/Cell code/), 'NEW');
    await user.click(screen.getByRole('button', { name: 'Save cell', exact: true }));
    await screen.findByText('Record created successfully');
    expect(post.mock.calls[0][1]).toEqual({
      ...record,
      CreatedByUser: sessionUser.name,
      SourceID: sessionUser.sourceId,
      IsActive: true,
      CellCode: 'NEW',
    });
  });

  it('opens a blank Cell form under a newly saved Sub-Entity', async () => {
    const user = userEvent.setup();
    const next = structuredClone(hierarchy);
    next[0].entities[0].subEntities.push({
      subEntityId: 202,
      subEntityName: 'New Sub-entity',
      RDHR0000IIIID_Encrypted: 'created-sub',
      cells: [],
    });
    mockChildDetails(next, hierarchy);
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Record created successfully', Icon: 'success' },
    });
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    await user.click(await tree.findByRole('button', { name: 'Parent Entity' }));
    await screen.findByText('parent@example.test');
    await user.click(screen.getByRole('button', { name: '＋ Add sub-entity' }));
    await user.type(screen.getByLabelText(/Sub-entity name/), 'New Sub-entity');
    await user.click(screen.getByRole('button', { name: 'Save and add cell', exact: true }));
    expect(await screen.findByRole('heading', { name: 'Add cell' })).toBeVisible();
    expect(screen.getByLabelText(/Cell name/)).toHaveValue('');
    expect(screen.getByLabelText('Sub-entity')).toHaveValue('Parent Entity › New Sub-entity');
    expect(tree.getByRole('button', { name: 'New Sub-entity' })).toBeVisible();
  });

  it.each(types)(
    'reports an unconfirmed $label save response without closing the form',
    async (type) => {
      const user = userEvent.setup();
      mockChildDetails();
      vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { Message: 'No success marker' } });
      renderPage();
      await selectChild(user, type);
      await screen.findByRole('heading', { name: type.record[type.nameField] });
      await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
      await user.click(
        screen.getByRole('button', { name: `Save ${type.label.toLowerCase()}`, exact: true }),
      );
      expect(await screen.findByText(/Record save was not confirmed/)).toBeVisible();
      expect(
        screen.getByRole('heading', { name: `Edit ${type.label.toLowerCase()}` }),
      ).toBeVisible();
    },
  );

  it('does not restore the old company after a Sub-Entity save completes in another organization', async () => {
    const user = userEvent.setup();
    const { get } = mockChildDetails();
    let resolveSave;
    vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );
    renderPage();
    await selectChild(user, types[0]);
    await screen.findByRole('heading', { name: 'Fetched Sub-entity' });
    await user.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    await user.click(screen.getByRole('button', { name: 'Save sub-entity', exact: true }));
    await waitFor(() => expect(resolveSave).toBeTypeOf('function'));
    await user.click(screen.getByRole('button', { name: 'Current organization: First Company' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Organizations' })).getByText('Second Company'),
    );
    await act(async () =>
      resolveSave({ data: { Message: 'Record created successfully', Icon: 'success' } }),
    );
    expect(
      await screen.findByRole('button', { name: 'Current organization: Second Company' }),
    ).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Fetched Sub-entity' })).not.toBeInTheDocument();
    expect(get.mock.calls.filter(([url]) => url.endsWith('/first-encrypted'))).toHaveLength(1);
  });

  it('ignores a late Sub-Entity response after selecting a Cell and clears its stored copy', async () => {
    const user = userEvent.setup();
    const { details } = mockChildDetails();
    let resolveSub;
    details.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSub = resolve;
        }),
    );
    renderPage();
    const tree = await selectChild(user, types[0]);
    expect(screen.getByText('Loading sub-entity details...')).toBeVisible();
    await user.click(tree.getByRole('button', { name: 'Expand Tree Sub-entity' }));
    await user.click(tree.getByRole('button', { name: 'Tree Cell' }));
    expect(await screen.findByRole('heading', { name: 'Fetched Cell' })).toBeVisible();
    expect(details.mock.calls[0][1].signal.aborted).toBe(true);
    await act(async () => resolveSub({ data: subRecord }));
    expect(screen.queryByRole('heading', { name: 'Fetched Sub-entity' })).not.toBeInTheDocument();
    expect(window.localStorage.getItem(storageKey(types[0]))).toBeNull();
    expect(JSON.parse(window.localStorage.getItem(storageKey(types[1])))).toEqual(
      expect.objectContaining({ recordId: 301, name: 'Fetched Cell' }),
    );
  });
});

describe('entity structure tree', () => {
  it('propagates an expected cancellation without logging an API error', async () => {
    const cancellation = normalizeApiError({ code: 'ERR_CANCELED' });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(apiClient, 'get').mockRejectedValue(cancellation);
    const controller = new AbortController();
    controller.abort();

    await expect(
      getOrganizationStructure('first-encrypted', { signal: controller.signal }),
    ).rejects.toBe(cancellation);
    expect(log).not.toHaveBeenCalled();
  });

  it('still reports and propagates a genuine organization structure failure', async () => {
    const failure = normalizeApiError({ code: 'ERR_NETWORK' });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(apiClient, 'get').mockRejectedValue(failure);

    await expect(getOrganizationStructure('first-encrypted')).rejects.toBe(failure);
    expect(log).toHaveBeenCalledWith('Get Organization Structure API Error:', failure);
  });

  it('loads the replacement structure request after Strict Mode cancels the first one', async () => {
    const cancellation = normalizeApiError({ code: 'ERR_CANCELED' });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const get = vi.spyOn(apiClient, 'get');
    get.mockImplementationOnce(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(cancellation), { once: true });
        }),
    );
    get.mockResolvedValue({ data: { organizations: [structure[0]] } });

    function StructureProbe() {
      const { organizationUnits, loading, error } = useOrganizationStructure('first-encrypted');
      return <p>{error || (loading ? 'Loading' : organizationUnits[0]?.name)}</p>;
    }

    render(
      <StrictMode>
        <QueryClientProvider client={createQueryClient()}>
          <StructureProbe />
        </QueryClientProvider>
      </StrictMode>,
    );
    expect(await screen.findByText('First Company')).toBeVisible();
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0][1].signal.aborted).toBe(true);
    expect(log).not.toHaveBeenCalled();
  });

  it('encodes the encrypted path parameter and preserves the unfiltered overview request', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { organizations: [] } });
    await getOrganizationStructure('opaque/id+value=');
    expect(get).toHaveBeenLastCalledWith(
      'core-settings/SetupOverview/GetOrganizationStructure/opaque%2Fid%2Bvalue%3D',
      { withCredentials: false },
    );
    await getOrganizationStructure();
    expect(get).toHaveBeenLastCalledWith('core-settings/SetupOverview/GetOrganizationStructure', {
      withCredentials: false,
    });
  });

  const hierarchy = [
    {
      ...structure[0],
      entities: [
        {
          entityId: 101,
          entityName: 'Pune Entity',
          subEntities: [
            {
              subEntityId: 201,
              subEntityName: 'Engineering',
              cells: [{ cellId: 301, cellName: 'Cloud Team' }],
            },
          ],
        },
      ],
    },
    {
      ...structure[1],
      entities: [{ entityId: 102, entityName: 'Mumbai Entity', subEntities: [] }],
    },
  ];

  it('uses the encrypted dropdown ID even when no numeric organization ID is returned', async () => {
    const user = userEvent.setup();
    const get = mockGet(hierarchy, hierarchy);
    get.mockImplementation((url) => {
      if (url.includes('GetOrganisationList')) {
        return Promise.resolve({
          data: organizations.map(({ RDHR0000IName, RDHR0000IID_Encrypted }) => ({
            RDHR0000IName,
            RDHR0000IID_Encrypted,
          })),
        });
      }
      const selectedId = url.endsWith('/first-encrypted') ? 1 : 2;
      return Promise.resolve({
        data: {
          organizations: hierarchy.filter((company) => company.RDHR0000IID === selectedId),
        },
      });
    });
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    expect(await tree.findByRole('button', { name: 'Pune Entity' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Current organization: First Company' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Organizations' })).getByText('Second Company'),
    );
    expect(await tree.findByRole('button', { name: 'Mumbai Entity' })).toBeVisible();
    expect(tree.queryByRole('button', { name: 'Pune Entity' })).not.toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith(
      'core-settings/SetupOverview/GetOrganizationStructure',
      expect.anything(),
    );
  });

  it('ignores a late response from the previously selected organization', async () => {
    const user = userEvent.setup();
    let resolveFirst;
    const get = mockGet();
    get.mockImplementation((url) => {
      if (url.includes('GetOrganisationList')) return Promise.resolve({ data: organizations });
      if (url.endsWith('/first-encrypted')) {
        return new Promise((resolve) => {
          resolveFirst = resolve;
        });
      }
      return Promise.resolve({ data: { organizations: [hierarchy[1]] } });
    });
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    await tree.findByRole('status');
    await user.click(screen.getByRole('button', { name: 'Current organization: First Company' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Organizations' })).getByText('Second Company'),
    );
    expect(await tree.findByRole('button', { name: 'Mumbai Entity' })).toBeVisible();
    await act(async () => {
      resolveFirst({ data: { organizations: [hierarchy[0]] } });
    });
    expect(tree.queryByRole('button', { name: 'Pune Entity' })).not.toBeInTheDocument();
    expect(tree.getByRole('button', { name: 'Mumbai Entity' })).toBeVisible();
  });

  it('clears the previous units while another organization loads or fails', async () => {
    const user = userEvent.setup();
    let rejectSecond;
    const get = mockGet();
    get.mockImplementation((url) => {
      if (url.includes('GetOrganisationList')) return Promise.resolve({ data: organizations });
      if (url.endsWith('/first-encrypted')) {
        return Promise.resolve({ data: { organizations: [hierarchy[0]] } });
      }
      return new Promise((resolve, reject) => {
        rejectSecond = reject;
      });
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    await tree.findByRole('button', { name: 'Pune Entity' });
    await user.click(screen.getByRole('button', { name: 'Current organization: First Company' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Organizations' })).getByText('Second Company'),
    );
    expect(tree.getByRole('status')).toHaveTextContent('Loading organization structure...');
    expect(tree.queryByRole('button', { name: 'Pune Entity' })).not.toBeInTheDocument();
    await act(async () => rejectSecond(new Error('Second structure unavailable')));
    expect(await tree.findByRole('alert')).toHaveTextContent('Second structure unavailable');
    expect(tree.queryByRole('button', { name: 'Pune Entity' })).not.toBeInTheDocument();
  });

  it('renders the hierarchy, expands numeric IDs, and selects the correct organization', async () => {
    const user = userEvent.setup();
    const get = mockGet(hierarchy, hierarchy);
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    expect(await tree.findByRole('button', { name: 'Pune Entity' })).toBeVisible();
    expect(tree.getByRole('button', { name: 'Engineering' })).toBeVisible();
    expect(screen.getByText(/1 entities · 1 sub-entities · 1 cells/)).toBeVisible();
    expect(tree.queryByRole('button', { name: 'Cloud Team' })).not.toBeInTheDocument();
    await user.click(tree.getByRole('button', { name: 'Expand Engineering' }));
    expect(tree.getByRole('button', { name: 'Cloud Team' })).toBeVisible();
    expect(tree.queryByRole('button', { name: 'Mumbai Entity' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Current organization: First Company' }));
    await user.click(
      within(screen.getByRole('menu', { name: 'Organizations' })).getByText('Second Company'),
    );
    await user.click(await tree.findByRole('button', { name: 'Mumbai Entity' }));
    expect(tree.queryByRole('button', { name: 'Pune Entity' })).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Entity path' })).toHaveTextContent(
      'Second Company',
    );
    expect(get).toHaveBeenCalledWith(
      'core-settings/SetupOverview/GetOrganizationStructure/first-encrypted',
      expect.objectContaining({ withCredentials: false }),
    );
    expect(get).toHaveBeenCalledWith(
      'core-settings/SetupOverview/GetOrganizationStructure/second-encrypted',
      expect.objectContaining({ withCredentials: false }),
    );
  });

  it('finds nested cells even when their organization was collapsed', async () => {
    const user = userEvent.setup();
    mockGet(hierarchy, hierarchy);
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    await tree.findByRole('button', { name: 'Pune Entity' });
    await user.click(tree.getByRole('button', { name: 'Collapse First Company' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search units' }), 'Cloud');
    expect(tree.getByRole('button', { name: 'Cloud Team' })).toBeVisible();
    expect(tree.queryByRole('button', { name: 'Mumbai Entity' })).not.toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox', { name: 'Search units' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search units' }), 'not found');
    expect(tree.getByText('No matching units.')).toBeVisible();
  });

  it('distinguishes loading, failure, retry, and empty results', async () => {
    const user = userEvent.setup();
    let rejectStructure;
    const get = mockGet();
    get.mockImplementation((url) => {
      if (url.includes('GetOrganisationList')) return Promise.resolve({ data: organizations });
      return new Promise((resolve, reject) => {
        rejectStructure = reject;
      });
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderPage();
    const tree = within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
    expect(await tree.findByRole('status')).toHaveTextContent('Loading organization structure...');
    expect(tree.queryByText('No companies available.')).not.toBeInTheDocument();
    rejectStructure(new Error('Structure unavailable'));
    expect(await tree.findByRole('alert')).toHaveTextContent('Structure unavailable');
    expect(tree.queryByText('No companies available.')).not.toBeInTheDocument();
    get.mockImplementation((url) =>
      Promise.resolve({
        data: url.includes('GetOrganisationList') ? organizations : { organizations: [] },
      }),
    );
    await user.click(tree.getByRole('button', { name: 'Retry' }));
    expect(await tree.findByText('No companies available.')).toBeVisible();
    expect(tree.queryByRole('alert')).not.toBeInTheDocument();
  });
});
