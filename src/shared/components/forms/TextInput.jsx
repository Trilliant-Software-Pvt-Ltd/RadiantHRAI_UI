import { forwardRef, useId } from 'react';

export const TextInput = forwardRef(function TextInput(
  { label, error, hint, hintStyle, labelSuffix, ...props },
  ref,
) {
  const generatedId = useId();
  const id = props.id || generatedId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const {
    className = '',
    required,
    'aria-describedby': describedBy,
    'aria-invalid': invalid,
    ...inputProps
  } = props;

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
      <input
        {...inputProps}
        ref={ref}
        id={id}
        required={required}
        className={`field__control ${className}`.trim()}
        aria-invalid={error ? true : (invalid ?? false)}
        aria-describedby={[describedBy, hintId, errorId].filter(Boolean).join(' ') || undefined}
      />
      {hint ? (
        <span id={hintId} className="field__hint" style={hintStyle}>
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
