import React from "react";
import { useLeaveForm, sameId, toOptions } from "./LeaveForm";

export default function PublicHolidayForm(props) {
  const { FormSelect, FormInput, FormDate, FormButton } = props.components;
  const { values, field, submit } = useLeaveForm(
    {
      organizationId: props.organizationId,
      entityId: "",
      leaveYearId: "",
      holidayName: "",
      holidayDate: "",
    },
    props,
  );
  const entities = toOptions(
    props.entities.filter((row) =>
      sameId(row.organizationId, values.organizationId),
    ),
    (row) => row.name,
  );
  const years = props.years.filter(
    (row) =>
      sameId(row.organizationId, values.organizationId) &&
      sameId(row.entityId, values.entityId),
  );
  const yearOptions = toOptions(
    years,
    (row) => `${row.fromDate} to ${row.toDate}`,
  );
  const selectedYear = years.find((row) => sameId(row.id, values.leaveYearId));

  return (
    <form
      className="lc-form"
      noValidate
      onSubmit={(event) =>
        submit(
          event,
          [
            "organizationId",
            "entityId",
            "leaveYearId",
            "holidayName",
            "holidayDate",
          ],
          [],
          (data) =>
            data.holidayDate &&
            selectedYear &&
            (data.holidayDate < selectedYear.fromDate ||
              data.holidayDate > selectedYear.toDate)
              ? { holidayDate: "Choose a date within the selected leave year." }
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
