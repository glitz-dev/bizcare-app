"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { Action } from "@reduxjs/toolkit";
import type { ThunkDispatch } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import {
  FileSearch, CalendarDays, Search, ArrowLeft, Eye, FileText,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from "lucide-react";
import { type Column } from "react-data-grid";

import { PageHeader } from "../../../common/PageHeader";
import { DataTable, FilterHeader } from "../../../common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  fetchAllTransactionDetail,
  fetchVoucherDetailByID,
  clearVoucherDetail,
  type VoucherTransactionItem,
} from "../../../store/features/Accounts/reports/voucherviewSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
interface VoucherViewRow {
  id: number;
  documentId: number;
  voucherId: number;
  document: string;
  voucherNo: string;
  date: string; // ISO yyyy-mm-dd
  account: string;
  debit: number;
  credit: number;
  narration: string;
}

type FilterKey = "document" | "voucherNo" | "date" | "account" | "debit" | "credit" | "narration";

interface VoucherViewProps {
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

// "27/10/2026" -> "2026-10-27"
const toIsoDate = (value: string) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(value);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : value;
};

const mapToRow = (item: VoucherTransactionItem): VoucherViewRow => ({
  id: item.TransID,
  documentId: item.DocumentID,
  voucherId: item.VoucherID,
  document: item.DocumentName,
  voucherNo: item.VoucherNo,
  date: toIsoDate(item.TransDate),
  account: item.HeadName ?? "",
  debit: item.DebitAmount ?? 0,
  credit: item.CreditAmount ?? 0,
  narration: item.Narration ?? "",
});

// ─── Main Component ───────────────────────────────────────────────────────────
export default function VoucherView({ onBack }: VoucherViewProps) {
  const navigate = useNavigate();
  const dispatch = useDispatch<ThunkDispatch<RootState, unknown, Action>>();
  const {
    transactionList, transactionLoading, transactionError,
    detailList, detailLoading, detailError,
  } = useSelector(
    (state: RootState) => state.voucherView
  );

  const today = new Date().toISOString().split("T")[0];
  const defaultFrom = "2020-11-11";

  // Inputs vs. applied range: the table only changes when Search is clicked.
  const [fromDate, setFromDate] = useState(defaultFrom);
  const [toDate, setToDate] = useState(today);
  const [appliedRange, setAppliedRange] = useState({ from: defaultFrom, to: today });

  const [filters, setFilters] = useState<Record<FilterKey, string>>({
    document: "",
    voucherNo: "",
    date: "",
    account: "",
    debit: "",
    credit: "",
    narration: "",
  });

  const [page, setPage] = useState(1);

  // Detail popup
  const [detailRow, setDetailRow] = useState<VoucherViewRow | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const handleSearch = () => {
    setAppliedRange({ from: fromDate, to: toDate });
    setPage(1);
  };

  // Fetch on mount and whenever Search applies a new range.
  useEffect(() => {
    dispatch(
      fetchAllTransactionDetail({
        from: appliedRange.from,
        to: appliedRange.to,
        rowsPerPage: 100000,
      })
    );
  }, [dispatch, appliedRange]);

  const sourceRows: VoucherViewRow[] = useMemo(
    () => transactionList.map(mapToRow),
    [transactionList]
  );

  const handleBack = () => {
    if (onBack) onBack();
    else navigate(-1);
  };

  const handleView = (row: VoucherViewRow) => {
    setDetailRow(row);
    dispatch(fetchVoucherDetailByID({ documentID: row.documentId, voucherID: row.voucherId }));
  };

  // Row click (delegated): the frozen "#" cell holds the 1-based row number, which maps back to pagedRows.
  const handleTableClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("button, input")) return; // Actions buttons / filter inputs keep their own behaviour
    const rowEl = target.closest('[role="row"]');
    const firstCell = rowEl?.querySelector('[role="gridcell"]');
    const n = parseInt(firstCell?.textContent ?? "", 10);
    if (!Number.isFinite(n)) return; // header / filter row
    const row = pagedRows[n - 1 - pageStart];
    if (row) handleView(row);
  };

  const handleCloseDetail = () => {
    setDetailRow(null);
    dispatch(clearVoucherDetail());
  };

  const handlePrintDetail = () => {
    const html = printRef.current?.innerHTML;
    if (!html) return;
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) return;
    w.document.write(
      `<html><head><title>Voucher ${detailRow?.voucherNo ?? ""}</title>
       <style>body{font-family:Arial,sans-serif;font-size:12px;padding:16px}
       table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:6px;text-align:left}
       .r{text-align:right}</style></head><body>${html}</body></html>`
    );
    w.document.close();
    w.focus();
    w.print();
    w.close();
  };

  const detailTotals = useMemo(
    () =>
      detailList.reduce(
        (acc: { debit: number; credit: number }, d: any) => ({
          debit: acc.debit + (d.DebitAmount ?? 0),
          credit: acc.credit + (d.CreditAmount ?? 0),
        }),
        { debit: 0, credit: 0 }
      ),
    [detailList]
  );
  const handlePdf = (row: VoucherViewRow) => console.log("Download PDF", row.voucherNo);

  // Date range (on Search) + per-column filters (live).
  const rows: VoucherViewRow[] = useMemo(() => {
    const active = (Object.entries(filters) as [FilterKey, string][]).filter(([, v]) => v.trim());

    return sourceRows.filter((row) => {
      if (appliedRange.from && row.date < appliedRange.from) return false;
      if (appliedRange.to && row.date > appliedRange.to) return false;

      return active.every(([key, value]) => {
        const needle = value.trim().toLowerCase();
        const cell =
          key === "date"
            ? formatDate(row.date)
            : key === "debit" || key === "credit"
              ? formatAmount(row[key])
              : String(row[key]);
        return cell.toLowerCase().includes(needle);
      });
    });
  }, [sourceRows, appliedRange, filters]);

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

  const columns: Column<VoucherViewRow>[] = useMemo(() => {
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
        name: "Document",
        width: 150,
        resizable: true,
        renderHeaderCell: filterHeader("document"),
        renderCell: ({ row }) => (
          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{row.document}</span>
        ),
      },
      {
        key: "voucherNo",
        name: "Voucher",
        width: 120,
        resizable: true,
        renderHeaderCell: filterHeader("voucherNo"),
        renderCell: ({ row }) => (
          <span className="text-xs font-semibold text-[#004687] dark:text-sky-400">{row.voucherNo}</span>
        ),
      },
      {
        key: "date",
        name: "Date",
        width: 110,
        resizable: true,
        renderHeaderCell: filterHeader("date"),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            {formatDate(row.date)}
          </span>
        ),
      },
      {
        key: "account",
        name: "Account",
        minWidth: 180,
        resizable: true,
        renderHeaderCell: filterHeader("account"),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.account}</span>
        ),
      },
      {
        key: "debit",
        name: "Debit",
        width: 120,
        resizable: true,
        renderHeaderCell: filterHeader("debit"),
        renderCell: ({ row }) => amountCell(row.debit),
      },
      {
        key: "credit",
        name: "Credit",
        width: 120,
        resizable: true,
        renderHeaderCell: filterHeader("credit"),
        renderCell: ({ row }) => amountCell(row.credit),
      },
      {
        key: "narration",
        name: "Narration",
        minWidth: 200,
        resizable: true,
        renderHeaderCell: filterHeader("narration"),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.narration}</span>
        ),
      },
      {
        key: "actions",
        name: "Actions",
        width: 90,
        resizable: false,
        renderHeaderCell: plainHeader("Actions"),
        renderCell: ({ row }) => (
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="View voucher"
              aria-label={`View voucher ${row.voucherNo}`}
              onClick={() => handleView(row)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#004687] hover:bg-[#004687]/10 dark:text-sky-400 dark:hover:bg-sky-400/15 cursor-pointer transition-colors"
            >
              <Eye size={14} />
            </button>
            <button
              type="button"
              title="Download PDF"
              aria-label={`Download PDF for voucher ${row.voucherNo}`}
              onClick={() => handlePdf(row)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15 cursor-pointer transition-colors"
            >
              <FileText size={14} />
            </button>
          </div>
        ),
      },
    ] as Column<VoucherViewRow>[];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, pageStart]);

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Voucher Detail"
        subtitle="Accounts · Reports"
        icon={<FileSearch size={16} className="text-white" />}
        showCreateButton={false}
      />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

        {/* ── Filters Card ── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
          <div className="flex items-end gap-3 flex-wrap">

            {/* Start Date */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> Start Date
              </label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            {/* End Date */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> End Date
              </label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            {/* Search */}
            <div className="pb-0.5">
              <Button
                onClick={handleSearch}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
              >
                <Search size={12} />
                Search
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
              Voucher Entries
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

          {transactionError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{transactionError}</p>
          )}

          <div className="contents cursor-pointer" onClick={handleTableClick}>
            <DataTable
              columns={columns}
              rows={pagedRows}
              rowKey="id"
              loading={transactionLoading}
              loadingLabel="Fetching voucher entries…"
            />
          </div>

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

      {/* ── Voucher Detail Popup ── */}
      <Dialog open={!!detailRow} onOpenChange={(open) => !open && handleCloseDetail()}>
        <DialogContent className="max-w-[95vw] sm:max-w-6xl p-0 gap-0 overflow-hidden">
          <DialogHeader className="bg-[#004687] px-6 py-4">
            <DialogTitle className="text-white text-base font-semibold tracking-wide">DETAIL</DialogTitle>
          </DialogHeader>

          <div className="px-6 py-4 max-h-[70vh] overflow-auto">
            <div ref={printRef}>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100 mb-3">
                <span>Document : {detailList[0]?.DocumentName ?? detailRow?.document}</span>
                <span>Voucher No: {detailList[0]?.VoucherNo ?? detailRow?.voucherNo}</span>
                <span>Date : {detailRow ? formatDate(detailRow.date) : ""}</span>
              </div>

              {detailError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-2">{detailError}</p>
              )}

              <table className="w-full text-xs border border-slate-200 dark:border-slate-700">
                <thead>
                  <tr className="bg-[#004687] text-white text-left">
                    <th className="px-2 py-2 w-10">#</th>
                    <th className="px-2 py-2 w-28">Date</th>
                    <th className="px-2 py-2">Account</th>
                    <th className="px-2 py-2 w-24 text-right">Debit</th>
                    <th className="px-2 py-2 w-24 text-right">Credit</th>
                    <th className="px-2 py-2">Narration</th>
                  </tr>
                </thead>
                <tbody>
                  {detailLoading ? (
                    <tr>
                      <td colSpan={6} className="px-2 py-6 text-center text-slate-500">Loading…</td>
                    </tr>
                  ) : detailList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-2 py-6 text-center text-slate-500">No records found</td>
                    </tr>
                  ) : (
                    detailList.map((d: any, i: any) => (
                      <tr key={d.TransID} className="border-t border-slate-200 dark:border-slate-700 align-top">
                        <td className="px-2 py-2">{i + 1}</td>
                        <td className="px-2 py-2 tabular-nums">{d.TransDate}</td>
                        <td className="px-2 py-2">{d.HeadName}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{formatAmount(d.DebitAmount ?? 0)}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{formatAmount(d.CreditAmount ?? 0)}</td>
                        <td className="px-2 py-2">{d.Narration}</td>
                      </tr>
                    ))
                  )}
                </tbody>
                {detailList.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t border-slate-200 dark:border-slate-700">
                      <td colSpan={3} className="px-2 py-2 text-center">TOTAL</td>
                      <td className="px-2 py-2 text-right tabular-nums">{formatAmount(detailTotals.debit)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{formatAmount(detailTotals.credit)}</td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            <div className="mt-4">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Remarks</label>
              <textarea
                key={detailRow?.voucherId}
                defaultValue={detailList[0]?.Remark ?? ""}
                placeholder="Enter Remarks, If Any"
                rows={3}
                className="mt-1 w-full rounded-md border border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 px-3 py-2 text-sm outline-none focus:border-[#004687]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 dark:border-slate-700 px-6 py-3">
            <Button
              onClick={handlePrintDetail}
              disabled={detailLoading || detailList.length === 0}
              className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] text-white text-xs font-semibold rounded-md shadow-none cursor-pointer"
            >
              PRINT
            </Button>
            <Button
              onClick={handleCloseDetail}
              className="h-8 px-4 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-md shadow-none cursor-pointer"
            >
              CLOSE
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
