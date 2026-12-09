import React from "react";
import { useLeaveForm } from "./LeaveForm";

export default function LeaveTypeForm(props) {
  const { FormInput, FormToggleSwitch, FormButton } = props.components;
  const { values, field, submit, change } = useLeaveForm(
    { leaveType: "", shortName: "", active: false },
    props,
  );

  return (
    <form
      className="lc-form"
      noValidate
      onSubmit={(event) => submit(event, ["leaveType", "shortName"])}
    >
      <fieldset disabled={props.saving}>
        <div className="hrms-form-row">
          <FormInput label="Leave Type" {...field("leaveType")} required />
          <FormInput label="Short Name" {...field("shortName")} required />
           <div className="lc-switch">
          <span>Active</span>
          <FormToggleSwitch
            label="Active"
            checked={values.active}
            onChange={(checked) =>
              change({ target: { name: "active", type: "checkbox", checked } })
            }
          />
        </div>
        </div>
       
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
