import React, { useRef, useState } from "react";
import { useLeaveForm } from "./LeaveForm";

export default function LeaveGroupForm({
  components,
  organizationId,
  initialValues,
  saveRecord,
  onSaved,
  onCancel,
  onSavingChange,
}) {
  const { FormInput, FormButton, Toast } = components;
  const { field, reset, validateDraft } = useLeaveForm(
    { groupName: "", description: "" },
    { initialValues },
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const pending = useRef(false);

  async function handleSave(event) {
    event.preventDefault();
    if (pending.current) return;

    const draft = validateDraft({ required: ["groupName"] });

    if (!draft) {
      setFeedback({
        message: "Please check the highlighted fields.",
        type: "warning",
      });
      return;
    }

    const data = {
      ...draft,
      organizationId: initialValues?.organizationId ?? organizationId,
    };
    const id = initialValues?.id;

    pending.current = true;
    setSaving(true);
    setFeedback(null);
    onSavingChange?.(true);

    let row;

    try {
      const saved = saveRecord
        ? await saveRecord({ kind: "groups", id, data })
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
        ? "Leave Group saved."
        : "Leave Group saved for this session.",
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
          <FormInput label="Group Name" {...field("groupName")} required />
          <FormInput label="Description" {...field("description")} rows={3} />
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