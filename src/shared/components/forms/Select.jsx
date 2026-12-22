import { forwardRef, useId } from 'react';

export const Select = forwardRef(function Select(
  {
    label,
    options = [],
    placeholder = 'Select...',
    error,
    hint,
    labelSuffix,
    className = '',
    id: suppliedId,
    required,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const id = suppliedId || generatedId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="field">
      {label ? (
        <label className="field__label" htmlFor={id}>
          {label}
          {required ? (
            <span className="field__required" aria-hidden="true">
              {' '}
              *
            </span>
          ) : null}
          {labelSuffix ? <span className="field__label-suffix">{labelSuffix}</span> : null}
        </label>
      ) : null}
      <select
        {...props}
        ref={ref}
        id={id}
        required={required}
        className={`field__control ${className}`.trim()}
        aria-invalid={Boolean(error)}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={String(option.value)} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? (
        <span id={hintId} className="field__hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} className="field__error">
          {error}
        </span>
      ) : null}
    </div>
  );
});
