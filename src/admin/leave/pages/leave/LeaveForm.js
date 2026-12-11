import { useState } from "react";

export const periods = [
  { value: "jan-dec", label: "Jan–Dec" },
  { value: "mar-apr", label: "Mar–Apr" },
];

export const sameId = (first, second) =>
  String(first ?? "") === String(second ?? "");

export const toOptions = (rows, label) =>
  rows.map((row) => ({
    value: row.id,
    label: label(row),
  }));

function makeDraft(defaults, initialValues) {
  return Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [
      key,
      initialValues?.[key] ?? fallback,
    ]),
  );
}

export function useLeaveForm(defaults, { initialValues } = {}) {
  const [values, setValues] = useState(() =>
    makeDraft(defaults, initialValues),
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

  function reset() {
    setValues(makeDraft(defaults, initialValues));
    setErrors({});
  }

  function validateDraft({
    required = [],
    numeric = [],
    validate = () => ({}),
  } = {}) {
    const data = Object.fromEntries(
      Object.keys(defaults).map((key) => [
        key,
        typeof values[key] === "string" ? values[key].trim() : values[key],
      ]),
    );

    const nextErrors = { ...validate(data) };

    for (const key of required) {
      if (data[key] === "") {
        nextErrors[key] = "This field is required.";
      }
    }

    for (const key of numeric) {
      if (data[key] === "") {
        data[key] = null;
        continue;
      }

      data[key] = Number(data[key]);

      if (!Number.isFinite(data[key]) || data[key] < 0) {
        nextErrors[key] = "Enter a non-negative number.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length ? null : data;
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

  return { values, field, check, change, reset, validateDraft };
}