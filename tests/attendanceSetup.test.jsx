import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import AttendanceSetupPage from '@/admin/feature/attendance/pages/AttendanceSetupPage';

afterEach(cleanup);

describe('attendance setup overview', () => {
  it('shows the reference setup instructions and scope', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(
        'Five steps, done once. They decide how attendance is captured, checked and handed over to payroll.',
      ),
    ).toBeVisible();
    expect(
      screen.getByText('Rules apply to all 3 entities, unless an entity has its own.'),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Start with how employees punch in. Each step takes about 5 to 10 minutes, and you can save a draft at any time.',
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Preview only · Each group needs a shift and a holiday calendar from steps 2 and 4',
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Upload your current shift roster or holiday list. AI assist maps the columns and shows a preview. Nothing is saved until you review it.',
      ),
    ).toBeVisible();
  });

  it('opens the punch methods screen and returns to the setup overview', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    expect(screen.getByRole('heading', { name: 'Punch methods and devices' })).toBeVisible();
    expect(screen.getByText('Step 1 of 5')).toBeVisible();
    expect(
      screen.queryByText('Sample data only. No attendance settings are saved.'),
    ).not.toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Sample punch methods' });
    expect(within(table).getAllByRole('row')).toHaveLength(6);
    expect(within(table).getByText('Main gate biometric')).toBeVisible();
    expect(within(table).getByText('Field QR check-in')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'How attendance is recorded' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Capture methods' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Registered sites' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Location rules' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Security' })).toBeVisible();
    const sectionNav = screen.getByRole('navigation', { name: 'Punch setup sections' });
    for (const name of [
      'How attendance is recorded',
      'Capture methods',
      'Punch methods',
      'Registered sites',
      'Location rules',
      'Security',
    ]) {
      expect(
        within(sectionNav).getByRole('link', { name: `${name} — Not complete` }).firstChild,
      ).not.toHaveClass('is-complete');
    }

    fireEvent.click(screen.getByRole('button', { name: 'Setup overview' }));
    expect(screen.getByRole('heading', { name: 'Set up attendance' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Start with punch methods' })).toBeVisible();
  });

  it('opens the shift groups preview directly from the setup overview', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const finalStep = screen.getByText('Shift groups and employee mapping').closest('article');
    expect(within(finalStep).getByText('Preview')).toBeVisible();
    fireEvent.click(within(finalStep).getByRole('button', { name: 'View preview' }));

    expect(screen.getByText('Step 5 of 5')).toBeVisible();
    expect(screen.getByRole('table', { name: 'Shift groups and employee mapping' })).toBeVisible();
    expect(
      screen.queryByText('Preview only: holiday settings were not saved.'),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Form view' }));
    expect(screen.getByRole('heading', { name: 'Create shift group' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    expect(screen.getByRole('table', { name: 'Shift groups and employee mapping' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Setup overview' }));
    expect(screen.getByRole('heading', { name: 'Set up attendance' })).toBeVisible();
  });

  it('switches between form and list views for punch methods and sites', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    const formView = screen.getByRole('button', { name: 'Form view' });
    const listView = screen.getByRole('button', { name: 'List view' });
    expect(formView).toHaveTextContent('');
    expect(listView).toHaveTextContent('');
    expect(screen.getAllByRole('button', { name: 'Cancel' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'List view' }));

    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save draft' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Save and/ })).not.toBeInTheDocument();
    const methodsTable = screen.getByRole('table', { name: 'Punch methods and devices' });
    expect(within(methodsTable).getByRole('columnheader', { name: 'Verification' })).toBeVisible();
    expect(within(methodsTable).getByText('Main gate biometric')).toBeVisible();
    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Sites' }));
    const sitesTable = screen.getByRole('table', { name: 'Registered sites' });
    expect(within(sitesTable).getByText('Pune Head Office')).toBeVisible();
    expect(within(sitesTable).getByRole('columnheader', { name: 'Location' })).toBeVisible();
    expect(within(sitesTable).getByRole('columnheader', { name: 'Radius' })).toBeVisible();
    expect(within(sitesTable).getByRole('columnheader', { name: 'Devices' })).toBeVisible();
    expect(within(sitesTable).getByRole('columnheader', { name: 'Status' })).toBeVisible();
    expect(within(sitesTable).getAllByText('—')).toHaveLength(6);

    fireEvent.click(screen.getByRole('button', { name: 'Form view' }));
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: 'Cancel' })).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Capture methods' })).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Biometric device' })).toBeChecked();
  });

  it('updates preview ticks after section interaction and clears them for incomplete choices', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    const nav = screen.getByRole('navigation', { name: 'Punch setup sections' });
    const completed = (name) =>
      within(nav).getByRole('link', { name: `${name} — Complete in preview` }).firstChild;
    const incomplete = (name) =>
      within(nav).getByRole('link', { name: `${name} — Not complete` }).firstChild;

    fireEvent.click(screen.getByRole('radio', { name: /Employees punch in and out/ }));
    expect(completed('How attendance is recorded')).toHaveClass('is-complete');
    fireEvent.click(screen.getByRole('switch', { name: 'Biometric device' }));
    expect(completed('Capture methods')).toHaveClass('is-complete');
    fireEvent.click(screen.getByRole('switch', { name: 'Web punch' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Mobile app' }));
    expect(incomplete('Capture methods')).not.toHaveClass('is-complete');
    fireEvent.click(screen.getByRole('switch', { name: 'QR code' }));
    expect(completed('Capture methods')).toHaveClass('is-complete');

    fireEvent.click(screen.getByRole('switch', { name: 'Geo-tagging' }));
    expect(completed('Location rules')).toHaveClass('is-complete');
    fireEvent.click(screen.getByRole('combobox', { name: 'Who can see locations' }));
    fireEvent.click(screen.getByRole('option', { name: 'Select...' }));
    expect(incomplete('Location rules')).not.toHaveClass('is-complete');
    fireEvent.click(screen.getByRole('combobox', { name: 'Who can see locations' }));
    fireEvent.click(screen.getByRole('option', { name: 'HR admin and the reporting manager' }));
    expect(completed('Location rules')).toHaveClass('is-complete');
    fireEvent.click(screen.getByRole('switch', { name: 'One registered phone per employee' }));
    expect(completed('Security')).toHaveClass('is-complete');

    fireEvent.click(screen.getByRole('radio', { name: /No punching, mark exceptions only/ }));
    expect(incomplete('Absence marking')).not.toHaveClass('is-complete');
    fireEvent.click(screen.getByRole('switch', { name: 'Ask employees to confirm their month' }));
    expect(completed('Absence marking')).toHaveClass('is-complete');
    fireEvent.click(screen.getByRole('radio', { name: /Import from another system/ }));
    expect(incomplete('Import settings')).not.toHaveClass('is-complete');
    fireEvent.click(screen.getByRole('combobox', { name: 'How often' }));
    fireEvent.click(screen.getByRole('option', { name: 'Every day' }));
    expect(completed('Import settings')).toHaveClass('is-complete');

    fireEvent.click(screen.getByRole('radio', { name: /Employees punch in and out/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }));
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Switch entity' })).getByRole('button', {
        name: /Kharadi/,
      }),
    );
    expect(incomplete('How attendance is recorded')).not.toHaveClass('is-complete');
    expect(incomplete('Security')).not.toHaveClass('is-complete');
  });

  it('opens punch methods from the setup step and keeps the selected scope', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }));
    fireEvent.click(screen.getByRole('button', { name: /Kharadi/ }));
    const step = screen.getByText('Punch methods and devices').closest('article');
    fireEvent.click(within(step).getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('heading', { name: 'Punch methods and devices' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Entity: Kharadi (preview)' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Setup overview' }));
    expect(screen.getByRole('button', { name: 'Entity: Kharadi (preview)' })).toBeVisible();
  });

  it('opens the shifts list and form editor from the attendance setup flow', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const shiftsStep = screen.getByText('Shifts and attendance rules').closest('article');
    fireEvent.click(within(shiftsStep).getByRole('button', { name: 'Set up' }));

    expect(screen.getByRole('heading', { name: 'Shifts and attendance rules' })).toBeVisible();
    const shiftsTable = screen.getByRole('table', { name: 'Shifts and attendance rules' });
    expect(within(shiftsTable).getByText('Warehouse rotational')).toBeVisible();
    expect(within(shiftsTable).getByText('GEN-KHR · Own rules')).toBeVisible();
    expect(within(shiftsTable).getByText('NGT · Fixed, crosses midnight')).toBeVisible();
    expect(within(shiftsTable).getByText('WRH · Rotates every week')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Form view' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Form view' }));
    expect(screen.getByRole('heading', { name: 'New shift' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'COFF Schedule Settings' })).toBeVisible();
    expect(screen.getByRole('navigation', { name: 'Shift setup sections' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    fireEvent.click(screen.getByRole('button', { name: 'All shifts' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit General' }));
    expect(screen.getByRole('textbox', { name: 'Shift name' })).toHaveValue('General');
    fireEvent.click(screen.getAllByRole('button', { name: 'Save draft' })[0]);
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Preview only: no shift settings were saved.',
      ),
    );
  });

  it('updates the shift form timing and working-day summaries without losing editable values', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const shiftsStep = screen.getByText('Shifts and attendance rules').closest('article');
    fireEvent.click(within(shiftsStep).getByRole('button', { name: 'Set up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit General' }));

    expect(screen.getByText('9h 00m')).toBeVisible();
    expect(screen.getByText('5 working days · Sat, Sun off')).toBeVisible();
    fireEvent.change(screen.getByLabelText(/^Shift end/), { target: { value: '01:00' } });
    expect(screen.getByText('15h 30m')).toBeVisible();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Saturday' }));
    expect(screen.getByText('6 working days · Sun off')).toBeVisible();

    fireEvent.click(screen.getByRole('combobox', { name: 'Break' }));
    fireEvent.click(screen.getByRole('option', { name: 'Custom duration' }));
    const customBreak = screen.getByRole('spinbutton', { name: 'Custom break (minutes)' });
    fireEvent.change(customBreak, { target: { value: '75' } });
    expect(customBreak).toHaveValue(75);
    expect(screen.getByRole('spinbutton', { name: 'Scheduled hours' })).not.toBeDisabled();
  });

  it('keeps COFF band selections and minute values when the schedule is toggled', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const shiftsStep = screen.getByText('Shifts and attendance rules').closest('article');
    fireEvent.click(within(shiftsStep).getByRole('button', { name: 'Set up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit General' }));

    const grace = screen.getByRole('region', { name: 'Grace, late and early' });
    expect(within(grace).getByRole('combobox', { name: /^Late after/ })).toHaveAttribute(
      'aria-required',
      'true',
    );
    expect(
      within(grace).getByRole('combobox', { name: /^Early if out before end by/ }),
    ).toHaveAttribute('aria-required', 'true');

    const regular = screen.getByRole('group', { name: 'Regular Day' });
    const weeklyOff = screen.getByRole('group', { name: 'WO / PH' });
    const from = within(regular).getByRole('spinbutton', {
      name: 'Regular Day 0.5 Day from minutes',
    });
    expect(from).toHaveValue(0);
    expect(
      within(weeklyOff).getByRole('spinbutton', { name: 'WO / PH 3 Day to minutes' }),
    ).toHaveValue(0);
    fireEvent.click(within(regular).getByRole('checkbox', { name: 'For 0.5 Day' }));
    fireEvent.change(from, { target: { value: '45' } });

    const toggle = screen.getByRole('switch', { name: 'Enable COFF schedule' });
    fireEvent.click(toggle);
    expect(screen.queryByRole('group', { name: 'Regular Day' })).not.toBeInTheDocument();
    fireEvent.click(toggle);

    const restored = screen.getByRole('group', { name: 'Regular Day' });
    expect(within(restored).getByRole('checkbox', { name: 'For 0.5 Day' })).toBeChecked();
    const restoredFrom = within(restored).getByRole('spinbutton', {
      name: 'Regular Day 0.5 Day from minutes',
    });
    expect(restoredFrom).toHaveValue(45);

    fireEvent.change(restoredFrom, { target: { value: '' } });
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(
      within(screen.getByRole('group', { name: 'Regular Day' })).getByRole('spinbutton', {
        name: 'Regular Day 0.5 Day from minutes',
      }),
    ).toHaveValue(null);
  });

  it('opens exceptions from the setup flow and switches between form and list views', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const exceptionsStep = screen.getByText('Exceptions and requests').closest('article');
    fireEvent.click(within(exceptionsStep).getByRole('button', { name: 'Set up' }));

    expect(screen.getByText('Step 3 of 5')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Missing punch' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Regularization' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Work from home' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Outdoor duty' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Form view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    const requestsTable = screen.getByRole('table', { name: 'Requests and policies' });
    expect(within(requestsTable).getAllByRole('row')).toHaveLength(5);
    expect(
      within(requestsTable).getByRole('columnheader', { name: 'Monthly limit' }),
    ).toBeVisible();
    expect(within(requestsTable).getByText('Attendance policy')).toBeVisible();
    expect(within(requestsTable).getByText('Work from home')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Edit Outdoor duty' }));
    expect(screen.getByRole('button', { name: 'Form view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('navigation', { name: 'Request setup sections' })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Setup overview' }));
    const shiftsStep = screen.getByText('Shifts and attendance rules').closest('article');
    fireEvent.click(within(shiftsStep).getByRole('button', { name: 'Set up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to Exceptions' }));
    expect(screen.getByRole('heading', { name: 'Exceptions and requests' })).toBeVisible();
  });

  it('switches recording modes and reports unavailable actions', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    const table = screen.getByRole('table', { name: 'Sample punch methods' });
    expect(within(table).getAllByRole('row')).toHaveLength(6);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Head office Wi-Fi web' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Editing punch methods is not available in this preview.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete Head office Wi-Fi web' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Deleting punch methods is not available in this preview.',
    );
    expect(within(table).getByText('Head office Wi-Fi web')).toBeVisible();
    fireEvent.click(screen.getByRole('radio', { name: /No punching, mark exceptions only/ }));
    expect(screen.getByRole('heading', { name: 'Absence marking' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Capture methods' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Import from another system/ }));
    expect(screen.getByRole('heading', { name: 'Import settings' })).toBeVisible();
    fireEvent.click(screen.getByRole('radio', { name: /Employees punch in and out/ }));
    expect(screen.getByRole('heading', { name: 'Capture methods' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Allowed IP ranges' })).toBeVisible();
    fireEvent.click(screen.getByRole('switch', { name: 'Web punch' }));
    expect(screen.queryByRole('textbox', { name: 'Allowed IP ranges' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Web punch' }));
    expect(screen.getByRole('textbox', { name: 'Allowed IP ranges' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(screen.getByRole('status')).toHaveTextContent('No settings were saved.');
  });

  it('opens the punch method drawer, validates it and reports that saving is unavailable', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    const addButton = screen.getByRole('button', { name: 'Add punch method' });
    addButton.focus();
    fireEvent.click(addButton);
    const drawer = screen.getByRole('dialog', { name: 'Add punch method' });
    const form = within(drawer).getByRole('form', { name: 'Add punch method' });
    const name = within(form).getByRole('textbox', { name: 'Method name' });
    expect(within(form).getByRole('combobox', { name: /Method type/ })).toHaveTextContent(
      'Select type',
    );
    expect(within(form).getByRole('combobox', { name: 'Applies to sites' })).toHaveTextContent(
      'All sites',
    );
    expect(within(form).getByRole('combobox', { name: 'Verification' })).toHaveTextContent(
      'Select verification',
    );
    expect(within(form).getByRole('combobox', { name: 'Punch window' })).toHaveTextContent(
      'On shift start',
    );
    expect(within(form).getByRole('spinbutton', { name: 'Grace (min)' })).toHaveValue(0);
    expect(
      within(form).getByRole('switch', { name: 'Set as default for all employees' }),
    ).not.toBeChecked();
    expect(within(form).getByRole('switch', { name: 'Active' })).toBeChecked();
    expect(
      within(form).queryByText('Preview only: options are examples and no settings will be saved.'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Sample punch methods' })).toBeVisible();

    fireEvent.click(within(form).getByRole('button', { name: 'Save method' }));
    expect(await within(form).findByText('Enter a method name.')).toBeVisible();
    expect(within(form).getByText('Select a method type.')).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Punch methods — Not complete' }).firstChild,
    ).not.toHaveClass('is-complete');
    fireEvent.change(name, { target: { value: 'Office check-in' } });
    fireEvent.click(within(form).getByRole('combobox', { name: /Method type/ }));
    fireEvent.click(within(drawer).getByRole('option', { name: 'Web' }));
    expect(name).toHaveValue('Office check-in');
    expect(within(form).getByRole('combobox', { name: /Method type/ })).toHaveTextContent('Web');
    fireEvent.click(within(form).getByRole('button', { name: 'Save method' }));
    expect(await within(drawer).findByRole('status')).toHaveTextContent(
      'Saving punch methods is not available in this preview. No settings were saved.',
    );
    expect(
      screen.getByRole('link', { name: 'Punch methods — Complete in preview' }).firstChild,
    ).toHaveClass('is-complete');
    expect(name).toHaveValue('Office check-in');
    expect(screen.queryByRole('cell', { name: 'Office check-in' })).not.toBeInTheDocument();

    fireEvent.click(within(form).getByRole('button', { name: 'Cancel' }));
    expect(addButton).toHaveFocus();
    fireEvent.click(addButton);
    const reopened = screen.getByRole('dialog', { name: 'Add punch method' });
    expect(within(reopened).getByRole('textbox', { name: 'Method name' })).toHaveValue('');
    expect(within(reopened).queryByRole('status')).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Add punch method' })).not.toBeInTheDocument(),
    );
    expect(addButton).toHaveFocus();
  });

  it('closes the punch method drawer from its close button or backdrop', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    const addButton = screen.getByRole('button', { name: 'Add punch method' });
    addButton.focus();
    fireEvent.click(addButton);
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Close panel' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(addButton).toHaveFocus();

    fireEvent.click(addButton);
    fireEvent.click(screen.getByRole('dialog').closest('.drawer-backdrop'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(addButton).toHaveFocus();
  });

  it('opens the add device drawer with the selected scope and reports unavailable testing', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }));
    fireEvent.click(screen.getByRole('button', { name: /Hinjewadi/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    const addDevice = screen.getByRole('button', { name: 'Add device' });
    addDevice.focus();
    fireEvent.click(addDevice);
    const drawer = screen.getByRole('dialog', { name: 'Add device' });
    expect(within(drawer).getByRole('combobox', { name: /Organization/ })).toHaveTextContent(
      'Northwind Logistics',
    );
    expect(within(drawer).getByRole('combobox', { name: /Entity/ })).toHaveTextContent('Hinjewadi');
    expect(within(drawer).getByLabelText(/Device key/)).toHaveAttribute('type', 'password');
    fireEvent.click(within(drawer).getByRole('button', { name: 'Test connection' }));
    expect(await within(drawer).findByText('Select a site.')).toBeVisible();
    expect(within(drawer).getByText('Enter a device key.')).toBeVisible();

    fireEvent.click(within(drawer).getByRole('combobox', { name: /Site/ }));
    fireEvent.click(within(drawer).getByRole('option', { name: 'Hinjewadi Warehouse' }));
    fireEvent.change(within(drawer).getByLabelText(/Device name/), {
      target: { value: 'Warehouse device' },
    });
    fireEvent.change(within(drawer).getByLabelText(/Serial number/), {
      target: { value: 'EXAMPLE-001' },
    });
    fireEvent.change(within(drawer).getByLabelText(/Device key/), {
      target: { value: 'example-key' },
    });
    fireEvent.click(within(drawer).getByRole('button', { name: 'Test connection' }));
    expect(await within(drawer).findByRole('status')).toHaveTextContent(
      'Connection testing is not available. No device was saved.',
    );

    fireEvent.click(within(drawer).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Add device' })).not.toBeInTheDocument(),
    );
    expect(addDevice).toHaveFocus();
    fireEvent.click(addDevice);
    expect(
      within(screen.getByRole('dialog', { name: 'Add device' })).getByLabelText(/Device key/),
    ).toHaveValue('');
  });

  it('clears dependent device selections when the entity changes', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }));
    fireEvent.click(screen.getByRole('button', { name: /Hinjewadi/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add device' }));
    const drawer = screen.getByRole('dialog', { name: 'Add device' });
    fireEvent.click(within(drawer).getByRole('combobox', { name: /Site/ }));
    fireEvent.click(within(drawer).getByRole('option', { name: 'Hinjewadi Warehouse' }));
    fireEvent.click(within(drawer).getByRole('combobox', { name: /Entity/ }));
    fireEvent.click(within(drawer).getByRole('option', { name: 'Kharadi' }));
    expect(within(drawer).getByRole('combobox', { name: /Site/ })).toHaveTextContent(
      'Select a site',
    );
    fireEvent.click(within(drawer).getByRole('combobox', { name: /Site/ }));
    expect(within(drawer).getByRole('option', { name: 'Kharadi Office' })).toBeVisible();
    expect(
      within(drawer).queryByRole('option', { name: 'Hinjewadi Warehouse' }),
    ).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
  });

  it('opens the add site page, validates coordinates, and preserves punch settings on return', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }));
    fireEvent.click(screen.getByRole('button', { name: /Hinjewadi/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Web punch' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add site' }));

    expect(screen.getByRole('heading', { name: 'Add site' })).toHaveFocus();
    expect(screen.getByRole('heading', { name: 'Site details' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Location on map' })).toBeVisible();
    expect(
      screen.getByRole('application', { name: 'Interactive map. Click to set the site location.' }),
    ).toBeVisible();
    expect(screen.getByRole('combobox', { name: /Entity/ })).toHaveTextContent('Hinjewadi');
    expect(screen.getByRole('button', { name: 'Save site' })).toBeDisabled();
    const previousGeolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (onSuccess) =>
          onSuccess({ coords: { latitude: 18.5, longitude: 73.7 } }),
      },
    });
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Use my location' }));
      await waitFor(() => {
        expect(screen.getByRole('textbox', { name: /Latitude/ })).toHaveValue('18.500000');
        expect(screen.getByRole('textbox', { name: /Longitude/ })).toHaveValue('73.700000');
      });
    } finally {
      if (previousGeolocation) {
        Object.defineProperty(navigator, 'geolocation', previousGeolocation);
      } else {
        delete navigator.geolocation;
      }
    }

    fireEvent.change(screen.getByRole('textbox', { name: /Site name/ }), {
      target: { value: 'New office' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /Site code/ }), {
      target: { value: 'NEW' },
    });
    fireEvent.change(screen.getByRole('searchbox', { name: /Find address/ }), {
      target: { value: 'Example address' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /Latitude/ }), {
      target: { value: '91' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /Longitude/ }), {
      target: { value: '73.7' },
    });
    expect(await screen.findByText('Use a value from -90 to 90.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save site' })).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox', { name: /Latitude/ }), {
      target: { value: '18.5' },
    });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save site' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Save site' }));
    expect(await screen.findByText(/No site was saved\./)).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Punch methods' }));
    expect(screen.getByRole('button', { name: 'Entity: Hinjewadi (preview)' })).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Web punch' })).not.toBeChecked();
    expect(
      screen.getByRole('link', { name: 'Registered sites — Complete in preview' }).firstChild,
    ).toHaveClass('is-complete');
    expect(screen.queryByRole('cell', { name: 'New office' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Configuration/ }));
    expect(
      screen.getByRole('link', { name: 'Registered sites — Complete in preview' }).firstChild,
    ).toHaveClass('is-complete');

    fireEvent.click(screen.getByRole('button', { name: 'Entity: Hinjewadi (preview)' }));
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Switch entity' })).getByRole('button', {
        name: /Kharadi/,
      }),
    );
    expect(
      screen.getByRole('link', { name: 'Registered sites — Not complete' }).firstChild,
    ).not.toHaveClass('is-complete');
  });

  it('shows the operations preview and returns to setup without losing the selected scope', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }));
    fireEvent.click(screen.getByRole('button', { name: /Kharadi/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Operations' }));

    expect(screen.getByRole('tab', { name: 'Operations' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('heading', { name: 'Attendance operations' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Operations opens after go-live' })).toBeVisible();
    expect(screen.getByText('Preview only: setup progress is not connected.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Entity: Kharadi (preview)' })).toBeVisible();
    expect(screen.getByText('Today')).toBeVisible();
    expect(screen.getByText('Attendance register')).toBeVisible();
    expect(screen.getByText('Requests to approve')).toBeVisible();
    expect(screen.getByText('Overtime and comp off')).toBeVisible();
    expect(screen.getByText('Device health')).toBeVisible();
    expect(screen.getByText('Leave is requested and approved in Leave, not here')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Processing' })).toBeEnabled();
    expect(screen.getByRole('tab', { name: 'Analytics' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Continue setup' }));
    expect(screen.getByRole('heading', { name: 'Set up attendance' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Entity: Kharadi (preview)' })).toBeVisible();
  });

  it('shows processing and analytics previews and preserves scope across sections', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }));
    fireEvent.click(screen.getByRole('button', { name: /Kharadi/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Processing' }));
    expect(screen.getByRole('tab', { name: 'Processing' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('heading', { name: 'Attendance processing' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Processing opens after go-live' })).toBeVisible();
    expect(screen.getByText('Daily calculation')).toBeVisible();
    expect(screen.getByText('Exceptions to clear')).toBeVisible();
    expect(screen.getByText('Recalculate')).toBeVisible();
    expect(screen.getByText('Close the period')).toBeVisible();
    expect(screen.getByText('Send to payroll')).toBeVisible();
    expect(screen.getByText('Nothing changes after a period is closed')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Continue setup' }));
    expect(screen.getByRole('heading', { name: 'Set up attendance' })).toBeVisible();

    fireEvent.click(screen.getByRole('tab', { name: 'Analytics' }));
    expect(screen.getByRole('tab', { name: 'Analytics' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Attendance analytics' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Analytics opens after go-live' })).toBeVisible();
    expect(screen.getByText('Reports')).toBeVisible();
    expect(screen.getByText('Trends')).toBeVisible();
    expect(screen.getByText('AI insights')).toBeVisible();
    expect(screen.queryByText('Nothing changes after a period is closed')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entity: Kharadi (preview)' })).toBeVisible();
    expect(screen.getByText('Preview only: setup progress is not connected.')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Continue setup' }));
    expect(screen.getByRole('heading', { name: 'Set up attendance' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Entity: Kharadi (preview)' })).toBeVisible();
  });

  it('switches between sample organizations without changing setup data', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Organization: Northwind Logistics (preview)' }),
    );
    const menu = screen.getByRole('group', { name: 'Switch organization' });
    expect(within(menu).getByText('3 entities · Attendance 2 of 5 steps done')).toBeVisible();
    expect(within(menu).getByText('Organization setup 20% done')).toBeVisible();
    expect(within(menu).getByRole('button', { name: /Northwind Logistics/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(within(menu).getByRole('button', { name: /Northwind Freight/ }));
    const trigger = screen.getByRole('button', {
      name: 'Organization: Northwind Freight (preview)',
    });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('All entities (1)')).toBeVisible();
    expect(
      screen.getByText('Preview only: switching organizations does not change setup data.'),
    ).toBeVisible();
    expect(screen.getByRole('heading', { name: "Attendance isn't set up yet" })).toBeVisible();

    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole('group', { name: 'Switch organization' })).not.toBeInTheDocument();
  });

  it('opens the existing organization management screen', () => {
    render(
      <MemoryRouter initialEntries={['/attendance/configuration']}>
        <Routes>
          <Route path="/attendance/configuration" element={<AttendanceSetupPage />} />
          <Route path="/core-settings/first-login" element={<p>Organization management</p>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Organization: Northwind Logistics (preview)' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Manage organizations' }));
    expect(screen.getByText('Organization management')).toBeVisible();
  });

  it('selects a sample entity and can return to all entities', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }));
    let menu = screen.getByRole('group', { name: 'Switch entity' });
    expect(within(menu).getByRole('button', { name: /All entities \(3\)/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(menu).getByRole('button', { name: /Pimpri-Chinchwad/ })).toBeVisible();
    expect(within(menu).getByRole('button', { name: /Hinjewadi/ })).toBeVisible();
    fireEvent.click(within(menu).getByRole('button', { name: /Kharadi/ }));

    const trigger = screen.getByRole('button', { name: 'Entity: Kharadi (preview)' });
    expect(trigger).toHaveFocus();
    expect(screen.getByText('Kharadi · Own rules in step 2.')).toBeVisible();
    expect(
      screen.getByText('Preview only: switching entities does not change setup data.'),
    ).toBeVisible();

    fireEvent.click(trigger);
    menu = screen.getByRole('group', { name: 'Switch entity' });
    expect(within(menu).getByRole('button', { name: /Kharadi/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(within(menu).getByRole('button', { name: /All entities \(3\)/ }));
    expect(
      screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }),
    ).toBeVisible();
  });

  it('resets the entity selection when switching preview organizations', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (3) (preview)' }));
    fireEvent.click(screen.getByRole('button', { name: /Kharadi/ }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Organization: Northwind Logistics (preview)' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Northwind Freight/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Entity: All entities (1) (preview)' }));

    const menu = screen.getByRole('group', { name: 'Switch entity' });
    expect(within(menu).getByRole('button', { name: /Sample entity/ })).toBeVisible();
    expect(within(menu).queryByRole('button', { name: /Kharadi/ })).not.toBeInTheDocument();
    fireEvent.keyDown(within(menu).getByRole('button', { name: /Sample entity/ }), {
      key: 'Escape',
    });
    expect(
      screen.getByRole('button', { name: 'Entity: All entities (1) (preview)' }),
    ).toHaveFocus();
  });

  it('previews copying setup for Northwind Freight without changing setup data', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('button', { name: 'Copy from another organization' })).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Organization: Northwind Logistics (preview)' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Northwind Freight/ }));
    const trigger = screen.getByRole('button', { name: 'Copy from another organization' });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Copy setup to Northwind Freight' });
    expect(within(dialog).getByRole('combobox', { name: /Copy from/ })).toHaveTextContent(
      'Northwind Logistics',
    );
    expect(within(dialog).getByText('Preview only: no settings will be copied.')).toBeVisible();
    expect(within(dialog).getByRole('checkbox', { name: /Punch methods/ })).toBeChecked();
    expect(
      within(dialog).getByRole('checkbox', { name: /Shifts and attendance rules/ }),
    ).toBeChecked();

    fireEvent.click(within(dialog).getByRole('checkbox', { name: /Punch methods/ }));
    expect(within(dialog).getByRole('button', { name: 'Copy 1 step' })).toBeEnabled();
    fireEvent.click(within(dialog).getByRole('checkbox', { name: /Shifts and attendance rules/ }));
    expect(within(dialog).getByRole('button', { name: 'Copy 0 steps' })).toBeDisabled();
    fireEvent.click(within(dialog).getByRole('checkbox', { name: /Exceptions and requests/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Copy 1 step' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Copy setup is not connected in this preview. No settings were copied.',
    );
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(screen.getByLabelText('0 of 5 steps done')).toBeVisible();
  });

  it('closes the copy dialog with Escape and restores focus', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Organization: Northwind Logistics (preview)' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Northwind Freight/ }));
    const trigger = screen.getByRole('button', { name: 'Copy from another organization' });
    trigger.focus();
    fireEvent.click(trigger);
    const source = screen.getByRole('combobox', { name: /Copy from/ });
    const confirm = screen.getByRole('button', { name: 'Copy 2 steps' });
    expect(source).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(confirm).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(source).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('opens holiday calendars and supports form, list, year and add-holiday views', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const holidaysStep = screen.getByText('Holidays and leave').closest('article');
    fireEvent.click(within(holidaysStep).getByRole('button', { name: 'Set up' }));

    expect(screen.getByText('Step 4 of 5')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Holiday calendar', level: 1 })).toBeVisible();
    const calendarsTable = screen.getByRole('table', { name: 'Holiday calendars' });
    expect(within(calendarsTable).getAllByRole('row')).toHaveLength(3);
    expect(within(calendarsTable).getByText('Corporate 2027')).toBeVisible();
    expect(within(calendarsTable).getByText('Warehouse 2027')).toBeVisible();
    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Form view' }));
    expect(screen.getByRole('heading', { name: 'Corporate 2027' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Form view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('heading', { name: 'Calendar details' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Holiday rules' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Pick them by' })).toHaveValue('31/01/2027');
    expect(screen.getByText('1 of 3 sections complete')).toBeVisible();
    expect(screen.queryByLabelText('Attendance scope')).not.toBeInTheDocument();

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Holiday view' })).getByRole('button', {
        name: 'Year',
      }),
    );
    expect(screen.getByRole('heading', { name: 'January' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Add holiday on 2027-01-01' }));

    const drawer = screen.getByRole('dialog', { name: 'Add holiday' });
    fireEvent.click(within(drawer).getByRole('button', { name: 'Save holiday' }));
    expect(await within(drawer).findByText('Enter a holiday name.')).toBeVisible();
    fireEvent.change(within(drawer).getByRole('textbox', { name: 'Holiday name' }), {
      target: { value: 'Preview holiday' },
    });
    fireEvent.click(within(drawer).getByRole('button', { name: 'Save holiday' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Preview only: Preview holiday was not saved to the calendar.',
    );
    expect(screen.queryByRole('dialog', { name: 'Add holiday' })).not.toBeInTheDocument();
  });

  it('continues from exceptions to the holiday calendar preview', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const exceptionsStep = screen.getByText('Exceptions and requests').closest('article');
    fireEvent.click(within(exceptionsStep).getByRole('button', { name: 'Set up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue to Holidays' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Holiday calendar', level: 1 })).toBeVisible(),
    );
    expect(screen.getByText('Step 4 of 5')).toBeVisible();
  });

  it('validates the calendar form before saving it', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const holidaysStep = screen.getByText('Holidays and leave').closest('article');
    fireEvent.click(within(holidaysStep).getByRole('button', { name: 'Set up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Form view' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Calendar name' }), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save calendar' }));

    expect(await screen.findByText('Enter a calendar name.')).toBeVisible();
    expect(screen.getByText('0 of 3 sections complete')).toBeVisible();
    expect(
      screen.queryByText('Preview only: no holiday calendar settings were saved.'),
    ).not.toBeInTheDocument();
  });

  it('previews calendar creation and spreadsheet import without saving data', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const holidaysStep = screen.getByText('Holidays and leave').closest('article');
    fireEvent.click(within(holidaysStep).getByRole('button', { name: 'Set up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create calendar' }));
    const createDrawer = screen.getByRole('dialog', { name: 'Create calendar' });
    expect(within(createDrawer).getByRole('textbox', { name: 'Calendar name' })).toHaveValue(
      'Corporate 2027',
    );
    fireEvent.click(within(createDrawer).getByRole('button', { name: 'Create calendar' }));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Preview only: Corporate 2027 was not created.',
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Import' }));
    const importDrawer = screen.getByRole('dialog', { name: 'Review holiday import' });
    expect(within(importDrawer).getByText('14 holidays found')).toBeVisible();
    fireEvent.click(within(importDrawer).getByRole('button', { name: 'Import 12 ready' }));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Preview only: no holidays were imported.',
      ),
    );
  });

  it('continues from holiday calendars to shift groups and switches between list and form views', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const holidaysStep = screen.getByText('Holidays and leave').closest('article');
    fireEvent.click(within(holidaysStep).getByRole('button', { name: 'Set up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to Shift groups' }));

    expect(await screen.findByText('Step 5 of 5')).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Shift groups and employee mapping' }),
    ).toBeVisible();
    const groupsTable = screen.getByRole('table', { name: 'Shift groups and employee mapping' });
    expect(within(groupsTable).getByText('Office – General')).toBeVisible();
    expect(within(groupsTable).getByText('Night operations')).toBeVisible();
    expect(within(groupsTable).getByText('Warehouse rotational')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Form view' }));
    expect(screen.getByRole('heading', { name: 'Create shift group' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Group name' })).toHaveValue('Hybrid team');
    expect(screen.getByRole('button', { name: 'Form view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    expect(screen.getByRole('table', { name: 'Shift groups and employee mapping' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Employees' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Mapping state' }), {
      target: { value: 'not-mapped' },
    });
    const employeeTable = screen.getByRole('table', { name: 'Employee shift group mapping' });
    expect(within(employeeTable).getAllByRole('row')).toHaveLength(3);
    expect(within(employeeTable).getAllByText('Not mapped')).toHaveLength(2);
  });

  it('validates shift groups and keeps publish actions preview-only', async () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const holidaysStep = screen.getByText('Holidays and leave').closest('article');
    fireEvent.click(within(holidaysStep).getByRole('button', { name: 'Set up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to Shift groups' }));
    await screen.findByRole('heading', { name: 'Shift groups and employee mapping' });

    fireEvent.click(screen.getByRole('button', { name: 'Create shift group' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Group name' }), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Publish group' }));
    expect(await screen.findByText('Enter a shift group name.')).toBeVisible();

    fireEvent.change(screen.getByRole('textbox', { name: 'Group name' }), {
      target: { value: 'Preview group' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Publish group' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Preview only: the shift group was not published and no employees were assigned.',
    );
    expect(screen.getByRole('table', { name: 'Shift groups and employee mapping' })).toBeVisible();
    expect(screen.queryByText('Preview group')).not.toBeInTheDocument();
  });
});
