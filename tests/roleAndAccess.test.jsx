import { cleanup, render as rtlRender, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RoleAndAccessPage from '@/admin/feature/authorization/pages/RoleAndAccessPage';
import EntityMappingPage from '@/admin/feature/authorization/pages/EntityMappingPage';
import EmployeeMappingPage from '@/admin/feature/authorization/pages/EmployeeMappingPage';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

vi.mock('@/admin/feature/authorization/components/ModuleAccess', () => ({
  ModuleAccess: () => null,
}));

vi.mock('@/admin/feature/authorization/hooks/useRoles', async () => {
  const { previewRoles } = await import('@/admin/feature/authorization/data/roleAccessPreviewData');
  return {
    useRoleList: () => ({
      data: previewRoles.map((role) => ({
        ...role,
        permissionEnabled: false,
        employeeCount: role.employees?.length ?? 0,
      })),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    }),
    useCreateRole: () => ({ isPending: false, error: null, reset: vi.fn() }),
    useUpdateRole: () => ({ isPending: false, error: null, reset: vi.fn() }),
    useDeleteRole: () => ({ isPending: false, error: null, reset: vi.fn() }),
    useUpdateRolePermission: () => ({ isPending: false }),
    useRoleUsers: () => ({ data: undefined, isFetching: false, isError: false }),
    useAssignRoleEmployees: () => ({}),
    useRefreshRoleUsers: () => vi.fn(),
  };
});

function render(ui) {
  return rtlRender(ui, { wrapper: ToastProvider });
}

function renderPreview() {
  return render(
    <MemoryRouter>
      <RoleAndAccessPage />
    </MemoryRouter>,
  );
}

describe('role and access preview', () => {
  afterEach(cleanup);

  it('shows authorization progress and page header without summary cards', () => {
    renderPreview();
    expect(screen.queryByText('Total Roles')).not.toBeInTheDocument();
    expect(screen.queryByText('Total Users')).not.toBeInTheDocument();
    expect(screen.queryByText('Total Modules')).not.toBeInTheDocument();
    expect(screen.queryByText('Permission Levels')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Role and Access' })).toBeVisible();
    expect(
      screen.getByText('Create roles, assign module access and manage permissions with ease.'),
    ).toBeVisible();
    expect(
      screen.queryByText('Sample data; changes are temporary and do not affect actual access.'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Authorization sections' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    );
    expect(screen.getByRole('button', { name: 'Create New Role' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Roles' })).toBeVisible();
  });

  it('moves from entity mapping to employee mapping using the progress navigation', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/authorization/entity-mapping']}>
        <Routes>
          <Route path="/authorization/entity-mapping" element={<EntityMappingPage />} />
          <Route path="/authorization/employee-mapping" element={<EmployeeMappingPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Entity Mapping' })).toBeVisible();
    expect(screen.getByRole('table', { name: 'Entity mappings' })).toBeVisible();
    expect(
      within(screen.getByRole('table', { name: 'Entity mappings' })).getByText(
        'Radiant Technologies Pvt. Ltd.',
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole('table', { name: 'Entity mappings' })).getAllByRole('row')[1],
    ).toHaveTextContent('Radiant Technologies Pvt. Ltd.');
    expect(screen.getByText('Showing 1 to 10 of 12 entries')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Entity Details' })).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Authorization sections' })).toHaveAttribute(
      'aria-valuenow',
      '2',
    );
    await user.click(screen.getByRole('button', { name: 'Next: Employee Mapping' }));
    expect(screen.getByRole('heading', { name: 'Employee Mapping' })).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Authorization sections' })).toHaveAttribute(
      'aria-valuenow',
      '3',
    );
    expect(screen.getByText('No employee mappings')).toBeVisible();
  });

  it('filters the entity mapping preview and resets the filters', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/authorization/entity-mapping']}>
        <EntityMappingPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(screen.getByRole('option', { name: 'Inactive' }));
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const table = screen.getByRole('table', { name: 'Entity mappings' });
    expect(within(table).getByText('Finance')).toBeVisible();
    expect(within(table).queryByText('Engineering')).not.toBeInTheDocument();
    expect(screen.getByText('Showing 1 to 2 of 2 entries')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByText('Showing 1 to 10 of 12 entries')).toBeVisible();
    expect(
      within(screen.getByRole('table', { name: 'Entity mappings' })).getByText('Engineering'),
    ).toBeVisible();
  });

  it('updates entity details when selecting a row and supports pagination', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/authorization/entity-mapping']}>
        <EntityMappingPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'View Pune Head Office' }));
    expect(screen.getByText('Primary office location in Pune')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('Showing 11 to 12 of 12 entries')).toBeVisible();
    expect(
      within(screen.getByRole('table', { name: 'Entity mappings' })).getByText('Compliance Review'),
    ).toBeVisible();
  });

  it('opens the mapping details overlay from an entity edit button', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/authorization/entity-mapping']}>
        <EntityMappingPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Edit Radiant Technologies Pvt. Ltd.' }));
    expect(screen.getByRole('dialog', { name: 'Mapping Details' })).toBeVisible();
    const employeeSelect = screen.getByRole('button', { name: 'Select Employee(s)' });
    expect(employeeSelect).toBeVisible();
    expect(screen.queryByRole('textbox', { name: 'Search Employee' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Search Employee' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Organization/ })).toBeVisible();
    expect(
      within(screen.getByRole('dialog', { name: 'Mapping Details' })).queryByRole('combobox', {
        name: /Entity Type/,
      }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Mapping Entity' })).toBeVisible();
    expect(
      screen
        .getByRole('combobox', { name: /Organization/ })
        .compareDocumentPosition(employeeSelect) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen
        .getByRole('combobox', { name: 'Mapping Entity' })
        .compareDocumentPosition(employeeSelect) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Access Role' })).toBeVisible();
    expect(
      screen.getByRole('switch', { name: /This will be set as default entity/ }),
    ).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Indefinite' })).not.toBeChecked();
    expect(
      screen
        .getByLabelText(/^Effective To/)
        .compareDocumentPosition(screen.getByRole('checkbox', { name: 'Indefinite' })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: 'Indefinite' }));
    expect(screen.getByLabelText(/^Effective To/)).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'Indefinite' }));
    expect(screen.getByLabelText(/^Effective To/)).toBeEnabled();
    expect(screen.queryByRole('textbox', { name: 'Notes' })).not.toBeInTheDocument();
  });

  it('keeps preview entities unfiltered when selecting an organization', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/authorization/entity-mapping']}>
        <EntityMappingPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Edit Radiant Technologies Pvt. Ltd.' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Mapping Details' }));
    await user.click(dialog.getByRole('combobox', { name: /Organization/ }));
    await user.click(dialog.getByRole('option', { name: 'Northwind Logistics' }));
    await user.click(dialog.getByRole('combobox', { name: 'Mapping Entity' }));
    await user.click(dialog.getByRole('option', { name: 'Product Development' }));
    expect(dialog.getByRole('combobox', { name: 'Mapping Entity' })).toHaveTextContent(
      'Product Development',
    );
    expect(dialog.getByRole('region', { name: 'Selected Entity Details' })).toHaveTextContent(
      '120',
    );
    await user.click(dialog.getByRole('button', { name: 'Reset' }));
    expect(dialog.getByRole('combobox', { name: /Organization/ })).toHaveTextContent(
      'Select organization',
    );
    expect(dialog.getByRole('combobox', { name: 'Mapping Entity' })).toHaveTextContent(
      'Radiant Technologies Pvt. Ltd.',
    );
  });

  it('selects and removes multiple preview employees', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/authorization/entity-mapping']}>
        <EntityMappingPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Edit Radiant Technologies Pvt. Ltd.' }));
    await user.click(screen.getByRole('button', { name: 'Select Employee(s)' }));
    await user.click(screen.getByRole('checkbox', { name: 'Alex Morgan' }));
    await user.click(screen.getByRole('checkbox', { name: 'Jamie Wilson' }));
    expect(screen.getByRole('checkbox', { name: 'Alex Morgan' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Jamie Wilson' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Remove Alex Morgan' }));
    expect(screen.getByRole('checkbox', { name: 'Alex Morgan' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Jamie Wilson' })).toBeChecked();
    await user.click(
      within(screen.getByRole('dialog', { name: 'Mapping Details' })).getByRole('button', {
        name: 'Reset',
      }),
    );
    expect(screen.queryByRole('button', { name: 'Remove Jamie Wilson' })).not.toBeInTheDocument();
  });

  it('filters roles by status using the shared select', async () => {
    const user = userEvent.setup();
    renderPreview();
    await user.click(screen.getByRole('combobox', { name: 'Filter roles by status' }));
    await user.click(screen.getByRole('option', { name: 'Inactive' }));
    expect(screen.getByRole('button', { name: /^HR Executive/ })).toBeVisible();
    expect(screen.queryByRole('button', { name: /^HR Manager/ })).not.toBeInTheDocument();
  });

  it('keeps a preview permission choice across tabs', async () => {
    const user = userEvent.setup();
    renderPreview();
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    await user.click(screen.getByRole('radio', { name: /Owner/ }));
    expect(screen.getByRole('radio', { name: /Read and Write/ })).not.toBeChecked();
    await user.click(screen.getByRole('tab', { name: /User Assignment/ }));
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    expect(screen.getByRole('radio', { name: /Owner/ })).toBeChecked();
  });

  it('validates creation, filters roles and cancels deletion', async () => {
    const user = userEvent.setup();
    renderPreview();
    await user.click(screen.getByRole('button', { name: 'Create New Role' }));
    let dialog = screen.getByRole('dialog', { name: 'Create New Role' });
    await user.click(within(dialog).getByRole('button', { name: 'Create role' }));
    expect(await within(dialog).findByText('Enter a role name.')).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search roles' }), 'Basic');
    expect(screen.getByRole('button', { name: /^Basic/ })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Delete Role' })).toHaveTextContent('');
    await user.click(screen.getByRole('button', { name: 'Delete Role' }));
    dialog = screen.getByRole('dialog', { name: 'Delete role?' });
    expect(dialog).toHaveTextContent('Are you sure you want to delete Basic?');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: /^Basic/ })).toBeVisible();
  });
});
