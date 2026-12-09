"use client";

import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { Action, ThunkDispatch } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import {
  BookOpen, CalendarDays, Search, Eraser, Printer, ArrowLeft,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from "lucide-react";
import { type Column } from "react-data-grid";

import { PageHeader } from "../../../common/PageHeader";
import { DataTable, FilterHeader } from "../../../common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  fetchDaybook,
  type DaybookItem,
} from "../../../store/features/Accounts/reports/daybookSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
interface DaybookRow {
  id: number;
  document: string;
  date: string; // ISO yyyy-mm-dd
  voucherNo: string;
  particulars: string;
  debit: number;
  credit: number;
}

type FilterKey = "document" | "date" | "voucherNo" | "particulars" | "debit" | "credit";

interface DaybookProps {
  /** Optional. Defaults to navigating one step back in history. */
  onBack?: () => void;
}

const PAGE_SIZE = 15;

// ─── Helpers ──────────────────────────────────────────────────────────────────

// "2026-10-27" -> "27/10/2026"
const formatDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
};

const formatAmount = (value: number) =>
  value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// "02-02-2026" -> "2026-02-02"
const toIsoDate = (value: string) => {
  const match = /^(\d{2})-(\d{2})-(\d{4})/.exec(value);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : value;
};

// The API returns no row id, so the index in the response is used.
const mapToRow = (item: DaybookItem, index: number): DaybookRow => ({
  id: index,
  document: item.DocumentName,
  date: toIsoDate(item.TransDate),
  voucherNo: item.VoucherNo,
  particulars: item.Description ?? "",
  debit: item.BaseCurrencyDrAmount ?? 0,
  credit: item.BaseCurrencyCrAmount ?? 0,
});

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Daybook({ onBack }: DaybookProps) {
  const navigate = useNavigate();
  const dispatch = useDispatch<ThunkDispatch<RootState, unknown, Action>>();
  const { daybookList, daybookLoading, daybookError } = useSelector(
    (state: RootState) => state.daybook
  );

  const today = new Date().toISOString().split("T")[0];
  const defaultFrom = "2000-11-14";

  const [fromDate, setFromDate] = useState(defaultFrom);
  const [toDate, setToDate] = useState(today);

  // Inputs vs. applied range: the API is only called when Show is clicked.
  const [appliedRange, setAppliedRange] = useState({ from: defaultFrom, to: today });

  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState<Record<FilterKey, string>>({
    document: "",
    date: "",
    voucherNo: "",
    particulars: "",
    debit: "",
    credit: "",
  });

  const handleBack = () => {
    if (onBack) onBack();
    else navigate(-1);
  };

  // Fetch on mount and whenever Show / Clear applies a new range.
  useEffect(() => {
    dispatch(fetchDaybook({ fromDate: appliedRange.from, toDate: appliedRange.to }));
  }, [dispatch, appliedRange]);

  const sourceRows: DaybookRow[] = useMemo(
    () => daybookList.map(mapToRow),
    [daybookList]
  );

  const handleShow = () => {
    setAppliedRange({ from: fromDate, to: toDate });
    setPage(1);
  };
  const handlePrint = () => {}; // UI only for now

  const handleClear = () => {
    setFromDate(defaultFrom);
    setToDate(today);
    setAppliedRange({ from: defaultFrom, to: today });
    setPage(1);
    setFilters({ document: "", date: "", voucherNo: "", particulars: "", debit: "", credit: "" });
  };

  const rows: DaybookRow[] = useMemo(() => {
    const active = (Object.entries(filters) as [FilterKey, string][]).filter(([, v]) => v.trim());

    return sourceRows.filter((row) =>
      active.every(([key, value]) => {
        const needle = value.trim().toLowerCase();
        const cell =
          key === "date"
            ? formatDate(row.date)
            : key === "debit" || key === "credit"
              ? formatAmount(row[key])
              : String(row[key]);
        return cell.toLowerCase().includes(needle);
      })
    );
  }, [sourceRows, filters]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({ debit: acc.debit + r.debit, credit: acc.credit + r.credit }),
        { debit: 0, credit: 0 }
      ),
    [rows]
  );

  // Client-side pagination over the filtered rows (totals above still cover all of them).
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pagedRows = useMemo(
    () => rows.slice(pageStart, pageStart + PAGE_SIZE),
    [rows, pageStart]
  );

  const columns: Column<DaybookRow>[] = useMemo(() => {
    const filterHeader = (key: FilterKey) => (props: any) => (
      <FilterHeader
        column={props.column}
        filterValue={filters[key]}
        onFilterChange={(value: string) => {
          setFilters((prev) => ({ ...prev, [key]: value }));
          setPage(1);
        }}
        {...(props as any)}
      />
    );

    const plainHeader = (label: string) => () => (
      <div className="flex flex-col gap-1 py-1 px-2">
        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
          {label}
        </div>
      </div>
    );

    const amountCell = (value: number) => (
      <div className="w-full text-right">
        <span
          className={
            value > 0
              ? "text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums"
              : "text-xs text-slate-400 dark:text-slate-500 tabular-nums"
          }
        >
          {formatAmount(value)}
        </span>
      </div>
    );

    return [
      {
        key: "sno",
        name: "#",
        width: 60,
        frozen: true,
        resizable: false,
        renderHeaderCell: plainHeader("#"),
        renderCell: ({ rowIdx }: any) => (
          <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">{pageStart + rowIdx + 1}</span>
        ),
      },
      {
        key: "document",
        name: "Document Name",
        width: 170,
        resizable: true,
        renderHeaderCell: filterHeader("document"),
        renderCell: ({ row }) => (
          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{row.document}</span>
        ),
      },
      {
        key: "date",
        name: "TransDate",
        width: 120,
        resizable: true,
        renderHeaderCell: filterHeader("date"),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            {formatDate(row.date)}
          </span>
        ),
      },
      {
        key: "voucherNo",
        name: "Voucher No",
        width: 130,
        resizable: true,
        renderHeaderCell: filterHeader("voucherNo"),
        renderCell: ({ row }) => (
          <span className="text-xs font-semibold text-[#004687] dark:text-sky-400">{row.voucherNo}</span>
        ),
      },
      {
        key: "particulars",
        name: "Particulars",
        minWidth: 220,
        resizable: true,
        renderHeaderCell: filterHeader("particulars"),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.particulars}</span>
        ),
      },
      {
        key: "debit",
        name: "Debit Amount",
        width: 150,
        resizable: true,
        renderHeaderCell: filterHeader("debit"),
        renderCell: ({ row }) => amountCell(row.debit),
      },
      {
        key: "credit",
        name: "Credit Amount",
        width: 150,
        resizable: true,
        renderHeaderCell: filterHeader("credit"),
        renderCell: ({ row }) => amountCell(row.credit),
      },
    ] as Column<DaybookRow>[];
  }, [filters, pageStart]);

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Day Book"
        subtitle="Accounts · Reports"
        icon={<BookOpen size={16} className="text-white" />}
        showCreateButton={false}
      />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

        {/* ── Filters Card ── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
          <div className="flex items-end gap-3 flex-wrap">

            {/* From Date */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> From Date
              </label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            {/* To Date */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> To Date
              </label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            {/* Show */}
            <div className="pb-0.5">
              <Button
                onClick={handleShow}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
              >
                <Search size={12} />
                Show
              </Button>
            </div>

            {/* Clear */}
            <div className="pb-0.5">
              <Button
                variant="outline"
                onClick={handleClear}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer border-slate-200 dark:border-slate-700 dark:text-slate-200"
              >
                <Eraser size={12} />
                Clear
              </Button>
            </div>

            {/* Print */}
            <div className="pb-0.5">
              <Button
                variant="outline"
                onClick={handlePrint}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer border-slate-200 dark:border-slate-700 dark:text-slate-200"
              >
                <Printer size={12} />
                Print
              </Button>
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Back */}
            <div className="pb-0.5">
              <Button
                variant="outline"
                onClick={handleBack}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer border-slate-200 dark:border-slate-700 dark:text-slate-200"
              >
                <ArrowLeft size={12} />
                Back
              </Button>
            </div>

          </div>
        </div>

        {/* ── Table ── */}
        <div className="space-y-3">
          {/* ── Results summary ── */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Day Book Entries
            </p>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-emerald-500/10 text-emerald-700 text-[12px] font-semibold px-3 py-0.5 rounded-full tabular-nums dark:bg-emerald-400/15 dark:text-emerald-300">
                Debit {formatAmount(totals.debit)}
              </span>
              <span className="bg-amber-500/10 text-amber-700 text-[12px] font-semibold px-3 py-0.5 rounded-full tabular-nums dark:bg-amber-400/15 dark:text-amber-300">
                Credit {formatAmount(totals.credit)}
              </span>
              <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
                {rows.length} {rows.length === 1 ? "record" : "records"}
              </span>
            </div>
          </div>

          {daybookError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{daybookError}</p>
          )}

          <DataTable
            columns={columns}
            rows={pagedRows}
            rowKey="id"
            loading={daybookLoading}
            loadingLabel="Fetching day book entries…"
          />

          {rows.length > 0 && (
            <div className="flex items-center justify-between flex-wrap gap-2">
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, rows.length)} of {rows.length}
              </p>

              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  disabled={currentPage === 1}
                  onClick={() => setPage(1)}
                  aria-label="First page"
                  className="h-7 w-7 p-0 rounded-md shadow-none cursor-pointer border-slate-200 dark:border-slate-700 dark:text-slate-200"
                >
                  <ChevronsLeft size={14} />
                </Button>
                <Button
                  variant="outline"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                  aria-label="Previous page"
                  className="h-7 w-7 p-0 rounded-md shadow-none cursor-pointer border-slate-200 dark:border-slate-700 dark:text-slate-200"
                >
                  <ChevronLeft size={14} />
                </Button>

                <span className="px-2 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  Page {currentPage} of {totalPages}
                </span>

                <Button
                  variant="outline"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage(currentPage + 1)}
                  aria-label="Next page"
                  className="h-7 w-7 p-0 rounded-md shadow-none cursor-pointer border-slate-200 dark:border-slate-700 dark:text-slate-200"
                >
                  <ChevronRight size={14} />
                </Button>
                <Button
                  variant="outline"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage(totalPages)}
                  aria-label="Last page"
                  className="h-7 w-7 p-0 rounded-md shadow-none cursor-pointer border-slate-200 dark:border-slate-700 dark:text-slate-200"
                >
                  <ChevronsRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
