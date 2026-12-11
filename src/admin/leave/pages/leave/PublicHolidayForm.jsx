import React, { useRef, useState } from "react";
import { sameId, toOptions, useLeaveForm } from "./LeaveForm";

const REQUIRED_FIELDS = [
  "organizationId",
  "entityId",
  "leaveYearId",
  "holidayName",
  "holidayDate",
];

export default function PublicHolidayForm({
  components,
  organizationId,
  organizations,
  entities,
  years,
  initialValues,
  saveRecord,
  onSaved,
  onCancel,
  onSavingChange,
}) {
  const { FormSelect, FormInput, FormDate, FormButton, Toast } = components;
  const { values, field, reset, validateDraft } = useLeaveForm(
    {
      organizationId: organizationId ?? "",
      entityId: "",
      leaveYearId: "",
      holidayName: "",
      holidayDate: "",
    },
    { initialValues },
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const pending = useRef(false);

  const entityOptions = toOptions(
    entities.filter((entity) =>
      sameId(entity.organizationId, values.organizationId),
    ),
    (entity) => entity.name,
  );

  const matchingYears = years.filter(
    (year) =>
      sameId(year.organizationId, values.organizationId) &&
      sameId(year.entityId, values.entityId),
  );
  const yearOptions = toOptions(
    matchingYears,
    (year) => `${year.fromDate} to ${year.toDate}`,
  );
  const selectedYear = matchingYears.find((year) =>
    sameId(year.id, values.leaveYearId),
  );

  function validateHolidayDate({ holidayDate }) {
    if (
      holidayDate &&
      selectedYear &&
      (holidayDate < selectedYear.fromDate || holidayDate > selectedYear.toDate)
    ) {
      return { holidayDate: "Choose a date within the selected leave year." };
    }

    return {};
  }

  async function handleSave(event) {
    event.preventDefault();

    // Block a second submission while the first request is pending.
    if (pending.current) return;

    const data = validateDraft({
      required: REQUIRED_FIELDS,
      validate: validateHolidayDate,
    });

    if (!data) {
      setFeedback({
        message: "Please check the highlighted fields.",
        type: "warning",
      });
      return;
    }

    // The adapter receives an existing ID for edits and undefined for creates.
    const id = initialValues?.id;
    pending.current = true;
    setSaving(true);
    setFeedback(null);
    onSavingChange?.(true);

    let row;

    try {
      // API binding: keep the existing adapter responsible for the endpoint,
      // HTTP method, and authentication. Without it, this is a session-only save.
      const saved = saveRecord
        ? await saveRecord({ kind: "holidays", id, data })
        : { ...data, id: id ?? globalThis.crypto.randomUUID() };

      // The adapter must return the saved record with its ID.
      if (saved?.id == null || saved.id === "") {
        throw new Error("The save response did not include a record ID.");
      }

      // Keep fields omitted by the response and prefer values returned by the API.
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
        ? "Public Holiday saved."
        : "Public Holiday saved for this session.",
      type: "success",
    };

    setFeedback(success);

    // The parent updates the dashboard only after the save succeeds.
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
            {...field("leaveYearId")}
            options={yearOptions}
            disabled={!values.entityId}
            required
          />
          <FormInput label="Holiday Name" {...field("holidayName")} required />
          <FormDate
            label="Holiday Date"
            {...field("holidayDate")}
            min={selectedYear?.fromDate}
            max={selectedYear?.toDate}
            required
          />
        </div>
      </fieldset>

      <div className="lc-form-actions hrms-form-section-footer">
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