import React, { useRef, useState } from "react";
import { useLeaveForm } from "./LeaveForm";

export default function LeaveTypeForm({
  components,
  initialValues,
  saveRecord,
  onSaved,
  onCancel,
  onSavingChange,
}) {
  const { FormInput, FormToggleSwitch, FormButton, Toast } = components;
  const { values, field, change, reset, validateDraft } = useLeaveForm(
    { leaveType: "", shortName: "", active: false },
    { initialValues },
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const pending = useRef(false);

  async function handleSave(event) {
    event.preventDefault();
    if (pending.current) return;

    const data = validateDraft({ required: ["leaveType", "shortName"] });

    if (!data) {
      setFeedback({
        message: "Please check the highlighted fields.",
        type: "warning",
      });
      return;
    }

    const id = initialValues?.id;
    pending.current = true;
    setSaving(true);
    setFeedback(null);
    onSavingChange?.(true);

    let row;

    try {
      const saved = saveRecord
        ? await saveRecord({ kind: "types", id, data })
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
        ? "Leave Type saved."
        : "Leave Type saved for this session.",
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
          <FormInput label="Leave Type" {...field("leaveType")} required />
          <FormInput label="Short Name" {...field("shortName")} required />

          <div className="lc-switch">
            <span>Active</span>
            <FormToggleSwitch
              label="Active"
              checked={values.active}
              onChange={(checked) =>
                change({
                  target: { name: "active", type: "checkbox", checked },
                })
              }
            />
          </div>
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