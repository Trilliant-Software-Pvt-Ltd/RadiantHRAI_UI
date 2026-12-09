import React from "react";
import { useLeaveForm } from "./LeaveForm";

export default function LeaveGroupForm(props) {
  const { FormInput, FormButton } = props.components;
  const { values, field, submit } = useLeaveForm(
    { groupName: "", description: "" },
    props,
  );

  return (
    <form
      className="lc-form"
      noValidate
      onSubmit={(event) => submit(event, ["groupName"])}
    >
      <fieldset disabled={props.saving}>
        <div className="hrms-form-row">
        <FormInput label="Group Name" {...field("groupName")} required />
       
          <FormInput
            name="description"
            label="Description"
            value={values.description}
            onChange={field("description").onChange}
            rows={3}
          />
        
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
