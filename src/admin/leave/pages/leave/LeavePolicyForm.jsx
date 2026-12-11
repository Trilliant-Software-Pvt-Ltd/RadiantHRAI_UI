import React, { useRef, useState } from "react";
import { sameId, toOptions, useLeaveForm } from "./LeaveForm";

const REQUIRED_FIELDS = [
  "organizationId",
  "leaveGroupId",
  "leaveTypeId",
  "entitlement",
  "backdatedDays",
];

function buildPolicyPayload(draft) {
  // Send null for disabled rules so an edit clears any previously saved limits.
  return {
    ...draft,
    eventDateRequired: draft.eventBased && draft.eventDateRequired,
    eventBeforeDays: draft.eventBased ? draft.eventBeforeDays : null,
    eventAfterDays: draft.eventBased ? draft.eventAfterDays : null,
    eventWindowDays: draft.eventBased ? draft.eventWindowDays : null,
    attachmentAfterDays: draft.attachmentRequired
      ? draft.attachmentAfterDays
      : null,
    autoApproveAfterDays: draft.autoApproval ? draft.autoApproveAfterDays : null,
  };
}

export default function LeavePolicyForm({
  components,
  organizationId,
  organizations,
  groups,
  types,
  initialValues,
  saveRecord,
  onSaved,
  onCancel,
  onSavingChange,
}) {
  const { FormSelect, FormInput, FormCheckbox, FormButton, Toast } = components;

  const { values, field, check, reset, validateDraft } = useLeaveForm(
    {
      organizationId: organizationId ?? "",
      leaveGroupId: "",
      leaveTypeId: "",
      entitlement: "",
      backdatedDays: 0,
      advanceDays: 0,
      eventBeforeDays: "",
      eventAfterDays: "",
      eventWindowDays: "",
      attachmentAfterDays: "",
      autoApproveAfterDays: "",
      eventBased: false,
      eventDateRequired: false,
      attachmentRequired: false,
      autoApproval: false,
      sandwichRule: false,
      afterConfirmation: false,
      halfDay: false,
      active: false,
    },
    { initialValues },
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const pending = useRef(false);

  const groupOptions = toOptions(
    groups.filter((group) =>
      sameId(group.organizationId, values.organizationId),
    ),
    (group) => group.groupName,
  );

  async function handleSave(event) {
    event.preventDefault();
    if (pending.current) return;

    // Validate optional numeric fields only when their rules are enabled.
    const numericFields = [
      "entitlement",
      "backdatedDays",
      "advanceDays",
      ...(values.eventBased
        ? ["eventBeforeDays", "eventAfterDays", "eventWindowDays"]
        : []),
      ...(values.attachmentRequired ? ["attachmentAfterDays"] : []),
      ...(values.autoApproval ? ["autoApproveAfterDays"] : []),
    ];

    const draft = validateDraft({
      required: REQUIRED_FIELDS,
      numeric: numericFields,
    });

    if (!draft) {
      setFeedback({
        message: "Please check the highlighted fields.",
        type: "warning",
      });
      return;
    }

    const data = buildPolicyPayload(draft);
    const id = initialValues?.id;

    pending.current = true;
    setSaving(true);
    setFeedback(null);
    onSavingChange?.(true);

    let row;

    try {
      // API binding: the existing adapter handles the endpoint, HTTP method,
      // and authentication. An existing ID identifies an edit.
      const saved = saveRecord
        ? await saveRecord({ kind: "policies", id, data })
        : { ...data, id: id ?? globalThis.crypto.randomUUID() };

      // The adapter must return a record ID before the dashboard is updated.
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
        ? "Leave Policy saved."
        : "Leave Policy saved for this session.",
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
        <section className="lc-form-section">
          <h3>Basic Information</h3>
          <div className="hrms-form-row-3">
            <FormSelect
              label="Organization"
              {...field("organizationId")}
              options={organizations}
              required
            />
            <FormSelect
              label="Leave Group"
              {...field("leaveGroupId")}
              options={groupOptions}
              required
            />
            <FormSelect
              label="Leave Type"
              {...field("leaveTypeId")}
              options={types}
              required
            />
            <FormInput
              label="Annual Leave Entitlement (Days)"
              type="number"
              min={0}
              step="any"
              {...field("entitlement")}
              required
            />
            <FormInput
              label="Backdated Leave Limit (Days)"
              type="number"
              min={0}
              step="any"
              {...field("backdatedDays")}
              required
            />
            <FormInput
              label="Advance Leave Application Limit (Days)"
              type="number"
              min={0}
              step="any"
              {...field("advanceDays")}
            />
          </div>
        </section>

        <section className="lc-form-section">
          <h3>Leave Rules &amp; Limits</h3>
          <div className="hrms-form-row-3">
            <FormCheckbox
              label="Enable Event-Based Leave"
              {...check("eventBased")}
            />
            {values.eventBased && (
              <FormCheckbox
                label="Event Date Required"
                {...check("eventDateRequired")}
              />
            )}
          </div>

          {values.eventBased && (
            <div className="hrms-form-row-3">
              <FormInput
                label="Event Before Days"
                type="number"
                min={0}
                step="any"
                {...field("eventBeforeDays")}
              />
              <FormInput
                label="Event After Days"
                type="number"
                min={0}
                step="any"
                {...field("eventAfterDays")}
              />
              <FormInput
                label="Event Window Days"
                type="number"
                min={0}
                step="any"
                {...field("eventWindowDays")}
              />
            </div>
          )}
        </section>

        <section className="lc-form-section">
          <h3>Approval Settings</h3>
          <div className="lc-fields">
            <div>
              <FormCheckbox
                label="Attachment Required"
                {...check("attachmentRequired")}
              />
              <FormInput
                label="Attachment Required After (Days)"
                type="number"
                min={0}
                step="any"
                {...field("attachmentAfterDays")}
                disabled={!values.attachmentRequired}
              />
            </div>

            <div>
              <FormCheckbox
                label="Auto Approval Enabled"
                {...check("autoApproval")}
              />
              <FormInput
                label="Auto Approve After (Days)"
                type="number"
                min={0}
                step="any"
                {...field("autoApproveAfterDays")}
                disabled={!values.autoApproval}
              />
            </div>
          </div>
        </section>

        <section className="lc-form-section">
          <div className="hrms-form-row-3">
            <FormCheckbox
              label="Enable Sandwich Leave Rule"
              {...check("sandwichRule")}
            />
            <FormCheckbox
              label="Allow Leave Application After Confirmation"
              {...check("afterConfirmation")}
            />
            <FormCheckbox label="Allow Half-Day Leave" {...check("halfDay")} />
            <FormCheckbox label="Active" {...check("active")} />
          </div>
        </section>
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