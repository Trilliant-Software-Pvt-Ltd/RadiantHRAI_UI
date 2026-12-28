import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DesignationsPage from '@/admin/feature/core-settings/pages/DesignationPage';
import { apiClient } from '@/core/api/apiClient';
import { createQueryClient } from '@/core/api/queryClient';
import { useAuthStore } from '@/core/auth/authStore';
import { clearSessionProfile, storeSessionProfile } from '@/core/auth/sessionProfile';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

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
    const department = screen.getByRole('combobox', { name: 'Department' });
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
    expect(department).toHaveTextContent('Select...');
    expect(grade).toHaveTextContent('Select...');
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
    expect(await screen.findByText('Designation created')).toBeVisible();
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
      { withCredentials: false },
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
    await screen.findByText('Designation created');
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
    await screen.findByText('Designation created');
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
    expect(screen.queryByText('Designation created')).not.toBeInTheDocument();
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

  it('does not send sample row edits to the real API', async () => {
    const user = userEvent.setup();
    const post = setupPost();
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Save designation' }));
    expect(await screen.findByText('Designation not saved')).toBeVisible();
    expect(post.mock.calls.some(([url]) => url.includes('CreateDesignation'))).toBe(false);
  });
});
