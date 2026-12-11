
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
  // Master data and logged-in user information.
  const { organizationOptions = [] } = useMasterData();
  const employeeId = useAuthStore((state) => state.employeeId);
  const employeeName = useAuthStore((state) => state.employeeName);
  const organizations = useMemo(
    () =>
      (Array.isArray(organizationOptions) ? organizationOptions : [])
        .map((item) => ({
          id: String(item.value ?? ""),
          name: item.label ?? "",
        }))
        .filter((item) => item.id && item.name),
    [organizationOptions],
  );

  // Form state.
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

  // Automatically select the first organization.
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

  // Load entities whenever organization changes.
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

        // Automatically select the first entity.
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
              error?.message ||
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

  // Organization dropdown change.
  function handleOrganizationChange(event) {
    const organizationId = String(
      event?.target?.value ?? event ?? "",
    );

    setValue((previous) => ({
      ...previous,
      organizationId,
      entityId: "",
    }));

    setEntities([]);
    setErrors({});
  }

  // Entity dropdown change.
  function handleEntityChange(event) {
    const entityId = String(event?.target?.value ?? event ?? "");

    setValue((previous) => ({
      ...previous,
      entityId,
    }));

    setErrors({});
  }

  // Group name change.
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

  // Add another group name field.
  function addGroupName() {
    setValue((previous) => ({
      ...previous,
      names: [...previous.names, ""],
    }));
  }

  // Remove group name field.
  function removeGroupName(index) {
    setValue((previous) => ({
      ...previous,
      names: previous.names.filter(
        (_, position) => position !== index,
      ),
    }));

    setErrors({});
  }

  // Validate the complete form.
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
            String(group.organizationId) ===
              String(value.organizationId) &&
            String(group.entityId) === String(value.entityId),
        )
        .map((group) =>
          String(group.name ?? "").trim().toLowerCase(),
        ),
    );

    const submittedNames = new Set();

    value.names.forEach((name, index) => {
      const normalizedName = String(name ?? "")
        .trim()
        .toLowerCase();

      if (!normalizedName) {
        nextErrors[`groupName-${index}`] = "Enter a group name.";
      } else if (
        existingNames.has(normalizedName) ||
        submittedNames.has(normalizedName)
      ) {
        nextErrors[`groupName-${index}`] =
          "This group name is already used for the entity.";
      }

      if (normalizedName) {
        submittedNames.add(normalizedName);
      }
    });

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  }

  // Preserve the existing Payroll Group API payload.
  function buildPayloads() {
    return value.names.map((name) => ({
      IsDeactivated: false,
      CreatedByUser: String(employeeName ?? "admin"),
      SourceID: "WEB",
      RDHR0000CLIVID_Encrypted: "",
      RDHR0000CLIVName: String(name).trim(),
      RDHR0000IID: Number(value.organizationId),
      RDHR0000IIID: Number(value.entityId),
    }));
  }

  // Save payroll groups.
  async function handleSave() {
    if (saving) return;

    if (!validateForm()) {
      showToast("Please correct the highlighted fields.", "error");
      return;
    }

    try {
      setSaving(true);

      const payloads = buildPayloads();

      // Create each group using the existing API.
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
            : `${Date.now()}-${Math.random()
                .toString(16)
                .slice(2)}`,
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

      // Notify parent only after all API calls succeed.
      // Parent should refresh/update dashboard data here.
      onSaved?.(newGroups);

      // Success feedback belongs to this form.
      showToast("Payroll groups saved successfully.", "success");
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
          disabled={
            saving ||
            entitiesLoading ||
            !organizations.length
          }
        >
          {saving ? "Saving..." : "Save"}
        </FormButton>
      </div>
    </>
  );
}

// Keep this export for existing PayrollSettings imports.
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
      <form
        className="rps-panel"
        onSubmit={onApply}
        noValidate
      >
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
