import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { RadioGroup } from '@/shared/components/forms/RadioGroup';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Tabs } from '@/shared/components/ui/Tabs';

describe('shared design-system components', () => {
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
