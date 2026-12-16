import { forwardRef, useId } from 'react';

export const ToggleSwitch = forwardRef(function ToggleSwitch(
  { label, className = '', id: suppliedId, ...props },
  ref,
) {
  const generatedId = useId();
  const id = suppliedId || generatedId;

  return (
    <label className={`toggle-field ${className}`.trim()} htmlFor={id}>
      <input
        {...props}
        ref={ref}
        id={id}
        type="checkbox"
        role="switch"
        className="toggle-field__input"
      />
      <span className="toggle-field__track" aria-hidden="true">
        <span className="toggle-field__thumb" />
      </span>
      {label ? <span className="toggle-field__label">{label}</span> : null}
    </label>
  );
});
