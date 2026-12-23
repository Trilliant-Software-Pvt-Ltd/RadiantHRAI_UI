import { forwardRef } from 'react';
import { SearchableSelect } from '@/shared/components/forms/AdvancedSelect';

export const Select = forwardRef(function Select(
  { options = [], placeholder = 'Select...', ...props },
  ref,
) {
  const choices =
    placeholder && !options.some((option) => option.value === '')
      ? [{ value: '', label: placeholder, isPlaceholder: true }, ...options]
      : options;

  return <SearchableSelect {...props} ref={ref} options={choices} placeholder={placeholder} />;
});
