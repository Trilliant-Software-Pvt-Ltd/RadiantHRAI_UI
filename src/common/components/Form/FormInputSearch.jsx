import { FiSearch } from "react-icons/fi";
import FormInput from "./FormInput";

export default function FormInputSearch({
  onSearch,
  onKeyDown,
  searching = false,
  searchDisabled = false,
  searchLabel = "Search",
  searchingLabel = "Searching",
  disabled = false,
  ...inputProps
}) {
  const buttonDisabled =
    disabled || searchDisabled || searching || typeof onSearch !== "function";

  function handleKeyDown(event) {
    onKeyDown?.(event);

    if (
      event.defaultPrevented ||
      event.key !== "Enter" ||
      event.nativeEvent.isComposing
    ) {
      return;
    }

    // Search from the keyboard without submitting the surrounding form.
    event.preventDefault();
    if (!buttonDisabled) onSearch();
  }

  return (
    <div className="hrms-input-search" aria-busy={searching}>
      <FormInput
        {...inputProps}
        disabled={disabled}
        onKeyDown={handleKeyDown}
        rightIcon={
          <button
            type="button"
            className="hrms-input-search-button"
            aria-label={searching ? searchingLabel : searchLabel}
            disabled={buttonDisabled}
            onClick={() => onSearch()}
          >
            <FiSearch size={22} aria-hidden="true" />
          </button>
        }
      />
    </div>
  );
}