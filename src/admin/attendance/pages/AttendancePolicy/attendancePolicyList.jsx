import React, { useEffect, useState, useMemo } from "react";
import { FiList } from "react-icons/fi";
import { useNavigate } from "react-router-dom";

import DataTable from "../../../../common/components/DataTable/DataTable";
import PageLoader from "../../../../common/components/Loader/PageLoader";

import { getAttendancePolicyList } from "../../services/AttendancePolicyApi";

const EMPTY_POLICIES = [];

const columns = [
  { header: "Organization", key: "organization", accessor: "organization" },
  { header: "Entity", key: "entity", accessor: "entity" },
  { header: "Policy Name", key: "policyName", accessor: "policyName" },
  { header: "Backdated Days", key: "backdatedDays", accessor: "backdatedDays" },
  { header: "Future Days", key: "futureDays", accessor: "futureDays" },
  {
    header: "Auto Approval Days",
    key: "autoApprovalDays",
    accessor: "autoApprovalDays",
  },
];

function toTableRow(policy) {
  return {
    id: policy.id,
    organization:policy.organizationName || String(policy.organizationId ?? "—"),
    entity: policy.entityName || String(policy.entityId ?? "—"),
    policyName: policy.policyName || "—",
    backdatedDays: policy.backdatedDays ?? "—",
    futureDays: policy.futureDays ?? "—",
    autoApprovalDays: policy.autoApprovalDays ?? "—",
  };
}

export default function AttendancePolicyList({
  policies,
  loadPolicies,
  loading: suppliedLoading,
  onAdd,
}) {
  const navigate = useNavigate();
  const [loadedPolicies, setLoadedPolicies] = useState(EMPTY_POLICIES);
  const [loading, setLoading] = useState(
    Boolean(loadPolicies && policies === undefined),
  );
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const shouldLoad =
    policies === undefined && typeof loadPolicies === "function";

  useEffect(() => {
    if (!shouldLoad) return;

    let active = true;
    setLoading(true);
    setError("");

    async function fetchPolicies() {
      try {
        const rows = await loadPolicies();
        if (!Array.isArray(rows)) {
          throw new Error("The policy loader must return an array.");
        }
        if (active) setLoadedPolicies(rows);
      } catch (requestError) {
        if (active) {
          setError(
            requestError?.message || "Unable to load attendance policies.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchPolicies();

    return () => {
      active = false;
    };
  }, [shouldLoad, loadPolicies, attempt]);

  const handleAdd = () => {
    if (typeof onAdd === "function") {
      onAdd();
      return;
    }
    navigate("/admin/attendance/attendance-policy/add", {
      state: { mode: "create" },
    });
  };

  const pageLoading = suppliedLoading || (shouldLoad && loading);

  if (pageLoading) {
    return <PageLoader message="Loading attendance policies..." />;
  }

  const data = (policies ?? (shouldLoad ? loadedPolicies : EMPTY_POLICIES)).map(
    toTableRow,
  );
  const organization = useMemo(
    () => [
      {
        key: "RDHR0000IID",
        label: "Organization",
        options: [
          ...new Set(data.map((item) => item.RDHR0000IName).filter(Boolean)),
        ],
        placeholder: "All Organization",
      },
    ],
    [data],
  );










// Store attendance policy records
const [listPolicies, setListPolicies] = useState([]);

// Fetch API records
const fetchAttendancePolicy = async () => {
  try {
    setLoading(true);

    const response = await getAttendancePolicyList();

    // Display API records in console
    console.log("Attendance Policy List Records:", response);

    // Display records in table format in console
    console.table(response);

    setListPolicies(response);
  } catch (error) {
    console.error("Attendance Policy API Error:", error);
  } finally {
    setLoading(false);
  }
};

// Call API when component loads
useEffect(() => {
  fetchAttendancePolicy();
}, []);






  return (
    <div className="hrms-form-container organization-entity-list-page">
      {shouldLoad && error && (
        <div className="org-entity-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setAttempt((previous) => previous + 1)}>
            Retry
          </button>
        </div>
      )}

      <DataTable
        data={data}
        columns={columns}
        rowKey="id"
        title="Attendance Policy - List"
        titleIcon={<FiList size={19} />}
        showTitle
        searchable
        searchPlaceholder="Search attendance policies..."
        filterable
        filters={organization}
        showAddButton
        addLabel="Add"
        onAdd={handleAdd}
        pageSizeOptions={[10, 25, 50, 100]}
        defaultPageSize={10}
        enableExport
        enableCopy
        enableCsv
        enableExcel
        enablePdf
        enablePrint
        fileName="attendance-policies"
        emptyMessage={
          shouldLoad && error
            ? "Policies could not be loaded."
            : "No attendance policies found."
        }
        className="organization-entity-table"
      />
    </div>
  );
}
