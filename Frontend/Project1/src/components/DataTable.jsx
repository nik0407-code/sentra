export default function DataTable({
  columns = [],
  data = [],
  keyField = '_id',
  renderMobileCard,
}) {
  return (
    <>
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {columns.map((col) => (
                <th key={col.key} className={`px-5 py-3.5 ${col.headerClassName || ''}`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((row, idx) => (
              <tr key={row[keyField] || idx} className="transition-colors hover:bg-slate-50/70">
                {columns.map((col) => (
                  <td key={col.key} className={`px-5 py-3.5 text-[#1E293B] ${col.cellClassName || ''}`}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      {renderMobileCard && (
        <div className="grid gap-3 md:hidden">
          {data.map((row, idx) => (
            <div key={row[keyField] || idx}>{renderMobileCard(row)}</div>
          ))}
        </div>
      )}
    </>
  );
}
