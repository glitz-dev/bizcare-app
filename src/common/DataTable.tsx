"use client";

import { DataGrid, type Column } from "react-data-grid";
import "react-data-grid/lib/styles.css";
import { useState, useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Pencil, Trash2, Eye, RefreshCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Status Badge ─────────────────────────────────────────────────────────────
const statusStyles: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30",
  Approved: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30",
  Rejected: "bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30",
  Ordered: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30",
  Created: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30",
  Partial: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-400 dark:border-violet-500/30",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30",
};

export function StatusBadge({ label }: { label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border",
        statusStyles[label] ?? "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/30"
      )}
    >
      {label}
    </span>
  );
}

// ─── Actions Cell ─────────────────────────────────────────────────────────────
export function ActionsCell({
  row,
  onView,
  onEdit,
  onDelete,
}: {
  row: any;
  onView?: (row: any) => void;
  onEdit?: (row: any) => void;
  onDelete?: (row: any) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {onView && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-blue-500 cursor-pointer"
              onClick={() => onView(row)}
            >
              <Eye size={13} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">View Items</TooltipContent>
        </Tooltip>
      )}
      {onEdit && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-500/10 text-amber-500 cursor-pointer"
              onClick={() => onEdit(row)}
            >
              <Pencil size={13} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">Edit</TooltipContent>
        </Tooltip>
      )}
      {onDelete && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 cursor-pointer"
              onClick={() => onDelete(row)}
            >
              <Trash2 size={13} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-xs">Delete</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

// ─── Filter Header ────────────────────────────────────────────────────────────
export function FilterHeader({
  column,
  filterValue,
  onFilterChange,
}: {
  column: Column<any>;
  filterValue: string;
  onFilterChange: (key: string, value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1 py-1 px-2">
      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
        {column.name as string}
      </div>
      <Input
        placeholder="Filter..."
        value={filterValue}
        onChange={(e) => onFilterChange(column.key as string, e.target.value)}
        className="h-6 text-[10px] border-slate-200 dark:border-[#30363d] bg-slate-50 dark:bg-[#0d1117] dark:text-slate-200 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus-visible:ring-1 focus-visible:ring-[#004687]/30 dark:focus-visible:ring-[#58a6ff]/30"
      />
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────
export interface DataTableProps {
  columns: Column<any>[];
  rows: any[];
  rowKey: string;
  loading?: boolean;
  error?: string | null;
  loadingLabel?: string;
  rowHeight?: number;
  headerRowHeight?: number;
  /** When set, DataTable paginates the (filtered) rows itself, showing this many per page. Omit to render all rows, unpaginated (existing behavior). */
  pageSize?: number;
}

// ─── DataTable ────────────────────────────────────────────────────────────────
export function DataTable({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  loadingLabel = "Loading…",
  rowHeight = 36,
  headerRowHeight = 58,
  pageSize,
}: DataTableProps) {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({});
    setPage(1);
  };

  const columnsWithFilters: Column<any>[] = useMemo(
    () =>
      columns.map((col) => {
        if (!col.renderHeaderCell) return col;
        const original = col.renderHeaderCell;
        return {
          ...col,
          renderHeaderCell: (props: any) =>
            original({
              ...props,
              filterValue: filters[col.key as string] ?? "",
              onFilterChange: handleFilterChange,
            }),
        };
      }),
    [columns, filters]
  );

  const filteredRows = useMemo(
    () =>
      rows.filter((row) =>
        Object.entries(filters).every(([key, val]) => {
          if (!val) return true;
          return String(row[key] ?? "").toLowerCase().includes(val.toLowerCase());
        })
      ),
    [rows, filters]
  );

  const totalPages = pageSize ? Math.max(1, Math.ceil(filteredRows.length / pageSize)) : 1;
  const currentPage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    if (!pageSize) return filteredRows;
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, pageSize, currentPage]);

  // Memoized rowClass for performance + !important to beat react-data-grid styles
  const getRowClass = useMemo(() => {
    return (_row: any, rowIndex: number) =>
      rowIndex % 2 === 1
        ? "!bg-blue-50 dark:!bg-[#1c2432] dark:!text-slate-200"
        : "dark:!bg-[#161b22] dark:!text-slate-200";
  }, []);
  
  if (loading) {
    return (
      <div className="bg-white dark:bg-[#161b22] rounded-xl border border-slate-100 dark:border-[#30363d] shadow-sm min-h-[400px] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <RefreshCcw size={22} className="text-slate-300 dark:text-slate-600 animate-spin" />
          <p className="text-sm font-medium text-slate-400">{loadingLabel}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-[#161b22] rounded-xl border border-slate-100 dark:border-[#30363d] shadow-sm min-h-[400px] flex items-center justify-center">
        <div className="text-center">
          <p className="text-sm font-semibold text-red-500">Error: {error}</p>
          <p className="text-xs text-slate-300 dark:text-slate-600 mt-1">Please try again</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#161b22] rounded-xl border border-slate-100 dark:border-[#30363d] shadow-sm overflow-hidden">
      <DataGrid
        columns={columnsWithFilters}
        rows={pagedRows}
        rowKeyGetter={(row: any) => row[rowKey]}
        className="rdg dark:![color-scheme:dark] dark:![--rdg-background-color:#161b22] dark:![--rdg-header-background-color:#1c2432] dark:![--rdg-color:#e2e8f0] dark:![--rdg-border-color:#30363d] dark:![--rdg-summary-border-color:#30363d] dark:![--rdg-row-hover-background-color:#1f2a3d] dark:![--rdg-row-selected-background-color:#1f2a3d]"
        style={{ height: "auto", width: "100%" }}
        rowHeight={rowHeight}
        headerRowHeight={headerRowHeight}
        enableVirtualization
        rowClass={getRowClass}
      />

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-slate-100 dark:border-[#30363d] flex items-center justify-between">
        <p className="text-[11px] text-slate-400">
          {pageSize && filteredRows.length > 0 ? (
            <>
              Showing{" "}
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filteredRows.length)}
              </span>{" "}
              of <span className="font-semibold text-slate-600 dark:text-slate-300">{filteredRows.length}</span> results
            </>
          ) : (
            <>
              Showing{" "}
              <span className="font-semibold text-slate-600 dark:text-slate-300">1–{filteredRows.length}</span>{" "}
              of <span className="font-semibold text-slate-600 dark:text-slate-300">{rows.length}</span> results
            </>
          )}
        </p>
        <div className="flex items-center gap-3">
          {Object.values(filters).some((v) => v) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-7 text-xs flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 dark:hover:bg-[#1c2432]"
            >
              <X size={13} />
              Clear Filters
            </Button>
          )}
          {pageSize && filteredRows.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs cursor-pointer dark:border-[#30363d] dark:bg-transparent dark:text-slate-300 dark:hover:bg-[#1c2432]"
                disabled={currentPage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Button>
              <span className="text-[11px] text-slate-400">
                Page <span className="font-semibold text-slate-600 dark:text-slate-300">{currentPage}</span> of{" "}
                <span className="font-semibold text-slate-600 dark:text-slate-300">{totalPages}</span>
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs cursor-pointer dark:border-[#30363d] dark:bg-transparent dark:text-slate-300 dark:hover:bg-[#1c2432]"
                disabled={currentPage === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
