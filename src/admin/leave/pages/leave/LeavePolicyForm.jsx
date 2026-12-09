import React from "react";
import { useLeaveForm, sameId, toOptions } from "./LeaveForm";

export default function LeavePolicyForm(props) {
  const { FormSelect, FormInput, FormCheckbox, FormButton } = props.components;
  const { values, field, submit, check } = useLeaveForm(
    {
      organizationId: props.organizationId,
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
    props,
  );
  const groups = toOptions(
    props.groups.filter((row) =>
      sameId(row.organizationId, values.organizationId),
    ),
    (row) => row.groupName,
  );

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

  return (
    <form
      className="lc-form"
      noValidate
      onSubmit={(event) =>
        submit(
          event,
          [
            "organizationId",
            "leaveGroupId",
            "leaveTypeId",
            "entitlement",
            "backdatedDays",
          ],
          numericFields,
          undefined,
          (data) => ({
            ...data,
            eventDateRequired: data.eventBased && data.eventDateRequired,
            eventBeforeDays: data.eventBased ? data.eventBeforeDays : null,
            eventAfterDays: data.eventBased ? data.eventAfterDays : null,
            eventWindowDays: data.eventBased ? data.eventWindowDays : null,
            attachmentAfterDays: data.attachmentRequired
              ? data.attachmentAfterDays
              : null,
            autoApproveAfterDays: data.autoApproval
              ? data.autoApproveAfterDays
              : null,
          }),
        )
      }
    >
      <fieldset disabled={props.saving}>
        <section className="lc-form-section">
          <h3>Basic Information</h3>
          <div className="hrms-form-row-3">
            <FormSelect
              label="Organization"
              {...field("organizationId")}
              options={props.organizations}
              required
            />
            <FormSelect
              label="Leave Group"
              {...field("leaveGroupId")}
              options={groups}
              required
            />
            <FormSelect
              label="Leave Type"
              {...field("leaveTypeId")}
              options={props.types}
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
  <h3>Leave Rules & Limits</h3>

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
          onClick={props.onCancel}
          disabled={props.saving}
        >
          Cancel
        </FormButton>
        <FormButton type="submit" disabled={props.saving}>
          {props.saving ? "Saving…" : "Save"}
        </FormButton>
      </div>
    </form>
  );
}
