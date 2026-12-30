import {
  act,
  cleanup,
  fireEvent,
  render as rtlRender,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createQueryClient } from '@/core/api/queryClient';
import { apiClient } from '@/core/api/apiClient';
import CountriesStatesPage from '@/admin/feature/core-settings/pages/CountriesAndState';
import DepartmentsPage from '@/admin/feature/core-settings/pages/DepartmentPage';
import DesignationsPage from '@/admin/feature/core-settings/pages/DesignationPage';
import GradesPage from '@/admin/feature/core-settings/pages/GradesPage';
import EntitiesPage from '@/admin/feature/core-settings/pages/EntitiesPage';
import CompanyProfilePage from '@/admin/feature/core-settings/pages/CompanyProfilePage';
import CoreSettingsLayout from '@/admin/feature/core-settings/components/CoreSettingsLayout';
import AppearancePage from '@/features/appearance/pages/AppearancePage';
import SetupOverviewPage from '@/admin/feature/core-settings/pages/SetupOverviewPage';
import SetupCompletePage from '@/admin/feature/core-settings/pages/SetupCompletePage';
import {
  FirstLoginPage,
  GstinStepPage,
  ConfirmOrganizationPage,
  OrganizationDonePage,
  SetupOverviewRoute,
} from '@/admin/feature/core-settings/pages/OrganizationSetupPages';
import { organizationUnits, setupSteps } from '@/admin/feature/core-settings/data/coreSettingsData';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { useThemeStore } from '@/core/theme/themeStore';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

vi.mock('@/admin/feature/core-settings/hooks/useNavigationMenu', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigationMenu: (await import('./navigationMenuMock')).useStaticNavigationMenu,
}));

const savedLogoBase64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4AWJiYGD4DwAAAP//cGajQwAAAAZJREFUAwABDgEC81VxbAAAAABJRU5ErkJggg==';
const savedStampBase64 =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAFA3PEY8MlBGQUZaVVBfeMiCeG5uePWvuZHI////////////////////////////////////////////////////2wBDAVVaWnhpeOuCguv/////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAT/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AIgAf/8=';

function render(ui) {
  return rtlRender(ui, { wrapper: ToastProvider });
}

function TestDesignationsPage() {
  const [client] = useState(createQueryClient);
  return (
    <QueryClientProvider client={client}>
      <DesignationsPage />
    </QueryClientProvider>
  );
}

async function selectIndustry(user, option) {
  await user.click(screen.getByRole('combobox', { name: /Industry type/ }));
  await user.click(screen.getByRole('option', { name: option }));
}

describe('GST company lookup', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.sessionStorage.removeItem('organizationManualEntry');
    window.sessionStorage.removeItem('organizationGstCreated');
  });

  function renderLookup(value = '27abcde1234f1z5') {
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/organization/gstin']}>
          <Routes>
            <Route path="/core-settings/organization/gstin" element={<GstinStepPage />} />
            <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            <Route path="/core-settings/organization/done" element={<h1>Done</h1>} />
            <Route
              path="/core-settings/organization/confirm"
              element={<ConfirmOrganizationPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.change(screen.getByLabelText(/GST number/), { target: { value } });
  }

  async function continueAfterMatch() {
    expect(await screen.findByText(/^Found: Example Ltd/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  }

  it('checks length and format locally and clears the match when edited', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { RDHR0000IName: 'Example Ltd', City: 'Pune', State: 'Maharashtra' },
    });
    renderLookup('27AABCT1234F1');
    const input = screen.getByLabelText(/GST number/);
    const next = screen.getByRole('button', { name: 'Continue' });
    expect(input).toHaveAccessibleDescription("GSTIN has 15 characters. You've entered 13.");
    expect(next).toBeDisabled();
    fireEvent.change(input, { target: { value: '27AABCT1234F1X5' } });
    expect(input).toHaveAccessibleDescription('Enter a valid 15-character GSTIN.');
    expect(get).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: '27AABCT1234F1Z5' } });
    expect(await screen.findByText('Found: Example Ltd, Pune, Maharashtra')).toBeVisible();
    expect(next).toBeEnabled();
    fireEvent.change(input, { target: { value: '' } });
    expect(next).toBeDisabled();
    expect(screen.queryByText(/^Found:/)).not.toBeInTheDocument();
    expect(input).toHaveAccessibleDescription(/registration certificate/);
  });

  it('does not enable Continue for a previous match while a new lookup is pending', async () => {
    vi.spyOn(apiClient, 'get')
      .mockResolvedValueOnce({ data: { RDHR0000IName: 'First Ltd' } })
      .mockImplementationOnce(() => new Promise(() => {}));
    renderLookup();
    await screen.findByText('Found: First Ltd');
    fireEvent.change(screen.getByLabelText(/GST number/), { target: { value: '27ABCDE1234F1Z6' } });
    expect(screen.getByText(/Looking up the GST registry/)).toBeVisible();
    expect(screen.queryByText('Found: First Ltd')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  });

  it('retries an unavailable registry with the same number', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockRejectedValueOnce({ status: 503 })
      .mockResolvedValueOnce({ data: { RDHR0000IName: 'Example Ltd' } });
    renderLookup();
    expect(await screen.findByText(/registry isn't responding/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Found: Example Ltd')).toBeVisible();
    expect(get.mock.calls[1]).toEqual(get.mock.calls[0]);
  });

  it('retains the unverified GSTIN for manual entry during an outage', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue({ status: 503 });
    renderLookup();
    await screen.findByText(/registry isn't responding/);
    fireEvent.click(screen.getByRole('button', { name: /Enter details manually/ }));
    await screen.findByRole('heading', { name: 'Organization profile' });
    expect(screen.getByLabelText(/GST number/)).toHaveValue('27ABCDE1234F1Z5');
  });

  it('prefills a partial company response and matches an industry label', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { RDHR0000IName: 'Example Ltd', IndustryType: 'Manufacturing', ShortName: null },
    });
    renderLookup();
    await continueAfterMatch();
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('Example Ltd');
    expect(get).toHaveBeenCalledWith('/core-settings/GST/GetCompanyByGSTIN', {
      params: { gstin: '27ABCDE1234F1Z5' },
      withCredentials: false,
    });
    expect(screen.getByLabelText(/Industry type/)).toHaveTextContent('Manufacturing');
    expect(screen.getByLabelText(/Short name/)).toHaveValue('');
  });

  it('sends confirmed edits and separate GST fields as multipart data before navigating', async () => {
    const user = userEvent.setup();
    const company = {
      RDHR0000IName: 'Example Ltd',
      ShortName: 'Example Industries',
      IndustryType: 'Wholesale Trade',
      EstablishedDate: '2026-12-18T00:00:00Z',
      AddressLine1: 'Example Road',
      AddressLine2: 'Block A',
      AddressLine3: 'Suite 2',
      City: 'Pune',
      State: 'Maharashtra',
      Country: 'India',
      PostalCode: '411001',
      PAN: 'ABCDE1234F',
      GSTNumber: '27ABCDE1234F1Z5',
      TAN: 'TEST12345A',
      TaxpayerType: 'Regular',
      GSTRegistrationStatus: 'Active',
      ConstitutionOfBusiness: 'Company',
    };
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: company });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { Icon: 'success' } });
    renderLookup();
    await continueAfterMatch();
    fireEvent.change(await screen.findByLabelText(/Organization name/), {
      target: { value: 'Confirmed Ltd' },
    });
    await selectIndustry(user, 'Manufacturing');
    fireEvent.click(screen.getByRole('button', { name: 'Create organization' }));
    expect(await screen.findByRole('heading', { name: 'Done' })).toBeVisible();
    expect(post).toHaveBeenCalledWith(
      '/core-settings/Organization/CreateOrganization',
      expect.any(FormData),
      { withCredentials: false },
    );
    expect(Object.fromEntries(post.mock.calls[0][1])).toEqual({
      ...company,
      RDHR0000IName: 'Confirmed Ltd',
      IndustryType: 'Manufacturing',
      EstablishedDate: '2026-12-18',
    });
  });

  it('keeps the confirmation form open when creation is not confirmed', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { RDHR0000IName: 'Example Ltd', ShortName: 'EX', IndustryType: 'Retail' },
    });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { icon: 'error' } });
    renderLookup();
    await continueAfterMatch();
    fireEvent.click(await screen.findByRole('button', { name: 'Create organization' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('not confirmed');
    expect(screen.getByLabelText(/Organization name/)).toHaveValue('Example Ltd');
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('shows confirmed GST details with only the specified fields locked after creation', async () => {
    const user = userEvent.setup();
    const NativeURL = globalThis.URL;
    vi.stubGlobal(
      'URL',
      class extends NativeURL {
        static createObjectURL() {
          return 'blob:profile-image';
        }
        static revokeObjectURL() {}
      },
    );
    vi.stubGlobal(
      'Image',
      class {
        naturalWidth = 512;
        naturalHeight = 512;
        set src(value) {
          if (value) queueMicrotask(() => this.onload());
        }
      },
    );
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        RDHR0000IName: 'Legal Example Ltd',
        ShortName: 'EX',
        IndustryType: 'Manufacturing',
        AddressLine1: 'Example Road',
        City: 'Pune',
        State: 'Maharashtra',
        Country: 'India',
        PostalCode: '411001',
        PAN: 'ABCDE1234F',
        GSTRegistrationStatus: 'Active',
      },
    });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { Icon: 'success' } });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/organization/gstin']}>
          <Routes>
            <Route path="/core-settings/organization/gstin" element={<GstinStepPage />} />
            <Route
              path="/core-settings/organization/confirm"
              element={<ConfirmOrganizationPage />}
            />
            <Route
              path="/core-settings/organization/done"
              element={<Link to="/core-settings/company-profile">Open profile</Link>}
            />
            <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.change(screen.getByLabelText(/GST number/), {
      target: { value: '27ABCDE1234F1Z5' },
    });
    await screen.findByText(/^Found:/);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.change(await screen.findByLabelText(/Organization name/), {
      target: { value: 'Trading Example' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create organization' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Open profile' }));

    expect(screen.getByRole('heading', { name: 'Company profile' })).toBeVisible();
    const sectionNavigation = screen.getByRole('navigation', {
      name: 'Organization profile sections',
    });
    const sectionIndicator = (name) =>
      within(sectionNavigation).getByRole('link', { name }).querySelector('span');
    expect(sectionIndicator('Organization details')).toHaveClass('is-complete');
    expect(sectionIndicator('Contact and social')).not.toHaveClass('is-complete');
    expect(sectionIndicator('Registration')).toHaveClass('is-complete');
    expect(sectionIndicator('Branding')).not.toHaveClass('is-complete');
    expect(screen.getByLabelText(/Organization name/)).toHaveValue('Trading Example');
    expect(screen.getByLabelText(/Legal name/)).toHaveValue('Legal Example Ltd');
    expect(screen.getByLabelText(/GST number/)).toHaveValue('27ABCDE1234F1Z5');
    expect(screen.getAllByLabelText(/Industry type/)).toHaveLength(1);
    expect(screen.getByText('Verified with GST registry · Active')).toBeVisible();
    expect(screen.getByText('Matches characters 3 to 12 of GSTIN')).toBeVisible();
    for (const label of [
      /Organization name/,
      /Short name/,
      /Legal name/,
      /Industry type/,
      /GST number/,
      /^PAN/,
      /^CIN/,
      /^TAN/,
    ]) {
      expect(screen.getByLabelText(label)).toHaveAttribute('readonly');
    }
    for (const label of [
      /Owner name/,
      /Established date/,
      /Phone number/,
      /^Email/,
      /Website/,
      /Address line 1/,
      /City/,
      /^State/,
      /^Country/,
    ]) {
      expect(screen.getByLabelText(label)).not.toHaveAttribute('readonly');
    }
    expect(screen.queryByLabelText(/LinkedIn|Instagram/i)).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'Save changes' }).every((button) => !button.disabled),
    ).toBe(true);
    expect(screen.queryByText('Profile changes cannot be saved yet')).not.toBeInTheDocument();
    await user.upload(
      screen.getByLabelText('Upload Logo'),
      new File(['logo'], 'example.png', { type: 'image/png' }),
    );
    expect(screen.getByText('example.png')).toBeVisible();
    expect(sectionIndicator('Branding')).toHaveClass('is-complete');
    await user.click(screen.getByRole('button', { name: 'Remove Logo' }));
    expect(screen.queryByText('example.png')).not.toBeInTheDocument();
    expect(sectionIndicator('Branding')).not.toHaveClass('is-complete');
    await user.upload(
      screen.getByLabelText('Upload Company stamp'),
      new File(['stamp'], 'stamp.png', { type: 'image/png' }),
    );
    expect(screen.getByText('stamp.png')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Remove Company stamp' }));
    await user.type(screen.getByLabelText(/Phone number/), '9876501234');
    expect(sectionIndicator('Contact and social')).not.toHaveClass('is-complete');
    await user.type(screen.getByLabelText(/^Email/), 'hr@northwindlogistics');
    expect(sectionIndicator('Contact and social')).toHaveClass('is-complete');
    expect(screen.getByText('2 unsaved changes')).toBeVisible();
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    expect(await screen.findByText('Fix 1 field to save')).toBeVisible();
    expect(
      screen.getByText(
        'Email in Contact and social needs a full address. Nothing has been saved yet.',
      ),
    ).toBeVisible();
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getByText('Enter a full email address, e.g. hr@northwindlogistics.in.'),
    ).toBeVisible();
    expect(post).toHaveBeenCalledTimes(1);
    await user.clear(screen.getByLabelText(/PIN code/));
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[1]);
    expect(await screen.findByText('Fix 2 fields to save')).toBeVisible();
    await user.type(screen.getByLabelText(/PIN code/), '411001');
    await user.clear(screen.getByLabelText(/^Email/));
    await user.type(screen.getByLabelText(/^Email/), 'hr@example.test');
    await waitFor(() =>
      expect(screen.queryByText(/Fix \d+ fields? to save/)).not.toBeInTheDocument(),
    );
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    expect(await screen.findByText('No changes were saved')).toBeVisible();
    expect(post).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss locked fields notice' }));
    expect(screen.queryByText('Verified details are locked')).not.toBeInTheDocument();
  });

  it('does not show sample data or create another organization when session details are lost', () => {
    window.sessionStorage.setItem('organizationGstCreated', 'true');
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/company-profile']}>
          <CompanyProfilePage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByText('Company profile is unavailable')).toBeVisible();
    expect(screen.queryByLabelText(/Organization name/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });

  it('rejects a mismatched GSTIN and still allows blank manual entry', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { RDHR0000IName: 'Wrong Company', GSTNumber: '27ABCDE1234F1Z6' },
    });
    renderLookup();
    expect(await screen.findByText(/couldn't find this GSTIN/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Enter details manually/ }));
    expect(await screen.findByRole('heading', { name: 'Organization profile' })).toBeVisible();
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('');
  });
});

describe('Core Settings screens', () => {
  afterEach(cleanup);
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    useThemeStore.getState().setMode('light');
  });

  function mockDesignations() {
    let records = [
      {
        RDHR0000XIIID_Encrypted: 'senior-id',
        RDHR0000XIIName: 'Senior Software Engineer',
        RDHR0000XIID: 8,
        RDHR0000XVIIID: 4,
        RDHR0000XVIIName: 'L4 · Senior',
        Code: 'SSE',
        RecruitmentApplicable: true,
        MinimumAge: 23,
        MaximumAge: 45,
        MinSalaryRange: 1200000,
        MaxSalaryRange: 2200000,
      },
      {
        RDHR0000XIIID_Encrypted: 'lead-id',
        RDHR0000XIIName: 'Tech Lead',
        RDHR0000XIID: 8,
        RDHR0000XVIIID: 5,
        RDHR0000XVIIName: 'L5 · Lead',
        Code: 'LEAD',
        RecruitmentApplicable: false,
      },
    ];
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.includes('GetAllDesignation')) return Promise.resolve({ data: records });
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.spyOn(apiClient, 'post').mockImplementation((url, body) => {
      if (url.includes('GetDropdowns')) {
        const name = body.Names[0];
        const options =
          name === 'Department'
            ? [{ Id: 8, Name: 'Department' }]
            : [
                { Id: 4, Name: 'L4 · Senior' },
                { Id: 5, Name: 'L5 · Lead' },
              ];
        return Promise.resolve({ data: { Success: true, Data: { [name]: options } } });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    return vi.spyOn(apiClient, 'patch').mockImplementation((url) => {
      records = records.filter((record) => !url.endsWith(record.RDHR0000XIIID_Encrypted));
      return Promise.resolve({ data: { Message: 'Record deleted successfully', Icon: 'success' } });
    });
  }

  it('switches the shared theme control between light and dark modes', () => {
    render(<ThemeToggle />);

    const themeButton = screen.getByRole('button', { name: 'Switch to dark mode' });
    fireEvent.click(themeButton);

    expect(themeButton).toHaveAttribute('aria-pressed', 'true');
    expect(themeButton).toHaveAccessibleName('Switch to light mode');
    expect(useThemeStore.getState().mode).toBe('dark');
  });

  function renderSetupRoute() {
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/setup" element={<SetupOverviewRoute />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
  }

  it('shows each organization logo in the organization menu', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [
        {
          RDHR0000IID: 1,
          RDHR0000IName: 'First Company',
          RDHR0000ILogo: savedLogoBase64,
        },
        {
          RDHR0000IID: 2,
          RDHR0000IName: 'Second Company',
          RDHR0000ILogo: savedStampBase64,
        },
        { RDHR0000IID: 3, RDHR0000IName: 'Third Company' },
      ],
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/setup" element={<div>Setup</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.click(
      await screen.findByRole('button', { name: 'Current organization: First Company' }),
    );
    const menu = screen.getByRole('menu', { name: 'Organizations' });
    expect(within(menu).getByRole('img', { name: 'First Company logo' })).toHaveAttribute(
      'src',
      `data:image/png;base64,${savedLogoBase64}`,
    );
    expect(within(menu).getByRole('img', { name: 'First Company logo' }).parentElement).toHaveClass(
      'core-organization-mark--image',
    );
    expect(within(menu).getByRole('img', { name: 'Second Company logo' })).toHaveAttribute(
      'src',
      `data:image/png;base64,${savedStampBase64}`,
    );
    const thirdCompany = within(menu).getByRole('menuitem', { name: /Third Company/ });
    expect(thirdCompany).toHaveTextContent('TC');
    expect(within(thirdCompany).getByText('TC')).not.toHaveClass('core-organization-mark--image');
    await user.click(within(menu).getByRole('menuitem', { name: /Second Company/ }));
    expect(
      screen.getByRole('button', { name: 'Current organization: Second Company' }),
    ).toBeVisible();
  });

  it('updates profile section ticks from loaded and edited values', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        RDHR0000IID: 1,
        RDHR0000IID_Encrypted: 'first',
        RDHR0000IName: 'First Company',
        ShortName: 'FC',
        IndustryType: 'Manufacturing',
        AddressLine1: 'Main Road',
        PostalCode: '411001',
        State: 'Maharashtra',
        Country: 'India',
        RDHR0000ILogo: savedLogoBase64,
      },
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/company-profile?edit=1']}>
          <Routes>
            <Route
              element={
                <Outlet context={{ selectedOrganization: { id: 1, encryptedId: 'first' } }} />
              }
            >
              <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await screen.findByLabelText(/Organization name/);
    const navigation = screen.getByRole('navigation', { name: 'Organization profile sections' });
    const indicator = (name) =>
      within(navigation).getByRole('link', { name }).querySelector('span');
    expect(indicator('Organization details')).toHaveClass('is-complete');
    expect(indicator('Address')).not.toHaveClass('is-complete');
    expect(indicator('Contact and social')).not.toHaveClass('is-complete');
    expect(indicator('Registration')).not.toHaveClass('is-complete');
    expect(indicator('Branding')).toHaveClass('is-complete');

    fireEvent.change(screen.getByLabelText(/City/), { target: { value: 'Pune' } });
    expect(indicator('Address')).toHaveClass('is-complete');
    fireEvent.change(screen.getByLabelText(/City/), { target: { value: '  ' } });
    expect(indicator('Address')).not.toHaveClass('is-complete');
    fireEvent.change(screen.getByLabelText(/Short name/), { target: { value: '' } });
    expect(indicator('Organization details')).not.toHaveClass('is-complete');
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'office@example.test' } });
    expect(indicator('Contact and social')).toHaveClass('is-complete');
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: '' } });
    expect(indicator('Contact and social')).not.toHaveClass('is-complete');
    fireEvent.change(screen.getByLabelText(/^CIN/), { target: { value: 'EX123' } });
    expect(indicator('Registration')).toHaveClass('is-complete');
  });

  it('loads the selected profile and updates all supported form fields', async () => {
    const user = userEvent.setup();
    const NativeURL = globalThis.URL;
    vi.stubGlobal(
      'URL',
      class extends NativeURL {
        static createObjectURL() {
          return 'blob:logo';
        }
        static revokeObjectURL() {}
      },
    );
    const get = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.includes('GetAllOrganization')) {
        return Promise.resolve({
          data: [
            { RDHR0000IID: 2, RDHR0000IName: 'Example Company', RDHR0000IID_Encrypted: 'id/2' },
          ],
        });
      }
      if (url.includes('GetOrganizationStructure')) {
        return Promise.resolve({ data: { organizations: [] } });
      }
      if (url.endsWith('GetOrganizationByID/id%2F2')) {
        return Promise.resolve({
          data: {
            RDHR0000IID: 2,
            RDHR0000IID_Encrypted: 'id/2',
            RDHR0000IName: 'Example Company',
            ShortName: 'EX',
            IndustryType: 'Information Technology and Services',
            EstablishedDate: '2025-01-01T00:00:00',
            AddressLine1: 'Main Road',
            AddressLine2: 'Area',
            AddressLine3: 'Retained address',
            State: 'Maharashtra',
            Country: 'India',
            PostalCode: '411014',
            EmailAddress: 'office@example.test',
            IsActive: true,
            Slogan: 'Retained slogan',
            RDHR0000ILogo: savedLogoBase64,
            Stamp: `data:image/jpeg;base64,${savedStampBase64}`,
          },
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Record updated successfully', Icon: 'success' },
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/setup" element={<SetupOverviewRoute />} />
              <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('Example Company');
    expect(screen.getByLabelText(/Established date/)).toHaveValue('2025-01-01');
    expect(screen.getByLabelText(/City/)).toHaveValue('');
    expect(screen.getByText(/Existing logo and stamp files are kept/)).toBeVisible();
    expect(screen.getByRole('img', { name: 'Saved Logo' })).toHaveAttribute(
      'src',
      `data:image/png;base64,${savedLogoBase64}`,
    );
    expect(screen.getByRole('img', { name: 'Saved Company stamp' })).toHaveAttribute(
      'src',
      `data:image/jpeg;base64,${savedStampBase64}`,
    );
    expect(screen.queryByRole('button', { name: 'Remove Logo' })).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(
      '/core-settings/Organization/GetOrganizationByID/id%2F2',
      expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
    );
    await user.clear(screen.getByLabelText(/Organization name/));
    await user.type(screen.getByLabelText(/Organization name/), 'Updated Company');
    await user.clear(screen.getByLabelText(/^Email/));
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    expect(await screen.findByText('Enter a city.')).toBeVisible();
    expect(post).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText(/City/), 'Pune');
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    expect(await screen.findByText('Organization updated')).toBeVisible();
    expect(post).toHaveBeenCalledTimes(1);
    const savedFields = {
      RDHR0000IID_Encrypted: 'id/2',
      RDHR0000IName: 'Updated Company',
      ShortName: 'EX',
      IndustryType: 'Information Technology and Services',
      EstablishedDate: '2025-01-01',
      AddressLine1: 'Main Road',
      AddressLine2: 'Area',
      City: 'Pune',
      State: 'Maharashtra',
      Country: 'India',
      PostalCode: '411014',
      PAN: '',
      GSTNumber: '',
      TAN: '',
      ManagerName: '',
      PhoneNumber: '',
      EmailAddress: '',
      Website: '',
      CIN: '',
    };
    expect(Object.fromEntries(post.mock.calls[0][1])).toEqual(savedFields);
    const logo = new File(['logo'], 'logo.png', { type: 'image/png' });
    const stamp = new File(['stamp'], 'stamp.jpg', { type: 'image/jpeg' });
    await user.clear(screen.getByLabelText(/Established date/));
    await user.upload(screen.getByLabelText('Upload Logo'), logo);
    await user.click(screen.getByRole('button', { name: 'Remove Logo' }));
    expect(screen.getByRole('img', { name: 'Saved Logo' })).toHaveAttribute(
      'src',
      `data:image/png;base64,${savedLogoBase64}`,
    );
    await user.upload(screen.getByLabelText('Upload Logo'), logo);
    await user.upload(screen.getByLabelText('Upload Company stamp'), stamp);
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect(Object.fromEntries(post.mock.calls[1][1])).toEqual({
      ...savedFields,
      EstablishedDate: '',
      RDHR0000ILogo: logo,
      Stamp: stamp,
    });
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Save changes' })[0]).toBeEnabled(),
    );
    expect(screen.getByRole('img', { name: 'Saved Logo' })).toHaveAttribute('src', 'blob:logo');
    expect(screen.getByRole('img', { name: 'Saved Company stamp' })).toHaveAttribute(
      'src',
      'blob:logo',
    );
    await user.upload(
      screen.getByLabelText('Upload Logo'),
      new File(['another logo'], 'another.png', { type: 'image/png' }),
    );
    post.mockRejectedValueOnce(new Error('Update failed'));
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    expect(await screen.findByText('Update failed')).toBeVisible();
    expect(screen.getByText('another.png')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Remove Logo' }));
    expect(screen.getByRole('img', { name: 'Saved Logo' })).toHaveAttribute('src', 'blob:logo');
    let resolveUpdate;
    post.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveUpdate = resolve;
        }),
    );
    await user.clear(screen.getByLabelText(/Short name/));
    await user.type(screen.getByLabelText(/Short name/), 'NEW');
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    await user.type(screen.getByLabelText(/Owner name/), 'New owner');
    await act(async () => resolveUpdate({ data: { Icon: 'success' } }));
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Save changes' })[0]).toBeEnabled(),
    );
    expect(screen.getByLabelText(/Owner name/)).toHaveValue('New owner');
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    await waitFor(() => expect(post).toHaveBeenCalledTimes(5));
    expect(Object.fromEntries(post.mock.calls[4][1])).toEqual({
      ...savedFields,
      EstablishedDate: '',
      ShortName: 'NEW',
      ManagerName: 'New owner',
    });
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Save changes' })[0]).toBeEnabled(),
    );
    let resolveLogoSave;
    post.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLogoSave = resolve;
        }),
    );
    const nextLogo = new File(['next logo'], 'next-logo.png', { type: 'image/png' });
    const nextStamp = new File(['next stamp'], 'next-stamp.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('Upload Logo'), nextLogo);
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    await user.upload(screen.getByLabelText('Upload Company stamp'), nextStamp);
    await act(async () => resolveLogoSave({ data: { Icon: 'success' } }));
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Save changes' })[0]).toBeEnabled(),
    );
    expect(screen.getByText('next-stamp.png')).toBeVisible();
    await user.click(screen.getAllByRole('button', { name: 'Save changes' })[0]);
    await waitFor(() => expect(post).toHaveBeenCalledTimes(7));
    const lastUpdate = post.mock.calls[6][1];
    expect(lastUpdate.get('Stamp')).toBe(nextStamp);
    expect(lastUpdate.has('RDHR0000ILogo')).toBe(false);
  });

  it('shows profile load errors and retries without submitting an update', async () => {
    const user = userEvent.setup();
    const post = vi.spyOn(apiClient, 'post');
    let attempts = 0;
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.includes('GetAllOrganization')) {
        return Promise.resolve({
          data: [
            { RDHR0000IID: 1, RDHR0000IName: 'First Company', RDHR0000IID_Encrypted: 'first' },
          ],
        });
      }
      if (url.includes('GetOrganizationStructure'))
        return Promise.resolve({ data: { organizations: [] } });
      if (url.endsWith('GetOrganizationByID/first')) {
        attempts += 1;
        if (attempts === 1) return Promise.reject(new Error('Profile unavailable'));
        return Promise.resolve({
          data: {
            RDHR0000IID: 1,
            RDHR0000IID_Encrypted: 'first',
            RDHR0000IName: 'First Company',
            RDHR0000ILogo: 'invalid image',
            Stamp: 'data:image/svg+xml;base64,PHN2Zy8+',
          },
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/setup" element={<SetupOverviewRoute />} />
              <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(await screen.findByText('Profile unavailable')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('First Company');
    expect(screen.getAllByText('Preview unavailable. You can upload a replacement.')).toHaveLength(
      2,
    );
    expect(screen.getByRole('button', { name: 'Replace Logo' })).toBeVisible();
    expect(post).not.toHaveBeenCalled();
  });

  it('keeps edit mode when reopening a profile section', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { RDHR0000IID: 1, RDHR0000IID_Encrypted: 'first', RDHR0000IName: 'First Company' },
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/company-profile?edit=1#profile-4']}>
          <Routes>
            <Route
              element={
                <Outlet context={{ selectedOrganization: { id: 1, encryptedId: 'first' } }} />
              }
            >
              <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('First Company');
    expect(screen.getByRole('group', { name: 'Logo file drop area' })).toBeVisible();
    expect(screen.getByRole('group', { name: 'Company stamp file drop area' })).toBeVisible();
    expect(get).toHaveBeenCalledWith(
      '/core-settings/Organization/GetOrganizationByID/first',
      expect.any(Object),
    );
  });

  it('opens the selected profile from navigation and fetches the newly selected organization', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.includes('GetAllOrganization')) {
        return Promise.resolve({
          data: [
            { RDHR0000IID: 1, RDHR0000IName: 'First Company', RDHR0000IID_Encrypted: 'first' },
            { RDHR0000IID: 2, RDHR0000IName: 'Second Company', RDHR0000IID_Encrypted: 'second/id' },
          ],
        });
      }
      if (url.includes('GetOrganizationStructure')) return Promise.resolve({ data: [] });
      if (url.endsWith('GetOrganizationByID/first')) {
        return Promise.resolve({
          data: { RDHR0000IID: 1, RDHR0000IID_Encrypted: 'first', RDHR0000IName: 'First Company' },
        });
      }
      if (url.endsWith('GetOrganizationByID/second%2Fid')) {
        return Promise.resolve({
          data: {
            RDHR0000IID: 2,
            RDHR0000IID_Encrypted: 'second/id',
            RDHR0000IName: 'Second Company',
          },
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/setup" element={<SetupOverviewRoute />} />
              <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const nav = await screen.findByRole('navigation', { name: 'Core settings sections' });
    await user.click(within(nav).getByRole('link', { name: /Organization profile/ }));
    const name = await screen.findByLabelText(/Organization name/);
    expect(name).toHaveValue('First Company');
    await user.clear(name);
    await user.type(name, 'Unsaved name');
    await user.click(screen.getByRole('button', { name: 'Current organization: First Company' }));
    await user.click(screen.getByRole('menuitem', { name: /Second Company/ }));
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('Second Company');
    expect(get).toHaveBeenCalledWith(
      '/core-settings/Organization/GetOrganizationByID/second%2Fid',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('switches from a create profile to the newly selected organization', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.includes('GetAllOrganization')) {
        return Promise.resolve({
          data: [
            { RDHR0000IID: 1, RDHR0000IName: 'First Company', RDHR0000IID_Encrypted: 'first' },
            { RDHR0000IID: 2, RDHR0000IName: 'Second Company', RDHR0000IID_Encrypted: 'second' },
          ],
        });
      }
      if (url.endsWith('GetOrganizationByID/second')) {
        return Promise.resolve({
          data: {
            RDHR0000IID: 2,
            RDHR0000IID_Encrypted: 'second',
            RDHR0000IName: 'Second Company',
          },
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter
          initialEntries={[
            { pathname: '/core-settings/company-profile', state: { manualEntry: true } },
          ]}
        >
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('');
    await user.click(
      await screen.findByRole('button', { name: 'Current organization: First Company' }),
    );
    await user.click(screen.getByRole('menuitem', { name: /Second Company/ }));
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('Second Company');
  });

  it('does not show a late profile after the selected organization changes', async () => {
    const user = userEvent.setup();
    let resolveFirst;
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.includes('GetAllOrganization')) {
        return Promise.resolve({
          data: [
            { RDHR0000IID: 1, RDHR0000IName: 'First Company', RDHR0000IID_Encrypted: 'first' },
            { RDHR0000IID: 2, RDHR0000IName: 'Second Company', RDHR0000IID_Encrypted: 'second' },
          ],
        });
      }
      if (url.includes('GetOrganizationStructure'))
        return Promise.resolve({ data: { organizations: [] } });
      if (url.endsWith('GetOrganizationByID/first')) {
        return new Promise((resolve) => {
          resolveFirst = resolve;
        });
      }
      if (url.endsWith('GetOrganizationByID/second')) {
        return Promise.resolve({
          data: {
            RDHR0000IID: 2,
            RDHR0000IID_Encrypted: 'second',
            RDHR0000IName: 'Second Company',
          },
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/setup" element={<SetupOverviewRoute />} />
              <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(await screen.findByText('Loading organization profile...')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Current organization: First Company' }));
    await user.click(screen.getByRole('menuitem', { name: /Second Company/ }));
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('Second Company');
    await act(async () => {
      resolveFirst({
        data: { RDHR0000IID: 1, RDHR0000IID_Encrypted: 'first', RDHR0000IName: 'First Company' },
      });
    });
    expect(screen.getByLabelText(/Organization name/)).toHaveValue('Second Company');
  });

  it('shows the selected organization hierarchy in the existing overview and updates on switch', async () => {
    const user = userEvent.setup();
    let resolveSecond;
    const get = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url.includes('GetAllOrganization')) {
        return Promise.resolve({
          data: [
            { RDHR0000IID: 1, RDHR0000IName: 'First Company', RDHR0000IID_Encrypted: 'first/id' },
            { RDHR0000IID: 2, RDHR0000IName: 'Second Company', RDHR0000IID_Encrypted: 'second' },
          ],
        });
      }
      if (url.endsWith('/first%2Fid')) {
        return Promise.resolve({
          data: {
            organizations: [
              {
                RDHR0000IID: 1,
                organizationName: 'First Company',
                entities: [
                  {
                    entityId: 10,
                    entityName: 'Pune Entity',
                    subEntities: [
                      {
                        subEntityId: 20,
                        subEntityName: 'Engineering',
                        cells: [{ cellId: 30, cellName: 'Cloud Team' }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        });
      }
      if (url.endsWith('/second')) {
        return new Promise((resolve) => {
          resolveSecond = resolve;
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    renderSetupRoute();

    const panel = (await screen.findByRole('heading', { name: 'Organization structure' })).closest(
      'section',
    );
    const tree = within(panel);
    expect(await tree.findByText('Cloud Team')).toBeVisible();
    expect(tree.getByText('Pune Entity')).toBeVisible();
    expect(tree.getByText('Engineering')).toBeVisible();
    expect(screen.getByText('1 entities · 1 sub-entities · 1 cells')).toBeVisible();
    expect(tree.getByRole('link', { name: 'Open' })).toHaveAttribute(
      'href',
      '/core-settings/entities',
    );
    expect(get).toHaveBeenCalledWith(
      'core-settings/SetupOverview/GetOrganizationStructure/first%2Fid',
      expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
    );

    await user.click(screen.getByRole('button', { name: 'Current organization: First Company' }));
    await user.click(screen.getByRole('menuitem', { name: /Second Company/ }));
    expect(tree.getByText('Loading organization structure...')).toBeVisible();
    expect(tree.queryByText('Pune Entity')).not.toBeInTheDocument();
    resolveSecond({
      data: {
        organizations: [
          {
            RDHR0000IID: 2,
            organizationName: 'Second Company',
            entities: [{ entityId: 11, entityName: 'Mumbai Entity', subEntities: [] }],
          },
        ],
      },
    });
    expect(await tree.findByText('Mumbai Entity')).toBeVisible();
    expect(tree.queryByText('Pune Entity')).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(
      'core-settings/SetupOverview/GetOrganizationStructure/second',
      expect.objectContaining({ withCredentials: false }),
    );
  });

  it('does not request the structure without a selected encrypted organization ID', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [{ RDHR0000IID: 1, RDHR0000IName: 'Company without an ID' }],
    });
    renderSetupRoute();

    expect(
      await screen.findByText('Select an organization with an encrypted ID to load its units.'),
    ).toBeVisible();
    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0][0]).toContain('GetAllOrganization');
  });

  it('shows the setup overview for the selected organization after the list loads', async () => {
    const user = userEvent.setup();
    let resolveList;
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      url.includes('GetAllOrganization')
        ? new Promise((resolve) => {
            resolveList = resolve;
          })
        : Promise.resolve({ data: { organizations: [] } }),
    );
    renderSetupRoute();

    expect(screen.getByRole('status')).toHaveTextContent('Loading organizations...');
    expect(
      screen.queryByRole('heading', { name: /set up your organization/i }),
    ).not.toBeInTheDocument();
    resolveList({
      data: [
        { RDHR0000IID: 1, RDHR0000IName: 'First organization' },
        { RDHR0000IID: 2, RDHR0000IName: 'Second organization' },
      ],
    });

    expect(await screen.findByRole('heading', { name: 'Set up First organization' })).toBeVisible();
    const navigation = screen.getByRole('navigation', { name: 'Core settings sections' });
    expect(within(navigation).getByRole('link', { name: /^Organization profile/ })).toBeVisible();
    expect(screen.getByText('Preview only: setup progress is sample data.')).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Current organization: First organization' }),
    );
    await user.click(screen.getByRole('menuitem', { name: /Second organization/ }));
    expect(screen.getByRole('heading', { name: 'Set up Second organization' })).toBeVisible();
  });

  it('shows first-time setup only after receiving an empty organization list', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] });
    renderSetupRoute();

    expect(
      await screen.findByRole('heading', { name: "Let's set up your organization" }),
    ).toBeVisible();
    expect(
      within(screen.getByRole('navigation', { name: 'Core settings sections' })).getByRole(
        'button',
        {
          name: 'Organization profile',
        },
      ),
    ).toBeDisabled();
  });

  it('reports list failures and invalid responses and allows retrying', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(apiClient, 'get')
      .mockRejectedValueOnce(new Error('List unavailable'))
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValue({ data: [] });
    renderSetupRoute();

    expect(await screen.findByRole('alert')).toHaveTextContent('List unavailable');
    expect(
      screen.queryByRole('heading', { name: "Let's set up your organization" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid organization list response',
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(
      await screen.findByRole('heading', { name: "Let's set up your organization" }),
    ).toBeVisible();
  });

  it('uses the same organization selector and controls on setup and profile screens', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [
        { RDHR0000IID: 1, RDHR0000IName: 'First organization' },
        { RDHR0000IID: 2, RDHR0000IName: 'Second organization' },
      ],
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route
                path="/core-settings/setup"
                element={<Link to="/core-settings/company-profile">Open profile</Link>}
              />
              <Route path="/core-settings/company-profile" element={<h1>Profile</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const topbar = screen.getByRole('banner');
    const trigger = await within(topbar).findByRole('button', {
      name: 'Current organization: First organization',
    });
    expect(within(topbar).getByText('Northwind')).toBeVisible();
    expect(within(topbar).getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();
    expect(
      within(topbar).queryByRole('button', { name: 'Getting started' }),
    ).not.toBeInTheDocument();
    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: /Second organization/ }));
    expect(trigger).toHaveAccessibleName('Current organization: Second organization');

    await user.click(screen.getByRole('link', { name: 'Open profile' }));
    expect(screen.getByRole('heading', { name: 'Profile' })).toBeVisible();
    expect(
      within(topbar).getByRole('button', {
        name: 'Current organization: Second organization',
      }),
    ).toBeVisible();
    expect(within(topbar).getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();
  });

  it('shows an organization menu on setup when no organizations exist', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/setup" element={<h1>Setup</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.click(
      await screen.findByRole('button', { name: 'Current organization: No organization yet' }),
    );
    expect(screen.getByText('No organizations found.')).toBeVisible();
    expect(screen.getByRole('menuitem', { name: /Manage organizations/ })).toBeVisible();
  });

  it('reports an organization loading error in the shared selector', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('Organization service unavailable'));
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/setup" element={<h1>Setup</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.click(
      await screen.findByRole('button', {
        name: 'Current organization: Unable to load organizations',
      }),
    );
    expect(screen.getByText('Organization service unavailable')).toBeVisible();
  });

  it('dismisses the organization menu on outside clicks without interfering with the menu or trigger', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [{ RDHR0000IID: 1, RDHR0000IName: 'Northwind Logistics' }],
    });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/company-profile']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route
                path="/core-settings/company-profile"
                element={<h1>Organization profile</h1>}
              />
              <Route
                path="/core-settings/first-login"
                element={<Link to="/core-settings/company-profile">Back to profile</Link>}
              />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const trigger = await screen.findByRole('button', {
      name: 'Current organization: Northwind Logistics',
    });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByText('SWITCH ORGANIZATION'));
    expect(screen.getByRole('menu', { name: 'Organizations' })).toBeVisible();
    await user.click(
      screen.getByRole('searchbox', { name: 'Search employees, settings, actions' }),
    );
    expect(screen.queryByRole('menu', { name: 'Organizations' })).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    await user.click(trigger);
    expect(screen.queryByRole('menu', { name: 'Organizations' })).not.toBeInTheDocument();

    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu', { name: 'Organizations' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: /Current organization/ }));
    expect(screen.queryByRole('menu', { name: 'Organizations' })).not.toBeInTheDocument();
    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: /Manage organizations/ }));
    await user.click(screen.getByRole('link', { name: 'Back to profile' }));
    expect(screen.queryByRole('menu', { name: 'Organizations' })).not.toBeInTheDocument();
  });

  it('shows the setup overview structure and reports unavailable preview actions', () => {
    render(
      <MemoryRouter>
        <SetupOverviewPage />
      </MemoryRouter>,
    );

    expect(
      within(screen.getByLabelText('Setup badges')).getByText('Team mapper'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Organization structure' })).toBeInTheDocument();
    expect(screen.getByText('Pimpri-Chinchwad')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute(
      'href',
      '/core-settings/entities',
    );
    fireEvent.click(screen.getByRole('button', { name: /Upload Excel or CSV/ }));
    expect(screen.getByRole('status')).toHaveTextContent('not available in this preview');
  });

  it('unlocks setup tabs and shows a single confirmation after organization creation', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) =>
      Promise.resolve({
        data: url.includes('GetAllOrganization') ? [] : { RDHR0000IName: 'Example Ltd' },
      }),
    );
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { Icon: 'success' } });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/setup']}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path="/core-settings/setup" element={<SetupOverviewRoute />} />
              <Route path="/core-settings/organization/gstin" element={<GstinStepPage />} />
              <Route
                path="/core-settings/organization/confirm"
                element={<ConfirmOrganizationPage />}
              />
              <Route path="/core-settings/organization/done" element={<OrganizationDonePage />} />
              <Route
                path="/core-settings/company-profile"
                element={<h1>Organization profile</h1>}
              />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await screen.findByRole('heading', { name: "Let's set up your organization" });
    const navigation = screen.getByRole('navigation', { name: 'Core settings sections' });
    expect(within(navigation).getByRole('link', { name: 'Setup overview' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    for (const name of [
      'Organization profile',
      'Entities',
      'Departments',
      'Grades',
      'Designations',
      'Countries and states',
    ]) {
      const tab = within(navigation).getByRole('button', { name });
      expect(tab).toBeDisabled();
      await user.click(tab);
      expect(within(navigation).queryByRole('link', { name })).not.toBeInTheDocument();
    }
    expect(screen.getByRole('heading', { name: "Let's set up your organization" })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Add organization' }));
    expect(screen.getByLabelText('Step 1 of 3').querySelectorAll('.is-complete')).toHaveLength(0);
    await user.type(screen.getByLabelText(/GST number/), '27ABCDE1234F1Z5');
    await screen.findByText(/^Found:/);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(
      (await screen.findByLabelText('Step 2 of 3')).querySelectorAll('.is-complete'),
    ).toHaveLength(1);
    expect(screen.getByText('Add organization')).toBeVisible();
    expect(screen.getByText('Earn your first badge: Identity set')).toBeVisible();
    expect(screen.getByRole('button', { name: /Exit setup/ })).toBeVisible();
    await user.type(screen.getByLabelText(/Organization name/), 'Preview Company');
    await user.type(screen.getByLabelText(/Short name/), 'PREV');
    await selectIndustry(user, 'Information Technology and Services');
    await user.click(screen.getByRole('button', { name: 'Create organization' }));
    const progress = await screen.findByLabelText('Step 3 of 3');
    expect(progress.querySelectorAll('.is-complete')).toHaveLength(2);
    expect(within(progress).getByText('Done')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Organization created successfully',
    );
    expect(
      screen.queryByText(/not saved in this preview|No organization was created/),
    ).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Go to setup overview' }));

    const unlockedNavigation = screen.getByRole('navigation', { name: 'Core settings sections' });
    for (const name of [
      'Organization profile',
      'Entities',
      'Departments',
      'Grades',
      'Designations',
      'Countries and states',
    ]) {
      expect(
        within(unlockedNavigation).getByRole('link', { name: new RegExp(`^${name}`) }),
      ).toHaveAttribute('href');
    }
    await user.click(
      within(unlockedNavigation).getByRole('link', { name: /^Organization profile/ }),
    );
    expect(screen.getByRole('heading', { name: 'Organization profile' })).toBeVisible();
  });

  it.each([
    ['/core-settings/first-login', FirstLoginPage],
    ['/core-settings/organization/gstin', GstinStepPage],
    ['/core-settings/setup', SetupOverviewRoute],
    ['/core-settings/setup-preview', SetupOverviewPage],
    ['/core-settings/company-profile', CompanyProfilePage],
    ['/core-settings/entities', EntitiesPage],
    ['/core-settings/departments', DepartmentsPage],
    ['/core-settings/grades', GradesPage],
    ['/core-settings/designations', DesignationsPage],
    ['/core-settings/countries-states', CountriesStatesPage],
    ['/core-settings/complete', SetupCompletePage],
    ['/settings/appearance', AppearancePage],
  ])('shows one shared AI Copilot on %s', (path, Page) => {
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<CoreSettingsLayout />}>
              <Route path={path} element={<Page />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const buttons = screen.getAllByRole('button', { name: 'AI Copilot' });
    expect(buttons).toHaveLength(1);
    fireEvent.click(buttons[0]);
    expect(screen.getByText('AI Copilot is not available in this preview.')).toHaveAttribute(
      'role',
      'status',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss AI Copilot notice' }));
    expect(
      screen.queryByText('AI Copilot is not available in this preview.'),
    ).not.toBeInTheDocument();
  });

  it('continues setup at the departments screen', () => {
    render(
      <MemoryRouter initialEntries={['/core-settings/setup']}>
        <Routes>
          <Route path="/core-settings/setup" element={<SetupOverviewPage />} />
          <Route path="/core-settings/departments" element={<h1>Departments screen</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Continue step 3/ }));
    expect(screen.getByRole('heading', { name: 'Departments screen' })).toBeInTheDocument();
  });

  it('keeps cells inside the entity step and uses a five-step setup flow', () => {
    expect(setupSteps).toHaveLength(5);
    expect(setupSteps.some((step) => step.id === 'cells')).toBe(false);
    expect(organizationUnits.find((unit) => unit.id === 'baner').children[0].children[0].kind).toBe(
      'Cell',
    );

    render(
      <MemoryRouter initialEntries={['/core-settings/setup#cells']}>
        <Routes>
          <Route element={<Outlet context={{ showSetupPreview: false }} />}>
            <Route path="/core-settings/setup" element={<SetupOverviewRoute />} />
            <Route path="/core-settings/entities" element={<EntitiesPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('region', { name: 'Sample setup progress' })).toHaveTextContent(
      'Step 2 of 5',
    );
    expect(screen.getByRole('region', { name: 'Sample setup progress' })).toHaveTextContent(
      '300 / 500 pts',
    );
    expect(screen.getByRole('heading', { name: 'Entities, sub-entities and cells' })).toBeVisible();

    cleanup();
    render(
      <MemoryRouter>
        <DepartmentsPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('region', { name: 'Sample setup progress' })).toHaveTextContent(
      'Step 3 of 5',
    );
    expect(screen.getByRole('button', { name: /Grades/ })).toBeInTheDocument();

    cleanup();
    render(
      <MemoryRouter>
        <TestDesignationsPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('region', { name: 'Sample setup progress' })).toHaveTextContent(
      'Step 4 of 5',
    );
    expect(screen.getByRole('button', { name: /Countries and states/ })).toBeInTheDocument();

    cleanup();
    render(
      <MemoryRouter>
        <CountriesStatesPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('region', { name: 'Sample setup progress' })).toHaveTextContent(
      'Step 5 of 5',
    );
    expect(screen.getByRole('button', { name: /Complete setup/ })).toBeInTheDocument();
  });

  it('validates the blank manual profile and sends the entered fields and branding without GSTIN', async () => {
    const user = userEvent.setup();
    const NativeURL = globalThis.URL;
    vi.stubGlobal(
      'URL',
      class extends NativeURL {
        static createObjectURL() {
          return 'blob:manual-image';
        }
        static revokeObjectURL() {}
      },
    );
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { icon: 'success' } });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter
          initialEntries={[
            {
              pathname: '/core-settings/company-profile',
              hash: '#profile-4',
              state: { manualEntry: true },
            },
          ]}
        >
          <Routes>
            <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            <Route path="/core-settings/entities" element={<h1>Entities</h1>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByLabelText(/Organization name/)).toHaveValue('');
    expect(screen.getAllByRole('combobox', { name: /Industry type/ })).toHaveLength(1);
    expect(screen.queryByLabelText(/GST number/)).not.toBeInTheDocument();
    const sectionNavigation = screen.getByRole('navigation', {
      name: 'Organization profile sections',
    });
    const indicator = (name) =>
      within(sectionNavigation).getByRole('link', { name }).querySelector('span');
    for (const section of [
      'Organization details',
      'Contact and social',
      'Address',
      'Registration',
      'Branding',
    ]) {
      expect(indicator(section)).not.toHaveClass('is-complete');
    }
    const branding = within(sectionNavigation).getByRole('link', { name: 'Branding' });
    expect(branding).toHaveAttribute('aria-current', 'location');
    expect(screen.getByLabelText('Phone number')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Website')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Logo file drop area' })).toBeVisible();
    expect(screen.getByRole('group', { name: 'Company stamp file drop area' })).toBeVisible();
    expect(screen.queryByText('northwind-logo.png')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Enter an address.')).toBeVisible();
    expect(post).not.toHaveBeenCalled();
    for (const [label, value] of [
      [/Organization name/, 'Example Ltd'],
      [/Short name/, 'EX'],
      [/Address line 1/, 'Example Road'],
      [/PIN code/, '411001'],
      [/City/, 'Pune'],
      [/State/, 'Maharashtra'],
      [/Country/, 'India'],
      [/Owner name/, 'Example Manager'],
      [/Email/, 'office@example.test'],
      [/CIN/, 'EX123'],
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    await selectIndustry(user, 'Manufacturing');
    for (const section of [
      'Organization details',
      'Contact and social',
      'Address',
      'Registration',
    ]) {
      expect(indicator(section)).toHaveClass('is-complete');
    }
    const logo = new File(['logo'], 'logo.png', { type: 'image/png' });
    const stamp = new File(['stamp'], 'stamp.jpg', { type: 'image/jpeg' });
    await user.upload(screen.getByLabelText('Upload Logo'), logo);
    expect(screen.getByText('logo.png')).toBeVisible();
    expect(indicator('Branding')).toHaveClass('is-complete');
    await user.click(screen.getByRole('button', { name: 'Remove Logo' }));
    expect(screen.getByRole('group', { name: 'Logo file drop area' })).toBeVisible();
    expect(indicator('Branding')).not.toHaveClass('is-complete');
    await user.upload(screen.getByLabelText('Upload Logo'), logo);
    fireEvent.drop(screen.getByRole('group', { name: 'Company stamp file drop area' }), {
      dataTransfer: { files: [stamp] },
    });
    expect(screen.getByText('stamp.jpg')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Save and continue to Entities/ }));
    expect(await screen.findByRole('heading', { name: 'Entities' })).toBeVisible();
    expect(screen.getByText('Organization created')).toBeVisible();
    expect(post).toHaveBeenCalledTimes(1);
    expect(Object.fromEntries(post.mock.calls[0][1])).toEqual({
      RDHR0000IName: 'Example Ltd',
      ShortName: 'EX',
      IndustryType: 'Manufacturing',
      EstablishedDate: '',
      AddressLine1: 'Example Road',
      AddressLine2: '',
      PostalCode: '411001',
      City: 'Pune',
      State: 'Maharashtra',
      Country: 'India',
      PAN: '',
      GSTNumber: '',
      TAN: '',
      ManagerName: 'Example Manager',
      PhoneNumber: '',
      EmailAddress: 'office@example.test',
      Website: '',
      CIN: 'EX123',
      RDHR0000ILogo: logo,
      Stamp: stamp,
    });
  });

  it('creates a manual organization without optional branding files', async () => {
    const user = userEvent.setup();
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { icon: 'success' } });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter
          initialEntries={[
            { pathname: '/core-settings/company-profile', state: { manualEntry: true } },
          ]}
        >
          <Routes>
            <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            <Route path="/core-settings/entities" element={<h1>Entities</h1>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    for (const [label, value] of [
      [/Organization name/, 'Example Ltd'],
      [/Short name/, 'EX'],
      [/Address line 1/, 'Example Road'],
      [/PIN code/, '411001'],
      [/City/, 'Pune'],
      [/State/, 'Maharashtra'],
      [/Country/, 'India'],
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    await selectIndustry(user, 'Manufacturing');
    await user.click(screen.getByRole('button', { name: /Save and continue to Entities/ }));
    expect(await screen.findByRole('heading', { name: 'Entities' })).toBeVisible();
    const form = post.mock.calls[0][1];
    expect(form.has('RDHR0000ILogo')).toBe(false);
    expect(form.has('Stamp')).toBe(false);
  });

  it('adds and updates countries in the preview while keeping their details and states separate', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <MemoryRouter>
        <CountriesStatesPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Another country/ }));
    const drawer = screen.getByRole('dialog', { name: 'Add country' });
    fireEvent.change(within(drawer).getByRole('textbox', { name: 'Country name' }), {
      target: { value: 'Canada' },
    });
    fireEvent.change(within(drawer).getByRole('textbox', { name: 'Country code' }), {
      target: { value: 'CA' },
    });
    fireEvent.change(within(drawer).getByLabelText('Nationality'), {
      target: { value: 'Canadian' },
    });
    fireEvent.change(within(drawer).getByLabelText('Currency'), { target: { value: 'Dollar' } });
    await user.click(within(drawer).getByRole('button', { name: 'Save country' }));

    expect(await screen.findByRole('button', { name: 'Canada' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('textbox', { name: 'Country' })).toHaveValue('Canada');
    expect(screen.getByRole('textbox', { name: 'Country code' })).toHaveValue('CA');
    expect(screen.getByRole('textbox', { name: 'Nationality' })).toHaveValue('Canadian');
    expect(screen.getByText('No states added for this country.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Edit Maharashtra' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add all 36' })).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: 'Country' }), {
      target: { value: 'Canada updated' },
    });
    await user.click(screen.getByRole('button', { name: 'India Default' }));
    expect(screen.getByRole('textbox', { name: 'Country' })).toHaveValue('India');
    expect(screen.getByRole('button', { name: 'Edit Maharashtra' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Another country/ }));
    const secondDrawer = screen.getByRole('dialog', { name: 'Add country' });
    expect(within(secondDrawer).getByRole('textbox', { name: 'Country name' })).toHaveValue('');
    expect(within(secondDrawer).getByRole('textbox', { name: 'Country code' })).toHaveValue('');
    fireEvent.change(within(secondDrawer).getByRole('textbox', { name: 'Country name' }), {
      target: { value: 'France' },
    });
    fireEvent.change(within(secondDrawer).getByRole('textbox', { name: 'Country code' }), {
      target: { value: 'FR' },
    });
    await user.click(within(secondDrawer).getByRole('button', { name: 'Save country' }));
    expect(await screen.findByRole('button', { name: 'France' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('textbox', { name: 'Country code' })).toHaveValue('FR');
    await user.click(screen.getByRole('button', { name: 'Canada' }));
    expect(screen.getByRole('textbox', { name: 'Country' })).toHaveValue('Canada updated');
    await user.click(screen.getByRole('checkbox', { name: 'Default country' }));
    await user.click(screen.getByRole('button', { name: 'Update country' }));
    expect(await screen.findByRole('button', { name: 'Canada updated Default' })).toBeVisible();
    expect(screen.getByText('Country updated in this preview only.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'India Default' }));
    await user.click(screen.getByRole('button', { name: 'Canada updated Default' }));
    expect(screen.getByRole('textbox', { name: 'Country' })).toHaveValue('Canada updated');
    expect(screen.getByRole('textbox', { name: 'Currency' })).toHaveValue('Dollar');
    expect(screen.getByRole('checkbox', { name: 'Default country' })).toBeChecked();

    unmount();
    render(
      <MemoryRouter>
        <CountriesStatesPage />
      </MemoryRouter>,
    );
    expect(
      screen.queryByRole('button', { name: 'Canada updated Default' }),
    ).not.toBeInTheDocument();
  });

  it('confirms deletion of a default country and selects a remaining country', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CountriesStatesPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Another country/ }));
    const drawer = screen.getByRole('dialog', { name: 'Add country' });
    fireEvent.change(within(drawer).getByRole('textbox', { name: 'Country name' }), {
      target: { value: 'Canada' },
    });
    fireEvent.change(within(drawer).getByRole('textbox', { name: 'Country code' }), {
      target: { value: 'CA' },
    });
    await user.click(within(drawer).getByRole('button', { name: 'Save country' }));
    await user.click(await screen.findByRole('button', { name: 'India Default' }));
    await user.click(screen.getByRole('button', { name: 'Delete country' }));

    let dialog = screen.getByRole('dialog', { name: 'Delete India?' });
    expect(within(dialog).getByText(/country and its states/)).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'India Default' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit Maharashtra' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Delete country' }));
    dialog = screen.getByRole('dialog', { name: 'Delete India?' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(screen.queryByRole('button', { name: 'India Default' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Canada' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Canada' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Country' })).toHaveValue('Canada');
    expect(screen.queryByRole('button', { name: 'Edit Maharashtra' })).not.toBeInTheDocument();
    expect(screen.getByText('Country deleted from this preview only.')).toBeVisible();
  });

  it('allows deleting the last country and adding a new one', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CountriesStatesPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Delete country' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete India?' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(screen.getByText('No countries added. Add a country to continue.')).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Country details' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'States you operate in' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Another country/ })).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /Another country/ }));
    const drawer = screen.getByRole('dialog', { name: 'Add country' });
    fireEvent.change(within(drawer).getByRole('textbox', { name: 'Country name' }), {
      target: { value: 'France' },
    });
    fireEvent.change(within(drawer).getByRole('textbox', { name: 'Country code' }), {
      target: { value: 'FR' },
    });
    await user.click(within(drawer).getByRole('button', { name: 'Save country' }));
    expect(await screen.findByRole('button', { name: 'France' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('textbox', { name: 'Country' })).toHaveValue('France');
    expect(screen.getByText('No states added for this country.')).toBeVisible();
  });

  it('validates required country fields before updating the preview', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CountriesStatesPage />
      </MemoryRouter>,
    );

    await user.clear(screen.getByRole('textbox', { name: 'Country' }));
    await user.click(screen.getByRole('button', { name: 'Update country' }));
    expect(await screen.findByText('Enter a name.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'India Default' })).toBeVisible();
  });

  it('shows a delete action for each state without pretending the preview can delete it', () => {
    render(
      <MemoryRouter>
        <CountriesStatesPage />
      </MemoryRouter>,
    );

    const row = screen.getByRole('button', { name: 'Edit Telangana' }).closest('tr');
    expect(within(row).getByRole('button', { name: 'Delete Telangana' })).toBeInTheDocument();
    fireEvent.click(within(row).getByRole('button', { name: 'Delete Telangana' }));

    expect(screen.getByRole('status')).toHaveTextContent(
      'Deleting states is not available in this preview.',
    );
    expect(within(row).getByText('Telangana')).toBeInTheDocument();
    expect(screen.getByText('4 of 36 states and union territories added.')).toBeInTheDocument();
  });

  it('keeps state tax toggles local without showing a save notice', () => {
    render(
      <MemoryRouter>
        <CountriesStatesPage />
      </MemoryRouter>,
    );

    const professionalTax = screen.getByRole('switch', {
      name: 'Professional tax for Maharashtra',
    });
    expect(professionalTax).toBeChecked();
    fireEvent.click(professionalTax);

    expect(professionalTax).not.toBeChecked();
    expect(screen.queryByText(/not saved/)).not.toBeInTheDocument();
  });

  it('opens the inline entity editor without showing a save notice', async () => {
    render(
      <MemoryRouter>
        <EntitiesPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Add entity/ }));
    expect(screen.getByRole('heading', { name: 'Add entity' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Entity name/), {
      target: { value: 'Central office' },
    });
    fireEvent.change(screen.getByLabelText(/Entity code/), {
      target: { value: 'NWL-CEN' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Same address as organization' }));
    fireEvent.change(screen.getByLabelText(/Phone number/), { target: { value: '1234567890' } });
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'test@example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save entity' }));

    expect(screen.queryByText(/was not saved to the server/)).not.toBeInTheDocument();
  });

  it('shows nested sub-entities and cells and opens the inline sub-entity form', () => {
    render(
      <MemoryRouter>
        <EntitiesPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('region', { name: 'Sample setup progress' })).toHaveTextContent(
      'Structure builder',
    );
    expect(screen.getByRole('button', { name: /Fleet Control/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Kharadi' }));
    fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
    fireEvent.click(screen.getByRole('button', { name: '＋ Add sub-entity' }));
    expect(screen.getByRole('heading', { name: 'Add sub-entity' })).toBeInTheDocument();
    expect(screen.getByLabelText('Entity')).toHaveValue('Northwind Logistics › Kharadi');
    const active = screen.getByRole('switch', { name: 'Active' });
    expect(active).toBeChecked();
    fireEvent.click(active);
    expect(active).not.toBeChecked();
  });

  it('guards unsaved cell edits before switching structure nodes', () => {
    render(
      <MemoryRouter>
        <EntitiesPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getAllByRole('button', { name: 'Expand' })[2]);
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText(/Cell name/), {
      target: { value: 'Fleet Control West' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Pimpri-Chinchwad' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Save or discard your changes');
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Entity path' })).toHaveTextContent(
      'Pimpri-Chinchwad',
    );
  });

  it('keeps the active switch value when saving a cell preview', async () => {
    render(
      <MemoryRouter>
        <EntitiesPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getAllByRole('button', { name: 'Expand' })[2]);
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Active' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save cell' }));

    expect(await screen.findAllByText('Inactive')).not.toHaveLength(0);
  });

  it('opens the department drawer and restores focus when closed with Escape', () => {
    render(
      <MemoryRouter>
        <DepartmentsPage />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search departments' }), {
      target: { value: 'Finance' },
    });

    expect(screen.getByRole('button', { name: /Finance/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Engineering/ })).not.toBeInTheDocument();
    const addButton = screen.getByRole('button', { name: /Add department/ });
    addButton.focus();
    fireEvent.click(addButton);
    expect(screen.getByRole('dialog', { name: 'Add department' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close panel' })).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(addButton).toHaveFocus();
  });

  it('reports that department saves are unavailable rather than claiming success', async () => {
    render(
      <MemoryRouter>
        <DepartmentsPage />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save department' }));
    expect(await screen.findByText('Department not saved')).toBeVisible();
    expect(screen.getByText('Saving departments is not available in this preview.')).toBeVisible();
  });

  it('shows sample sub-departments without save notices', () => {
    render(
      <MemoryRouter>
        <DepartmentsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('region', { name: 'Sample setup progress' })).toHaveTextContent(
      'Team mapper',
    );
    const departmentContent = screen
      .getByRole('heading', { name: 'Engineering' })
      .closest('.core-department-content');
    expect(departmentContent.firstElementChild).toHaveTextContent('AI assist');
    expect(screen.getByRole('table', { name: 'Sample sub-departments' })).toHaveTextContent(
      'Frontend',
    );
    expect(screen.getByRole('table', { name: 'Sample sub-departments' })).toHaveTextContent(
      'Sneha Patil',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit Frontend' }));
    expect(screen.getByRole('textbox', { name: 'New sub-department name' })).toHaveValue(
      'Frontend',
    );
    expect(screen.getByRole('textbox', { name: 'Search employee' })).toHaveValue('Sneha Patil');
    fireEvent.change(screen.getByRole('textbox', { name: 'New sub-department name' }), {
      target: { value: 'Frontend Platform' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
    expect(screen.getByRole('table', { name: 'Sample sub-departments' })).toHaveTextContent(
      'Frontend Platform',
    );
    expect(screen.getByText('Sub-department preview updated')).toBeVisible();
    expect(
      screen.getByText('Changes are temporary and are not saved to the server.'),
    ).toBeVisible();
    expect(screen.queryByText(/sub-department changes are shown locally and not saved/)).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'New sub-department name' }), {
      target: { value: 'Design' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add', exact: true }));
    expect(screen.queryByText(/sub-department was not added or saved/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add both' }));
    expect(screen.queryByText(/suggested sub-departments were not added or saved/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(
      screen.queryByText(/Companies in IT services often add QA and Data Engineering/),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Finance/ }));
    expect(
      screen.getByText('Sub-department details are unavailable in this preview.'),
    ).toBeVisible();
  });

  it('adds a cell under its sub-entity in the local preview', async () => {
    render(
      <MemoryRouter>
        <EntitiesPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Operations' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Expand' })[1]);
    fireEvent.click(screen.getByRole('button', { name: '＋ Add cell' }));
    fireEvent.change(screen.getByLabelText(/Cell name/), {
      target: { value: 'Dispatch' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save cell' }));

    await waitFor(() => {
      expect(screen.getByRole('navigation', { name: 'Entity path' })).toHaveTextContent('Dispatch');
    });
    expect(screen.queryByText(/not saved to the server/)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        (content, element) => element?.tagName === 'P' && content.includes('3 cells'),
      ),
    ).toBeVisible();
    expect(screen.getByRole('navigation', { name: 'Entity path' })).toHaveTextContent('Dispatch');
  });

  it('opens the designation and country/state add panels', async () => {
    mockDesignations();
    const { unmount } = render(
      <MemoryRouter>
        <TestDesignationsPage />
      </MemoryRouter>,
    );
    expect(await screen.findByRole('button', { name: 'Senior Software Engineer' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Eligibility criteria' })).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: 'Salary range (CTC per year) minimum' }),
    ).toHaveValue('12,00,000');
    expect(screen.getByRole('spinbutton', { name: 'Age minimum' })).toHaveValue(23);
    expect(screen.getByLabelText('Age minimum')).toHaveAccessibleDescription(
      'Leave blank for no limit.',
    );
    fireEvent.click(screen.getByRole('button', { name: /Add designation/ }));
    expect(screen.getByRole('dialog', { name: 'Add designation' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close panel' }));
    unmount();

    render(
      <MemoryRouter>
        <CountriesStatesPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: 'India Default' })).toBeVisible();
    expect(screen.getByRole('button', { name: /Another country/ })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Country details' })).toBeVisible();
    expect(screen.getByRole('checkbox', { name: 'Default country' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Edit Maharashtra' })).toBeVisible();
    expect(
      screen.getByText(/PT and LWF are switched on from the latest state rules/),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /Add country/ }));
    expect(screen.getByRole('dialog', { name: 'Add country' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close panel' }));
    fireEvent.click(screen.getByRole('button', { name: /Add state/ }));
    expect(screen.getByRole('dialog', { name: 'Add state' })).toBeInTheDocument();
  });

  it('shows designation row actions and confirms deletion', async () => {
    const user = userEvent.setup();
    const patch = mockDesignations();
    render(
      <MemoryRouter>
        <TestDesignationsPage />
      </MemoryRouter>,
    );

    const techLeadActions = within(
      await screen.findByRole('group', { name: 'Tech Lead designation actions' }),
    );
    await user.click(techLeadActions.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: 'Tech Lead' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const actions = within(
      screen.getByRole('group', { name: 'Senior Software Engineer designation actions' }),
    );
    await user.click(actions.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: 'Senior Software Engineer' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(actions.getByRole('button', { name: 'Add' }));
    const drawer = screen.getByRole('dialog', { name: 'Add designation' });
    expect(within(drawer).getByRole('combobox', { name: /^Level \(grade\)/ })).toHaveTextContent(
      'Select...',
    );
    await user.click(within(drawer).getByRole('button', { name: 'Cancel' }));

    await user.click(actions.getByRole('button', { name: 'Delete' }));
    const confirmation = screen.getByRole('dialog', {
      name: 'Delete Senior Software Engineer?',
    });
    expect(within(confirmation).getByText(/Employees assigned to this designation/)).toBeVisible();
    await user.click(within(confirmation).getByRole('button', { name: 'Yes, delete' }));

    expect(await screen.findByText('Record deleted successfully')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Senior Software Engineer' }),
    ).not.toBeInTheDocument();
    expect(patch).toHaveBeenCalledWith(
      '/core-settings/Designation/DeleteDesignation/senior-id',
      undefined,
      { withCredentials: false },
    );
  });

  it('formats currency range inputs with Indian digit separators', async () => {
    mockDesignations();
    render(
      <MemoryRouter>
        <TestDesignationsPage />
      </MemoryRouter>,
    );

    const minimum = await screen.findByLabelText('Salary range (CTC per year) minimum');
    const maximum = screen.getByLabelText('Salary range (CTC per year) maximum');
    const referralBonus = screen.getByLabelText('Referral bonus');

    fireEvent.change(minimum, { target: { value: '1234567' } });
    fireEvent.change(maximum, { target: { value: '2200000' } });
    fireEvent.change(referralBonus, { target: { value: '750000' } });

    expect(minimum).toHaveValue('12,34,567');
    expect(maximum).toHaveValue('22,00,000');
    expect(referralBonus).toHaveValue('7,50,000');
  });

  it('keeps preview grades separate from dropdown options and resets them on remount', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'post').mockImplementation((url, body) => {
      const name = body.Names[0];
      return Promise.resolve({
        data: {
          Success: true,
          Data: { [name]: [{ Id: 1, Name: name === 'Grade' ? 'Backend grade' : 'Department' }] },
        },
      });
    });
    const { unmount } = render(
      <MemoryRouter>
        <TestDesignationsPage />
      </MemoryRouter>,
    );
    const grades = screen.getByRole('table', { name: 'Preview grades' });
    expect(within(grades).getAllByRole('row')).toHaveLength(5);
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(await screen.findByText('Enter a grade name.')).toBeVisible();
    expect(screen.getByText('Enter a description.')).toBeVisible();
    await user.type(screen.getByRole('textbox', { name: 'Grade name' }), 'L1 · Trainee');
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'New joiners');
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(within(grades).getByText('0 designations')).toBeVisible();
    expect(
      screen.getByText('Changes are temporary and are not saved to the server.'),
    ).toBeVisible();
    const mainGradeSelect = screen.getByRole('combobox', { name: 'Level (grade)' });
    await waitFor(() => expect(mainGradeSelect).toBeEnabled());
    await user.click(mainGradeSelect);
    expect(screen.getByRole('option', { name: 'Backend grade' })).toBeVisible();
    expect(screen.queryByRole('option', { name: 'L1 · Trainee' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'Backend grade' }));
    await user.click(screen.getByRole('button', { name: /Add designation/ }));
    const drawer = screen.getByRole('dialog', { name: 'Add designation' });
    const gradeSelect = within(drawer).getByRole('combobox', { name: /^Level \(grade\)/ });
    await waitFor(() => expect(gradeSelect).toBeEnabled());
    await user.click(gradeSelect);
    expect(within(drawer).getByRole('option', { name: 'Backend grade' })).toBeVisible();
    expect(within(drawer).queryByRole('option', { name: 'L1 · Trainee' })).not.toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter>
        <TestDesignationsPage />
      </MemoryRouter>,
    );
    expect(screen.queryByText('L1 · Trainee')).not.toBeInTheDocument();
  });

  it('edits a grade consistently, rejects duplicate names and clears editing', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <TestDesignationsPage />
      </MemoryRouter>,
    );
    await user.type(screen.getByRole('searchbox', { name: 'Search designations' }), 'Senior');
    const grades = screen.getByRole('table', { name: 'Preview grades' });
    const leadRow = within(grades).getByRole('row', { name: /L5 · Lead/ });
    expect(within(leadRow).getByText('2 designations')).toBeVisible();
    await user.click(within(leadRow).getByRole('button', { name: 'Edit grade L5 · Lead' }));
    const name = screen.getByRole('textbox', { name: 'Grade name' });
    await user.clear(name);
    await user.type(name, ' l4 · senior ');
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(await screen.findByText('A grade with this name already exists.')).toBeVisible();
    await user.clear(name);
    await user.type(name, 'L5 · Principal');
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(within(grades).getByRole('row', { name: /L5 · Principal/ })).toHaveTextContent(
      '2 designations',
    );
    await user.clear(screen.getByRole('searchbox', { name: 'Search designations' }));
    expect(screen.getAllByText('L5 · Principal')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Edit grade L5 · Principal' }));
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(name).toHaveValue('');
    expect(screen.getByRole('heading', { name: 'Add grade' })).toBeVisible();
  });

  it('shows salary range errors below the inputs and associates them with each field', async () => {
    mockDesignations();
    render(
      <MemoryRouter>
        <TestDesignationsPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Add designation/ }));
    const form = within(screen.getByRole('dialog', { name: 'Add designation' }));
    await waitFor(() =>
      expect(form.getByRole('button', { name: 'Save designation' })).toBeEnabled(),
    );
    const minimum = form.getByLabelText('Salary range (CTC per year) minimum');
    const maximum = form.getByLabelText('Salary range (CTC per year) maximum');
    fireEvent.change(minimum, { target: { value: '0' } });
    fireEvent.change(maximum, { target: { value: '0' } });
    fireEvent.click(form.getByRole('button', { name: 'Save designation' }));

    const errors = await form.findAllByText('Enter a positive salary amount.');
    expect(errors).toHaveLength(2);
    expect(errors.every((error) => !error.closest('.core-range-input'))).toBe(true);
    expect(minimum).toHaveAttribute('aria-invalid', 'true');
    expect(maximum).toHaveAttribute('aria-invalid', 'true');
    expect(minimum).toHaveAccessibleDescription('Enter a positive salary amount.');
    expect(maximum).toHaveAccessibleDescription('Enter a positive salary amount.');
  });
});
