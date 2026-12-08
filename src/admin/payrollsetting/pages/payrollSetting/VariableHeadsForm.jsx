import FormButton from "../../../../common/components/Form/FormButton";
import { PayrollHeadEditor } from "./ManagePayHeadsForm.jsx";

export default function VariableHeadsForm({ rows, onAdd, mapping, editor }) {
  if (mapping) {
    return (
      <div className="rps-grid rps-mapping-grid">
        <PayrollHeadEditor section="mappingA" {...editor} />
        <PayrollHeadEditor section="mappingB" {...editor} />
      </div>
    );
  }

  return (
    <>
      <div className="rps-actions">
        <FormButton
          type="button"
          onClick={onAdd}
        >
          Add
        </FormButton>
      </div>
      <PayrollPreview
        columns={["Pay Head", "Category", "Formula"]}
        records={variableHeadRecords(rows)}
        emptyMessage="No variable heads selected. Choose Add to configure them."
      />
    </>
  );
}

export function PayrollPreview({ columns, records, emptyMessage }) {
  if (!records.length) return <p className="rps-note">{emptyMessage}</p>;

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
              {formula !== undefined && <td>{formula || "—"}</td>}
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
