import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from '@/core/api/queryClient';
import { apiClient } from '@/core/api/apiClient';
import {
  CountriesStatesPage,
  DepartmentsPage,
  DesignationsPage,
} from '@/admin/feature/core-settings/pages/SetupCatalogPages';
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

describe('GST company lookup', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  function renderLookup() {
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
    fireEvent.change(screen.getByLabelText(/GST number/), { target: { value: '27abcde1234f1z5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  }

  it('prefills a partial company response and matches an industry label', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { RDHR0000IName: 'Example Ltd', IndustryType: 'Manufacturing', ShortName: null },
    });
    renderLookup();
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('Example Ltd');
    expect(get).toHaveBeenCalledWith('/core-settings/GST/GetCompanyByGSTIN', {
      params: { gstin: '27ABCDE1234F1Z5' },
      withCredentials: false,
    });
    expect(screen.getByLabelText(/Industry type/)).toHaveValue('manufacturing');
    expect(screen.getByLabelText(/Short name/)).toHaveValue('');
  });

  it('sends confirmed edits and separate GST fields as multipart data before navigating', async () => {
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
    fireEvent.change(await screen.findByLabelText(/Organization name/), {
      target: { value: 'Confirmed Ltd' },
    });
    fireEvent.change(screen.getByLabelText(/Industry type/), {
      target: { value: 'manufacturing' },
    });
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
    fireEvent.click(await screen.findByRole('button', { name: 'Create organization' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('not confirmed');
    expect(screen.getByLabelText(/Organization name/)).toHaveValue('Example Ltd');
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('rejects a mismatched GSTIN and still allows blank manual entry', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { RDHR0000IName: 'Wrong Company', GSTNumber: '27ABCDE1234F1Z6' },
    });
    renderLookup();
    expect(await screen.findByText(/No matching company/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /Enter details manually/ }));
    expect(await screen.findByRole('heading', { name: 'Company profile' })).toBeVisible();
    expect(await screen.findByLabelText(/Organization name/)).toHaveValue('');
  });
});

describe('Core Settings screens', () => {
  afterEach(cleanup);
  afterEach(() => vi.restoreAllMocks());

  beforeEach(() => {
    useThemeStore.getState().setMode('light');
  });

  it('switches the shared theme control between light and dark modes', () => {
    render(<ThemeToggle />);

    const themeButton = screen.getByRole('button', { name: 'Switch to dark mode' });
    fireEvent.click(themeButton);

    expect(themeButton).toHaveAttribute('aria-pressed', 'true');
    expect(themeButton).toHaveAccessibleName('Switch to light mode');
    expect(useThemeStore.getState().mode).toBe('dark');
  });

  it('dismisses the organization menu on outside clicks without interfering with the menu or trigger', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/core-settings/company-profile']}>
        <Routes>
          <Route element={<CoreSettingsLayout />}>
            <Route path="/core-settings/company-profile" element={<h1>Company profile</h1>} />
            <Route
              path="/core-settings/first-login"
              element={<Link to="/core-settings/company-profile">Back to profile</Link>}
            />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole('button', {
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
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { RDHR0000IName: 'Example Ltd' } });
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
              <Route path="/core-settings/company-profile" element={<h1>Company profile</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const navigation = screen.getByRole('navigation', { name: 'Core settings sections' });
    expect(within(navigation).getByRole('link', { name: 'Setup overview' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    for (const name of [
      'Company profile',
      'Entities',
      'Departments',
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
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(
      (await screen.findByLabelText('Step 2 of 3')).querySelectorAll('.is-complete'),
    ).toHaveLength(1);
    expect(screen.getByText('Add organization')).toBeVisible();
    expect(screen.getByText('Earn your first badge: Identity set')).toBeVisible();
    expect(screen.getByRole('button', { name: /Exit setup/ })).toBeVisible();
    await user.type(screen.getByLabelText(/Organization name/), 'Preview Company');
    await user.type(screen.getByLabelText(/Short name/), 'PREV');
    await user.selectOptions(screen.getByLabelText(/Industry type/), 'information-technology');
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
      'Company profile',
      'Entities',
      'Departments',
      'Designations',
      'Countries and states',
    ]) {
      expect(
        within(unlockedNavigation).getByRole('link', { name: new RegExp(`^${name}`) }),
      ).toHaveAttribute('href');
    }
    await user.click(within(unlockedNavigation).getByRole('link', { name: /^Company profile/ }));
    expect(screen.getByRole('heading', { name: 'Company profile' })).toBeVisible();
  });

  it.each([
    ['/core-settings/first-login', FirstLoginPage],
    ['/core-settings/organization/gstin', GstinStepPage],
    ['/core-settings/setup', SetupOverviewRoute],
    ['/core-settings/setup-preview', SetupOverviewPage],
    ['/core-settings/company-profile', CompanyProfilePage],
    ['/core-settings/entities', EntitiesPage],
    ['/core-settings/departments', DepartmentsPage],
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
    expect(screen.getByRole('button', { name: /Designations/ })).toBeInTheDocument();

    cleanup();
    render(
      <MemoryRouter>
        <DesignationsPage />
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
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { icon: 'success' } });
    render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={['/core-settings/company-profile#profile-4']}>
          <Routes>
            <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            <Route path="/core-settings/entities" element={<h1>Entities</h1>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByLabelText(/Organization name/)).toHaveValue('');
    expect(screen.queryByLabelText(/GST number/)).not.toBeInTheDocument();
    const sectionNavigation = screen.getByRole('navigation', { name: 'Company profile sections' });
    const branding = within(sectionNavigation).getByRole('link', { name: 'Branding' });
    expect(branding).toHaveAttribute('aria-current', 'location');
    expect(screen.getByLabelText('Phone number')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Website')).toBeInTheDocument();
    expect(screen.queryByLabelText('LinkedIn')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Instagram')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Create organization' }));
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
      [/Manager name/, 'Example Manager'],
      [/Email/, 'office@example.test'],
      [/CIN/, 'EX123'],
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    await user.selectOptions(screen.getByLabelText(/Industry type/), 'manufacturing');
    const logo = new File(['logo'], 'logo.png', { type: 'image/png' });
    const stamp = new File(['stamp'], 'stamp.jpg', { type: 'image/jpeg' });
    await user.upload(screen.getByLabelText('Upload Logo'), logo);
    await user.upload(screen.getByLabelText('Upload Company stamp'), stamp);
    await user.click(screen.getByRole('button', { name: /Save and continue to Entities/ }));
    expect(await screen.findByRole('heading', { name: 'Entities' })).toBeVisible();
    expect(post).toHaveBeenCalledTimes(1);
    expect(Object.fromEntries(post.mock.calls[0][1])).toEqual({
      RDHR0000IName: 'Example Ltd',
      ShortName: 'EX',
      IndustryType: 'Manufacturing',
      AddressLine1: 'Example Road',
      PostalCode: '411001',
      City: 'Pune',
      State: 'Maharashtra',
      Country: 'India',
      ManagerName: 'Example Manager',
      EmailAddress: 'office@example.test',
      CIN: 'EX123',
      RDHR0000ILogo: logo,
      Stamp: stamp,
    });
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

  it('switches between sibling sub-entities from the main detail panel', () => {
    render(
      <MemoryRouter>
        <EntitiesPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Expand Kharadi' }));
    fireEvent.click(screen.getByRole('button', { name: 'Shared Services' }));
    const sharedServicesCard = screen
      .getByRole('heading', { name: 'Shared Services' })
      .closest('article');
    fireEvent.click(within(sharedServicesCard).getByRole('button', { name: 'Expand' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Switch sub-entity' }), {
      target: { value: 'finance-hub' },
    });

    expect(screen.getByRole('navigation', { name: 'Entity path' })).toHaveTextContent(
      /Kharadi.*Finance Hub/,
    );
    expect(screen.getByRole('button', { name: 'Finance Hub' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('heading', { name: 'Finance Hub' })).toBeVisible();
    expect(screen.getByText('Sub-entity code')).toBeVisible();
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
    fireEvent.change(screen.getByRole('combobox', { name: 'Switch cell' }), {
      target: { value: 'fleet-control' },
    });
    expect(screen.getByRole('navigation', { name: 'Entity path' })).toHaveTextContent(
      /Operations.*Fleet Control/,
    );
    expect(screen.getByRole('button', { name: 'Fleet Control' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('opens the designation and country/state add panels', async () => {
    const { unmount } = render(
      <MemoryRouter>
        <DesignationsPage />
      </MemoryRouter>,
    );
    expect(screen.getByText('Senior Software Engineer · used by 18 employees')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Eligibility criteria' })).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: 'Salary range (CTC per year) minimum' }),
    ).toHaveValue('12,00,000');
    expect(screen.getByRole('spinbutton', { name: 'Age minimum' })).toHaveValue(23);
    for (const [label, helper] of [
      ['Age', 'Must be 18 or older. Leave blank for no limit.'],
      ['Hiring budget per position', 'Must sit inside the salary range.'],
    ]) {
      const helpText = screen.getByText(helper);
      expect(screen.getAllByText(helper)).toHaveLength(1);
      expect(helpText.closest('.core-range-input')).toBeNull();
      expect(screen.getByLabelText(`${label} minimum`)).toHaveAccessibleDescription(helper);
      expect(screen.getByLabelText(`${label} maximum`)).toHaveAccessibleDescription(helper);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Save designation' }));
    expect(screen.queryByText(/designation changes were not sent or saved/)).toBeNull();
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

  it('shows salary range errors below the inputs and associates them with each field', async () => {
    render(
      <MemoryRouter>
        <DesignationsPage />
      </MemoryRouter>,
    );

    const minimum = screen.getByLabelText('Salary range (CTC per year) minimum');
    const maximum = screen.getByLabelText('Salary range (CTC per year) maximum');
    fireEvent.change(minimum, { target: { value: '0' } });
    fireEvent.change(maximum, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save designation' }));

    const errors = await screen.findAllByText('Enter a positive salary amount.');
    expect(errors).toHaveLength(2);
    expect(errors.every((error) => !error.closest('.core-range-input'))).toBe(true);
    expect(minimum).toHaveAttribute('aria-invalid', 'true');
    expect(maximum).toHaveAttribute('aria-invalid', 'true');
    expect(minimum).toHaveAccessibleDescription('Enter a positive salary amount.');
    expect(maximum).toHaveAccessibleDescription('Enter a positive salary amount.');
  });
});
