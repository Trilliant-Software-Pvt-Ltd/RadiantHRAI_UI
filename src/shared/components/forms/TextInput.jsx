import { forwardRef, useId } from 'react';

export const TextInput = forwardRef(function TextInput({ label, error, hint, ...props }, ref) {
  const generatedId = useId();
  const id = props.id || generatedId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="field">
      {label ? <label htmlFor={id}>{label}</label> : null}
      <input
        {...props}
        ref={ref}
        id={id}
        className="field__control"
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
