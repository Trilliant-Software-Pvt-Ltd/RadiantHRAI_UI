import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EntitiesPage from '@/admin/feature/core-settings/pages/EntitiesPage';
import { createQueryClient } from '@/core/api/queryClient';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

const companies = [
  {
    id: 1,
    name: 'First Company',
    children: [
      {
        id: 'entity:1',
        kind: 'Entity',
        name: 'First Entity',
        children: [
          {
            id: 'sub:1',
            kind: 'Sub-entity',
            name: 'First Sub-entity',
            children: [{ id: 'cell:1', kind: 'Cell', name: 'First Cell', children: [] }],
          },
        ],
      },
      { id: 'entity:2', kind: 'Entity', name: 'Second Entity', children: [] },
    ],
  },
  { id: 2, name: 'Empty Company', children: [] },
];

const unitRecordState = vi.hoisted(() => ({ available: false }));

vi.mock('@/admin/feature/core-settings/hooks/useOrganizationStructure', () => ({
  useOrganizationStructure: () => ({
    organizationUnits: companies,
    loading: false,
    error: null,
    refreshOrganizationStructure: vi.fn(),
  }),
}));

vi.mock('@/admin/feature/core-settings/hooks/useUnitRecord', () => ({
  useUnitRecord: (_organizationId, node) => ({
    record: node && unitRecordState.available ? node : null,
    loading: false,
    error: node && !unitRecordState.available ? 'Details unavailable' : null,
    getRecordForEdit: () => ({ ...node, active: true }),
    refresh: vi.fn(),
  }),
}));

function renderPage() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <MemoryRouter initialEntries={['/entities']}>
          <Routes>
            <Route
              element={<Outlet context={{ selectedOrganization: { encryptedId: 'company' } }} />}
            >
              <Route path="/entities" element={<EntitiesPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
  return within(screen.getByRole('searchbox', { name: 'Search units' }).closest('aside'));
}

afterEach(() => {
  cleanup();
  unitRecordState.available = false;
});

describe('organization entity overview', () => {
  it('lists only the selected organization entities and opens their existing detail view', async () => {
    const user = userEvent.setup();
    const tree = renderPage();
    await user.click(tree.getByRole('button', { name: 'First Company' }));

    const overview = screen.getByRole('region', { name: 'Entities in First Company' });
    expect(within(overview).getByText('2 entities')).toBeVisible();
    expect(within(overview).getByText('1 sub-entity · 1 cell')).toBeVisible();
    expect(within(overview).getByRole('button', { name: 'View Second Entity' })).toBeVisible();
    expect(tree.getByRole('button', { name: 'First Company' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(overview).getByRole('button', { name: 'View First Entity' }));
    expect(screen.getByRole('heading', { name: 'First Entity' })).toBeVisible();
    expect(tree.getByRole('button', { name: 'First Entity' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(tree.getByRole('button', { name: 'Add sub-entity to First Entity' })).toBeVisible();
    expect(tree.getByRole('button', { name: 'Edit First Entity' })).toBeDisabled();
    expect(
      within(tree.getByRole('group', { name: 'First Entity actions' }))
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Edit First Entity', 'Add sub-entity to First Entity', 'Delete First Entity']);
    await user.click(tree.getByRole('button', { name: 'Delete First Entity' }));
    const deleteDialog = screen.getByRole('dialog', { name: 'Delete First Entity?' });
    expect(
      within(deleteDialog).getByText(
        'Are you sure? 1 sub-entity and 1 cell are linked to this entity.',
      ),
    ).toBeVisible();
    await user.click(within(deleteDialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await screen.findByText('Entity not deleted')).toBeVisible();
    expect(tree.getByRole('button', { name: 'First Entity' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(tree.getByRole('button', { name: 'Empty Company' }));
    const emptyOverview = screen.getByRole('region', { name: 'Entities in Empty Company' });
    expect(within(emptyOverview).getByText('0 entities')).toBeVisible();
    expect(within(emptyOverview).getByText(/No entities yet/)).toBeVisible();
    expect(within(emptyOverview).queryByRole('button', { name: 'View First Entity' })).toBeNull();
  });

  it('asks before leaving a dirty form for the organization overview', async () => {
    const user = userEvent.setup();
    const tree = renderPage();
    await user.click(screen.getByRole('button', { name: '＋ Add entity' }));
    await user.type(screen.getByLabelText(/Entity name/), 'Unsaved entity');
    await user.click(tree.getByRole('button', { name: 'First Company' }));

    expect(screen.getByLabelText(/Entity name/)).toHaveValue('Unsaved entity');
    expect(screen.getByText(/Save or discard your changes/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(screen.getByRole('region', { name: 'Entities in First Company' })).toBeVisible();
  });

  it('shows ordered child actions and reports unavailable operations without deleting', async () => {
    const user = userEvent.setup();
    const tree = renderPage();
    const subActions = tree.getByRole('group', { name: 'First Sub-entity actions' });
    expect(
      within(subActions)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Edit First Sub-entity', 'Add cell to First Sub-entity', 'Delete First Sub-entity']);
    expect(
      within(subActions).getByRole('button', { name: 'Edit First Sub-entity' }),
    ).toBeDisabled();
    await user.click(within(subActions).getByRole('button', { name: 'Delete First Sub-entity' }));
    let dialog = screen.getByRole('dialog', { name: 'Delete First Sub-entity?' });
    expect(
      within(dialog).getByText('Are you sure? 1 cell is linked to this sub-entity.'),
    ).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await screen.findByText('Sub-entity not deleted')).toBeVisible();
    expect(tree.getByRole('button', { name: 'First Sub-entity' })).toBeVisible();

    await user.click(tree.getByRole('button', { name: 'Expand First Sub-entity' }));
    const cellActions = tree.getByRole('group', { name: 'First Cell actions' });
    expect(
      within(cellActions)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Edit First Cell', 'Add to First Cell', 'Delete First Cell']);
    await user.click(within(cellActions).getByRole('button', { name: 'Add to First Cell' }));
    expect(screen.getByText('Add is not available for cells')).toBeVisible();
    await user.click(within(cellActions).getByRole('button', { name: 'Delete First Cell' }));
    dialog = screen.getByRole('dialog', { name: 'Delete First Cell?' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await screen.findByText('Cell not deleted')).toBeVisible();
    expect(tree.getByRole('button', { name: 'First Cell' })).toBeVisible();
  });

  it('opens the existing cell creation flow from a sub-entity', async () => {
    const user = userEvent.setup();
    const tree = renderPage();
    await user.click(tree.getByRole('button', { name: 'Add cell to First Sub-entity' }));
    expect(screen.getByRole('heading', { name: 'Add cell' })).toBeVisible();
  });

  it.each([
    ['First Entity', 'Entity'],
    ['First Sub-entity', 'Sub-entity'],
    ['First Cell', 'Cell'],
  ])('keeps tree actions available while editing %s', async (name, kind) => {
    unitRecordState.available = true;
    const user = userEvent.setup();
    const tree = renderPage();
    await user.click(tree.getByRole('button', { name: 'Expand First Sub-entity' }));
    const edit = tree.getByRole('button', { name: `Edit ${name}` });
    expect(edit).toBeDisabled();
    await user.click(tree.getByRole('button', { name }));
    expect(edit).toBeEnabled();
    await user.click(edit);
    expect(screen.getByRole('heading', { name: `Edit ${kind.toLowerCase()}` })).toBeVisible();
    for (const unit of ['First Entity', 'First Sub-entity', 'First Cell']) {
      expect(tree.getByRole('group', { name: `${unit} actions` })).toBeVisible();
    }
    expect(tree.getByRole('button', { name: `Edit ${name}` })).toBeDisabled();

    const nameField = screen.getByLabelText(new RegExp(`^${kind} name`));
    await user.type(nameField, ' updated');
    await user.click(tree.getByRole('button', { name: 'Add sub-entity to First Entity' }));
    expect(screen.getByText(/Save or discard your changes/)).toBeVisible();
    expect(nameField).toHaveValue(`${name} updated`);
  });
});
