import { useState } from 'react';
import { Icon } from '@iconify/react';
import searchIcon from '@iconify-icons/lucide/search';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';

export function UserAssignment({
  roleName,
  employees,
  selectedIds,
  loading,
  error,
  disabled,
  onRetry,
  onSelect,
}) {
  const [query, setQuery] = useState('');
  const filtered = employees.filter((employee) =>
    `${employee.name} ${employee.roleName}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const allSelected = filtered.length > 0 && filtered.every((item) => selectedIds.has(item.id));

  return (
    <section className="role-access__assignment" aria-label="Assign employees">
      <h3>Assign Employees</h3>
      <p>Select employees to assign to {roleName}.</p>
      {loading ? <p role="status">Loading employees...</p> : null}
      {error ? (
        <div role="alert">
          <p>{error.message}</p>
          <Button variant="secondary" onClick={onRetry}>
            Retry employees
          </Button>
        </div>
      ) : null}
      <div className="role-access__assignment-search">
        <SearchInput
          label="Search employees"
          placeholder="Search employees by name or role..."
          icon={<Icon icon={searchIcon} />}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button
          variant="secondary"
          size="small"
          disabled={disabled || !filtered.length}
          onClick={() =>
            onSelect(
              filtered.map((item) => item.id),
              !allSelected,
            )
          }
        >
          {allSelected ? 'Deselect all' : 'Select all'}
        </Button>
      </div>
      <div className="role-access__table-wrap">
        <table className="role-access__table">
          <thead>
            <tr>
              <th scope="col">Employee</th>
              <th scope="col">Current role</th>
              <th scope="col">Assignment</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((employee) => {
              const assigned = selectedIds.has(employee.id);
              return (
                <tr key={employee.id}>
                  <td>
                    <Checkbox
                      label={employee.name}
                      checked={assigned}
                      disabled={disabled}
                      onChange={(event) => onSelect([employee.id], event.target.checked)}
                    />
                  </td>
                  <td>{employee.roleName || '—'}</td>
                  <td>
                    <StatusChip variant={assigned ? 'success' : 'neutral'}>
                      {assigned ? 'Assigned' : 'Not assigned'}
                    </StatusChip>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!loading && !error && !filtered.length ? <p>No employees found.</p> : null}
      </div>
      <p className="role-access__info">{selectedIds.size} employees selected.</p>
    </section>
  );
}
