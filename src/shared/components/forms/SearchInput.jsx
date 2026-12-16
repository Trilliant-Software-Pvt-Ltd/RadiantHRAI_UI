import { forwardRef, useId } from 'react';

export const SearchInput = forwardRef(function SearchInput(
  { label = 'Search', icon, className = '', id: suppliedId, ...props },
  ref,
) {
  const generatedId = useId();
  const id = suppliedId || generatedId;

  return (
    <div className={`search-input ${className}`.trim()}>
      {icon ? (
        <span className="search-input__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <input {...props} ref={ref} id={id} type="search" />
    </div>
  );
});
