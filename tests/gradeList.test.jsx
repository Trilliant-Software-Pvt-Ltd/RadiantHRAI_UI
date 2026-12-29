import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GradesPage from '@/admin/feature/core-settings/pages/GradesPage';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';
import { normalizeApiError } from '@/core/errors/apiError';
import { useAuthStore } from '@/core/auth/authStore';
import { clearSessionProfile, storeSessionProfile } from '@/core/auth/sessionProfile';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

function renderPage() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <MemoryRouter>
          <GradesPage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

const grades = [
  {
    RDHR0000XVIIID_Encrypted: 'first',
    RDHR0000XVIIName: 'Senior',
    RDHR0000XVIIDescription: 'Senior grade',
    IsDeactivated: null,
  },
  {
    RDHR0000XVIIID_Encrypted: 'second',
    RDHR0000XVIIName: 'Junior',
    RDHR0000XVIIDescription: 'Junior grade',
    IsDeactivated: null,
  },
];

beforeEach(() => {
  const user = { employeeId: 42, name: 'Test User', sourceId: 'WEB' };
  useAuthStore.setState({ user });
  storeSessionProfile(user);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearSessionProfile();
});

describe('Grade list binding', () => {
  it('shows designation counts and preserves zero and missing counts', async () => {
    const records = [
      { ...grades[0], DesignationCount: '2' },
      { ...grades[1], DesignationCount: '0' },
      {
        ...grades[0],
        RDHR0000XVIIID_Encrypted: 'third',
        RDHR0000XVIIName: 'Lead',
        DesignationCount: '1',
      },
      {
        ...grades[1],
        RDHR0000XVIIID_Encrypted: 'fourth',
        RDHR0000XVIIName: 'Trainee',
        DesignationCount: null,
      },
    ];
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: records });
    renderPage();
    const list = screen.getByRole('region', { name: 'Grades' });
    const senior = await within(list).findByText('Senior');
    expect(
      within(senior.closest('.core-grade-list__item')).getByText('2 designations'),
    ).toBeVisible();
    expect(
      within(within(list).getByText('Junior').closest('.core-grade-list__item')).getByText(
        '0 designations',
      ),
    ).toBeVisible();
    expect(
      within(within(list).getByText('Lead').closest('.core-grade-list__item')).getByText(
        '1 designation',
      ),
    ).toBeVisible();
    expect(
      within(within(list).getByText('Trainee').closest('.core-grade-list__item')).getByText(
        'Designation count unavailable',
      ),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Delete grade Senior' })).toBeEnabled();
  });

  it('reports an invalid designation count as a list response error', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [{ ...grades[0], DesignationCount: '-1' }],
    });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid grade list response.');
  });

  it('displays and searches the API grades with delete available', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: grades });
    const post = vi.spyOn(apiClient, 'post');
    renderPage();
    const list = screen.getByRole('region', { name: 'Grades' });
    expect(await within(list).findByText('Senior')).toBeVisible();
    expect(within(list).getByText('Junior')).toBeVisible();
    expect(within(list).getAllByText('Designation count unavailable')).toHaveLength(2);
    expect(get).toHaveBeenCalledWith(
      '/core-settings/Grade/GetAllGrade',
      expect.objectContaining({ signal: expect.any(AbortSignal), withCredentials: false }),
    );
    expect(screen.getByRole('button', { name: 'Edit grade Senior' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Delete grade Senior' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Save grade' })).toBeEnabled();
    await user.type(screen.getByRole('searchbox', { name: 'Search grades' }), 'jun');
    expect(screen.getByText('Junior')).toBeVisible();
    expect(screen.queryByText('Senior')).not.toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: 'Search grades' }), ' missing');
    expect(screen.getByText('No grades match your search.')).toBeVisible();
    await user.type(screen.getByRole('textbox', { name: 'Grade name' }), 'New');
    await user.click(screen.getByRole('button', { name: /Add grade/ }));
    expect(screen.getByRole('textbox', { name: 'Grade name' })).toHaveValue('');
    expect(post).not.toHaveBeenCalled();
  });

  it('requires confirmation and deletes the selected grade with its encoded ID', async () => {
    const user = userEvent.setup();
    const selected = { ...grades[0], RDHR0000XVIIID_Encrypted: 'first/id' };
    const get = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce({ data: [selected, grades[1]] })
      .mockResolvedValue({ data: [grades[1]] });
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { Message: 'Record deleted successfully', Icon: 'success' },
    });
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Edit grade Senior' }));
    await user.click(screen.getByRole('button', { name: 'Delete grade Senior' }));
    let dialog = screen.getByRole('dialog', { name: 'Delete Senior?' });
    expect(patch).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(patch).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Delete grade Senior' }));
    dialog = screen.getByRole('dialog', { name: 'Delete Senior?' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await screen.findByText('Record deleted successfully')).toBeVisible();
    expect(patch).toHaveBeenCalledWith('/core-settings/Grade/DeleteGrade/first%2Fid', undefined, {
      withCredentials: false,
    });
    expect(get).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('Senior')).not.toBeInTheDocument();
    expect(screen.getByText('Junior')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Add grade' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Grade name' })).toHaveValue('');
  });

  it.each([
    ['rejected', { Message: 'Grade cannot be deleted', Icon: 'error' }, 'Grade cannot be deleted'],
    ['unconfirmed', {}, 'Grade deletion was not confirmed'],
  ])('keeps the grade and edit draft when deletion is %s', async (_, response, message) => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: grades });
    vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: response });
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Edit grade Senior' }));
    await user.clear(screen.getByRole('textbox', { name: 'Grade name' }));
    await user.type(screen.getByRole('textbox', { name: 'Grade name' }), 'Draft');
    await user.click(screen.getByRole('button', { name: 'Delete grade Senior' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Senior?' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('textbox', { name: 'Grade name' })).toHaveValue('Draft');
    expect(screen.getByText('Senior')).toBeVisible();
    expect(get).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Record deleted successfully')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  });

  it('blocks duplicate delete requests and keeps the dialog open on transport failure', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: grades });
    let rejectDelete;
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectDelete = reject;
        }),
    );
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Delete grade Junior' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Junior?' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(within(dialog).getByRole('button', { name: 'Please wait...' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(patch).toHaveBeenCalledTimes(1);
    rejectDelete(new Error('Delete unavailable'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Delete unavailable');
    expect(within(dialog).getByRole('button', { name: 'Yes, delete' })).toBeEnabled();
    expect(screen.getByText('Junior')).toBeVisible();
  });

  it('edits the selected grade and sends its encrypted ID and current session metadata', async () => {
    const user = userEvent.setup();
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: grades });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Grade update accepted by server', Icon: 'success' },
    });
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Edit grade Junior' }));
    expect(screen.getByRole('heading', { name: 'Edit grade' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Grade name' })).toHaveValue('Junior');
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Junior grade');
    await user.clear(screen.getByRole('textbox', { name: 'Grade name' }));
    await user.type(screen.getByRole('textbox', { name: 'Grade name' }), 'Updated');
    const started = Date.now();
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(await screen.findByText('Grade update accepted by server')).toBeVisible();
    expect(post).toHaveBeenCalledWith(
      '/core-settings/Grade/CreateGrade',
      {
        RDHR0000XVIIID_Encrypted: 'second',
        IsDeactivated: false,
        CreatedByUser: 'Test User',
        CreatedDate: expect.any(String),
        SourceID: 'WEB',
        RDHR0000XVIIName: 'Updated',
        RDHR0000XVIIDescription: 'Junior grade',
      },
      { withCredentials: false, errorMessageField: 'Message' },
    );
    const date = post.mock.calls[0][1].CreatedDate;
    expect(new Date(date).toISOString()).toBe(date);
    expect(Date.parse(date)).toBeGreaterThanOrEqual(started);
    expect(Date.parse(date)).toBeLessThanOrEqual(Date.now());
    expect(get).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('heading', { name: 'Add grade' })).toBeVisible();
  });

  it('validates and creates a new grade with a null encrypted ID', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: grades });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Message: 'Record created successfully', Icon: 'success' },
    });
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Edit grade Senior' }));
    await user.click(screen.getByRole('button', { name: '＋ Add grade' }));
    expect(screen.getByRole('textbox', { name: 'Grade name' })).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(await screen.findByText('Enter a grade name.')).toBeVisible();
    expect(post).not.toHaveBeenCalled();
    await user.type(screen.getByRole('textbox', { name: 'Grade name' }), 'New');
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'New grade');
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(await screen.findByText('Record created successfully')).toBeVisible();
    expect(post.mock.calls[0][1]).toEqual({
      RDHR0000XVIIID_Encrypted: null,
      IsDeactivated: false,
      CreatedByUser: 'Test User',
      CreatedDate: expect.any(String),
      SourceID: 'WEB',
      RDHR0000XVIIName: 'New',
      RDHR0000XVIIDescription: 'New grade',
    });
  });

  it.each([
    ['rejected', { Message: 'Grade rejected', Icon: 'error' }, 'Grade rejected'],
    ['unconfirmed', {}, 'Grade save was not confirmed'],
  ])('retains the selected edit on a %s response', async (_, response, message) => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: grades });
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: response });
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Edit grade Senior' }));
    await user.clear(screen.getByRole('textbox', { name: 'Grade name' }));
    await user.type(screen.getByRole('textbox', { name: 'Grade name' }), 'Draft');
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('textbox', { name: 'Grade name' })).toHaveValue('Draft');
    expect(screen.getByRole('heading', { name: 'Edit grade' })).toBeVisible();
  });

  it('shows the 400 response message in a toast and retains the edit', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: grades });
    const error = normalizeApiError({
      config: { errorMessageField: 'Message' },
      response: {
        status: 400,
        data: { Message: 'This grade name is already registered', Icon: 'error' },
      },
    });
    vi.spyOn(apiClient, 'post').mockRejectedValue(error);
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Edit grade Senior' }));
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    const notifications = screen.getByLabelText('Notifications');
    expect(await within(notifications).findByRole('alert')).toHaveTextContent(
      'This grade name is already registered',
    );
    const form = screen.getByRole('textbox', { name: 'Grade name' }).closest('form');
    expect(within(form).queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Grade name' })).toHaveValue('Senior');
    expect(screen.getByRole('heading', { name: 'Edit grade' })).toBeVisible();
  });

  it('prevents saves without session metadata and retains the draft', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: grades });
    const post = vi.spyOn(apiClient, 'post');
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Edit grade Senior' }));
    clearSessionProfile();
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('saved session profile is missing');
    expect(screen.getByRole('textbox', { name: 'Grade name' })).toHaveValue('Senior');
    expect(post).not.toHaveBeenCalled();
  });

  it('prevents duplicate submissions while a save is pending and retains the draft on error', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: grades });
    let rejectSave;
    const post = vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectSave = reject;
        }),
    );
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Edit grade Senior' }));
    await user.click(screen.getByRole('button', { name: 'Save grade' }));
    expect(screen.getByRole('button', { name: 'Please wait...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Edit grade Junior' })).toBeDisabled();
    expect(post).toHaveBeenCalledTimes(1);
    rejectSave(new Error('Save unavailable'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Save unavailable');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save grade' })).toBeEnabled());
    expect(screen.getByRole('textbox', { name: 'Grade name' })).toHaveValue('Senior');
  });

  it('shows loading and errors, and retries to an empty list', async () => {
    const user = userEvent.setup();
    let reject;
    const get = vi.spyOn(apiClient, 'get').mockImplementationOnce(
      () =>
        new Promise((_, rejectRequest) => {
          reject = rejectRequest;
        }),
    );
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Loading grades...');
    reject(new Error('Grades unavailable'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Grades unavailable');
    expect(screen.queryByText('No grades found.')).not.toBeInTheDocument();
    get.mockResolvedValueOnce({ data: [] });
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No grades found.')).toBeVisible();
  });

  it.each([
    ['non-array response', {}],
    ['duplicate encrypted IDs', [grades[0], grades[0]]],
    ['missing grade name', [{ ...grades[0], RDHR0000XVIIName: null }]],
  ])('reports an invalid %s without showing an empty list', async (_, response) => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: response });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid grade list response.');
    expect(screen.queryByText('No grades found.')).not.toBeInTheDocument();
  });
});
