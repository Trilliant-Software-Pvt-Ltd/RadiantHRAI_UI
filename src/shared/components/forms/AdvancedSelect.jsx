import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import './select.css';

function usePopup(disabled, onBlur) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  function closeAndFocus() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false);
      onBlur?.(event);
    }
  }

  return {
    open: open && !disabled,
    setOpen,
    rootRef,
    triggerRef,
    closeAndFocus,
    handleBlur,
  };
}

function FieldText({ id, hint, error }) {
  return (
    <>
      {hint ? (
        <span id={`${id}-hint`} className="field__hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${id}-error`} className="field__error">
          {error}
        </span>
      ) : null}
    </>
  );
}

function FieldLabel({ id, label, required, labelSuffix }) {
  return label ? (
    <label className="field__label" htmlFor={id}>
      {label}
      {required ? (
        <>
          <span className="field__required" aria-hidden="true">
            {' '}
            *
          </span>
          <span className="sr-only"> required</span>
        </>
      ) : null}
      {labelSuffix ? <span className="field__label-suffix">{labelSuffix}</span> : null}
    </label>
  ) : null;
}

function Chevron({ open }) {
  return (
    <svg
      className={`advanced-select__chevron${open ? ' is-open' : ''}`}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function setRefs(element, internalRef, forwardedRef) {
  internalRef.current = element;
  if (typeof forwardedRef === 'function') forwardedRef(element);
  else if (forwardedRef) forwardedRef.current = element;
}

export const SearchableSelect = forwardRef(function SearchableSelect(
  {
    id: suppliedId,
    label,
    options = [],
    value = '',
    selectedOption,
    onChange,
    onBlur,
    onSearchChange,
    placeholder = 'Select an option',
    searchPlaceholder = 'Search...',
    loading = false,
    loadingMessage = 'Loading...',
    noResultsMessage = 'No matches found.',
    disabled = false,
    required = false,
    hint,
    error,
    labelSuffix,
    name,
    className = '',
    'aria-label': ariaLabel,
    'aria-describedby': describedBy,
  },
  ref,
) {
  const generatedId = useId();
  const id = suppliedId || generatedId;
  const { open, setOpen, rootRef, triggerRef, closeAndFocus, handleBlur } = usePopup(
    disabled,
    onBlur,
  );
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchRef = useRef(null);
  const selected =
    options.find((option) => option.value === value) ||
    (selectedOption?.value === value ? selectedOption : undefined);
  const available = options.filter((option) => !option.isPlaceholder || !query.trim());
  const filtered = onSearchChange
    ? available
    : available.filter((option) => option.label.toLowerCase().includes(query.trim().toLowerCase()));
  const enabled = filtered.filter((option) => !option.disabled);
  const active = enabled[activeIndex];
  const activeOptionIndex = active ? filtered.indexOf(active) : -1;

  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open && !loading && activeOptionIndex >= 0) {
      document.getElementById(`${id}-option-${activeOptionIndex}`)?.scrollIntoView?.({
        block: 'nearest',
      });
    }
  }, [open, loading, id, activeOptionIndex]);

  function updateQuery(nextQuery) {
    setQuery(nextQuery);
    setActiveIndex(-1);
    onSearchChange?.(nextQuery);
  }

  function choose(option) {
    onChange?.(option.value);
    closeAndFocus();
  }

  function handleKeyDown(event) {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        updateQuery('');
        setOpen(true);
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeAndFocus();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (enabled.length) {
        setActiveIndex((index) =>
          event.key === 'ArrowDown'
            ? (index + 1) % enabled.length
            : index <= 0
              ? enabled.length - 1
              : index - 1,
        );
      }
    } else if (event.key === 'Enter' && event.target === searchRef.current) {
      event.preventDefault();
      if (active && !loading) choose(active);
    }
  }

  return (
    <div className="field">
      <FieldLabel id={id} label={label} required={required} labelSuffix={labelSuffix} />
      {name ? <input type="hidden" name={name} value={value ?? ''} disabled={disabled} /> : null}
      <div className="advanced-select" ref={rootRef} onBlur={handleBlur} onKeyDown={handleKeyDown}>
        <button
          ref={(element) => setRefs(element, triggerRef, ref)}
          id={id}
          type="button"
          role="combobox"
          className={`field__control advanced-select__trigger ${className}`.trim()}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? `${id}-listbox` : undefined}
          aria-required={required || undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={
            [describedBy, hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') ||
            undefined
          }
          onClick={() => {
            if (!open) updateQuery('');
            setOpen(!open);
          }}
        >
          <span
            className={
              !selected || selected.isPlaceholder ? 'advanced-select__placeholder' : undefined
            }
          >
            {selected?.label ?? (value !== '' && value != null ? String(value) : placeholder)}
          </span>
          <Chevron open={open} />
        </button>
        {open ? (
          <div className="advanced-select__panel">
            <div className="advanced-select__search-box">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" />
              </svg>
              <input
                ref={searchRef}
                className="advanced-select__search"
                role="combobox"
                aria-label={`Search ${label || ariaLabel || 'options'}`}
                aria-expanded="true"
                aria-controls={`${id}-listbox`}
                aria-autocomplete="list"
                aria-activedescendant={
                  !loading && activeOptionIndex >= 0
                    ? `${id}-option-${activeOptionIndex}`
                    : undefined
                }
                placeholder={searchPlaceholder}
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
              />
            </div>
            {loading ? (
              <div className="advanced-select__message" role="status">
                {loadingMessage}
              </div>
            ) : null}
            <div
              id={`${id}-listbox`}
              className="advanced-select__options"
              role="listbox"
              aria-label={label || ariaLabel || 'Options'}
              aria-busy={loading}
            >
              {!loading
                ? filtered.map((option, index) => (
                    <div
                      id={`${id}-option-${index}`}
                      key={String(option.value)}
                      role="option"
                      aria-selected={option.value === value}
                      aria-disabled={option.disabled || undefined}
                      className={`advanced-select__option${option === active ? ' is-active' : ''}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        if (!option.disabled) choose(option);
                      }}
                    >
                      <span>{option.label}</span>
                      {option.description ? <small>{option.description}</small> : null}
                    </div>
                  ))
                : null}
            </div>
            {!loading && filtered.length === 0 ? (
              <div className="advanced-select__message" role="status">
                {noResultsMessage}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      <FieldText id={id} hint={hint} error={error} />
    </div>
  );
});

export const MultiSelect = forwardRef(function MultiSelect(
  {
    id: suppliedId,
    label,
    options = [],
    value = [],
    onChange,
    onBlur,
    placeholder = 'Select options',
    maxVisible = 3,
    disabled = false,
    required = false,
    hint,
    error,
    'aria-label': ariaLabel,
    'aria-describedby': describedBy,
  },
  ref,
) {
  const generatedId = useId();
  const id = suppliedId || generatedId;
  const { open, setOpen, rootRef, triggerRef, closeAndFocus, handleBlur } = usePopup(
    disabled,
    onBlur,
  );
  const enabledOptions = options.filter((option) => !option.disabled);
  const selectedEnabled = enabledOptions.filter((option) => value.includes(option.value));
  const allSelected = enabledOptions.length > 0 && selectedEnabled.length === enabledOptions.length;
  const selected = value.map(
    (item) =>
      options.find((option) => option.value === item) || {
        value: item,
        label: String(item),
      },
  );

  function update(next) {
    onChange?.(next);
  }

  return (
    <div className="field">
      <FieldLabel id={id} label={label} required={required} />
      <div
        className="advanced-select"
        ref={rootRef}
        onBlur={handleBlur}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && open) {
            event.preventDefault();
            event.stopPropagation();
            closeAndFocus();
          }
        }}
      >
        <div className={`field__control advanced-select__multi${disabled ? ' is-disabled' : ''}`}>
          <div className="advanced-select__tags">
            {selected.slice(0, Math.max(0, maxVisible)).map((option) => (
              <span className="advanced-select__tag" key={String(option.value)}>
                <span>{option.label}</span>
                {!disabled && !option.disabled ? (
                  <button
                    type="button"
                    aria-label={`Remove ${option.label}`}
                    onClick={() => {
                      triggerRef.current?.focus();
                      update(value.filter((item) => item !== option.value));
                    }}
                  >
                    ×
                  </button>
                ) : null}
              </span>
            ))}
            {selected.length > Math.max(0, maxVisible) ? (
              <span className="advanced-select__tag">
                +{selected.length - Math.max(0, maxVisible)}
              </span>
            ) : null}
          </div>
          <button
            ref={(element) => setRefs(element, triggerRef, ref)}
            id={id}
            type="button"
            className="advanced-select__multi-trigger"
            disabled={disabled}
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-controls={open ? `${id}-choices` : undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={
              [`${id}-summary`, describedBy, hint && `${id}-hint`, error && `${id}-error`]
                .filter(Boolean)
                .join(' ') || undefined
            }
            onClick={() => setOpen(!open)}
          >
            {!selected.length ? (
              <span className="advanced-select__placeholder">{placeholder}</span>
            ) : null}
            <Chevron open={open} />
          </button>
        </div>
        <span className="sr-only" id={`${id}-summary`}>
          {selected.length ? selected.map((option) => option.label).join(', ') : 'None selected'}
        </span>
        {open ? (
          <div
            id={`${id}-choices`}
            className="advanced-select__panel"
            role="group"
            aria-label={`${label || ariaLabel || 'Options'} choices`}
          >
            <label className="advanced-select__check advanced-select__select-all">
              <input
                type="checkbox"
                checked={allSelected}
                disabled={!enabledOptions.length}
                ref={(element) => {
                  if (element) element.indeterminate = selectedEnabled.length > 0 && !allSelected;
                }}
                onChange={() =>
                  update(
                    allSelected
                      ? value.filter(
                          (item) => !enabledOptions.some((option) => option.value === item),
                        )
                      : [
                          ...value,
                          ...enabledOptions
                            .filter((option) => !value.includes(option.value))
                            .map((option) => option.value),
                        ],
                  )
                }
              />
              <span>Select all</span>
            </label>
            <div className="advanced-select__options">
              {options.map((option) => (
                <label className="advanced-select__check" key={String(option.value)}>
                  <input
                    type="checkbox"
                    checked={value.includes(option.value)}
                    disabled={option.disabled}
                    onChange={() =>
                      update(
                        value.includes(option.value)
                          ? value.filter((item) => item !== option.value)
                          : [...value, option.value],
                      )
                    }
                  />
                  <span>{option.label}</span>
                </label>
              ))}
              {!options.length ? (
                <div className="advanced-select__message">No options available.</div>
              ) : null}
            </div>
            <div className="advanced-select__footer">
              <span>{value.length} selected</span>
              <button
                type="button"
                disabled={
                  !value.some((item) => !options.find((option) => option.value === item)?.disabled)
                }
                onClick={() => {
                  triggerRef.current?.focus();
                  update(
                    value.filter(
                      (item) => options.find((option) => option.value === item)?.disabled,
                    ),
                  );
                }}
              >
                Clear all
              </button>
            </div>
          </div>
        ) : null}
      </div>
      <FieldText id={id} hint={hint} error={error} />
    </div>
  );
});
