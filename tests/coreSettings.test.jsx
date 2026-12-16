import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CountriesStatesPage,
  DepartmentsPage,
  DesignationsPage,
} from '@/admin/feature/core-settings/pages/SetupCatalogPages';
import EntitiesPage from '@/admin/feature/core-settings/pages/EntitiesPage';
import CompanyProfilePage from '@/admin/feature/core-settings/pages/CompanyProfilePage';
import SetupOverviewPage from '@/admin/feature/core-settings/pages/SetupOverviewPage';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { useThemeStore } from '@/core/theme/themeStore';

describe('Core Settings screens', () => {
  afterEach(cleanup);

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
    fireEvent.click(screen.getByRole('button', { name: 'AI Copilot' }));
    expect(screen.getByRole('status')).toHaveTextContent('AI Copilot is not available');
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

  it('highlights the current profile section and reports that changes are not saved', async () => {
    render(
      <MemoryRouter initialEntries={['/core-settings/company-profile#profile-4']}>
        <CompanyProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/No GST registry lookup was performed/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    const sectionNavigation = screen.getByRole('navigation', { name: 'Company profile sections' });
    const branding = within(sectionNavigation).getByRole('link', { name: 'Branding' });
    expect(branding).toHaveAttribute('aria-current', 'location');

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => {
      expect(
        screen.getByText('Preview only: profile changes were not sent or saved.'),
      ).toBeVisible();
    });
  });

  it('keeps state tax toggles local and reports that they are not saved', () => {
    render(<CountriesStatesPage />);

    const professionalTax = screen.getByRole('switch', {
      name: 'Professional tax for Maharashtra',
    });
    expect(professionalTax).toBeChecked();
    fireEvent.click(professionalTax);

    expect(professionalTax).not.toBeChecked();
    expect(screen.getByRole('status')).toHaveTextContent('not saved');
  });

  it('opens the entity drawer and clearly reports preview-only submission', async () => {
    render(
      <MemoryRouter>
        <EntitiesPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Add entity/ }));
    expect(screen.getByRole('dialog', { name: 'Add entity' })).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('e.g. Baner'), {
      target: { value: 'Central office' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. NWL-PUN'), {
      target: { value: 'NWL-CEN' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Same address as organization' }));
    fireEvent.change(screen.getByLabelText(/Phone number/), { target: { value: '1234567890' } });
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'test@example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save entity' }));

    await waitFor(() => {
      expect(screen.getAllByRole('status')[0]).toHaveTextContent('was not added or saved');
    });
  });

  it('shows sub-entities for the selected entity and opens the add panel', () => {
    render(
      <MemoryRouter>
        <EntitiesPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('region', { name: 'Sample setup progress' })).toHaveTextContent(
      'Structure builder',
    );
    const table = screen.getByRole('table', { name: 'Sample sub-entities' });
    expect(within(table).getByText('Product Engineering')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Kharadi/ }));
    expect(within(table).getByText('Shared Services')).toBeInTheDocument();
    expect(within(table).queryByText('Product Engineering')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '＋ Add' }));
    expect(screen.getByRole('dialog', { name: 'Add sub-entity' })).toHaveTextContent(
      'Under Kharadi',
    );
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

  it('shows sample sub-departments and reports that additions are not saved', () => {
    render(
      <MemoryRouter>
        <DepartmentsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('region', { name: 'Sample setup progress' })).toHaveTextContent(
      'Team mapper',
    );
    expect(screen.getByRole('table', { name: 'Sample sub-departments' })).toHaveTextContent(
      'Frontend',
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'New sub-department name' }), {
      target: { value: 'Design' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add', exact: true }));
    expect(
      screen.getByText('Preview only: the sub-department was not added or saved.'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Add both' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(/Example suggestions/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Finance/ }));
    expect(
      screen.getByText('Sub-department details are unavailable in this preview.'),
    ).toBeVisible();
  });

  it('opens the designation and country/state add panels', () => {
    const { unmount } = render(<DesignationsPage />);
    fireEvent.click(screen.getByRole('button', { name: /Add designation/ }));
    expect(screen.getByRole('dialog', { name: 'Add designation' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close panel' }));
    unmount();

    render(<CountriesStatesPage />);
    fireEvent.click(screen.getByRole('button', { name: /Add country/ }));
    expect(screen.getByRole('dialog', { name: 'Add country' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close panel' }));
    fireEvent.click(screen.getByRole('button', { name: /Add state/ }));
    expect(screen.getByRole('dialog', { name: 'Add state' })).toBeInTheDocument();
  });
});
