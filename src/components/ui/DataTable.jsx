import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { TableSkeleton } from './Skeleton';

export function DataTable({
  columns,
  rows,
  loading = false,
  sortKey = null,
  sortDir = 'asc',
  onSort,
  onRowClick,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction,
  keyField = 'id',
}) {
  if (loading) {
    return <TableSkeleton rows={6} columns={Math.min(columns.length, 6)} />;
  }

  if (!rows || rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <div className="overflow-x-auto -mx-5 px-5 md:mx-0 md:px-0">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/60">
            {columns.map((col, idx) => {
              const isSorted = sortKey === col.key;
              return (
                <th
                  key={col.key}
                  scope="col"
                  className={`py-3 text-[11px] font-semibold tracking-[0.02em] text-slate-500 whitespace-nowrap ${
                    idx === 0 ? 'pl-3 rounded-l-lg' : ''
                  } ${idx === columns.length - 1 ? 'pr-3 rounded-r-lg' : 'pr-4'} ${
                    col.align === 'right' ? 'text-right pl-4' : ''
                  } ${col.headerClassName || ''}`}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-slate-900 transition-colors ${
                        col.align === 'right' ? 'ml-auto' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      {isSorted ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="h-3.5 w-3.5 text-[#1E3A8A]" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-[#1E3A8A]" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 text-slate-300" />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr
              key={row[keyField]}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`text-sm text-slate-700 transition-colors duration-150 ${
                onRowClick ? 'hover:bg-slate-50/95 cursor-pointer' : 'hover:bg-slate-50/60'
              }`}
            >
              {columns.map((col, idx) => (
                <td
                  key={col.key}
                  className={`py-3.5 align-middle ${idx === 0 ? 'pl-3' : ''} ${
                    idx === columns.length - 1 ? 'pr-3' : 'pr-4'
                  } ${col.align === 'right' ? 'text-right pl-4' : ''} ${col.className || ''}`}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
