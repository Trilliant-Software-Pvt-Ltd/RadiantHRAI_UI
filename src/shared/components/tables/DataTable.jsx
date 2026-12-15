export function DataTable({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyMessage = 'No records found.',
}) {
  if (loading) {
    return (
      <div className="table-state" role="status">
        Loading records...
      </div>
    );
  }

  if (!rows?.length) {
    return <div className="table-state">{emptyMessage}</div>;
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowKey ? rowKey(row) : rowIndex}>
              {columns.map((column) => (
                <td key={column.key}>
                  {column.render ? column.render(row) : row[column.accessor]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
