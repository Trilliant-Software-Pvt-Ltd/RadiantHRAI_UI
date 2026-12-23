import { cleanup, render as rtlRender, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import RoleAndAccess from '@/admin/feature/authorization/roleAndAccess';
import AuthorizationMappingPage from '@/admin/feature/authorization/AuthorizationMappingPage';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

function render(ui) {
  return rtlRender(ui, { wrapper: ToastProvider });
}

function renderPreview() {
  return render(
    <MemoryRouter>
      <RoleAndAccess />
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
          <Route
            path="/authorization/entity-mapping"
            element={<AuthorizationMappingPage mappingType="entity" />}
          />
          <Route
            path="/authorization/employee-mapping"
            element={<AuthorizationMappingPage mappingType="employee" />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Entity Mapping' })).toBeVisible();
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
  });

  it('filters roles by status using the shared select', async () => {
    const user = userEvent.setup();
    renderPreview();
    await user.click(screen.getByRole('combobox', { name: 'Filter roles by status' }));
    await user.click(screen.getByRole('option', { name: 'Inactive' }));
    expect(screen.getByRole('button', { name: /^HR Executive/ })).toBeVisible();
    expect(screen.queryByRole('button', { name: /^HR Manager/ })).not.toBeInTheDocument();
  });

  it('keeps unsaved module changes per role and supports saving and discarding', async () => {
    const user = userEvent.setup();
    const { unmount } = renderPreview();
    await user.click(screen.getByRole('checkbox', { name: 'Sub Entity' }));
    expect(screen.getByText('Unsaved changes')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /^Basic/ }));
    await user.click(screen.getByRole('button', { name: /^HR Manager/ }));
    expect(screen.getByRole('checkbox', { name: 'Sub Entity' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(screen.getByRole('status')).toHaveTextContent('Actual access has not changed');
    await user.click(screen.getByRole('checkbox', { name: 'Sub Entity' }));
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(screen.getByRole('checkbox', { name: 'Sub Entity' })).toBeChecked();
    unmount();
    renderPreview();
    expect(screen.getByRole('checkbox', { name: 'Sub Entity' })).not.toBeChecked();
  });

  it('updates preview permission and employee assignments independently', async () => {
    const user = userEvent.setup();
    renderPreview();
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    await user.click(screen.getByRole('radio', { name: /Owner/ }));
    expect(screen.getByRole('radio', { name: /Read and Write/ })).not.toBeChecked();
    await user.click(screen.getByRole('tab', { name: /User Assignment/ }));
    await user.type(screen.getByRole('searchbox', { name: 'Search sample employees' }), 'Taylor');
    await user.click(screen.getByRole('button', { name: 'Select all' }));
    expect(screen.getByRole('checkbox', { name: 'Taylor Reed' })).toBeChecked();
    expect(screen.getByText('1 sample employees selected.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    expect(screen.getByRole('radio', { name: /Owner/ })).toBeChecked();
  });

  it('validates, creates, filters and deletes preview roles', async () => {
    const user = userEvent.setup();
    renderPreview();
    await user.click(screen.getByRole('button', { name: 'Create New Role' }));
    let dialog = screen.getByRole('dialog', { name: 'Create New Role' });
    await user.click(within(dialog).getByRole('button', { name: 'Create role' }));
    expect(await within(dialog).findByText('Enter a role name.')).toBeVisible();
    await user.type(within(dialog).getByRole('textbox', { name: /Role name/ }), 'Sample Auditor');
    await user.click(within(dialog).getByRole('button', { name: 'Create role' }));
    expect(await screen.findByRole('button', { name: /Sample Auditor/ })).toBeVisible();
    expect(screen.getByText('Preview role created')).toBeVisible();
    await user.type(screen.getByRole('searchbox', { name: 'Search roles' }), 'Sample Auditor');
    expect(screen.getByRole('button', { name: /Sample Auditor/ })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Delete Role' }));
    dialog = screen.getByRole('dialog', { name: 'Delete role?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete role' }));
    expect(screen.getByText('No roles found.')).toBeVisible();
  });
});
