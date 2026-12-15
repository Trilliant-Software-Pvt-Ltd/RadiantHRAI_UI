import { forwardRef, useId } from 'react';

export const Select = forwardRef(function Select(
  { label, options = [], placeholder = 'Select...', error, ...props },
  ref,
) {
  const generatedId = useId();
  const id = props.id || generatedId;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="field">
      {label ? <label htmlFor={id}>{label}</label> : null}
      <select
        {...props}
        ref={ref}
        id={id}
        className="field__control"
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={String(option.value)} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <span id={errorId} className="field__error">
          {error}
        </span>
      ) : null}
    </div>
  );
});
