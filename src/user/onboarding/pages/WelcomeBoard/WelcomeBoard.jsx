
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  FiArrowLeft,
  FiUsers,
} from "react-icons/fi";

import DataTable from "../../../../common/components/DataTable/DataTable";

import EmployeeDetails from "../../components/Form/EmployeeDetails/EmployeeDetails";
import ReportingManager from "../../components/Form/ReportingManager/ReportingManager";
import AttendanceDetails from "../../components/Form/AttendanceDetails/AttendanceDetails";
import Statutory from "../../components/Form/Statutory/Statutory";

import "./WelcomeBoard.css";

import CTCDetails from "../../components/Form/CTCDetails/CTCDetails";
import EmployeeBank from "../../components/Form/EmployeeBank/EmployeeBank";
import AssetsDetails from "../../components/Form/AssetsDetails/AssetsDetails";
import AddEmployee from "../../components/Form/AddEmployee/AddEmployee";
import EmpOnboardingDetails from "../EmpOnboardingDetails/EmpOnboardingDetails";
import EmpDocument from "../../components/Form/EmployeeDocument/EmpDocument";

import {
  getEmployeeListApi,
  getEmployeeDropdownsApi,
} from "../../services/EmployeeApi";
import { getEmployeeArray, mapEmployeeToTable } from "../../mappers/WelcomeBoardMapper";


/* =========================================================
   EMPLOYEE TABLE COLUMNS
========================================================= */

const EMPLOYEE_COLUMNS = [
  {
    header: "Employee",
    key: "name",
    width: "230px",

    render: (_, employee) => (
      <div
        className="employee-id-cell"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
        }}
      >
        {employee.avatar ? (
          <img
            src={employee.avatar}
            alt={employee.name}
            className="emp-avatar"
          />
        ) : (
          <div className="emp-avatar emp-avatar-placeholder">
            {employee.name?.charAt(0)?.toUpperCase()}
          </div>
        )}

        <div
          className="employee-name-cell"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "3px",
          }}
        >
          <span className="employee-name">
            {employee.name}
          </span>

          <span className="employee-id-text">
            {employee.empId || " "}
          </span>
        </div>
      </div>
    ),
  },

  {
    header: "Organization",
    key: "organization",
    width: "150px",
  },

  {
    header: "Entity",
    key: "entity",
    width: "140px",
  },

  {
    header: "Department",
    key: "department",
    width: "130px",
  },

  {
    header: "Designation",
    key: "designation",
    width: "170px",
  },

  {
    header: "Status",
    key: "status",
    width: "105px",

    render: (_, employee) => {
      const status = employee.status;

      const statusClass =
        status === "Active"
          ? "employee-status-active"
          : status === "Inactive"
            ? "employee-status-inactive"
            : "employee-status-leave";

      return (
        <span className={`employee-status ${statusClass}`}>
          <span className="employee-status-dot" />
          {status}
        </span>
      );
    },
  },

  {
    header: "Progress",
    key: "progress",
    width: "150px",

    render: (_, employee) => {
      const totalSteps = 7;

      const completedSteps = Math.max(
        0,
        Math.min(totalSteps, Number(employee.progress) || 0)
      );

      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            minWidth: "110px",
          }}
        >
          <span
            style={{
              fontSize: "13px",
              whiteSpace: "nowrap",
            }}
          >
            {completedSteps} of {totalSteps}
          </span>

          <div
            aria-label={`${completedSteps} of ${totalSteps} steps completed`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "3px",
            }}
          >
            {Array.from({ length: totalSteps }, (_, index) => (
              <span
                key={index}
                style={{
                  display: "inline-block",
                  width: "5px",
                  height: "5px",
                  borderRadius: "50%",
                  backgroundColor:
                    index < completedSteps ? "#2f80ed" : "transparent",
                  border: "1px solid #2f80ed",
                  boxSizing: "border-box",
                }}
              />
            ))}
          </div>
        </div>
      );
    },
  },
];


/* =========================================================
   FORM CONTENT
========================================================= */

function EmployeeFormContent({
  employee,
  activeMenu,
  onBackToList,
}) {
  switch (activeMenu) {
    case "personal":
      return (
        <EmployeeDetails
          employee={employee}
          onBackToList={onBackToList}
        />
      );

    case "reporting-manager":
      return (
        <ReportingManager
          employee={employee}
          onBackToList={onBackToList}
        />
      );

    case "attendance-details":
      return (
        <AttendanceDetails
          employee={employee}
          onBackToList={onBackToList}
        />
      );

    case "statutory":
      return (
        <Statutory
          employee={employee}
          onBackToList={onBackToList}
        />
      );

    case "ctc":
      return (
        <CTCDetails
          employee={employee}
          onBackToList={onBackToList}
        />
      );

    case "bank":
      return (
        <EmployeeBank
          employee={employee}
          onBackToList={onBackToList}
        />
      );

    case "assets-details":
      return (
        <AssetsDetails
          employee={employee}
          onBackToList={onBackToList}
        />
      );

    case "emp-document":
      return (
        <EmpDocument
          employee={employee}
          onBackToList={onBackToList}
        />
      );

    default:
      return null;
  }
}


/* =========================================================
   MAIN COMPONENT
========================================================= */

function WelcomeBoard() {
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const [activeMenu, setActiveMenu] = useState(null);

  const [menuExpanded, setMenuExpanded] = useState(false);

  const [showAddEmployee, setShowAddEmployee] = useState(false);

  const [viewEmployee, setViewEmployee] = useState(null);

  const [onboardingForm, setOnboardingForm] = useState(null);

  const [employees, setEmployees] = useState([]);

  const [employeeLoading, setEmployeeLoading] = useState(true);
  const [employeeError, setEmployeeError] = useState("");
  const [dropdownError, setDropdownError] = useState("");


  /* =======================================================
     FETCH EMPLOYEES
  ======================================================= */

  const fetchEmployees = useCallback(async () => {
    try {
      setEmployeeLoading(true);
      setEmployeeError("");
      setDropdownError("");

      const [employeeResponse, dropdownResponse] = await Promise.all([
        getEmployeeListApi(),

        getEmployeeDropdownsApi().then((response) => {
          if (response?.success === false || response?.Success === false) {
            throw new Error(response?.message || response?.Message || "Unable to load employee dropdowns.");
          }
          return response;
        }).catch((error) => {
          console.error("Employee dropdown API error:", error);
          setDropdownError("Unable to load employee dropdown labels.");
          return {};
        }),
      ]);

      const employeeList = getEmployeeArray(employeeResponse);

      const mappedEmployees = employeeList.map((employee, index) =>
        mapEmployeeToTable(
          employee,
          dropdownResponse || {},
          index
        )
      );

      setEmployees(mappedEmployees);

    } catch (error) {
      console.error("Failed to fetch employees:", error);
      setEmployees([]);
      setEmployeeError(
        error?.response?.data?.message ||
        error?.response?.data?.Message ||
        error?.message ||
        "Unable to load employees."
      );

    } finally {
      setEmployeeLoading(false);
    }
  }, []);


  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);


  /* =======================================================
     DYNAMIC FILTERS
  ======================================================= */

  const EMPLOYEE_FILTERS = useMemo(() => {
    const getUniqueValues = (key) => [
      ...new Set(
        employees
          .map((employee) => employee[key])
          .filter((value) => value && value !== "-")
      ),
    ];

    return [
      {
        key: "organization",
        label: "Organization",
        options: getUniqueValues("organization"),
        placeholder: "All Organizations",
      },

      {
        key: "entity",
        label: "Entity",
        options: getUniqueValues("entity"),
        placeholder: "All Entities",
      },

      {
        key: "department",
        label: "Department",
        options: getUniqueValues("department"),
        placeholder: "All Departments",
      },

      {
        key: "status",
        label: "Status",
        options: getUniqueValues("status"),
        placeholder: "All Status",
      },
    ];
  }, [employees]);


  /* =======================================================
     VIEW DETAILS
  ======================================================= */

  const handleViewDetails = (employee) => {
    setOnboardingForm(null);
    setViewEmployee(employee);
  };


  const handleOpenOnboardingForm = (formId) => {
    setOnboardingForm(formId);
  };


  /* =======================================================
     EDIT
  ======================================================= */

  const handleEditEmployee = (employee) => {
    setSelectedEmployee(employee);
    setActiveMenu("update");
    setMenuExpanded(false);
  };


  /* =======================================================
     DELETE
  ======================================================= */

  const handleDeleteEmployee = (employee) => {
    // console.log("Delete employee:", employee);
  };


  /* =======================================================
     ADD
  ======================================================= */

  const handleAddEmployee = () => {
    setShowAddEmployee(true);
  };


  /* =======================================================
     MENU
  ======================================================= */

  const handleMenuChange = (menuId) => {
    setActiveMenu(menuId);
  };


  /* =======================================================
     BACK
  ======================================================= */

  const handleBackToList = () => {
    setSelectedEmployee(null);
    setActiveMenu(null);
    setMenuExpanded(false);
  };


  /* =======================================================
     TABLE PROPS
  ======================================================= */

  const tableProps = {
    data: employees,

    columns: EMPLOYEE_COLUMNS,

    loading: employeeLoading,

    title: "Employees",

    subtitle: "View and manage all employees in your organization.",

    titleIcon: selectedEmployee ? (
      <button
        type="button"
        className="wb-inline-back-button"
        onClick={handleBackToList}
        title="Back to Employee List"
        aria-label="Back to Employee List"
      >
        <FiArrowLeft size={17} />
      </button>
    ) : (
      <FiUsers size={19} />
    ),

    showTitle: true,

    searchable: true,

    searchPlaceholder: "Search by name, ID, email...",

    filterable: true,

    filters: EMPLOYEE_FILTERS,

    pageSizeOptions: [10, 25, 50, 100],

    defaultPageSize: 10,

    fileName: "employees",

    showAddButton: true,

    addLabel: "Add",

    enableExport: true,

    enableCopy: true,

    enableCsv: true,

    enableExcel: true,

    enablePdf: true,

    enablePrint: true,

    onAdd: handleAddEmployee,

    onView: handleViewDetails,

    onEdit: handleEditEmployee,

    onDelete: handleDeleteEmployee,
  };


  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="hrms-form-container welcomeboard-page">

      {/* ===================================================
          STATE 1: FULL EMPLOYEE TABLE
      =================================================== */}

      {!selectedEmployee && !viewEmployee && (
        <div className="welcomeboard-full-table">
          {employeeError && <div className="alert alert-danger" role="alert">{employeeError}</div>}
          {dropdownError && <div className="alert alert-warning" role="alert">{dropdownError}</div>}
          <DataTable {...tableProps} />
        </div>
      )}


      {/* ===================================================
          STATE 2: EMPLOYEE DETAILS / FORMS
      =================================================== */}

      {selectedEmployee && !viewEmployee && (
        <div
          className={`welcomeboard-details-layout ${
            menuExpanded
              ? "menu-is-expanded"
              : "menu-is-collapsed"
          }`}
        >

          <section className="wb-main-section">

            {!activeMenu && (
              <div className="wb-table-inside-section">
                <DataTable {...tableProps} />
              </div>
            )}

            {activeMenu && (
              <div className="wb-form-section">
                <EmployeeFormContent
                  employee={selectedEmployee}
                  activeMenu={activeMenu}
                  onBackToList={handleBackToList}
                />
              </div>
            )}

          </section>


          <EmployeeMenu
            activeMenu={activeMenu}
            onMenuChange={handleMenuChange}
            expanded={menuExpanded}
            onToggle={() =>
              setMenuExpanded((previous) => !previous)
            }
          />

        </div>
      )}


      {/* ===================================================
          STATE 3: EMPLOYEE ONBOARDING DASHBOARD
      =================================================== */}

      {viewEmployee && !onboardingForm && (
        <EmpOnboardingDetails
          employee={viewEmployee}
          onBack={() => {
            setOnboardingForm(null);
            setViewEmployee(null);
          }}
          onOpenForm={handleOpenOnboardingForm}
        />
      )}


      {/* ===================================================
          STATE 4: ONBOARDING EMPLOYEE FORM
      =================================================== */}

      {viewEmployee && onboardingForm && (
        <div className="wb-form-section">
          <EmployeeFormContent
            employee={viewEmployee}
            activeMenu={onboardingForm}
            onBackToList={() => setOnboardingForm(null)}
          />
        </div>
      )}


      {/* ===================================================
          ADD EMPLOYEE
      =================================================== */}

      <AddEmployee
        show={showAddEmployee}
        onClose={() => setShowAddEmployee(false)}
        onSubmit={async (candidate) => {
          // console.log("New candidate:", candidate);

          await fetchEmployees();
        }}
      />

    </div>
  );
}

export default WelcomeBoard;
