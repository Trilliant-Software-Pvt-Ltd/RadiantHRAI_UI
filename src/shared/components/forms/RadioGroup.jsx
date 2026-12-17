import { forwardRef, useId } from 'react';

export const RadioInput = forwardRef(function RadioInput({ className = '', ...props }, ref) {
  return (
    <input
      {...props}
      ref={ref}
      className={`choice-field__input ${className}`.trim()}
      type="radio"
    />
  );
});

export function RadioGroup({
  label,
  name,
  value,
  onChange,
  options = [],
  error,
  disabled = false,
  className = '',
}) {
  const generatedId = useId();
  const groupName = name || generatedId;
  const errorId = error ? `${groupName}-error` : undefined;

  return (
    <fieldset
      className={`choice-group ${className}`.trim()}
      aria-describedby={errorId}
      aria-invalid={Boolean(error)}
    >
      {label ? <legend className="choice-group__legend">{label}</legend> : null}
      <div className="choice-group__options">
        {options.map((option) => {
          const id = `${groupName}-${option.value}`;

          return (
            <label className="choice-field__label" htmlFor={id} key={String(option.value)}>
              <RadioInput
                id={id}
                name={groupName}
                value={option.value}
                checked={value === option.value}
                disabled={disabled || option.disabled}
                onChange={(event) => onChange?.(event.target.value, event)}
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
      {error ? (
        <span id={errorId} className="field__error">
          {error}
        </span>
      ) : null}
    </fieldset>
  );
}
