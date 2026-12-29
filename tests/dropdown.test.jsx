import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { dropdownQueryKey, useDropdown } from '@/admin/feature/common/hooks/useDropdown';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('shares options across forms and refreshes them on invalidation', async () => {
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
    data: { Success: true, Data: { Department: [{ Id: 8, Name: 'Engineering' }] } },
  });
  const client = createQueryClient();
  const wrapper = ({ children }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const first = renderHook(() => useDropdown('Department'), { wrapper });
  const second = renderHook(() => useDropdown('Department'), { wrapper });

  await waitFor(() => expect(second.result.current.isSuccess).toBe(true));
  expect(first.result.current.data).toEqual([{ value: '8', label: 'Engineering' }]);
  expect(second.result.current.data).toEqual(first.result.current.data);
  expect(post).toHaveBeenCalledTimes(1);

  await client.invalidateQueries({ queryKey: dropdownQueryKey('Department') });
  expect(post).toHaveBeenCalledTimes(2);
});

it('exposes an error for an invalid dropdown response', async () => {
  vi.spyOn(apiClient, 'post').mockResolvedValue({
    data: { Success: true, Data: { Grade: [{ Id: 0, Name: 'Invalid' }] } },
  });
  const client = createQueryClient();
  const { result } = renderHook(() => useDropdown('Grade'), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.error.message).toBe('Invalid grade options response.');
});

it('maps employee names, duplicate names, and missing names with distinct IDs', async () => {
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
    data: {
      Success: true,
      Data: {
        AllEmployee: [
          { Id: 1, Name: 'Alex' },
          { Id: 2, Name: 'Alex' },
          { Id: 3, Name: null },
        ],
      },
    },
  });
  const client = createQueryClient();
  const { result } = renderHook(() => useDropdown('AllEmployee'), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toEqual([
    { value: '1', label: 'Alex (ID: 1)' },
    { value: '2', label: 'Alex (ID: 2)' },
    { value: '3', label: 'Employee ID: 3' },
  ]);
  expect(post).toHaveBeenCalledWith(
    '/payroll/Dropdown/GetDropdowns',
    { Names: ['AllEmployee'] },
    expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
  );
});
