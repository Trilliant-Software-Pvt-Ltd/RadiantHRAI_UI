
import React, { useMemo, useState } from "react";
import {
  FiArrowLeft,
  FiFileText,
  FiDownload,
  FiPrinter,
  FiCheckCircle,
  FiUser,
  FiBriefcase,
} from "react-icons/fi";

import FormButton from "../../../../common/components/Form/FormButton";
import "./Payslip.css";

// =====================================================
// SAMPLE PAYSLIP DATA
// =====================================================

const payslipRecords = [
  {
    id: 1,
    month: "2026-11",
    status: "Paid",
    paymentDate: "30 Nov 2026",
    paidDays: 30,
    totalDays: 30,
    earnings: [
      { name: "Basic Salary", amount: 60000 },
      { name: "House Rent Allowance", amount: 30000 },
      { name: "Special Allowance", amount: 45000 },
      { name: "Other Allowance", amount: 15000 },
    ],
    deductions: [
      { name: "Provident Fund", amount: 7200 },
      { name: "Professional Tax", amount: 200 },
      { name: "Income Tax", amount: 14100 },
    ],
  },
  {
    id: 2,
    month: "2026-10",
    status: "Paid",
    paymentDate: "31 Oct 2026",
    paidDays: 31,
    totalDays: 31,
    earnings: [
      { name: "Basic Salary", amount: 60000 },
      { name: "House Rent Allowance", amount: 30000 },
      { name: "Special Allowance", amount: 45000 },
      { name: "Other Allowance", amount: 15000 },
    ],
    deductions: [
      { name: "Provident Fund", amount: 7200 },
      { name: "Professional Tax", amount: 200 },
      { name: "Income Tax", amount: 14100 },
    ],
  },
  {
    id: 3,
    month: "2026-09",
    status: "Paid",
    paymentDate: "30 Sep 2026",
    paidDays: 30,
    totalDays: 30,
    earnings: [
      { name: "Basic Salary", amount: 60000 },
      { name: "House Rent Allowance", amount: 30000 },
      { name: "Special Allowance", amount: 45000 },
      { name: "Other Allowance", amount: 15000 },
    ],
    deductions: [
      { name: "Provident Fund", amount: 7200 },
      { name: "Professional Tax", amount: 200 },
      { name: "Income Tax", amount: 14100 },
    ],
  },
  {
    id: 4,
    month: "2026-08",
    status: "Paid",
    paymentDate: "31 Aug 2026",
    paidDays: 31,
    totalDays: 31,
    earnings: [
      { name: "Basic Salary", amount: 60000 },
      { name: "House Rent Allowance", amount: 30000 },
      { name: "Special Allowance", amount: 45000 },
      { name: "Other Allowance", amount: 15000 },
    ],
    deductions: [
      { name: "Provident Fund", amount: 7200 },
      { name: "Professional Tax", amount: 200 },
      { name: "Income Tax", amount: 14100 },
    ],
  },
  {
    id: 5,
    month: "2026-07",
    status: "Paid",
    paymentDate: "31 Jul 2026",
    paidDays: 31,
    totalDays: 31,
    earnings: [
      { name: "Basic Salary", amount: 60000 },
      { name: "House Rent Allowance", amount: 30000 },
      { name: "Special Allowance", amount: 45000 },
      { name: "Other Allowance", amount: 15000 },
    ],
    deductions: [
      { name: "Provident Fund", amount: 7200 },
      { name: "Professional Tax", amount: 200 },
      { name: "Income Tax", amount: 14100 },
    ],
  },
  {
    id: 6,
    month: "2026-06",
    status: "Paid",
    paymentDate: "30 Jun 2026",
    paidDays: 30,
    totalDays: 30,
    earnings: [
      { name: "Basic Salary", amount: 60000 },
      { name: "House Rent Allowance", amount: 30000 },
      { name: "Special Allowance", amount: 45000 },
      { name: "Other Allowance", amount: 15000 },
    ],
    deductions: [
      { name: "Provident Fund", amount: 7200 },
      { name: "Professional Tax", amount: 200 },
      { name: "Income Tax", amount: 14100 },
    ],
  },
];

// =====================================================
// HELPERS
// =====================================================

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const formatMonth = (value) => {
  const [year, month] = value.split("-");
  return new Date(Number(year), Number(month) - 1).toLocaleDateString(
    "en-IN",
    { month: "long", year: "numeric" }
  );
};

const getShortMonth = (value) => {
  const [year, month] = value.split("-");
  return new Date(Number(year), Number(month) - 1)
    .toLocaleDateString("en-IN", { month: "short" })
    .toUpperCase();
};

const getTotals = (record) => {
  const earnings = record.earnings.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const deductions = record.deductions.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  return {
    earnings,
    deductions,
    netSalary: earnings - deductions,
  };
};

const numberToWords = (number) => {
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
    "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen",
    "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];

  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty",
    "Sixty", "Seventy", "Eighty", "Ninety",
  ];

  const convert = (value) => {
    let result = "";

    if (value >= 100) {
      result += `${ones[Math.floor(value / 100)]} Hundred `;
      value %= 100;
    }

    if (value >= 20) {
      result += `${tens[Math.floor(value / 10)]} `;
      value %= 10;
    }

    if (value > 0) result += `${ones[value]} `;

    return result.trim();
  };

  if (!number) return "Zero Rupees Only";

  let value = Math.floor(number);
  const parts = [];

  const crore = Math.floor(value / 10000000);
  value %= 10000000;

  const lakh = Math.floor(value / 100000);
  value %= 100000;

  const thousand = Math.floor(value / 1000);
  value %= 1000;

  if (crore) parts.push(`${convert(crore)} Crore`);
  if (lakh) parts.push(`${convert(lakh)} Lakh`);
  if (thousand) parts.push(`${convert(thousand)} Thousand`);
  if (value) parts.push(convert(value));

  return `${parts.join(" ")} Rupees Only`;
};

// =====================================================
// COMPONENT
// =====================================================

function Payslip({ employee = {}, onBackToList }) {
  const [selectedMonth, setSelectedMonth] = useState("2026-11");

  const employeeName =
    employee.fullName ||
    employee.employeeName ||
    employee.name ||
    employee.EmployeeName ||
    "Mr. Krishna";

  const employeeId =
    employee.employeeCode ||
    employee.empCode ||
    employee.employeeId ||
    employee.empId ||
    employee.EmployeeID ||
    "TS012";

  const designation =
    employee.designation ||
    employee.Designation ||
    "Software Developer - UI/UX";

  const department =
    employee.department ||
    employee.Department ||
    "Information Technology";

  const records = useMemo(() => payslipRecords, []);

  const monthOptions = records.map((record) => record.month);

  const currentRecord = records.find(
    (record) => record.month === selectedMonth
  );

  const totals = currentRecord ? getTotals(currentRecord) : null;

  const initials = employeeName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  // ---------------------------------------------------
  // PRINT / PDF
  // ---------------------------------------------------

  const handlePrint = () => {
    window.print();
  };

  // ---------------------------------------------------
  // MONTH SELECTION
  // ---------------------------------------------------

  const handleMonthChange = (month) => {
    setSelectedMonth(month);
  };

  const handlePreviousMonth = () => {
    const index = monthOptions.indexOf(selectedMonth);

    if (index < monthOptions.length - 1) {
      handleMonthChange(monthOptions[index + 1]);
    }
  };

  const handleNextMonth = () => {
    const index = monthOptions.indexOf(selectedMonth);

    if (index > 0) {
      handleMonthChange(monthOptions[index - 1]);
    }
  };

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------

  return (
    <div className="employee-payslip-page">

      {/* EMPLOYEE HEADER - SAME AS EMPLOYMENT */}

      <div className="emp-employee-header">
        <div className="emp-employee-avatar">
          {initials}
        </div>

        <div className="emp-employee-details">
          <div className="emp-employee-name">
            {employeeName}

            <span className="emp-employee-id">
              {employeeId}
            </span>
          </div>

          <div className="emp-employee-meta">
            {designation}
          </div>
        </div>

        {onBackToList && (
          <div className="emp-employee-actions">
            <FormButton
              type="button"
              variant="secondary"
              onClick={onBackToList}
            >
              <FiArrowLeft size={14} />
              Back
            </FormButton>
          </div>
        )}
      </div>

      {/* MAIN PAGE */}

      <div className="payslip-main-card">

        {/* MONTHLY PAYSLIP */}

        <div className="payslip-history-panel">

          {/* MONTH SELECTOR */}

          <div className="payslip-history-toolbar non-printable">
            <div>
              <h3>Payslip History</h3>
              <p>Select a month to view your salary statement.</p>
            </div>

            <div className="payslip-month-selector">
              <button
                className="payslip-month-arrow"
                type="button"
                aria-label="Previous month"
                onClick={handlePreviousMonth}
                disabled={
                  monthOptions.indexOf(selectedMonth) ===
                  monthOptions.length - 1
                }
              >
                ‹
              </button>

              {monthOptions.map((month) => (
                <button
                  key={month}
                  type="button"
                  className={selectedMonth === month ? "active" : ""}
                  onClick={() => handleMonthChange(month)}
                >
                  {getShortMonth(month)}
                </button>
              ))}

              <button
                className="payslip-month-arrow"
                type="button"
                aria-label="Next month"
                onClick={handleNextMonth}
                disabled={monthOptions.indexOf(selectedMonth) === 0}
              >
                ›
              </button>
            </div>
          </div>

          {/* DIRECT PAYSLIP VIEW */}

          {currentRecord && totals ? (
            <div className="payslip-detail-view">

              <div className="payslip-detail-toolbar non-printable">
                <div>
                  <h3>Salary Statement</h3>
                  <p>{formatMonth(currentRecord.month)}</p>
                </div>

                <div className="payslip-detail-actions">
                  <span className="payslip-status paid">
                    <FiCheckCircle />
                    {currentRecord.status}
                  </span>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="payslip-download-button"
                  >
                    <FiDownload />
                    Download PDF
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="payslip-print-button"
                  >
                    <FiPrinter />
                    Print
                  </button>
                </div>
              </div>

              {/* PAYSLIP DOCUMENT */}

              <div
                className="payslip-document"
                id="payslip-print-area"
              >

                {/* COMPANY HEADER */}

                <div className="payslip-company-header">
                  <div className="payslip-company-brand">
                    <div className="payslip-company-logo">
                      RH
                    </div>

                    <div>
                      <h2>RadiantHR</h2>
                      <p>Employee Salary Statement</p>
                    </div>
                  </div>

                  <div className="payslip-document-period">
                    <span>PAYSLIP FOR</span>
                    <strong>{formatMonth(currentRecord.month)}</strong>
                    <small>
                      Payment Date: {currentRecord.paymentDate}
                    </small>
                  </div>
                </div>

                <div className="payslip-document-divider" />

                {/* EMPLOYEE INFORMATION */}

                <div className="payslip-section-heading">
                  <FiUser />
                  Employee Information
                </div>

                <div className="payslip-employee-details">
                  <div className="payslip-detail-item">
                    <span>Employee Name</span>
                    <strong>{employeeName}</strong>
                  </div>

                  <div className="payslip-detail-item">
                    <span>Employee ID</span>
                    <strong>{employeeId}</strong>
                  </div>

                  <div className="payslip-detail-item">
                    <span>Designation</span>
                    <strong>{designation}</strong>
                  </div>

                  <div className="payslip-detail-item">
                    <span>Department</span>
                    <strong>{department}</strong>
                  </div>

                  <div className="payslip-detail-item">
                    <span>Pay Period</span>
                    <strong>{formatMonth(currentRecord.month)}</strong>
                  </div>

                  <div className="payslip-detail-item">
                    <span>Paid Days</span>
                    <strong>
                      {currentRecord.paidDays} / {currentRecord.totalDays}
                    </strong>
                  </div>
                </div>

                {/* EARNINGS AND DEDUCTIONS */}

                <div className="payslip-section-heading">
                  <FiBriefcase />
                  Salary Breakdown
                </div>

                <div className="payslip-tables-grid">

                  <div className="payslip-table-section">
                    <div className="payslip-table-title">
                      Earnings
                    </div>

                    <table className="payslip-table">
                      <thead>
                        <tr>
                          <th>Component</th>
                          <th>Amount (₹)</th>
                        </tr>
                      </thead>

                      <tbody>
                        {currentRecord.earnings.map((item, index) => (
                          <tr key={index}>
                            <td>{item.name}</td>
                            <td>{formatCurrency(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>

                      <tfoot>
                        <tr>
                          <td>Total Earnings</td>
                          <td>{formatCurrency(totals.earnings)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <div className="payslip-table-section">
                    <div className="payslip-table-title">
                      Deductions
                    </div>

                    <table className="payslip-table">
                      <thead>
                        <tr>
                          <th>Component</th>
                          <th>Amount (₹)</th>
                        </tr>
                      </thead>

                      <tbody>
                        {currentRecord.deductions.map((item, index) => (
                          <tr key={index}>
                            <td>{item.name}</td>
                            <td>{formatCurrency(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>

                      <tfoot>
                        <tr>
                          <td>Total Deductions</td>
                          <td>{formatCurrency(totals.deductions)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* NET PAY */}

                <div className="payslip-net-pay">
                  <div>
                    <span>NET SALARY PAYABLE</span>
                    <h2>{formatCurrency(totals.netSalary)}</h2>
                    <p>{numberToWords(totals.netSalary)}</p>
                  </div>

                  <div className="payslip-net-pay-status">
                    <FiCheckCircle />
                    <span>Salary Paid</span>
                  </div>
                </div>

                {/* DOCUMENT FOOTER */}

                <div className="payslip-document-footer">
                  <p>
                    This is a computer-generated salary statement and does
                    not require a physical signature.
                  </p>
                  <span>Generated through RadiantHR</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="payslip-empty-state">
              <FiFileText />
              <h3>Payslip Not Available</h3>
              <p>
                No payslip is currently available for{" "}
                {formatMonth(selectedMonth)}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Payslip;
