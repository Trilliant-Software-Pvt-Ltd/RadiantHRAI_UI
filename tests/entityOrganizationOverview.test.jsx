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
    record: null,
    loading: false,
    error: node ? 'Details unavailable' : null,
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

afterEach(cleanup);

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
});
