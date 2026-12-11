import { useState } from "react";
import { PayrollHeadEditor } from "./ManagePayHeadsForm.jsx";

const MAPPING_PARTS = [
  { section: "mappingA", label: "Part A" },
  { section: "mappingB", label: "Part B" },
];

export default function VariableHeadsForm({ editor }) {
  const [activePart, setActivePart] = useState("mappingA");

  return (
    <div className="rps-mapping">
      <div
        className="rps-mapping-toggle"
        role="group"
        aria-label="Variable head mapping part"
      >
        {MAPPING_PARTS.map(({ section, label }) => (
          <button
            key={section}
            type="button"
            aria-pressed={activePart === section}
            onClick={() => setActivePart(section)}
          >
            {label}
          </button>
        ))}
      </div>

      <PayrollHeadEditor key={activePart} {...editor} section={activePart} />
    </div>
  );
}

// Preview table
export function PayrollPreview({
  columns,
  records,
  emptyMessage,
}) {
  if (!records.length) {
    return <p className="rps-note">{emptyMessage}</p>;
  }

  return (
    <div className="rps-preview-scroll">
      <table className="rps-preview-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {records.map(({ id, head, details, extra = [], formula }) => (
            <tr key={id ?? head}>
              <th scope="row">{head}</th>
              <td>{details || "—"}</td>

              {formula !== undefined && (
                <td>{formula || "—"}</td>
              )}

              {extra.map(({ key, value }) => (
                <td key={key}>{value || "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Prepare preview data
export function variableHeadRecords(rows) {
  return [
    ...rows.mappingA
      .filter((row) => row.selected)
      .map((row) => ({ row, category: "Earning" })),

    ...rows.mappingB
      .filter((row) => row.selected)
      .map((row) => ({ row, category: "Deduction" })),
  ].map(({ row, category }) => ({
    id: `${category}:${row.head}`,
    head: row.head,
    details: category,
    formula: row.details || row.formula || "",
  }));
}