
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
  getAllShiftGroup,
  getShiftGroupById,
  deleteShiftGroup,
} from "../../services/ShiftGroupApi.js";

import {
  extractShiftGroups,
  extractShiftGroupById,
  mapShiftGroup,
  getShiftGroupApiErrorMessage,
  formatShiftGroupDate,
} from "../../mapper/ShiftGroupMapper.js";

/* =========================================================
   ROUTES
========================================================= */

const SHIFT_GROUP_ROUTE =
  "/admin/attendance/shiftGroup/add";

/* =========================================================
   COMPONENT
========================================================= */

export default function ShiftGroupList({
  shiftGroups: suppliedShiftGroups,
  loading: suppliedLoading,
  onAdd,
  onEdit,
  onDelete,
}) {
  const navigate = useNavigate();

  const [shiftGroupRows, setShiftGroupRows] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [toast, setToast] = useState(null);

  const [editingId, setEditingId] = useState(null);

  const [deletingId, setDeletingId] = useState(null);

  const [selectedShiftGroup, setSelectedShiftGroup] =
    useState(null);

  const [
    showDeleteConfirm,
    setShowDeleteConfirm,
  ] = useState(false);

  /* =======================================================
     TOAST
  ======================================================= */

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

  /* =======================================================
     FETCH SHIFT GROUPS
  ======================================================= */

  const fetchShiftGroups = useCallback(async () => {
    setLoading(true);

    setError("");

    try {
      /* =================================================
         GET ALL SHIFT GROUPS
      ================================================= */

      const response = Array.isArray(suppliedShiftGroups)
        ? suppliedShiftGroups
        : await getAllShiftGroup();

      /* =================================================
         EXTRACT RECORDS
      ================================================= */

      const records = extractShiftGroups(response);

      /* =================================================
         FILTER DEACTIVATED RECORDS
      ================================================= */

      const activeRecords = records.filter(
        (item) =>
          item?.IsDeactivated !== true &&
          item?.isDeactivated !== true
      );

      /* =================================================
         MAP TABLE RECORDS
      ================================================= */

      const mappedRecords = activeRecords.map((item) =>
        mapShiftGroup(item)
      );

      setShiftGroupRows(mappedRecords);
    } catch (err) {
      console.error(
        "Failed to fetch shift groups:",
        err.response?.data || err.message
      );

      setShiftGroupRows([]);

      setError(
        getShiftGroupApiErrorMessage(
          err,
          "Unable to load shift groups."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [suppliedShiftGroups]);

  /* =======================================================
     INITIAL DATA FETCH
  ======================================================= */

  useEffect(() => {
    fetchShiftGroups();
  }, [fetchShiftGroups]);

  /* =======================================================
     ADD SHIFT GROUP
  ======================================================= */

  const handleAdd = useCallback(() => {
    if (onAdd) {
      onAdd();
      return;
    }

    navigate(SHIFT_GROUP_ROUTE, {
      state: {
        mode: "add",
        isEdit: false,
        id: null,
        encryptedId: null,
        shiftGroup: null,
      },
    });
  }, [onAdd, navigate]);

  /* =======================================================
     EDIT SHIFT GROUP

     CALL GetShiftGroupByID FIRST
  ======================================================= */

  const handleEdit = useCallback(
    async (item) => {
      if (editingId !== null) return;

      const encryptedId = item?.encryptedId;

      /* =================================================
         VALIDATE ENCRYPTED ID
      ================================================= */

      if (
        typeof encryptedId !== "string" ||
        !encryptedId.trim()
      ) {
        showToast(
          "Encrypted Shift Group ID is missing.",
          "error",
          5000
        );

        console.error(
          "Encrypted Shift Group ID missing:",
          item
        );

        return;
      }

      try {
        setEditingId(encryptedId);

        /* =================================================
           GET COMPLETE SHIFT GROUP DETAILS
        ================================================= */

        const response = await getShiftGroupById(
          encryptedId
        );

        const shiftGroupDetails =
          extractShiftGroupById(response);

        if (!shiftGroupDetails) {
          throw new Error(
            "Shift group details not found."
          );
        }

        /* =================================================
           CUSTOM EDIT CALLBACK
        ================================================= */

        if (onEdit) {
          onEdit(shiftGroupDetails);
          return;
        }

        /* =================================================
           NAVIGATE WITH COMPLETE API RESPONSE
        ================================================= */

        navigate(SHIFT_GROUP_ROUTE, {
          state: {
            mode: "edit",

            isEdit: true,

            id:
              shiftGroupDetails?.RDHR0000XCIXID ??
              shiftGroupDetails?.rdhR0000XCIXID ??
              item?.id ??
              null,

            encryptedId,

            shiftGroup: shiftGroupDetails,
          },
        });
      } catch (err) {
        console.error(
          "Failed to fetch shift group details:",
          err.response?.data || err.message
        );

        showToast(
          getShiftGroupApiErrorMessage(
            err,
            "Unable to load shift group details."
          ),
          "error",
          5000
        );
      } finally {
        setEditingId(null);
      }
    },
    [
      editingId,
      onEdit,
      navigate,
      showToast,
    ]
  );

  /* =======================================================
     OPEN DELETE CONFIRMATION
  ======================================================= */

  const handleDelete = useCallback(
    (item) => {
      const encryptedId = item?.encryptedId;

      /* =================================================
         VALIDATE ENCRYPTED ID
      ================================================= */

      if (
        typeof encryptedId !== "string" ||
        !encryptedId.trim()
      ) {
        showToast(
          "Encrypted Shift Group ID is missing.",
          "error",
          5000
        );

        console.error(
          "Cannot delete shift group. Encrypted ID missing:",
          item
        );

        return;
      }

      setSelectedShiftGroup(item);

      setShowDeleteConfirm(true);
    },
    [showToast]
  );

  /* =======================================================
     CANCEL DELETE
  ======================================================= */

  const handleCancelDelete = useCallback(() => {
    if (deletingId !== null) return;

    setShowDeleteConfirm(false);

    setSelectedShiftGroup(null);
  }, [deletingId]);

  /* =======================================================
     CONFIRM DELETE
  ======================================================= */

  const confirmDelete = useCallback(async () => {
    if (deletingId !== null) return;

    const encryptedId =
      selectedShiftGroup?.encryptedId;

    /* =================================================
       VALIDATE ENCRYPTED ID
    ================================================= */

    if (
      typeof encryptedId !== "string" ||
      !encryptedId.trim()
    ) {
      showToast(
        "Encrypted Shift Group ID is missing.",
        "error",
        5000
      );

      return;
    }

    try {
      setDeletingId(encryptedId);

      /* =================================================
         DELETE USING ENCRYPTED ID
      ================================================= */

      await deleteShiftGroup(encryptedId);

      setShowDeleteConfirm(false);

      setSelectedShiftGroup(null);

      /* =================================================
         CUSTOM DELETE CALLBACK
      ================================================= */

      if (onDelete) {
        onDelete(selectedShiftGroup);
      }

      /* =================================================
         REFRESH TABLE
      ================================================= */

      if (Array.isArray(suppliedShiftGroups)) {
        setShiftGroupRows((previous) =>
          previous.filter(
            (item) => item.encryptedId !== encryptedId
          )
        );
      } else {
        await fetchShiftGroups();
      }

      showToast(
        "Shift group deleted successfully.",
        "success"
      );
    } catch (err) {
      console.error(
        "Delete shift group failed:",
        err.response?.data || err.message
      );

      showToast(
        getShiftGroupApiErrorMessage(
          err,
          "Unable to delete shift group."
        ),
        "error",
        5000
      );
    } finally {
      setDeletingId(null);
    }
  }, [
    deletingId,
    selectedShiftGroup,
    showToast,
    onDelete,
    suppliedShiftGroups,
    fetchShiftGroups,
  ]);

  /* =======================================================
     TABLE COLUMNS
  ======================================================= */

  const columns = useMemo(
    () => [
      /* =================================================
         EDIT
      ================================================= */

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
            title={
              editingId === item.encryptedId
                ? "Loading shift group details..."
                : `Edit ${item.shiftGroupName}`
            }
            aria-label={`Edit ${item.shiftGroupName}`}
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

      /* =================================================
         DELETE
      ================================================= */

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
            title={`Delete ${item.shiftGroupName}`}
            aria-label={`Delete ${item.shiftGroupName}`}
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

      /* =================================================
         SHIFT GROUP NAME
      ================================================= */

      {
        header: "Shift Group Name",

        key: "shiftGroupName",

        accessor: "shiftGroupName",
      },

      /* =================================================
         SHORT NAME
      ================================================= */

      {
        header: "Short Name",

        key: "shortName",

        accessor: "shortName",
      },

      /* =================================================
         DESCRIPTION
      ================================================= */

      {
        header: "Description",

        key: "description",

        accessor: "description",
      },

      /* =================================================
         ROTATION PATTERN
      ================================================= */

      {
        header: "Rotation Pattern",

        key: "rotationPattern",

        accessor: "rotationPattern",
      },

      /* =================================================
         GROUP TYPE
      ================================================= */

      {
        header: "Group Type",

        key: "shiftGroupType",

        accessor: "shiftGroupType",
      },

      /* =================================================
         APPLY ON
      ================================================= */

      {
        header: "Apply On",

        key: "applyOn",

        accessor: "applyOn",
      },

      /* =================================================
         EFFECTIVE FROM
      ================================================= */

      {
        header: "Effective From",

        key: "effectiveFrom",

        accessor: "effectiveFrom",

        render: (_, item) =>
          formatShiftGroupDate(item.effectiveFrom),
      },

      /* =================================================
         EFFECTIVE TILL
      ================================================= */

      {
        header: "Effective Till",

        key: "effectiveTill",

        accessor: "effectiveTill",

        render: (_, item) =>
          formatShiftGroupDate(item.effectiveTill),
      },

      /* =================================================
         SECOND DAY SHIFT APPLICABLE
      ================================================= */

      {
        header: "Second Day Shift",

        key: "secondDayShiftApplicable",

        accessor: "secondDayShiftApplicable",

        render: (_, item) =>
          item.secondDayShiftApplicable ? "Yes" : "No",
      },
    ],
    [
      handleEdit,
      handleDelete,
      editingId,
      deletingId,
    ]
  );

  /* =======================================================
     PAGE LOADING
  ======================================================== */

  const pageLoading = suppliedLoading ?? loading;

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <>
      {/* PAGE LOADER */}

      {pageLoading ? (
        <PageLoader message="Loading shift groups..." />
      ) : (
        <>
          {/* TOAST */}

          {toast && (
            <Toast
              key={toast.id}
              message={toast.message}
              type={toast.type}
              duration={toast.duration}
              onClose={handleToastClose}
            />
          )}

          {/* DELETE CONFIRMATION */}

          <ConfirmPopup
            isOpen={showDeleteConfirm}
            title="Confirm Delete"
            message="Are you sure you want to delete this shift group?"
            itemName={selectedShiftGroup?.shiftGroupName}
            confirmText="Delete"
            cancelText="Cancel"
            loading={deletingId !== null}
            onConfirm={confirmDelete}
            onCancel={handleCancelDelete}
          />

          {/* LIST CONTAINER */}

          <div className="hrms-form-container organization-entity-list-page">

            {/* ERROR MESSAGE */}

            {error && (
              <div
                className="org-entity-error"
                role="alert"
              >
                <span>{error}</span>

                <button
                  type="button"
                  onClick={fetchShiftGroups}
                  disabled={pageLoading}
                >
                  Retry
                </button>
              </div>
            )}

            {/* REUSABLE DATA TABLE */}

            <DataTable
              data={shiftGroupRows}
              columns={columns}
              title="Shift Group - List"
              subtitle="View and manage created shift groups."
              titleIcon={<FiList size={19} />}
              showTitle
              searchable
              searchPlaceholder="Search shift groups..."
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
              fileName="shift-groups"
              rowKey="encryptedId"
              loading={pageLoading}
              emptyMessage="No shift groups found."
              className="organization-entity-table"
            />
          </div>
        </>
      )}
    </>
  );
}
