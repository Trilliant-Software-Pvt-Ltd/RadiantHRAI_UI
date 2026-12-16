export function DataTable({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyMessage = 'No records found.',
  caption,
  className = '',
}) {
  if (loading) {
    return (
      <div className="table-state" role="status" aria-live="polite">
        Loading records...
      </div>
    );
  }

  if (!rows?.length) {
    return (
      <div className="table-state" role="status">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={`table-wrap ${className}`.trim()}>
      <table className="data-table">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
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
            <tr
              key={
                typeof rowKey === 'function'
                  ? rowKey(row)
                  : typeof rowKey === 'string'
                    ? row[rowKey]
                    : rowIndex
              }
            >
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
