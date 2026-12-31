import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { RadioGroup } from '@/shared/components/forms/RadioGroup';
import { Select } from '@/shared/components/forms/Select';
import { MultiSelect, SearchableSelect } from '@/shared/components/forms/AdvancedSelect';
import { TextInput } from '@/shared/components/forms/TextInput';
import { SearchField } from '@/shared/components/forms/SearchField';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Tabs } from '@/shared/components/ui/Tabs';

describe('shared design-system components', () => {
  it('keeps search fields registered, focusable, and accessible with a decorative trailing icon', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Example() {
      const { register, handleSubmit, setFocus } = useForm();
      return (
        <form onSubmit={handleSubmit(onSubmit)}>
          <SearchField
            {...register('postalCode')}
            label="PIN code"
            inputMode="numeric"
            hint="Enter the PIN code."
            error="Enter a valid PIN code."
          />
          <button type="button" onClick={() => setFocus('postalCode')}>
            Focus PIN
          </button>
          <button type="submit">Save</button>
        </form>
      );
    }

    const { unmount } = render(<Example />);
    const input = screen.getByRole('textbox', { name: 'PIN code' });
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Enter the PIN code. Enter a valid PIN code.');
    expect(input.nextElementSibling).toHaveAttribute('aria-hidden', 'true');
    expect(input.nextElementSibling.querySelector('svg')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Focus PIN' }));
    expect(input).toHaveFocus();
    await user.type(input, '411001');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ postalCode: '411001' }, expect.anything());
    unmount();
  });

  it('associates field hints and validation errors with the input', () => {
    render(
      <TextInput
        label="Organization"
        hint="Shown on payslips and letters."
        error="Enter a valid organization name."
      />,
    );

    const input = screen.getByRole('textbox', { name: 'Organization' });
    expect(input).toHaveAttribute('aria-invalid', 'true');

    const describedBy = input.getAttribute('aria-describedby').split(' ');
    expect(describedBy).toHaveLength(2);
    expect(document.getElementById(describedBy[0])).toHaveTextContent(
      'Shown on payslips and letters.',
    );
    expect(document.getElementById(describedBy[1])).toHaveTextContent(
      'Enter a valid organization name.',
    );
  });

  it('exposes loading buttons as busy and disabled', () => {
    render(<Button loading>Save changes</Button>);

    const button = screen.getByRole('button', { name: 'Please wait...' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('keeps status chips presentational and toggle controls accessible', () => {
    render(
      <>
        <StatusChip variant="success">Done</StatusChip>
        <Checkbox label="Same address" />
        <ToggleSwitch label="Notifications" />
      </>,
    );

    expect(screen.getByText('Done').tagName).toBe('SPAN');
    expect(screen.getByRole('checkbox', { name: 'Same address' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('preserves choice selection, disabled states, and validation feedback', () => {
    const onChange = vi.fn();
    const options = [
      { value: 'light', label: 'Light' },
      { value: 'dark', label: 'Dark', disabled: true },
    ];
    const { rerender } = render(
      <>
        <Checkbox label="I agree" error="Agreement is required." />
        <RadioGroup label="Mode" value="light" onChange={onChange} options={options} />
        <ToggleSwitch label="Unavailable" disabled />
      </>,
    );

    const checkbox = screen.getByRole('checkbox', { name: 'I agree' });
    expect(checkbox).toHaveAccessibleDescription('Agreement is required.');
    expect(checkbox).toHaveAttribute('aria-invalid', 'true');
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Unavailable' })).toBeDisabled();

    rerender(<RadioGroup label="Mode" value="dark" onChange={onChange} options={options} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }));
    expect(onChange).toHaveBeenCalledWith('light', expect.anything());
  });

  it('filters searchable options and selects them by keyboard', async () => {
    const user = userEvent.setup();
    function Example() {
      const [value, setValue] = useState('');
      return (
        <SearchableSelect
          label="Manager"
          value={value}
          onChange={setValue}
          hint="Choose a manager."
          options={[
            { value: 'priya', label: 'Priya Kulkarni', description: 'Engineering' },
            { value: 'disabled', label: 'Priya Disabled', disabled: true },
            { value: 'sam', label: 'Sam Reed' },
          ]}
        />
      );
    }

    render(<Example />);
    const trigger = screen.getByRole('combobox', { name: 'Manager' });
    expect(trigger).toHaveAccessibleDescription('Choose a manager.');
    await user.click(trigger);
    const search = screen.getByRole('combobox', { name: 'Search Manager' });
    expect(search).toHaveFocus();
    await user.type(search, 'priya');
    expect(screen.queryByRole('option', { name: 'Sam Reed' })).not.toBeInTheDocument();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(trigger).toHaveTextContent('Priya Kulkarni');
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.type(screen.getByRole('combobox', { name: 'Search Manager' }), 'unknown');
    expect(screen.getByRole('status')).toHaveTextContent('No matches found.');
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  });

  it('supports remote search loading and retains the selected label while results change', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const { rerender } = render(
      <SearchableSelect
        label="Employee"
        value="1"
        selectedOption={{ value: '1', label: 'Selected employee' }}
        onSearchChange={onSearchChange}
        loading
        loadingMessage="Loading employees..."
      />,
    );
    await user.click(screen.getByRole('combobox', { name: 'Employee' }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading employees...');
    await user.type(screen.getByRole('combobox', { name: 'Search Employee' }), 'ra');
    expect(onSearchChange).toHaveBeenLastCalledWith('ra');
    rerender(
      <SearchableSelect
        label="Employee"
        value="1"
        selectedOption={{ value: '1', label: 'Selected employee' }}
        onSearchChange={onSearchChange}
        options={[{ value: '2', label: 'Remote result' }]}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Employee' })).toHaveTextContent(
      'Selected employee',
    );
    expect(screen.getByRole('option', { name: 'Remote result' })).toBeVisible();
  });

  it('submits a searchable selection through React Hook Form', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Example() {
      const { control, handleSubmit } = useForm({ defaultValues: { manager: '' } });
      return (
        <form onSubmit={handleSubmit(onSubmit)}>
          <Controller
            name="manager"
            control={control}
            render={({ field }) => (
              <SearchableSelect
                {...field}
                label="Reporting manager"
                options={[{ value: 'priya', label: 'Priya' }]}
              />
            )}
          />
          <button type="submit">Save</button>
        </form>
      );
    }

    render(<Example />);
    await user.click(screen.getByRole('combobox', { name: 'Reporting manager' }));
    await user.click(screen.getByRole('option', { name: 'Priya' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ manager: 'priya' }, expect.anything());
  });

  it('uses the shared custom select with form validation, submission, and clearing', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Example() {
      const {
        control,
        handleSubmit,
        formState: { errors },
      } = useForm({ defaultValues: { industry: '' } });
      return (
        <form onSubmit={handleSubmit(onSubmit)}>
          <Controller
            name="industry"
            control={control}
            rules={{ required: 'Select an industry.' }}
            render={({ field }) => (
              <Select
                {...field}
                label="Industry"
                labelSuffix="From GST"
                placeholder="Select an industry"
                error={errors.industry?.message}
                options={[
                  { value: 'manufacturing', label: 'Manufacturing' },
                  { value: 'disabled', label: 'Unavailable', disabled: true },
                ]}
              />
            )}
          />
          <button type="submit">Save industry</button>
        </form>
      );
    }

    render(<Example />);
    await user.click(screen.getByRole('button', { name: 'Save industry' }));
    const select = screen.getByRole('combobox', { name: /Industry/ });
    expect(select).toHaveAccessibleDescription('Select an industry.');
    expect(select).toHaveTextContent('Select an industry');
    await user.click(select);
    expect(screen.getByRole('option', { name: 'Unavailable' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await user.click(screen.getByRole('option', { name: 'Manufacturing' }));
    expect(select).toHaveTextContent('Manufacturing');
    await user.click(screen.getByRole('button', { name: 'Save industry' }));
    expect(onSubmit).toHaveBeenCalledWith({ industry: 'manufacturing' }, expect.anything());
    await user.click(select);
    await user.click(screen.getByRole('option', { name: 'Select an industry' }));
    expect(select).toHaveTextContent('Select an industry');
  });

  it('shows no results for remote searches without retaining the placeholder option', async () => {
    const user = userEvent.setup();
    render(<Select label="Remote industry" onSearchChange={vi.fn()} options={[]} />);
    await user.click(screen.getByRole('combobox', { name: 'Remote industry' }));
    await user.type(screen.getByRole('combobox', { name: 'Search Remote industry' }), 'unknown');
    expect(screen.getByRole('status')).toHaveTextContent('No matches found.');
  });

  it('selects, removes and clears enabled multi-select options without changing disabled values', async () => {
    const user = userEvent.setup();
    function Example() {
      const [value, setValue] = useState(['locked']);
      return (
        <MultiSelect
          label="Departments"
          value={value}
          onChange={setValue}
          maxVisible={2}
          options={[
            { value: 'locked', label: 'Locked', disabled: true },
            { value: 'finance', label: 'Finance' },
            { value: 'operations', label: 'Operations' },
          ]}
        />
      );
    }
    render(<Example />);
    const trigger = screen.getByRole('button', { name: 'Departments' });
    await user.click(trigger);
    const group = screen.getByRole('group', { name: 'Departments choices' });
    await user.click(within(group).getByRole('checkbox', { name: 'Finance' }));
    expect(within(group).getByRole('checkbox', { name: 'Select all' })).toBePartiallyChecked();
    await user.click(within(group).getByRole('checkbox', { name: 'Select all' }));
    expect(within(group).getByRole('checkbox', { name: 'Operations' })).toBeChecked();
    expect(screen.getByText('+1')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Remove Finance' }));
    expect(within(group).getByRole('checkbox', { name: 'Finance' })).not.toBeChecked();
    await user.click(within(group).getByRole('button', { name: 'Clear all' }));
    expect(within(group).getByRole('checkbox', { name: 'Locked' })).toBeChecked();
    expect(within(group).getByRole('checkbox', { name: 'Locked' })).toBeDisabled();
    expect(within(group).getByRole('button', { name: 'Clear all' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  });

  it('reports selected section changes through the tabs callback', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        value="profile"
        onChange={onChange}
        tabs={[
          { id: 'overview', label: 'Overview', status: 'done' },
          { id: 'profile', label: 'Organization profile' },
          { id: 'grades', label: 'Grades', status: 'locked' },
        ]}
      />,
    );

    expect(screen.getByRole('tab', { name: /Organization profile/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const overviewTab = screen.getByRole('tab', { name: /Overview/ });
    fireEvent.keyDown(overviewTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /Organization profile/ })).toHaveFocus();
    fireEvent.click(overviewTab);
    expect(onChange).toHaveBeenCalledWith('overview');
    expect(screen.getByRole('tab', { name: /Grades/ })).toBeDisabled();
  });

  it('restores focus on drawer close and permits reopening while it exits', () => {
    function Example() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open drawer
          </button>
          <Drawer open={open} title="Editor" onClose={() => setOpen(false)}>
            <button type="button">Save</button>
          </Drawer>
        </>
      );
    }

    render(<Example />);
    const trigger = screen.getByRole('button', { name: 'Open drawer' });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('button', { name: 'Close panel' })).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole('dialog', { name: 'Editor' })).not.toBeInTheDocument();
    const exiting = document.querySelector('.drawer-backdrop');
    if (exiting) {
      expect(exiting).toHaveAttribute('inert');
      expect(exiting).toHaveStyle({ pointerEvents: 'none' });
    }
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Editor' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close panel' })).toHaveFocus();
  });
});
