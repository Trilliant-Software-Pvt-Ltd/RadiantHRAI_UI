import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalendarPicker, TimeRangePicker } from '@/shared/components/forms/CalendarPicker';

function Example({ initial = '', ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <CalendarPicker {...props} value={value} onChange={setValue} />
      <output aria-label="Selected value">{JSON.stringify(value)}</output>
    </>
  );
}

describe('calendar picker', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 11, 17, 9, 30));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  it('selects and clears dates, respects bounds, and validates typed dates', async () => {
    const actions = user();
    render(
      <Example label="Date of joining" initial="2026-12-17" min="2026-12-10" max="2026-12-31" />,
    );
    const input = screen.getByRole('textbox', { name: 'Date of joining' });
    await actions.clear(input);
    await actions.type(input, '31/02/2026');
    await actions.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('valid allowed date');
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('""');
    await actions.clear(input);
    await actions.type(input, '22/12/2026');
    await actions.tab();
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('"2026-12-22"');
    await actions.click(screen.getByRole('button', { name: 'Open Date of joining' }));
    expect(screen.getByRole('button', { name: 'Wednesday, 9 December 2026' })).toBeDisabled();
    await actions.click(screen.getByRole('button', { name: 'Today' }));
    expect(input).toHaveValue('17/12/2026');
    await actions.click(screen.getByRole('button', { name: 'Open Date of joining' }));
    await actions.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('""');
  });

  it('applies date ranges and counts supplied holidays, while cancel discards changes', async () => {
    const actions = user();
    render(
      <Example
        mode="date-range"
        label="Leave period"
        initial={{ start: '2026-12-22', end: '2027-01-02' }}
        holidays={['2026-12-25']}
      />,
    );
    await actions.click(screen.getByRole('button', { name: 'Open Leave period' }));
    expect(screen.getByText('12 days (1 holiday)')).toBeVisible();
    await actions.click(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByText('1 day (0 holidays)')).toBeVisible();
    await actions.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('2026-12-22');
    await actions.click(screen.getByRole('button', { name: 'Open Leave period' }));
    await actions.click(screen.getByRole('button', { name: 'This week' }));
    await actions.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent(
      '{"start":"2026-12-14","end":"2026-12-20"}',
    );
  });

  it('does not apply presets that exceed allowed dates', async () => {
    const actions = user();
    render(
      <Example
        mode="date-range"
        label="Leave period"
        initial={{ start: '', end: '' }}
        min="2026-12-17"
      />,
    );
    await actions.click(screen.getByRole('button', { name: 'Open Leave period' }));
    await actions.click(screen.getByRole('button', { name: 'This week' }));
    expect(screen.getByRole('alert')).toHaveTextContent('within the allowed dates');
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  });

  it('selects a custom range across two months', async () => {
    const actions = user();
    render(
      <Example
        mode="date-range"
        label="Leave period"
        initial={{ start: '', end: '' }}
        holidays={['2027-01-01']}
      />,
    );
    await actions.click(screen.getByRole('button', { name: 'Open Leave period' }));
    await actions.click(
      within(screen.getByRole('group', { name: 'December 2026' })).getByRole('button', {
        name: 'Wednesday, 30 December 2026',
      }),
    );
    await actions.click(
      within(screen.getByRole('group', { name: 'January 2027' })).getByRole('button', {
        name: 'Saturday, 2 January 2027',
      }),
    );
    expect(screen.getByText('4 days (1 holiday)')).toBeVisible();
    await actions.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent(
      '{"start":"2026-12-30","end":"2027-01-02"}',
    );
  });

  it('supports multiple months and locked payroll periods supplied by the caller', async () => {
    const actions = user();
    const { unmount } = render(<Example mode="multi-month" label="Bonus months" initial={[]} />);
    await actions.click(screen.getByRole('button', { name: 'Open Bonus months' }));
    await actions.click(screen.getByRole('button', { name: 'Jan 2026' }));
    await actions.click(screen.getByRole('button', { name: 'Oct 2026' }));
    await actions.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('["2026-01","2026-10"]');
    await actions.click(screen.getByRole('button', { name: 'Open Bonus months' }));
    await actions.click(screen.getByRole('button', { name: 'Jan 2026' }));
    await actions.click(screen.getByRole('button', { name: 'Oct 2026' }));
    await actions.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('[]');
    unmount();
    render(
      <Example
        mode="payroll"
        label="Payroll period"
        initial="2026-12"
        getPayrollMonthStatus={(month) =>
          month < '2026-12' ? 'closed' : month > '2026-12' ? 'future' : 'open'
        }
      />,
    );
    await actions.click(screen.getByRole('button', { name: 'Open Payroll period' }));
    expect(screen.getByText('FY 2026–27')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Nov 2026, closed' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Jan 2027, not open yet' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Dec 2026' })).toBeEnabled();
  });

  it('selects a month and navigates date cells with the keyboard', async () => {
    const actions = user();
    const { unmount } = render(<Example mode="month" label="Report month" initial="2026-10" />);
    await actions.click(screen.getByRole('button', { name: 'Open Report month' }));
    await actions.click(screen.getByRole('button', { name: 'Previous year' }));
    await actions.click(screen.getByRole('button', { name: 'Jan 2025' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('"2025-01"');
    unmount();
    render(<Example label="Date" initial="2026-12-17" />);
    await actions.click(screen.getByRole('button', { name: 'Open Date' }));
    screen.getByRole('button', { name: 'Thursday, 17 December 2026' }).focus();
    await actions.keyboard('{ArrowRight}{Enter}');
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('"2026-12-18"');
  });

  it('navigates years and selects a year without allowing dates after the maximum', async () => {
    const actions = user();
    render(<Example mode="year" label="Calendar year" initial="2026" max="2027-12-31" />);
    await actions.click(screen.getByRole('button', { name: 'Open Calendar year' }));
    expect(screen.getByText('2020 – 2031')).toBeVisible();
    expect(screen.getByRole('button', { name: '2028' })).toBeDisabled();
    await actions.click(screen.getByRole('button', { name: '2027' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('"2027"');
  });

  it('supports typed 12-hour times, 24-hour time selection, and combined dates and times', async () => {
    const actions = user();
    const { unmount } = render(<Example mode="time" label="Check-in" />);
    const input = screen.getByRole('textbox', { name: 'Check-in' });
    await actions.type(input, '09:30 PM');
    await actions.tab();
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('"21:30"');
    unmount();
    render(
      <Example mode="date-time" label="Punch time" initial="2026-12-17T09:30" timeFormat={24} />,
    );
    await actions.click(screen.getByRole('button', { name: 'Open Punch time' }));
    await actions.click(screen.getByRole('button', { name: 'Tuesday, 22 December 2026' }));
    const hours = screen.getByRole('group', { name: 'Hour' });
    await actions.click(within(hours).getByRole('button', { name: '21' }));
    await actions.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('"2026-12-22T21:30"');
  });

  it('converts 12-hour selections and supports five-minute increments', async () => {
    const actions = user();
    render(<Example mode="time" label="Check-in" minuteStep={5} />);
    await actions.click(screen.getByRole('button', { name: 'Open Check-in' }));
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
    await actions.click(
      within(screen.getByRole('group', { name: 'Hour' })).getByRole('button', { name: '12' }),
    );
    await actions.click(
      within(screen.getByRole('group', { name: 'Minute' })).getByRole('button', { name: '05' }),
    );
    await actions.click(screen.getByRole('button', { name: 'PM' }));
    await actions.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByLabelText('Selected value')).toHaveTextContent('"12:05"');
    expect(screen.getByRole('textbox', { name: 'Check-in' })).toHaveValue('12:05 PM');
  });

  it('shows overnight shift lengths and rejects identical start and end times', async () => {
    const actions = user();
    const validity = vi.fn();
    function Shift() {
      const [value, setValue] = useState({ start: '22:00', end: '07:00' });
      return (
        <TimeRangePicker
          label="Shift timings"
          value={value}
          onChange={setValue}
          onValidityChange={validity}
          timeFormat={24}
        />
      );
    }
    render(<Shift />);
    expect(screen.getByText('Shift length: 9h 00m · +1 day')).toBeVisible();
    const end = screen.getByRole('textbox', { name: 'Shift end' });
    await actions.clear(end);
    await actions.type(end, '22:00');
    await actions.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('End time must be different');
    expect(validity).toHaveBeenLastCalledWith(false);
  });

  it('supports React Hook Form and clears a previous value when typed input becomes invalid', async () => {
    const actions = user();
    const submit = vi.fn();
    const validity = vi.fn();
    function Form() {
      const { control, handleSubmit } = useForm({ defaultValues: { joining: '2026-12-17' } });
      return (
        <form onSubmit={handleSubmit(submit)}>
          <Controller
            name="joining"
            control={control}
            render={({ field }) => (
              <CalendarPicker {...field} label="Joining" onValidityChange={validity} />
            )}
          />
          <button type="submit">Submit form</button>
        </form>
      );
    }
    render(<Form />);
    const input = screen.getByRole('textbox', { name: 'Joining' });
    await actions.clear(input);
    await actions.type(input, '31/02/2026');
    expect(input).toBeInvalid();
    expect(validity).toHaveBeenLastCalledWith(false);
    await actions.click(screen.getByRole('button', { name: 'Submit form' }));
    expect(submit).not.toHaveBeenCalled();
    await actions.clear(input);
    await actions.type(input, '29/02/2028');
    await actions.click(screen.getByRole('button', { name: 'Submit form' }));
    expect(submit).toHaveBeenCalledWith({ joining: '2028-02-29' }, expect.anything());
  });
});
