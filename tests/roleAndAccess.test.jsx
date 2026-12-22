import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import RoleAndAccess from '@/admin/feature/authorization/roleAndAccess';

function renderPreview() {
  return render(
    <MemoryRouter>
      <RoleAndAccess />
    </MemoryRouter>,
  );
}

describe('role and access preview', () => {
  afterEach(cleanup);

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
    expect(screen.getByRole('note')).toHaveTextContent('do not affect actual access');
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
    await user.type(screen.getByRole('searchbox', { name: 'Search roles' }), 'Sample Auditor');
    expect(screen.getByRole('button', { name: /Sample Auditor/ })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Delete Role' }));
    dialog = screen.getByRole('dialog', { name: 'Delete role?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete role' }));
    expect(screen.getByText('No roles found.')).toBeVisible();
  });
});
