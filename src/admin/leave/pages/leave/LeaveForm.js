// it manages form values and validation

import { useState } from "react";

export const periods = [
  { value: "jan-dec", label: "Jan–Dec" },
  { value: "mar-apr", label: "Mar–Apr" },
];

export const sameId = (first, second) =>
  String(first ?? "") === String(second ?? "");

export function useLeaveForm(
  defaults,
  { initialValues, onSave, onValidationError },
) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      Object.entries(defaults).map(([key, fallback]) => [
        key,
        initialValues?.[key] ?? fallback,
      ]),
    ),
  );

  const [errors, setErrors] = useState({});

  function change({ target }) {
    const { name, type, checked, value } = target;

    setValues((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "organizationId"
        ? { entityId: "", leaveGroupId: "", leaveYearId: "" }
        : {}),
      ...(name === "entityId" ? { leaveYearId: "" } : {}),
    }));

    setErrors({});
  }

  function submit(
    event,
    required,
    numeric = [],
    validate = () => ({}),
    normalize = (data) => data,
  ) {
    event.preventDefault();

    const data = Object.fromEntries(
      Object.keys(defaults).map((key) => [
        key,
        typeof values[key] === "string" ? values[key].trim() : values[key],
      ]),
    );

    const nextErrors = validate(data);

    for (const key of required) {
      if (data[key] === "") {
        nextErrors[key] = "This field is required.";
      }
    }

    for (const key of numeric) {
      if (data[key] === "") {
        data[key] = null;
      } else {
        data[key] = Number(data[key]);

        if (!Number.isFinite(data[key]) || data[key] < 0) {
          nextErrors[key] = "Enter a non-negative number.";
        }
      }
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      onValidationError("Please check the highlighted fields.");
      return;
    }

    onSave(normalize(data));
  }

  const field = (name) => ({
    name,
    value: values[name],
    onChange: change,
    error: errors[name],
  });

  const check = (name) => ({
    name,
    checked: values[name],
    onChange: change,
  });

  return { values, field, check, submit, change };
}

export const toOptions = (rows, label) =>
  rows.map((row) => ({
    value: row.id,
    label: label(row),
  }));