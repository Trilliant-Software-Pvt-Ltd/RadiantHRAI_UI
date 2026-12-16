import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from '@/shared/components/forms/Checkbox';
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

  it('reports selected section changes through the tabs callback', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        value="profile"
        onChange={onChange}
        tabs={[
          { id: 'overview', label: 'Overview', status: 'done' },
          { id: 'profile', label: 'Company profile' },
          { id: 'grades', label: 'Grades', status: 'locked' },
        ]}
      />,
    );

    expect(screen.getByRole('tab', { name: /Company profile/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const overviewTab = screen.getByRole('tab', { name: /Overview/ });
    fireEvent.keyDown(overviewTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /Company profile/ })).toHaveFocus();
    fireEvent.click(overviewTab);
    expect(onChange).toHaveBeenCalledWith('overview');
    expect(screen.getByRole('tab', { name: /Grades/ })).toBeDisabled();
  });
});
