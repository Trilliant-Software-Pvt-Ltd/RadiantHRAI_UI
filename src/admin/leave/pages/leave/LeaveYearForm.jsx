import React from "react";
import { useLeaveForm, periods, sameId, toOptions } from "./LeaveForm";

export default function LeaveYearForm(props) {
  const { FormSelect, FormDate, FormButton } = props.components;
  const { values, field, submit } = useLeaveForm(
    {
      organizationId: props.organizationId,
      entityId: "",
      period: "",
      fromDate: "",
      toDate: "",
    },
    props,
  );
  const entities = toOptions(
    props.entities.filter((row) =>
      sameId(row.organizationId, values.organizationId),
    ),
    (row) => row.name,
  );

  return (
    <form
      className="lc-form"
      noValidate
      onSubmit={(event) =>
        submit(
          event,
          ["organizationId", "entityId", "period", "fromDate", "toDate"],
          [],
          (data) =>
            data.fromDate && data.toDate && data.fromDate > data.toDate
              ? { toDate: "To Date must be on or after From Date." }
              : {},
        )
      }
    >
      <fieldset disabled={props.saving}>
        <div className="hrms-form-row">
          <FormSelect
            label="Organization"
            {...field("organizationId")}
            options={props.organizations}
            required
          />
          <FormSelect
            label="Entity"
            {...field("entityId")}
            options={entities}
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
