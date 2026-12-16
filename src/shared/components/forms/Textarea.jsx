import { forwardRef, useId } from 'react';

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className = '', id: suppliedId, required, ...props },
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
        </label>
      ) : null}
      <textarea
        {...props}
        ref={ref}
        id={id}
        required={required}
        className={`field__control field__control--textarea ${className}`.trim()}
        aria-invalid={Boolean(error)}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
      />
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
