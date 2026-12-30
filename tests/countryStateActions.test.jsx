import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import CountriesStatesPage from '@/admin/feature/core-settings/pages/CountriesAndState';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

vi.mock('@/admin/feature/core-settings/hooks/useCountryStateList', () => {
  const country = { id: '1', name: 'India', isDefault: true };
  const countries = [country];
  const states = [{ id: '2', name: 'Maharashtra' }];
  const mutation = () => ({ mutateAsync: vi.fn() });

  return {
    useCountryList: () => ({ data: countries }),
    useCountryById: () => ({ data: country }),
    useStateList: () => ({ data: states }),
    useStateById: () => ({}),
    useCountryOptions: () => ({ data: countries }),
    useSaveCountry: mutation,
    useSaveState: mutation,
    useDeleteCountry: mutation,
    useDeleteState: mutation,
  };
});

afterEach(cleanup);

it('keeps country and state delete actions icon-only and opens their confirmations', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <ToastProvider>
        <CountriesStatesPage />
      </ToastProvider>
    </MemoryRouter>,
  );

  const countryDelete = screen.getByRole('button', { name: 'Delete country' });
  expect(countryDelete).toHaveTextContent('');
  await user.click(countryDelete);
  const countryDialog = screen.getByRole('dialog', { name: 'Delete India?' });
  await user.click(within(countryDialog).getByRole('button', { name: 'Cancel' }));

  const stateDelete = screen.getByRole('button', { name: 'Delete Maharashtra' });
  expect(stateDelete).toHaveTextContent('');
  await user.click(stateDelete);
  expect(screen.getByRole('dialog', { name: 'Delete Maharashtra?' })).toBeVisible();
});
