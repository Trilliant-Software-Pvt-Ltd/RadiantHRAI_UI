
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { FiList } from "react-icons/fi";
import { useNavigate } from "react-router-dom";

import PageLoader from "../../../../common/components/Loader/PageLoader";

import {
  EditIcon,
  DeleteIcon,
} from "../../../../common/components/Icons/Icons.jsx";

import Toast from "../../../../common/components/Popups/Toast";
import ConfirmPopup from "../../../../common/components/Popups/Alert.jsx";

import DataTable from "../../../../common/components/DataTable/DataTable";

import {
  getAttendancePolicyList,
  getAttendancePolicyById,
  deleteAttendancePolicy,
} from "../../services/AttendancePolicyApi";

import {
  getAttendancePolicyEncryptedId,
} from "../../mapper/AttendancePolicyMapper";

// =====================================================
// ROUTE
// =====================================================

const ATTENDANCE_POLICY_ROUTE =
  "/admin/attendance/attendance-policy/add";

// =====================================================
// RESPONSE HELPER
// =====================================================

const extractPolicyById = (response) => {
  let data = response?.data ?? response?.Data ?? response;

  data = data?.data ?? data?.Data ?? data?.result ?? data?.Result ?? data;

  return data;
};

// =====================================================
// COMPONENT
// =====================================================

export default function AttendancePolicyList() {
  const navigate = useNavigate();

  const [policyRows, setPolicyRows] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [toast, setToast] = useState(null);

  const [editingId, setEditingId] = useState(null);

  const [deletingId, setDeletingId] = useState(null);

  const [selectedPolicy, setSelectedPolicy] = useState(null);

  const [showDeleteConfirm, setShowDeleteConfirm] =
    useState(false);

  // =====================================================
  // TOAST
  // =====================================================

  const showToast = useCallback(
    (message, type = "info", duration = 3000) => {
      setToast({
        id: Date.now(),
        message,
        type,
        duration,
      });
    },
    []
  );

  const handleToastClose = useCallback(() => {
    setToast(null);
  }, []);

  // =====================================================
  // FETCH ATTENDANCE POLICY LIST
  // =====================================================

  const fetchAttendancePolicies = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAttendancePolicyList();

      console.log("Attendance Policy API Response:", response);

      const activeRecords = response.filter(
        (item) =>
          item?.IsDeactivated !== true &&
          item?.isDeactivated !== true
      );

      const mappedRecords = activeRecords.map((policy) => ({
        ...policy,

        encryptedId: getAttendancePolicyEncryptedId(policy),

        organization:
          policy.RDHR0000IName ||
          policy.OrganizationName ||
          "—",

        entity:
          policy.RDHR0000IIName ||
          policy.EntityName ||
          "—",

        policyName:
          policy.RDHR0000XLVIIName ||
          "—",

        backdatedDays:
          policy.BackDatedDays ?? "—",

        futureDays:
          policy.FutureDatedDays ?? "—",

        autoApprovalDays:
          policy.AutoApprovalDays ?? "—",

          punchType:policy.MonthlyLimitType ?? "-",

          workMode:policy.WorkMode ?? "-",
          
          CheckInMethod:policy.CheckInMethod ?? "-",
      }));

      setPolicyRows(mappedRecords);
    } catch (err) {
      console.error(
        "Attendance Policy List Error:",
        err.response?.data || err.message
      );

      setPolicyRows([]);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load attendance policies."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // =====================================================
  // INITIAL FETCH
  // =====================================================

  useEffect(() => {
    fetchAttendancePolicies();
  }, [fetchAttendancePolicies]);

  // =====================================================
  // ADD ATTENDANCE POLICY
  // =====================================================

  const handleAdd = useCallback(() => {
    navigate(ATTENDANCE_POLICY_ROUTE, {
      state: {
        mode: "add",
        isEdit: false,
        id: null,
        encryptedId: null,
        attendancePolicy: null,
      },
    });
  }, [navigate]);

  // =====================================================
  // EDIT ATTENDANCE POLICY
  // GET BY ID FIRST
  // =====================================================

  const handleEdit = useCallback(
    async (item) => {
      if (editingId !== null || deletingId !== null) return;

      const encryptedId = item?.encryptedId;

      if (
        typeof encryptedId !== "string" ||
        !encryptedId.trim()
      ) {
        showToast(
          "Encrypted Attendance Policy ID is missing.",
          "error",
          5000
        );

        console.error("Encrypted ID missing:", item);
        return;
      }

      try {
        setEditingId(encryptedId);

        const response = await getAttendancePolicyById(
          encryptedId
        );

        console.log(
          "Attendance Policy By ID Response:",
          response
        );

        const policyDetails = extractPolicyById(response);

        if (!policyDetails) {
          throw new Error("Attendance Policy details not found.");
        }

        navigate(ATTENDANCE_POLICY_ROUTE, {
          state: {
            mode: "edit",
            isEdit: true,

            id:
              policyDetails.RDHR0000XLVIIID ??
              item.RDHR0000XLVIIID ??
              null,

            encryptedId,

            attendancePolicy: policyDetails,
          },
        });
      } catch (err) {
        console.error(
          "Attendance Policy Edit Error:",
          err.response?.data || err.message
        );

        showToast(
          err.response?.data?.message ||
          err.message ||
          "Unable to load attendance policy details.",
          "error",
          5000
        );
      } finally {
        setEditingId(null);
      }
    },
    [editingId, deletingId, navigate, showToast]
  );

  // =====================================================
  // OPEN DELETE CONFIRMATION
  // =====================================================

  const handleDelete = useCallback(
    (item) => {
      if (editingId !== null || deletingId !== null) return;

      if (!item?.encryptedId) {
        showToast(
          "Encrypted Attendance Policy ID is missing.",
          "error",
          5000
        );
        return;
      }

      setSelectedPolicy(item);
      setShowDeleteConfirm(true);
    },
    [editingId, deletingId, showToast]
  );

  // =====================================================
  // CANCEL DELETE
  // =====================================================

  const handleCancelDelete = useCallback(() => {
    if (deletingId !== null) return;

    setShowDeleteConfirm(false);
    setSelectedPolicy(null);
  }, [deletingId]);

  // =====================================================
  // CONFIRM DELETE
  // =====================================================

  const confirmDelete = useCallback(async () => {
    if (deletingId !== null) return;

    const encryptedId = selectedPolicy?.encryptedId;

    if (!encryptedId) {
      showToast(
        "Encrypted Attendance Policy ID is missing.",
        "error",
        5000
      );
      return;
    }

    try {
      setDeletingId(encryptedId);

      await deleteAttendancePolicy(encryptedId);

      setShowDeleteConfirm(false);
      setSelectedPolicy(null);

      await fetchAttendancePolicies();

      showToast(
        "Attendance Policy deleted successfully.",
        "success"
      );
    } catch (err) {
      console.error(
        "Attendance Policy Delete Error:",
        err.response?.data || err.message
      );

      showToast(
        err.response?.data?.message ||
        err.message ||
        "Unable to delete attendance policy.",
        "error",
        5000
      );
    } finally {
      setDeletingId(null);
    }
  }, [
    deletingId,
    selectedPolicy,
    showToast,
    fetchAttendancePolicies,
  ]);

  // =====================================================
  // TABLE COLUMNS
  // =====================================================

  const columns = useMemo(
    () => [
      {
        header: "Edit",
        key: "edit",
        width: "80px",
        sortable: false,
        searchable: false,
        exportable: false,

        render: (_, item) => (
          <button
            type="button"
            className="icon-btn"
            title="Edit Attendance Policy"
            disabled={
              editingId !== null ||
              deletingId !== null
            }
            onClick={(event) => {
              event.stopPropagation();
              handleEdit(item);
            }}
          >
            <EditIcon />
          </button>
        ),
      },

      {
        header: "Delete",
        key: "delete",
        width: "90px",
        sortable: false,
        searchable: false,
        exportable: false,

        render: (_, item) => (
          <button
            type="button"
            className="delete-icon"
            title="Delete Attendance Policy"
            disabled={
              deletingId !== null ||
              editingId !== null
            }
            onClick={(event) => {
              event.stopPropagation();
              handleDelete(item);
            }}
          >
            <DeleteIcon />
          </button>
        ),
      },

      // {
      //   header: "Organization",
      //   key: "organization",
      //   accessor: "organization",
      // },

      // {
      //   header: "Entity",
      //   key: "entity",
      //   accessor: "entity",
      // },

      {
        header: "Policy Name",
        key: "policyName",
        accessor: "policyName",
      },

      {
        header: "Backdated Days",
        key: "backdatedDays",
        accessor: "backdatedDays",
      },

      {
        header: "Future Days",
        key: "futureDays",
        accessor: "futureDays",
      },

      {
        header: "Auto Approval Days",
        key: "autoApprovalDays",
        accessor: "autoApprovalDays",
      },
      {
        header: "Punch Type",
        key: "MonthlyLimitType",
        accessor: "punchType",
      },
      {
        header: "Work Mode",
        key: "WorkMode",
        accessor: "workMode",
      },
      {
        header: "Check-In Method",
        key: "CheckInMethod",
        accessor: "CheckInMethod",
      },
    ],
    [
      handleEdit,
      handleDelete,
      editingId,
      deletingId,
    ]
  );

  // =====================================================
  // PAGE LOADING
  // =====================================================

  if (loading) {
    return (
      <PageLoader message="Loading attendance policies..." />
    );
  }

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <>
      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          onClose={handleToastClose}
        />
      )}

      <ConfirmPopup
        isOpen={showDeleteConfirm}
        title="Confirm Delete"
        message="Are you sure you want to delete this attendance policy?"
        itemName={selectedPolicy?.policyName}
        confirmText="Delete"
        cancelText="Cancel"
        loading={deletingId !== null}
        onConfirm={confirmDelete}
        onCancel={handleCancelDelete}
      />

      <div className="hrms-form-container organization-entity-list-page">

        {error && (
          <div className="org-entity-error" role="alert">
            <span>{error}</span>

            <button
              type="button"
              onClick={fetchAttendancePolicies}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        )}

        <DataTable
          data={policyRows}
          columns={columns}
          title="Attendance Policy - List"
          titleIcon={<FiList size={19} />}
          showTitle
          searchable
          searchPlaceholder="Search attendance policies..."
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
          rowKey="encryptedId"
          emptyMessage="No attendance policies found."
          className="organization-entity-table"
        />
      </div>
    </>
  );
}
