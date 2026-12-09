"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  TrendingUp,
  Building2,
  CalendarDays,
  Layers,
  Search,
  Printer,
  Download,
  ArrowUp,
  ArrowDown,
  ChevronsUpDown,
} from "lucide-react";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";

import type { RootState, AppDispatch } from "@/store";
import {
  fetchCompanies,
  fetchAccountGroups,
  checkFinancialYear,
  fetchMonthlyProfitAndLoss,
  clearMonthlyProfitAndLoss,
  type MonthlyProfitAndLossRow,
} from "../../../store/features/Accounts/reports/monthlyp&lSlice"; 

import { PageHeader } from "../../../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ─── Types ────────────────────────────────────────────────────────────────────
type TextKey = "MajorGroupName" | "AcGroupName";
type NumericKey = "DebitCur" | "CreditCur" | "DebitClose" | "CreditClose";
type ColumnKey = TextKey | NumericKey;

interface Column {
  key: ColumnKey;
  label: string;
  numeric: boolean;
}

interface SortState {
  key: ColumnKey;
  dir: "asc" | "desc";
}

// What the visible report was generated with (so the title doesn't change while the
// user is still editing the filters and hasn't pressed Show yet)
interface AppliedParams {
  fromDate: string;
  toDate: string;
  companyName: string;
  groupName: string;
  includeInventory: boolean;
}

// ─── Columns (same order as the legacy screen) ───────────────────────────────
const COLUMNS: Column[] = [
  { key: "MajorGroupName", label: "Major Group", numeric: false },
  { key: "AcGroupName", label: "Account Group", numeric: false },
  { key: "DebitCur", label: "Dr.(Current)", numeric: true },
  { key: "CreditCur", label: "Cr.(Current)", numeric: true },
  { key: "DebitClose", label: "Dr.(Closing)", numeric: true },
  { key: "CreditClose", label: "Cr.(Closing)", numeric: true },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const amountFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const formatAmount = (n: number) => amountFormatter.format(n);

const toNum = (v: number | null | undefined) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

// "YYYY-MM-DD" in local time (avoids the UTC shift of toISOString)
const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Indian financial year starts on 1 April
const getFyStart = (d: Date) => {
  const year = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${year}-04-01`;
};

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

// Summary lines (TOTAL INCOME / TOTAL EXPENSE / NET PROFIT / LOSS) come back with AcGroupID -1
const isSummary = (r: MonthlyProfitAndLossRow) => r.AcGroupID === -1;
const isNet = (r: MonthlyProfitAndLossRow) =>
  isSummary(r) && (r.AcGroupName ?? "").trim().toUpperCase().startsWith("NET");

const cellText = (r: MonthlyProfitAndLossRow, c: Column) =>
  c.numeric ? formatAmount(toNum(r[c.key as NumericKey])) : String(r[c.key as TextKey] ?? "");

const rowKey = (r: MonthlyProfitAndLossRow) => `${r.SortOrder}-${r.AcGroupID}-${r.AcGroupName ?? ""}`;

// Tint for the summary rows
const summaryTone = (r: MonthlyProfitAndLossRow) =>
  isNet(r)
    ? "bg-amber-100 text-amber-900 font-bold dark:bg-amber-500/15 dark:text-amber-200"
    : "bg-emerald-100 text-emerald-900 font-semibold dark:bg-emerald-500/15 dark:text-emerald-200";

// ─── Component ────────────────────────────────────────────────────────────────
export function MonthwiseProfitAndLoss() {
  const now = new Date();

  const dispatch = useDispatch<AppDispatch>();
  const {
    companyList,
    companyLoading,
    companyError,
    accountGroupList,
    accountGroupLoading,
    accountGroupError,
    finYearChecking,
    monthlyPnlList,
    summaryRows,
    monthlyPnlLoading,
    monthlyPnlError,
  } = useSelector((state: RootState) => state.monthlyProfitAndLoss);

  const [companyId, setCompanyId] = useState<number | null>(null);
  const [fromDate, setFromDate] = useState(getFyStart(now));
  const [toDate, setToDate] = useState(toIsoDate(now));
  const [accountGroupId, setAccountGroupId] = useState(0); 
  const [includeInventory, setIncludeInventory] = useState(false);

  const [hasSearched, setHasSearched] = useState(false);
  const [applied, setApplied] = useState<AppliedParams | null>(null);

  const [filters, setFilters] = useState<Partial<Record<ColumnKey, string>>>({});
  const [sort, setSort] = useState<SortState | null>(null);

  // ── Load the dropdown data once; clear the report when leaving the page ──
  useEffect(() => {
    dispatch(fetchCompanies());
    dispatch(fetchAccountGroups());
    return () => {
      dispatch(clearMonthlyProfitAndLoss());
    };
  }, [dispatch]);

  // Default to the first company in the list
  useEffect(() => {
    if (companyId === null && companyList.length > 0) {
      setCompanyId(companyList[0].CompanyID);
    }
  }, [companyList, companyId]);

  useEffect(() => {
    if (companyError) toast.error(companyError);
  }, [companyError]);

  useEffect(() => {
    if (accountGroupError) toast.error(accountGroupError);
  }, [accountGroupError]);

  const busy = finYearChecking || monthlyPnlLoading;

  const handleShow = useCallback(async () => {
    if (companyId === null) {
      toast.error("Please select a company.");
      return;
    }
    if (!fromDate || !toDate) {
      toast.error("Please select both From Date and To Date.");
      return;
    }
    if (fromDate > toDate) {
      toast.error("From Date cannot be after To Date.");
      return;
    }

    try {
      // 1. The date range must fall inside a valid financial year
      const valid = await dispatch(checkFinancialYear({ fromDate, toDate })).unwrap();
      if (!valid) {
        toast.error("The selected dates are not within a valid financial year.");
        return;
      }

      // 2. Load the report
      setHasSearched(true);
      setFilters({});
      setSort(null);
      setApplied({
        fromDate,
        toDate,
        includeInventory,
        companyName: companyList.find((c: any) => c.CompanyID === companyId)?.CompanyName ?? "",
        groupName: accountGroupList.find((g: any) => g.GroupID === accountGroupId)?.GroupName ?? "",
      });

      await dispatch(
        fetchMonthlyProfitAndLoss({
          fromDate,
          toDate,
          companyId,
          acGroupId: accountGroupId,
          includeInventory,
        })
      ).unwrap();
    } catch (e) {
      toast.error(typeof e === "string" ? e : "Failed to load monthwise profit & loss.");
    }
  }, [dispatch, companyId, companyList, accountGroupList, accountGroupId, fromDate, toDate, includeInventory]);

  // ── Rows in display order ──
  // The server orders sections by SortOrder: income groups (1.0), TOTAL INCOME (1.5),
  // expense groups (2.0), TOTAL EXPENSE (2.5), NET PROFIT / LOSS (3.0). Column filters and
  // sorting apply to the group rows inside each section; the summary lines always stay put.
  const { displayRows, visibleGroupCount } = useMemo(() => {
    const orders = [
      ...new Set([...monthlyPnlList, ...summaryRows].map((r: any) => r.SortOrder)),
    ].sort((a, b) => a - b);

    const out: MonthlyProfitAndLossRow[] = [];
    let groupCount = 0;

    for (const o of orders) {
      let groups = monthlyPnlList.filter((r: any) => r.SortOrder === o);

      for (const col of COLUMNS) {
        const q = (filters[col.key] ?? "").trim().toLowerCase();
        if (!q) continue;
        groups = groups.filter((r: any) => cellText(r, col).toLowerCase().includes(q));
      }

      if (sort) {
        const dir = sort.dir === "asc" ? 1 : -1;
        groups = [...groups].sort((a, b) =>
          sort.key === "MajorGroupName" || sort.key === "AcGroupName"
            ? String(a[sort.key] ?? "").localeCompare(String(b[sort.key] ?? "")) * dir
            : (toNum(a[sort.key as NumericKey]) - toNum(b[sort.key as NumericKey])) * dir
        );
      }

      groupCount += groups.length;
      out.push(...groups, ...summaryRows.filter((r: any) => r.SortOrder === o));
    }

    return { displayRows: out, visibleGroupCount: groupCount };
  }, [monthlyPnlList, summaryRows, filters, sort]);

  const toggleSort = (key: ColumnKey) =>
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });

  const hasData = monthlyPnlList.length + summaryRows.length > 0;
  const periodLabel = applied ? `${applied.fromDate} to ${applied.toDate}` : "";
  const subLabel =
    (applied?.groupName ? ` · ${applied.groupName}` : "") +
    (applied?.includeInventory ? " · Including inventory" : "");

  // ── Export (CSV) ──
  const handleExport = useCallback(() => {
    const lines: string[] = [COLUMNS.map((c) => csvCell(c.label)).join(",")];
    for (const r of displayRows) {
      lines.push(
        COLUMNS.map((c) =>
          c.numeric ? csvCell(toNum(r[c.key as NumericKey]).toFixed(2)) : csvCell(cellText(r, c))
        ).join(",")
      );
    }

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Monthwise_Profit_And_Loss_${applied?.fromDate ?? fromDate}_to_${applied?.toDate ?? toDate}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [displayRows, applied, fromDate, toDate]);

  // ── Print ──
  // The printable report is portalled to <body>; the app root is hidden with `print:hidden`.
  const handlePrint = useCallback(() => {
    const root = document.getElementById("root");
    root?.classList.add("print:hidden");

    const cleanup = () => {
      root?.classList.remove("print:hidden");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);

    window.print();
  }, []);

  const showReportSection = hasSearched || monthlyPnlLoading || !!monthlyPnlError;

  const selectClass =
    "h-8 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none focus:border-[#004687] disabled:opacity-60 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:focus:border-[#3091ff] dark:[color-scheme:dark]";
  const labelClass =
    "text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1";

  const renderCells = (r: MonthlyProfitAndLossRow) =>
    COLUMNS.map((c) => (
      <td
        key={c.key}
        className={`px-2.5 py-1.5 whitespace-nowrap ${
          c.numeric ? "text-right tabular-nums" : "text-left"
        } ${!isSummary(r) && c.key === "MajorGroupName" ? "font-medium" : ""}`}
      >
        {cellText(r, c)}
      </td>
    ));

  let groupIdx = 0;

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Monthwise Profit & Loss"
        subtitle="Financial Reports"
        icon={<TrendingUp size={16} className="text-white" />}
        showCreateButton={false}
      />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

        {/* ── Filters Card ── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
          <div className="flex items-end gap-3 flex-wrap">

            {/* Company */}
            <div className="flex flex-col gap-1">
              <label className={labelClass}>
                <Building2 size={10} /> Company
              </label>
              <select
                value={companyId ?? ""}
                onChange={(e) => setCompanyId(e.target.value ? Number(e.target.value) : null)}
                disabled={companyLoading || companyList.length === 0}
                className={`${selectClass} min-w-64`}
              >
                {companyLoading && <option value="">Loading…</option>}
                {!companyLoading && companyList.length === 0 && <option value="">No companies</option>}
                {companyList.map((c: any) => (
                  <option key={c.CompanyID} value={c.CompanyID}>
                    {c.CompanyName}
                  </option>
                ))}
              </select>
            </div>

            {/* From Date */}
            <div className="flex flex-col gap-1">
              <label className={labelClass}>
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
              <label className={labelClass}>
                <CalendarDays size={10} /> To Date
              </label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            {/* Account Group */}
            <div className="flex flex-col gap-1">
              <label className={labelClass}>
                <Layers size={10} /> Account Group
              </label>
              <select
                value={accountGroupId}
                onChange={(e) => setAccountGroupId(Number(e.target.value))}
                disabled={accountGroupLoading}
                className={`${selectClass} min-w-64`}
              >
                <option value={0}>{accountGroupLoading ? "Loading…" : "All account groups"}</option>
                {accountGroupList.map((g: any) => (
                  <option key={g.GroupID} value={g.GroupID}>
                    {g.GroupName}
                  </option>
                ))}
              </select>
            </div>

            {/* Include inventory */}
            <label className="h-8 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeInventory}
                onChange={(e) => setIncludeInventory(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#004687] dark:accent-[#3091ff] cursor-pointer"
              />
              Include Inventory
            </label>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Actions */}
            <div className="flex items-center gap-2 pb-0.5">
              <Button
                onClick={handleShow}
                disabled={busy}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer"
              >
                <Search size={12} />
                {busy ? "Loading…" : "Show"}
              </Button>
              <Button
                variant="outline"
                onClick={handlePrint}
                disabled={!hasData || busy}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Printer size={12} />
                Print
              </Button>
            </div>
          </div>
        </div>

        {/* ── Report ── */}
        {showReportSection ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-5">
            {/* Title */}
            <div className="text-center pb-2 border-b border-[#004687] dark:border-[#3091ff]">
              <h2 className="text-base font-semibold tracking-wide text-[#004687] dark:text-[#3091ff]">
                MONTHWISE PROFIT &amp; LOSS
              </h2>
              {applied?.companyName && (
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  {applied.companyName}
                </p>
              )}
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                {periodLabel}
                {subLabel}
              </p>
            </div>

            {/* Export */}
            <div className="flex justify-end mt-3 mb-2">
              <Button
                onClick={handleExport}
                disabled={!hasData || busy}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
              >
                <Download size={12} />
                Export
              </Button>
            </div>

            {monthlyPnlLoading ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
                Generating profit &amp; loss report…
              </div>
            ) : monthlyPnlError ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-red-500 dark:text-red-400">
                {monthlyPnlError}
              </div>
            ) : !hasData ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
                No data found for the selected period.
              </div>
            ) : (
              <div className="overflow-auto max-h-[calc(100vh-380px)] rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-sm border-collapse min-w-[760px]">
                  <thead>
                    {/* Label row */}
                    <tr className="h-9 text-white text-[11px] font-semibold uppercase tracking-wide">
                      {COLUMNS.map((c) => {
                        const active = sort?.key === c.key;
                        return (
                          <th
                            key={c.key}
                            className={`sticky top-0 z-20 bg-[#004687] dark:bg-[#3091ff] px-2.5 whitespace-nowrap ${
                              c.numeric ? "text-right" : "text-left"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleSort(c.key)}
                              className={`inline-flex items-center gap-1 cursor-pointer uppercase ${
                                c.numeric ? "flex-row-reverse" : ""
                              }`}
                            >
                              {c.label}
                              {active ? (
                                sort?.dir === "asc" ? <ArrowUp size={11} /> : <ArrowDown size={11} />
                              ) : (
                                <ChevronsUpDown size={11} className="opacity-60" />
                              )}
                            </button>
                          </th>
                        );
                      })}
                    </tr>

                    {/* Filter row */}
                    <tr>
                      {COLUMNS.map((c) => (
                        <th
                          key={c.key}
                          className="sticky top-9 z-20 bg-slate-100 dark:bg-slate-800 px-1.5 py-1.5 border-b border-slate-200 dark:border-slate-700"
                        >
                          <input
                            value={filters[c.key] ?? ""}
                            onChange={(e) => setFilters((f) => ({ ...f, [c.key]: e.target.value }))}
                            className="w-full h-6 px-1.5 text-xs font-normal rounded border border-slate-200 bg-white text-slate-700 outline-none focus:border-[#004687] dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:focus:border-[#3091ff]"
                          />
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="text-slate-600 dark:text-slate-300">
                    {displayRows.map((r) => {
                      if (isSummary(r)) {
                        return (
                          <tr
                            key={rowKey(r)}
                            className={`border-b border-slate-200 dark:border-slate-800 h-9 ${summaryTone(r)}`}
                          >
                            {renderCells(r)}
                          </tr>
                        );
                      }
                      const zebra =
                        groupIdx++ % 2 === 0
                          ? "bg-white dark:bg-slate-900"
                          : "bg-slate-50/70 dark:bg-slate-800/40";
                      return (
                        <tr
                          key={rowKey(r)}
                          className={`border-b border-slate-200 dark:border-slate-800 h-9 hover:bg-[#e8f1fb] dark:hover:bg-slate-800 ${zebra}`}
                        >
                          {renderCells(r)}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {monthlyPnlList.length > 0 && visibleGroupCount === 0 && (
                  <div className="py-6 text-center text-sm text-slate-400 dark:text-slate-500">
                    No rows match the column filters.
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm min-h-[300px] flex items-center justify-center">
            <div className="text-center">
              <TrendingUp size={28} className="text-slate-200 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-400 dark:text-slate-500">
                Select a date range and click Show to generate the report
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── Print-only report (always light; portalled outside #root) ── */}
      {hasData &&
        createPortal(
          <div className="hidden print:block bg-white text-black p-4 text-[10px]">
            <style>{`@media print { @page { size: A4; margin: 12mm; } }`}</style>
            <h2 className="text-center text-base font-semibold text-[#004687] [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
              MONTHWISE PROFIT &amp; LOSS
            </h2>
            {applied?.companyName && (
              <p className="text-center text-[11px] font-medium text-slate-600">{applied.companyName}</p>
            )}
            <p className="text-center text-[10px] text-slate-500 mb-3">
              {periodLabel}
              {subLabel}
            </p>

            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#004687] text-white font-semibold uppercase [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                  {COLUMNS.map((c) => (
                    <th key={c.key} className={`px-2 py-1 ${c.numeric ? "text-right" : "text-left"}`}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayRows.map((r) => (
                  <tr
                    key={rowKey(r)}
                    className={`border-b border-slate-300 break-inside-avoid [print-color-adjust:exact] [-webkit-print-color-adjust:exact] ${
                      isNet(r) ? "bg-amber-100 font-bold" : isSummary(r) ? "bg-emerald-100 font-semibold" : ""
                    }`}
                  >
                    {COLUMNS.map((c) => (
                      <td key={c.key} className={`px-2 py-1 ${c.numeric ? "text-right tabular-nums" : "text-left"}`}>
                        {cellText(r, c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
          document.body
        )}
    </div>
  );
}

export default MonthwiseProfitAndLoss;
