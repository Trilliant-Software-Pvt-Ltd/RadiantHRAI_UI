import { forwardRef, useId } from 'react';

export const Checkbox = forwardRef(function Checkbox(
  { label, error, className = '', id: suppliedId, ...props },
  ref,
) {
  const generatedId = useId();
  const id = suppliedId || generatedId;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="choice-field">
      <label className="choice-field__label" htmlFor={id}>
        <input
          {...props}
          ref={ref}
          id={id}
          type="checkbox"
          className={`choice-field__input ${className}`.trim()}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
        />
        <span>{label}</span>
      </label>
      {error ? (
        <span id={errorId} className="field__error">
          {error}
        </span>
      ) : null}
    </div>
  );
});
