import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import SetupCompletePage from '@/admin/feature/core-settings/pages/SetupCompletePage';

describe('setup completion page', () => {
  it('shows the completion summary and six editable setup steps', () => {
    render(
      <MemoryRouter>
        <SetupCompletePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Northwind Logistics is set up' })).toBeVisible();
    expect(screen.getByText('600 / 600 pts')).toBeVisible();
    expect(screen.getByText('Level 6 · Org master')).toBeVisible();

    for (const title of [
      'Company profile',
      'Entities and sub-entities',
      'Departments and sub-departments',
      'Cells',
      'Grades and designations',
      'Countries and states',
    ]) {
      expect(screen.getByText(title)).toBeVisible();
    }

    const editableRows = screen
      .getAllByRole('button')
      .filter((button) => button.textContent.includes('Edit'));
    expect(editableRows).toHaveLength(6);
  });

  it('reports preview-only actions without navigating to unverified modules', () => {
    render(
      <MemoryRouter>
        <SetupCompletePage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getAllByRole('button', { name: /Set up/ })[0]);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Attendance setup is not available in this preview.',
    );
  });
});
