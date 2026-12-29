import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DesignationsPage from '@/admin/feature/core-settings/pages/DesignationPage';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';
import { normalizeApiError } from '@/core/errors/apiError';
import { useAuthStore } from '@/core/auth/authStore';
import { clearSessionProfile, storeSessionProfile } from '@/core/auth/sessionProfile';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

const designation = {
  RDHR0000XIIID_Encrypted: 'designation/1',
  RDHR0000XIIName: 'Senior Engineer',
  RDHR0000XIID: 8,
  RDHR0000XVIIID: 5,
  RDHR0000XVIIName: 'L4-Senior',
  Code: 'SSE',
  IsDeactivated: null,
  RecruitmentApplicable: false,
  MinimumAge: 21,
  MaximumAge: 45,
  MinimumExperience: 5,
  MaximumExperience: 7,
  MinimumBudget: 1400000,
  MaximumBudget: 2000000,
  ReferralBonus: 50000,
  ReferralLimit: 35,
  MinSalaryRange: 1200000,
  MaxSalaryRange: 2200000,
  KeyResponsibilities: 'Build systems',
};

function renderPage() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <MemoryRouter>
          <DesignationsPage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

function setupPost(saveResponse = { Message: 'Record created successfully', Icon: 'success' }) {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [designation] });
  return vi.spyOn(apiClient, 'post').mockImplementation((url, body) => {
    if (url === '/payroll/Dropdown/GetDropdowns') {
      const name = body.Names[0];
      return Promise.resolve({
        data: {
          Success: true,
          Data: { [name]: [{ Id: name === 'Department' ? 8 : 5, Name: `${name} option` }] },
        },
      });
    }
    if (url === '/core-settings/Designation/CreateDesignation') {
      return Promise.resolve({ data: saveResponse });
    }
    throw new Error('Unexpected request');
  });
}

async function openForm(user) {
  await user.click(screen.getByRole('button', { name: /Add designation/i }));
  const drawer = screen.getByRole('dialog', { name: 'Add designation' });
  await waitFor(() =>
    expect(within(drawer).getByRole('combobox', { name: /^Department/ })).toBeEnabled(),
  );
  await waitFor(() =>
    expect(within(drawer).getByRole('combobox', { name: /^Level \(grade\)/ })).toBeEnabled(),
  );
  return within(drawer);
}

async function fillRequired(user, form) {
  await user.type(form.getByRole('textbox', { name: /Designation name/ }), 'New Engineer');
  await user.type(form.getByRole('textbox', { name: /Designation code/ }), 'ENG');
  await user.click(form.getByRole('combobox', { name: /^Department/ }));
  await user.click(form.getByRole('option', { name: 'Department option' }));
  await user.click(form.getByRole('combobox', { name: /^Level \(grade\)/ }));
  await user.click(form.getByRole('option', { name: 'Grade option' }));
  await user.type(
    form.getByRole('textbox', { name: 'Salary range (CTC per year) minimum' }),
    '100000',
  );
  await user.type(
    form.getByRole('textbox', { name: 'Salary range (CTC per year) maximum' }),
    '200000',
  );
}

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

describe('Designation create', () => {
  it('loads department and grade options when the page opens', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    renderPage();
    const department = await screen.findByRole('combobox', { name: 'Department' });
    const grade = screen.getByRole('combobox', { name: 'Level (grade)' });
    await waitFor(() => {
      expect(department).toBeEnabled();
      expect(grade).toBeEnabled();
    });
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenCalledWith(
      '/payroll/Dropdown/GetDropdowns',
      { Names: ['Department'] },
      expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
    );
    expect(post).toHaveBeenCalledWith(
      '/payroll/Dropdown/GetDropdowns',
      { Names: ['Grade'] },
      expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
    );
    expect(department).toHaveTextContent('Department option');
    expect(grade).toHaveTextContent('Grade option');
    await user.click(department);
    await user.click(screen.getByRole('option', { name: 'Department option' }));
    await user.click(grade);
    await user.click(screen.getByRole('option', { name: 'Grade option' }));
    expect(department).toHaveTextContent('Department option');
    expect(grade).toHaveTextContent('Grade option');
  });

  it('shows dropdown errors on the main form and retries them', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    post.mockImplementationOnce(() =>
      Promise.resolve({ data: { Success: false, Message: 'Unavailable' } }),
    );
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unavailable');
    expect(screen.getByRole('combobox', { name: 'Department' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Retry dropdowns' }));
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Department' })).toBeEnabled());
    await user.click(screen.getByRole('combobox', { name: 'Department' }));
    expect(screen.getByRole('option', { name: 'Department option' })).toBeVisible();
  });

  it('loads numeric dropdown IDs and sends all entered form values', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    renderPage();
    const form = await openForm(user);
    await fillRequired(user, form);
    await user.type(form.getByRole('spinbutton', { name: 'Age minimum' }), '21');
    await user.type(form.getByRole('spinbutton', { name: 'Age maximum' }), '50');
    await user.type(form.getByRole('spinbutton', { name: 'Experience minimum' }), '2');
    await user.type(form.getByRole('spinbutton', { name: 'Experience maximum' }), '5');
    await user.type(
      form.getByRole('textbox', { name: 'Hiring budget per position minimum' }),
      '110000',
    );
    await user.type(
      form.getByRole('textbox', { name: 'Hiring budget per position maximum' }),
      '180000',
    );
    await user.type(form.getByRole('textbox', { name: 'Referral bonus' }), '5000');
    await user.type(form.getByRole('spinbutton', { name: 'Referral limit' }), '3');
    await user.type(form.getByRole('textbox', { name: 'Key responsibilities' }), 'Build systems');
    await user.click(form.getByRole('button', { name: 'Save designation' }));
    expect(await screen.findByText('Record created successfully')).toBeVisible();
    expect(post).toHaveBeenCalledWith(
      '/payroll/Dropdown/GetDropdowns',
      { Names: ['Department'] },
      expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
    );
    expect(post).toHaveBeenCalledWith(
      '/payroll/Dropdown/GetDropdowns',
      { Names: ['Grade'] },
      expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
    );
    expect(post).toHaveBeenCalledWith(
      '/core-settings/Designation/CreateDesignation',
      {
        RDHR0000XIIID_Encrypted: null,
        IsDeactivated: false,
        CreatedByUser: 'Test User',
        CreatedDate: expect.any(String),
        SourceID: 'WEB',
        RDHR0000XIIName: 'New Engineer',
        RecruitmentApplicable: true,
        MinimumAge: 21,
        MaximumAge: 50,
        MinimumExperience: 2,
        MaximumExperience: 5,
        MinimumBudget: 110000,
        MaximumBudget: 180000,
        ReferralBonus: 5000,
        ReferralLimit: 3,
        RDHR0000XIID: 8,
        RDHR0000XVIIID: 5,
        Code: 'ENG',
        MinSalaryRange: 100000,
        MaxSalaryRange: 200000,
        KeyResponsibilities: 'Build systems',
      },
      { withCredentials: false, errorMessageField: 'Message' },
    );
  });

  it('sends null eligibility fields when off, even if populated with invalid values', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    renderPage();
    const form = await openForm(user);
    await fillRequired(user, form);
    await user.type(form.getByRole('spinbutton', { name: 'Age minimum' }), '-1');
    await user.click(form.getByRole('switch', { name: 'Enable eligibility criteria' }));
    await user.click(form.getByRole('button', { name: 'Save designation' }));
    await screen.findByText('Record created successfully');
    const payload = post.mock.calls.find(([url]) => url.includes('CreateDesignation'))[1];
    expect(payload).toEqual(
      expect.objectContaining({
        RecruitmentApplicable: false,
        MinimumAge: null,
        MaximumAge: null,
        MinimumExperience: null,
        MaximumExperience: null,
        MinimumBudget: null,
        MaximumBudget: null,
        ReferralBonus: null,
        ReferralLimit: null,
      }),
    );
  });

  it('sends blank optional eligibility numbers as null when on', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    renderPage();
    const form = await openForm(user);
    await fillRequired(user, form);
    await user.click(form.getByRole('button', { name: 'Save designation' }));
    await screen.findByText('Record created successfully');
    const payload = post.mock.calls.find(([url]) => url.includes('CreateDesignation'))[1];
    expect(payload).toEqual(
      expect.objectContaining({
        RecruitmentApplicable: true,
        MinimumAge: null,
        MaximumAge: null,
        MinimumExperience: null,
        MaximumExperience: null,
        MinimumBudget: null,
        MaximumBudget: null,
        ReferralBonus: null,
        ReferralLimit: null,
      }),
    );
  });

  it.each([
    [{ Message: 'Rejected', Icon: 'error' }, 'Rejected'],
    [{}, 'Designation save was not confirmed'],
  ])('retains the form when save is rejected or unconfirmed', async (response, message) => {
    const user = userEvent.setup();
    setupPost(response);
    renderPage();
    const form = await openForm(user);
    await fillRequired(user, form);
    await user.click(form.getByRole('button', { name: 'Save designation' }));
    expect(await form.findByRole('alert')).toHaveTextContent(message);
    expect(form.getByRole('textbox', { name: /Designation name/ })).toHaveValue('New Engineer');
    expect(screen.queryByText('Record created successfully')).not.toBeInTheDocument();
  });

  it('shows a 400 response only in a toast and retains the draft', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    const original = post.getMockImplementation();
    const error = normalizeApiError({
      config: { errorMessageField: 'Message' },
      response: {
        status: 400,
        data: { Message: 'This Designation name is already registered', Icon: 'error' },
      },
    });
    post.mockImplementation((url, body, config) =>
      url === '/core-settings/Designation/CreateDesignation'
        ? Promise.reject(error)
        : original(url, body, config),
    );
    renderPage();
    const form = await openForm(user);
    await fillRequired(user, form);
    await user.click(form.getByRole('button', { name: 'Save designation' }));
    expect(
      await within(screen.getByLabelText('Notifications')).findByRole('alert'),
    ).toHaveTextContent('This Designation name is already registered');
    expect(form.queryByRole('alert')).not.toBeInTheDocument();
    expect(form.getByRole('textbox', { name: /Designation name/ })).toHaveValue('New Engineer');
  });

  it('blocks duplicate saves and closing while the request is pending', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    const dropdownHandler = post.getMockImplementation();
    let rejectSave;
    post.mockImplementation((url, body, config) =>
      url.includes('CreateDesignation')
        ? new Promise((_, reject) => {
            rejectSave = reject;
          })
        : dropdownHandler(url, body, config),
    );
    renderPage();
    const form = await openForm(user);
    await fillRequired(user, form);
    await user.click(form.getByRole('button', { name: 'Save designation' }));
    expect(form.getByRole('button', { name: 'Please wait...' })).toBeDisabled();
    await user.click(form.getByRole('button', { name: 'Close panel' }));
    expect(screen.getByRole('dialog', { name: 'Add designation' })).toBeVisible();
    expect(post.mock.calls.filter(([url]) => url.includes('CreateDesignation'))).toHaveLength(1);
    rejectSave(new Error('Service unavailable'));
    expect(await form.findByRole('alert')).toHaveTextContent('Service unavailable');
    expect(form.getByRole('textbox', { name: /Designation name/ })).toHaveValue('New Engineer');
  });

  it('prevents submission for missing selections and invalid ranges', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    renderPage();
    const form = await openForm(user);
    await user.click(form.getByRole('button', { name: 'Save designation' }));
    expect(await form.findAllByText('Select an option.')).toHaveLength(2);
    expect(post.mock.calls.some(([url]) => url.includes('CreateDesignation'))).toBe(false);
    await fillRequired(user, form);
    await user.type(form.getByRole('spinbutton', { name: 'Age minimum' }), '50');
    await user.type(form.getByRole('spinbutton', { name: 'Age maximum' }), '20');
    await user.click(form.getByRole('button', { name: 'Save designation' }));
    expect(await form.findByText('Maximum must be at least the minimum.')).toBeVisible();
    expect(post.mock.calls.some(([url]) => url.includes('CreateDesignation'))).toBe(false);
  });

  it('shows dropdown errors and allows retry without sending a save', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    post.mockImplementationOnce(() =>
      Promise.resolve({ data: { Success: false, Message: 'Unavailable' } }),
    );
    renderPage();
    await user.click(screen.getByRole('button', { name: /Add designation/i }));
    const form = within(screen.getByRole('dialog', { name: 'Add designation' }));
    expect(await form.findByRole('alert')).toHaveTextContent('Unavailable');
    expect(form.getByRole('button', { name: 'Save designation' })).toBeDisabled();
    await user.click(form.getByRole('button', { name: 'Retry dropdowns' }));
    await waitFor(() =>
      expect(form.getByRole('button', { name: 'Save designation' })).toBeEnabled(),
    );
    expect(post.mock.calls.some(([url]) => url.includes('CreateDesignation'))).toBe(false);
  });

  it('rejects dropdown options without valid numeric IDs', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    post.mockImplementationOnce(() =>
      Promise.resolve({ data: { Success: true, Data: { Department: [{ Id: '8', Name: 'HR' }] } } }),
    );
    renderPage();
    await user.click(screen.getByRole('button', { name: /Add designation/i }));
    const form = within(screen.getByRole('dialog', { name: 'Add designation' }));
    expect(await form.findByRole('alert')).toHaveTextContent(
      'Invalid department options response.',
    );
    expect(form.getByRole('button', { name: 'Save designation' })).toBeDisabled();
  });

  it('requires a valid session before saving and keeps the draft', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    renderPage();
    const form = await openForm(user);
    await fillRequired(user, form);
    clearSessionProfile();
    await user.click(form.getByRole('button', { name: 'Save designation' }));
    expect(await form.findByRole('alert')).toHaveTextContent('saved session profile is missing');
    expect(form.getByRole('textbox', { name: /Designation name/ })).toHaveValue('New Engineer');
    expect(post.mock.calls.some(([url]) => url.includes('CreateDesignation'))).toBe(false);
  });

  it('groups the API list by grade ID, including unassigned and duplicate names', async () => {
    const user = userEvent.setup();
    setupPost();
    apiClient.get.mockResolvedValue({
      data: [
        { ...designation, RDHR0000XVIIName: undefined },
        { ...designation, RDHR0000XIIID_Encrypted: 'designation-2', RDHR0000XIIName: 'Other' },
        {
          ...designation,
          RDHR0000XIIID_Encrypted: 'designation-3',
          RDHR0000XVIIID: 2,
          RDHR0000XVIIName: 'L2-Junior',
        },
        {
          ...designation,
          RDHR0000XIIID_Encrypted: 'designation-4',
          RDHR0000XVIIID: null,
          RDHR0000XVIIName: undefined,
          RDHR0000XIIName: 'Ungraded',
        },
      ],
    });
    renderPage();
    expect(await screen.findByText('L4-Senior')).toBeVisible();
    const group = screen.getByText('L4-Senior').closest('.core-designation-group');
    expect(within(group).getByRole('button', { name: 'Senior Engineer' })).toBeVisible();
    expect(within(group).getByRole('button', { name: 'Other' })).toBeVisible();
    expect(
      within(screen.getByText('L2-Junior').closest('.core-designation-group')).getByRole('button', {
        name: 'Senior Engineer',
      }),
    ).toBeVisible();
    expect(
      within(screen.getByText('Unassigned').closest('.core-designation-group')).getByRole(
        'button',
        { name: 'Ungraded' },
      ),
    ).toBeVisible();
    await user.type(screen.getByRole('searchbox', { name: 'Search designations' }), 'ungraded');
    expect(screen.getByText('Unassigned')).toBeVisible();
    expect(screen.queryByText('L4-Senior')).not.toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith(
      '/core-settings/Designation/GetAllDesignation',
      expect.objectContaining({ withCredentials: false, signal: expect.any(AbortSignal) }),
    );
  });

  it('edits the selected API record and preserves disabled eligibility values', async () => {
    const user = userEvent.setup();
    const post = setupPost({ Message: 'Designation update accepted', Icon: 'success' });
    renderPage();
    const name = await screen.findByRole('textbox', { name: /Designation name/ });
    expect(name).toHaveValue('Senior Engineer');
    expect(
      screen.getByRole('textbox', { name: 'Salary range (CTC per year) minimum' }),
    ).toHaveValue('12,00,000');
    expect(screen.getByRole('combobox', { name: 'Department' })).toHaveTextContent(
      'Department option',
    );
    expect(screen.getByRole('combobox', { name: 'Level (grade)' })).toHaveTextContent(
      'Grade option',
    );
    await user.clear(name);
    await user.type(name, 'Lead Engineer');
    await user.click(screen.getByRole('button', { name: 'Save designation' }));
    expect(await screen.findByText('Designation update accepted')).toBeVisible();
    expect(post).toHaveBeenCalledWith(
      '/core-settings/Designation/CreateDesignation',
      expect.objectContaining({
        RDHR0000XIIID_Encrypted: 'designation/1',
        RDHR0000XIIName: 'Lead Engineer',
        RDHR0000XIID: 8,
        RDHR0000XVIIID: 5,
        IsDeactivated: null,
        RecruitmentApplicable: false,
        MinimumAge: 21,
        MaximumAge: 45,
        MinSalaryRange: 1200000,
        KeyResponsibilities: 'Build systems',
      }),
      { withCredentials: false, errorMessageField: 'Message' },
    );
    expect(apiClient.get).toHaveBeenCalledTimes(2);
  });

  it('shows a 400 edit error only in a toast and retains the edited values', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    const original = post.getMockImplementation();
    const error = normalizeApiError({
      config: { errorMessageField: 'Message' },
      response: {
        status: 400,
        data: { Message: 'This Designation name is already registered', Icon: 'error' },
      },
    });
    post.mockImplementation((url, body, config) =>
      url === '/core-settings/Designation/CreateDesignation'
        ? Promise.reject(error)
        : original(url, body, config),
    );
    renderPage();
    const name = await screen.findByRole('textbox', { name: /Designation name/ });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save designation' })).toBeEnabled(),
    );
    await user.clear(name);
    await user.type(name, 'Draft name');
    await user.click(screen.getByRole('button', { name: 'Save designation' }));
    expect(
      await within(screen.getByLabelText('Notifications')).findByRole('alert'),
    ).toHaveTextContent('This Designation name is already registered');
    expect(within(name.closest('form')).queryByRole('alert')).not.toBeInTheDocument();
    expect(name).toHaveValue('Draft name');
  });

  it('edits the chosen record when two designations share a name', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    apiClient.get.mockResolvedValue({
      data: [
        designation,
        {
          ...designation,
          RDHR0000XIIID_Encrypted: 'second-id',
          RDHR0000XVIIID: 2,
          RDHR0000XVIIName: 'L2-Junior',
          Code: 'SECOND',
        },
      ],
    });
    renderPage();
    const group = (await screen.findByText('L2-Junior')).closest('.core-designation-group');
    await user.click(within(group).getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('textbox', { name: /Designation code/ })).toHaveValue('SECOND');
    await user.click(screen.getByRole('button', { name: 'Save designation' }));
    expect(await screen.findByText('Record created successfully')).toBeVisible();
    expect(post).toHaveBeenCalledWith(
      '/core-settings/Designation/CreateDesignation',
      expect.objectContaining({ RDHR0000XIIID_Encrypted: 'second-id', RDHR0000XVIIID: 2 }),
      { withCredentials: false, errorMessageField: 'Message' },
    );
  });

  it('allows editing a record with null optional fields without inventing IDs', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    apiClient.get.mockResolvedValue({
      data: [
        {
          ...designation,
          RDHR0000XIID: null,
          RDHR0000XVIIID: null,
          Code: null,
          MinSalaryRange: null,
          MaxSalaryRange: null,
          KeyResponsibilities: null,
        },
      ],
    });
    renderPage();
    const name = await screen.findByRole('textbox', { name: /Designation name/ });
    await user.clear(name);
    await user.type(name, 'Updated');
    await user.click(screen.getByRole('button', { name: 'Save designation' }));
    expect(await screen.findByText('Record created successfully')).toBeVisible();
    expect(post).toHaveBeenCalledWith(
      '/core-settings/Designation/CreateDesignation',
      expect.objectContaining({
        RDHR0000XIID: null,
        RDHR0000XVIIID: null,
        Code: null,
        MinSalaryRange: null,
        MaxSalaryRange: null,
        KeyResponsibilities: null,
      }),
      { withCredentials: false, errorMessageField: 'Message' },
    );
  });

  it('deletes the selected designation using its encrypted ID and refreshes the list', async () => {
    const user = userEvent.setup();
    setupPost();
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(() => {
      apiClient.get.mockResolvedValue({ data: [] });
      return Promise.resolve({ data: { Message: 'Record deleted successfully', Icon: 'success' } });
    });
    renderPage();
    const actions = await screen.findByRole('group', {
      name: 'Senior Engineer designation actions',
    });
    await user.click(within(actions).getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Senior Engineer?' });
    expect(patch).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await screen.findByText('Record deleted successfully')).toBeVisible();
    expect(await screen.findByText('No designations found.')).toBeVisible();
    expect(patch).toHaveBeenCalledExactlyOnceWith(
      '/core-settings/Designation/DeleteDesignation/designation%2F1',
      undefined,
      { withCredentials: false },
    );
  });

  it('shows a delete rejection without removing the designation', async () => {
    const user = userEvent.setup();
    setupPost();
    vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { Message: 'Cannot delete', Icon: 'error' },
    });
    renderPage();
    const actions = await screen.findByRole('group', {
      name: 'Senior Engineer designation actions',
    });
    await user.click(within(actions).getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Cannot delete');
    expect(actions).toBeVisible();
  });

  it('does not send a delete request after cancelling confirmation', async () => {
    const user = userEvent.setup();
    setupPost();
    const patch = vi.spyOn(apiClient, 'patch');
    renderPage();
    const actions = await screen.findByRole('group', {
      name: 'Senior Engineer designation actions',
    });
    await user.click(within(actions).getByRole('button', { name: 'Delete' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(patch).not.toHaveBeenCalled();
    expect(actions).toBeVisible();
  });

  it('shows malformed list errors and allows retry', async () => {
    const user = userEvent.setup();
    setupPost();
    apiClient.get.mockResolvedValueOnce({ data: {} });
    renderPage();
    expect(await screen.findByText('Invalid designation list response.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Senior Engineer' })).toBeVisible();
  });
});
