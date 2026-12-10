import { useEffect, useMemo, useState } from "react";
import { FiTrash2 } from "react-icons/fi";

import FormSelect from "../../../../common/components/Form/FormSelect";
import FormInput from "../../../../common/components/Form/FormInput";
import FormButton from "../../../../common/components/Form/FormButton";
import FormOffcanvas from "../../../../common/components/offcanvas/FormOffcanvas.jsx";
import Toast from "../../../../common/components/Popups/Toast";

import { useMasterData } from "../../../../common/hooks/useMasterData.js";
import useAuthStore from "../../../../auth/store/authStore";
import { getEntitiesByOrganizationId } from "../../../../common/services/masterDataApi";
import { createPayrollGroup } from "../../services/PayrollSettingApi";

function getResponseList(response) {
  const body = response?.data ?? response ?? {};

  const data =
    body?.data ??
    body?.Data ??
    body?.result ??
    body?.Result ??
    body;

  if (Array.isArray(data)) return data;

  const list =
    data?.items ??
    data?.Items ??
    data?.entities ??
    data?.Entities ??
    data?.data ??
    data?.Data ??
    [];

  return Array.isArray(list) ? list : [];
}

function getEntityId(item) {
  return (
    item?.RDHR0000IIID ??
    item?.Id ??
    item?.ID ??
    item?.id ??
    item?.EntityId ??
    item?.entityId ??
    ""
  );
}

function getEntityName(item) {
  return (
    item?.RDHR0000IIName ??
    item?.Name ??
    item?.name ??
    item?.EntityName ??
    item?.entityName ??
    ""
  );
}

function cloneSettings(settings) {
  if (typeof structuredClone === "function") {
    return structuredClone(settings ?? {});
  }

  return JSON.parse(JSON.stringify(settings ?? {}));
}

export default function PayrollGroupForm({
  groups = [],
  initialGroupSettings = {},
  createGroupSettings,
  onSaved,
  onCancel,
}) {
  // Master data and logged-in user information are owned by this form.
  const { organizationOptions = [] } = useMasterData();
  const employeeId = useAuthStore((state) => state.employeeId);

  const organizations = useMemo(
    () =>
      organizationOptions.map((item) => ({
        id: String(item.value ?? ""),
        name: item.label ?? "",
      })).filter((item) => item.id && item.name),
    [organizationOptions],
  );

  const [value, setValue] = useState({
    organizationId: "",
    entityId: "",
    names: [""],
  });

  const [entities, setEntities] = useState([]);
  const [entitiesLoading, setEntitiesLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(message, type = "success") {
    setToast({ message, type });
  }

  // Select the first organization after master data has loaded.
  useEffect(() => {
    if (!organizations.length) return;

    setValue((previous) => {
      if (previous.organizationId) return previous;

      return {
        ...previous,
        organizationId: organizations[0].id,
        entityId: "",
      };
    });
  }, [organizations]);

  // Load entities for the selected organization and select the first entity.
  useEffect(() => {
    if (!value.organizationId) {
      setEntities([]);
      setEntitiesLoading(false);
      return undefined;
    }

    let isCurrent = true;
    const selectedOrganizationId = String(value.organizationId);

    setEntities([]);
    setEntitiesLoading(true);
    setValue((previous) => ({
      ...previous,
      entityId: "",
    }));

    async function loadEntities() {
      try {
        const response = await getEntitiesByOrganizationId(
          selectedOrganizationId,
          employeeId,
        );

        if (!isCurrent) return;

        const entityList = getResponseList(response);

        const mappedEntities = entityList
          .map((item) => ({
            id: String(getEntityId(item)),
            name: String(getEntityName(item)),
            organizationId: selectedOrganizationId,
          }))
          .filter((item) => item.id && item.name);

        setEntities(mappedEntities);

        setValue((previous) => ({
          ...previous,
          entityId: mappedEntities[0]?.id ?? "",
        }));
      } catch (error) {
        console.error("Payroll Group entity API error:", error);

        if (isCurrent) {
          setEntities([]);
          setValue((previous) => ({
            ...previous,
            entityId: "",
          }));

          showToast(
            error?.response?.data?.message ||
              "Unable to load entities for the selected organization.",
            "error",
          );
        }
      } finally {
        if (isCurrent) {
          setEntitiesLoading(false);
        }
      }
    }

    loadEntities();

    return () => {
      isCurrent = false;
    };
  }, [value.organizationId, employeeId]);

  function handleOrganizationChange(event) {
    const organizationId = String(event?.target?.value ?? event ?? "");

    setValue((previous) => ({
      ...previous,
      organizationId,
      entityId: "",
    }));

    setEntities([]);
    setErrors({});
  }

  function handleEntityChange(event) {
    const entityId = String(event?.target?.value ?? event ?? "");

    setValue((previous) => ({
      ...previous,
      entityId,
    }));

    setErrors({});
  }

  function handleGroupNameChange(index, newName) {
    setValue((previous) => ({
      ...previous,
      names: previous.names.map((name, position) =>
        position === index ? newName : name,
      ),
    }));

    setErrors((previous) => ({
      ...previous,
      [`groupName-${index}`]: "",
    }));
  }

  function addGroupName() {
    setValue((previous) => ({
      ...previous,
      names: [...previous.names, ""],
    }));
  }

  function removeGroupName(index) {
    setValue((previous) => ({
      ...previous,
      names: previous.names.filter((_, position) => position !== index),
    }));

    setErrors({});
  }

  function validateForm() {
    const nextErrors = {};

    const organization = organizations.find(
      (item) => item.id === String(value.organizationId),
    );

    const entity = entities.find(
      (item) =>
        item.id === String(value.entityId) &&
        item.organizationId === String(value.organizationId),
    );

    if (!organization) {
      nextErrors.organizationId = "Select an organization.";
    }

    if (!entity) {
      nextErrors.entityId = "Select an entity.";
    }

    const existingNames = new Set(
      groups
        .filter(
          (group) =>
            String(group.organizationId) === String(value.organizationId) &&
            String(group.entityId) === String(value.entityId),
        )
        .map((group) => String(group.name ?? "").trim().toLowerCase()),
    );

    const submittedNames = new Set();

    value.names.forEach((name, index) => {
      const normalizedName = String(name ?? "").trim().toLowerCase();

      if (!normalizedName) {
        nextErrors[`groupName-${index}`] = "Enter a group name.";
      } else if (
        existingNames.has(normalizedName) ||
        submittedNames.has(normalizedName)
      ) {
        nextErrors[`groupName-${index}`] =
          "This group name is already used for the entity.";
      }

      if (normalizedName) submittedNames.add(normalizedName);
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  // Keep the backend field names from the Payroll Group API contract.
  function buildPayloads() {
    return value.names.map((name) => ({
      IsDeactivated: true,
      CreatedByUser: String(employeeId ?? "admin"),
      SourceID: "WEB",
      RDHR0000CLIVID_Encrypted: "",
      RDHR0000CLIVName: String(name).trim(),
      RDHR0000IID: Number(value.organizationId),
      RDHR0000IIID: Number(value.entityId),
    }));
  }

  async function handleSave() {
    if (saving) return;

    if (!validateForm()) {
      showToast("Please correct the highlighted fields.", "error");
      return;
    }

    try {
      setSaving(true);

      const payloads = buildPayloads();

      // Create each payroll group separately.
      for (const payload of payloads) {
        await createPayrollGroup(payload);
      }

      const selectedOrganization = organizations.find(
        (item) => item.id === String(value.organizationId),
      );

      const selectedEntity = entities.find(
        (item) => item.id === String(value.entityId),
      );

      const newGroups = value.names.map((name) => ({
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        name: String(name).trim(),
        organizationId: String(value.organizationId),
        entityId: String(value.entityId),
        organizationName: selectedOrganization?.name ?? "",
        entityName: selectedEntity?.name ?? "",
        settings:
          typeof createGroupSettings === "function"
            ? createGroupSettings()
            : cloneSettings(initialGroupSettings),
      }));

      // Update the parent dashboard only after every API call succeeds.
      // The parent handles the success toast and closes the offcanvas.
      onSaved?.(newGroups);
    } catch (error) {
      console.error("Payroll Group save error:", error);

      showToast(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to save payroll groups.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="rps-grid">
        <FormSelect
          label="Organization"
          name="organizationId"
          required
          value={value.organizationId}
          error={errors.organizationId}
          options={organizations.map((item) => ({
            value: item.id,
            label: item.name,
          }))}
          onChange={handleOrganizationChange}
        />

        <FormSelect
          label="Entity"
          name="entityId"
          required
          value={value.entityId}
          error={errors.entityId}
          disabled={!value.organizationId || entitiesLoading}
          options={entities.map((entity) => ({
            value: entity.id,
            label: entity.name,
          }))}
          onChange={handleEntityChange}
        />
      </div>

      {entitiesLoading && (
        <p className="rps-helper-text">Loading entities...</p>
      )}

      {!entitiesLoading &&
        value.organizationId &&
        entities.length === 0 && (
          <p className="rps-helper-text">
            No entities found for this organization.
          </p>
        )}

      {value.names.map((name, index) => (
        <div className="rps-group-row" key={`group-name-${index}`}>
          <FormInput
            label={
              value.names.length > 1
                ? `Group Name ${index + 1}`
                : "Group Name"
            }
            name={`groupName-${index}`}
            value={name}
            required
            error={errors[`groupName-${index}`]}
            onChange={(event) =>
              handleGroupNameChange(index, event.target.value)
            }
          />

          {value.names.length > 1 && (
            <button
              className="rps-group-remove"
              type="button"
              aria-label={`Remove Group Name ${index + 1}`}
              disabled={saving}
              onClick={() => removeGroupName(index)}
            >
              <FiTrash2 aria-hidden="true" />
            </button>
          )}
        </div>
      ))}

      <div className="rps-actions">
        <FormButton
          type="button"
          variant="secondary"
          onClick={addGroupName}
          disabled={saving}
        >
          + Add Group
        </FormButton>
      </div>

      {/* Save and Cancel buttons - same footer style as FinancialYearForm */}
      <div className="rps-actions hrms-form-section-footer">
        <FormButton
          variant="secondary"
          type="button"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </FormButton>

        <FormButton
          type="button"
          onClick={handleSave}
          disabled={saving || entitiesLoading || !organizations.length}
        >
          {saving ? "Saving..." : "Save"}
        </FormButton>
      </div>
    </>
  );
}

// Keep this component exported because PayrollSettings.jsx uses it
// for the other payroll configuration panels.
export function PayrollFormOffcanvas({
  title,
  onClose,
  onApply,
  errors = {},
  group,
  canApply,
  children,
}) {
  return (
    <FormOffcanvas
      show
      title={title}
      onClose={onClose}
      width="min(100vw, 620px)"
    >
      <form className="rps-panel" onSubmit={onApply} noValidate>
        {group && (
          <FormSelect
            label="Group"
            name="payrollGroupId"
            required
            {...group}
          />
        )}

        {children}

        {Object.keys(errors).length > 0 && (
          <p className="rps-error">
            Correct the highlighted fields before applying.
          </p>
        )}

      </form>
    </FormOffcanvas>
  );
}
