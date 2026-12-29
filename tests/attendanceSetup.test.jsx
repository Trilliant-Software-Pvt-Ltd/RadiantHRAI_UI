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
        'Unlocks after steps 2 and 4, because each group needs a shift and a holiday calendar',
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Upload your current shift roster or holiday list. AI assist maps the columns and shows a preview. Nothing is saved until you review it.',
      ),
    ).toBeVisible();
  });

  it('preserves the locked final step and preview actions', () => {
    render(
      <MemoryRouter>
        <AttendanceSetupPage />
      </MemoryRouter>,
    );

    const finalStep = screen.getByText('Shift groups and employee mapping').closest('article');
    expect(within(finalStep).getByRole('button', { name: 'Set up' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Start with punch methods' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Punch methods and devices setup is ready for the next implementation.',
    );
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
});
