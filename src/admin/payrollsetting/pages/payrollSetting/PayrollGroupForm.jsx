import { FiTrash2 } from "react-icons/fi";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormInput from "../../../../common/components/Form/FormInput";
import FormButton from "../../../../common/components/Form/FormButton";
import FormOffcanvas from "../../../../common/components/offcanvas/FormOffcanvas.jsx";

export default function PayrollGroupForm({
  value,
  change,
  organizations,
  entities,
  errors,
}) {
  const entityOptions = entities.filter(
    (entity) => String(entity.organizationId) === value.organizationId,
  );

  return (
    <>
      <div className="rps-grid">
        <FormSelect
          label="Organization"
          name="organizationId"
          required
          value={value.organizationId}
          error={errors.organizationId}
          options={organizations.map((item) => ({
            value: String(item.id),
            label: item.name,
          }))}
          onChange={(event) =>
            change({
              ...value,
              organizationId: event.target.value,
              entityId: "",
            })
          }
        />
        <FormSelect
          label="Entity"
          name="entityId"
          required
          disabled={!value.organizationId}
          value={value.entityId}
          error={errors.entityId}
          options={entityOptions.map((item) => ({
            value: String(item.id),
            label: item.name,
          }))}
          onChange={(event) =>
            change({ ...value, entityId: event.target.value })
          }
        />
      </div>
      {value.names.map((name, index) => (
        <div className="rps-group-row" key={index}>
          <FormInput
            label={
              value.names.length > 1 ? `Group Name ${index + 1}` : "Group Name"
            }
            name={`groupName-${index}`}
            value={name}
            required
            error={errors[`groupName-${index}`]}
            onChange={(event) =>
              change({
                ...value,
                names: value.names.map((entry, position) =>
                  position === index ? event.target.value : entry,
                ),
              })
            }
          />
          {value.names.length > 1 && (
            <button
              className="rps-group-remove"
              type="button"
              aria-label={`Remove Group Name ${index + 1}`}
              onClick={() =>
                change({
                  ...value,
                  names: value.names.filter(
                    (_, position) => position !== index,
                  ),
                })
              }
            >
              <FiTrash2 aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
      <FormButton
        type="button"
        variant="secondary"
        onClick={() => change({ ...value, names: [...value.names, ""] })}
      >
        + Add Group
      </FormButton>
    </>
  );
}

export function PayrollFormOffcanvas({
  title, onClose, onApply, errors, group, canApply, cancelLabel = "Cancel", children,
}) {
  return (
    <FormOffcanvas show title={title} onClose={onClose} width="min(100vw, 620px)">
      <form className="rps-panel" onSubmit={onApply} noValidate>
        {group && <FormSelect label="Group" name="payrollGroupId" required {...group} />}
        {children}
        {Object.keys(errors).length > 0 && (
          <p className="rps-error">Correct the highlighted fields before applying.</p>
        )}
        {(children || canApply) && (
          <footer className="rps-panel-footer">
            <FormButton type="button" variant="secondary" onClick={onClose}>
              {cancelLabel}
            </FormButton>
            {canApply && <FormButton type="submit">Apply</FormButton>}
          </footer>
        )}
      </form>
    </FormOffcanvas>
  );
}

export function configureDraft() {
  return { organizationId: "", entityId: "", names: [""] };
}

function groupNameKey(name) {
  return name.trim().toLowerCase();
}

export function buildPayrollGroups({ configuration, organizations, entities, groups, initialGroupSettings, newSettings }) {
  const { organizationId, entityId, names } = configuration;
  const organization = organizations.find(
    (item) => String(item.id) === organizationId,
  );
  const entity = entities.find(
    (item) =>
      String(item.id) === entityId &&
      String(item.organizationId) === organizationId,
  );
  const nextErrors = {};
  if (!organization) nextErrors.organizationId = "Select an organization.";
  if (!entity) nextErrors.entityId = "Select an entity.";

  const usedNames = new Set(
    groups
      .filter(
        (group) =>
          group.organizationId === organizationId &&
          group.entityId === entityId,
      )
      .map((group) => groupNameKey(group.name)),
  );

  names.forEach((name, index) => {
    const key = groupNameKey(name);
    if (!key) nextErrors[`groupName-${index}`] = "Enter a group name.";
    else if (usedNames.has(key))
      nextErrors[`groupName-${index}`] =
        "This group name is already used for the entity.";
    usedNames.add(key);
  });

  if (Object.keys(nextErrors).length) return { errors: nextErrors };

  const newGroups = names.map((name, index) => ({
    id: crypto.randomUUID(),
    name: name.trim(),
    organizationId,
    entityId,
    organizationName: organization.name,
    entityName: entity.name,
    settings:
      !groups.length && index === 0
        ? structuredClone(initialGroupSettings)
        : newSettings(),
  }));
  return { errors: nextErrors, newGroups };
}
