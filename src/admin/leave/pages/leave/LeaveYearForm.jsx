import React, { useRef, useState } from "react";
import { periods, sameId, toOptions, useLeaveForm } from "./LeaveForm";

const REQUIRED_FIELDS = [
  "organizationId",
  "entityId",
  "period",
  "fromDate",
  "toDate",
];

function validateDateRange({ fromDate, toDate }) {
  return fromDate && toDate && fromDate > toDate
    ? { toDate: "To Date must be on or after From Date." }
    : {};
}

export default function LeaveYearForm({
  components,
  organizationId,
  organizations,
  entities,
  initialValues,
  saveRecord,
  onSaved,
  onCancel,
  onSavingChange,
}) {
  const { FormSelect, FormDate, FormButton, Toast } = components;
  const { values, field, reset, validateDraft } = useLeaveForm(
    {
      organizationId: organizationId ?? "",
      entityId: "",
      period: "",
      fromDate: "",
      toDate: "",
    },
    { initialValues },
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const pending = useRef(false);

  const entityOptions = toOptions(
    entities.filter((row) =>
      sameId(row.organizationId, values.organizationId),
    ),
    (row) => row.name,
  );

  async function handleSave(event) {
    event.preventDefault();
    if (pending.current) return;

    const data = validateDraft({
      required: REQUIRED_FIELDS,
      validate: validateDateRange,
    });

    if (!data) {
      setFeedback({
        message: "Please check the highlighted fields.",
        type: "warning",
      });
      return;
    }

    pending.current = true;
    setSaving(true);
    setFeedback(null);
    onSavingChange?.(true);

    const id = initialValues?.id;
    let row;

    try {
      const saved = saveRecord
        ? await saveRecord({ kind: "years", id, data })
        : { ...data, id: id ?? globalThis.crypto.randomUUID() };

      if (saved?.id == null || saved.id === "") {
        throw new Error("The save response did not include a record ID.");
      }

      row = { ...initialValues, ...data, ...saved };
    } catch (error) {
      setFeedback({
        message: error?.message || "Unable to save. Please try again.",
        type: "error",
      });
      return;
    } finally {
      pending.current = false;
      setSaving(false);
      onSavingChange?.(false);
    }

    const success = {
      message: saveRecord
        ? "Leave Year saved."
        : "Leave Year saved for this session.",
      type: "success",
    };

    setFeedback(success);
    onSaved?.(row, success);
  }

  function handleCancel() {
    if (pending.current) return;

    reset();
    setFeedback(null);
    onCancel?.();
  }

  return (
    <form className="lc-form" noValidate onSubmit={handleSave}>
      <fieldset disabled={saving}>
        <div className="hrms-form-row">
          <FormSelect
            label="Organization"
            {...field("organizationId")}
            options={organizations}
            required
          />
          <FormSelect
            label="Entity"
            {...field("entityId")}
            options={entityOptions}
            disabled={!values.organizationId}
            required
          />
          <FormSelect
            label="Leave Year"
            {...field("period")}
            options={periods}
            required
          />
          <FormDate
            label="From Date"
            {...field("fromDate")}
            max={values.toDate || undefined}
            required
          />
          <FormDate
            label="To Date"
            {...field("toDate")}
            min={values.fromDate || undefined}
            required
          />
        </div>
      </fieldset>

      <div className="hrms-form-section-footer">
        <FormButton
          type="button"
          variant="secondary"
          onClick={handleCancel}
          disabled={saving}
        >
          Cancel
        </FormButton>
        <FormButton type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </FormButton>
      </div>

      {feedback &&
        (Toast ? (
          <Toast
            message={feedback.message}
            type={feedback.type}
            onClose={() => setFeedback(null)}
          />
        ) : (
          <p
            className="ld-notice"
            role={feedback.type === "success" ? "status" : "alert"}
          >
            {feedback.message}
          </p>
        ))}
    </form>
  );
}