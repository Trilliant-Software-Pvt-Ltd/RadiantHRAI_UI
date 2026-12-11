import FormSelect from "../../../../common/components/Form/FormSelect";
import FormButton from "../../../../common/components/Form/FormButton";
export function SelectField({
  name,
  label,
  options = [],
  placeholder,
  value,
  onChange,
  disabled,
  wide,
  required = true,
}) {
  return (
    <div className={wide ? "cc-wide" : undefined}>
      <FormSelect
        label={label}
        name={name}
        options={options.map(({ id, label }) => ({
          value: id,
          label,
        }))}
        placeholder={placeholder}
        value={value ?? ""}
        onChange={({ target }) => {
          const selected = options.find(
            ({ id }) => String(id) === String(target.value)
          );

          onChange(selected?.id ?? "");
        }}
        required={required}
        disabled={disabled}
      />
    </div>
  );
}


// Presentational only. The native form owns submission.
export function FormActions({ onCancel, label = "Save" }) {
  return (
    <div className="cc-shared-footer">
      {onCancel && <FormButton type="button" variant="secondary" onClick={onCancel}>Cancel</FormButton>}
      <FormButton type="submit" variant="primary">{label}</FormButton>
    </div>
  );
}
