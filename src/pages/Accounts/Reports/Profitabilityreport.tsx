"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  BarChart3,
  Building2,
  CalendarDays,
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
  checkFinancialYear,
  fetchProfitability,
  clearProfitability,
  type ProfitabilityRow,
} from "../../../store/features/Accounts/reports/profitabilityreportSlice"; // adjust path to match actual slice location

import { PageHeader } from "../../../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Column {
  key: string;
  label: string;
}

interface SortState {
  key: string;
  dir: "asc" | "desc";
}

// What the visible report was generated with (so the title doesn't change while the
// user is still toggling checkboxes and hasn't pressed Show yet)
interface AppliedParams {
  fromDate: string;
  toDate: string;
  companyName: string;
  includeInventory: boolean;
}

// ─── Columns ──────────────────────────────────────────────────────────────────
// The API returns one key per account group — "<group name>_E" (expense) or
// "<group name>_I" (income) — plus Period and profit_loss, so columns are built from the data.
const toTitle = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

const labelFor = (key: string): string => {
  if (key === "Period") return "Period";
  if (key === "profit_loss") return "Profit/Loss";
  if (key.endsWith("_E")) return `${toTitle(key.slice(0, -2))} (Exp)`;
  if (key.endsWith("_I")) return `${toTitle(key.slice(0, -2))} (Inc)`;
  return toTitle(key.replace(/_/g, " "));
};

const buildColumns = (rows: ProfitabilityRow[]): Column[] => {
  const seen = new Set<string>();
  for (const r of rows) {
    for (const k of Object.keys(r)) {
      if (k !== "Period" && k !== "profit_loss") seen.add(k);
    }
  }
  const keys = ["Period", ...seen];
  if (rows.some((r) => "profit_loss" in r)) keys.push("profit_loss");
  return keys.map((key) => ({ key, label: labelFor(key) }));
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const amountFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const formatAmount = (n: number) => amountFormatter.format(n);

const toNum = (v: string | number | null | undefined) => {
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

const amountTone = (n: number) =>
  n < 0 ? "text-red-600 dark:text-red-400" : "text-slate-600 dark:text-slate-300";

// ─── Component ────────────────────────────────────────────────────────────────
export function ProfitabilityReport() {
  const now = new Date();

  const dispatch = useDispatch<AppDispatch>();
  const {
    companyList,
    companyLoading,
    companyError,
    finYearChecking,
    profitabilityList,
    reportMode,
    profitabilityLoading,
    profitabilityError,
  } = useSelector((state: RootState) => state.profitabilityReport);

  const [companyId, setCompanyId] = useState<number | null>(null);
  const [fromDate, setFromDate] = useState(getFyStart(now));
  const [toDate, setToDate] = useState(toIsoDate(now));
  const [includeInventory, setIncludeInventory] = useState(false);
  const [showQuarterly, setShowQuarterly] = useState(false);

  const [hasSearched, setHasSearched] = useState(false);
  const [applied, setApplied] = useState<AppliedParams | null>(null);

  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<SortState | null>(null);

  // ── Load companies once; clear the report when leaving the page ──
  useEffect(() => {
    dispatch(fetchCompanies());
    return () => {
      dispatch(clearProfitability());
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

  const busy = finYearChecking || profitabilityLoading;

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
        companyName:
          companyList.find((c: any) => c.CompanyID === companyId)?.CompanyName ?? "",
      });

      await dispatch(
        fetchProfitability({ fromDate, toDate, companyId, includeInventory, showQuarterly })
      ).unwrap();
    } catch (e) {
      toast.error(typeof e === "string" ? e : "Failed to load monthwise profitability.");
    }
  }, [dispatch, companyId, companyList, fromDate, toDate, includeInventory, showQuarterly]);

  const columns = useMemo(() => buildColumns(profitabilityList), [profitabilityList]);

  // ── Column filters + sorting (client-side) ──
  const visibleRows = useMemo(() => {
    let result = profitabilityList.map((r: any, i: number) => ({ r, i }));

    for (const col of columns) {
      const q = (filters[col.key] ?? "").trim().toLowerCase();
      if (!q) continue;
      result = result.filter(({ r }: { r: any }) => {
        const text =
          col.key === "Period" ? String(r.Period ?? "") : formatAmount(toNum(r[col.key]));
        return text.toLowerCase().includes(q);
      });
    }

    if (sort) {
      const dir = sort.dir === "asc" ? 1 : -1;
      result = [...result].sort((a, b) => {
        // Period keeps its natural (fiscal) order rather than alphabetical
        if (sort.key === "Period") return (a.i - b.i) * dir;
        return (toNum(a.r[sort.key]) - toNum(b.r[sort.key])) * dir;
      });
    }

    return result.map(({ r }: { r: any }) => r);
  }, [profitabilityList, columns, filters, sort]);

  const toggleSort = (key: string) =>
    setSort((prev: any | null) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });

  const periodLabel = applied ? `${applied.fromDate} to ${applied.toDate}` : "";
  const subLabel =
    (applied?.includeInventory ? " · Including inventory" : "") +
    (reportMode === "quarterly" ? " · Quarterly" : "");
  const hasData = profitabilityList.length > 0;

  // ── Export (CSV) ──
  const handleExport = useCallback(() => {
    const lines: string[] = [columns.map((c) => csvCell(c.label)).join(",")];
    for (const r of visibleRows) {
      lines.push(
        columns
          .map((c) =>
            c.key === "Period" ? csvCell(String(r.Period ?? "")) : csvCell(toNum(r[c.key]).toFixed(2))
          )
          .join(",")
      );
    }

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Monthwise_Profitability_${applied?.fromDate ?? fromDate}_to_${applied?.toDate ?? toDate}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [columns, visibleRows, applied, fromDate, toDate]);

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

  const showReportSection = hasSearched || profitabilityLoading || !!profitabilityError;

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Monthwise Profitability"
        subtitle="Financial Reports"
        icon={<BarChart3 size={16} className="text-white" />}
        showCreateButton={false}
      />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

        {/* ── Filters Card ── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
          <div className="flex items-end gap-3 flex-wrap">

            {/* Company */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <Building2 size={10} /> Company
              </label>
              <select
                value={companyId ?? ""}
                onChange={(e) => setCompanyId(e.target.value ? Number(e.target.value) : null)}
                disabled={companyLoading || companyList.length === 0}
                className="h-8 min-w-64 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none focus:border-[#004687] disabled:opacity-60 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:focus:border-[#3091ff] dark:[color-scheme:dark]"
              >
                {companyLoading && <option value="">Loading…</option>}
                {!companyLoading && companyList.length === 0 && (
                  <option value="">No companies</option>
                )}
                {companyList.map((c: any) => (
                  <option key={c.CompanyID} value={c.CompanyID}>
                    {c.CompanyName}
                  </option>
                ))}
              </select>
            </div>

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

            {/* Show quarterly */}
            <label className="h-8 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showQuarterly}
                onChange={(e) => setShowQuarterly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#004687] dark:accent-[#3091ff] cursor-pointer"
              />
              Show Quarterly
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
                MONTHWISE PROFITABILITY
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

            {profitabilityLoading ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
                Generating profitability report…
              </div>
            ) : profitabilityError ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-red-500 dark:text-red-400">
                {profitabilityError}
              </div>
            ) : !hasData ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
                No data found for the selected period.
              </div>
            ) : (
              <div className="overflow-auto max-h-[calc(100vh-380px)] rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-sm border-collapse min-w-[1280px]">
                  <thead>
                    {/* Label row */}
                    <tr className="h-9 text-white text-[11px] font-semibold uppercase tracking-wide">
                      {columns.map((c, idx) => {
                        const active = sort?.key === c.key;
                        return (
                          <th
                            key={c.key}
                            className={`sticky top-0 z-20 bg-[#004687] dark:bg-[#3091ff] px-2.5 whitespace-nowrap ${
                              idx === 0 ? "left-0 z-30 text-left" : "text-right"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleSort(c.key)}
                              className={`inline-flex items-center gap-1 cursor-pointer uppercase ${
                                idx === 0 ? "" : "flex-row-reverse"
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
                      {columns.map((c, idx) => (
                        <th
                          key={c.key}
                          className={`sticky top-9 z-20 bg-slate-100 dark:bg-slate-800 px-1.5 py-1.5 border-b border-slate-200 dark:border-slate-700 ${
                            idx === 0 ? "left-0 z-30" : ""
                          }`}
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

                  <tbody>
                    {visibleRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={columns.length}
                          className="py-10 text-center text-sm text-slate-400 dark:text-slate-500"
                        >
                          No rows match the column filters.
                        </td>
                      </tr>
                    ) : (
                      visibleRows.map((r: any) => (
                        <tr
                          key={r.Period}
                          className="group border-b border-slate-200 dark:border-slate-800 h-9 odd:bg-white even:bg-slate-50/70 dark:odd:bg-slate-900 dark:even:bg-slate-800/40 hover:bg-[#e8f1fb] dark:hover:bg-slate-800"
                        >
                          {columns.map((c, idx) => {
                            if (idx === 0) {
                              return (
                                <td
                                  key={c.key}
                                  className="sticky left-0 z-10 px-2.5 py-1.5 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap border-r border-slate-200 dark:border-slate-800 bg-inherit"
                                >
                                  {r.Period}
                                </td>
                              );
                            }
                            const v = toNum(r[c.key]);
                            const isResult = c.key === "profit_loss";
                            return (
                              <td
                                key={c.key}
                                className={`px-2.5 py-1.5 text-right tabular-nums whitespace-nowrap ${
                                  isResult
                                    ? `font-bold ${
                                        v < 0
                                          ? "text-red-600 dark:text-red-400"
                                          : "text-emerald-600 dark:text-emerald-400"
                                      }`
                                    : amountTone(v)
                                }`}
                              >
                                {formatAmount(v)}
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm min-h-[300px] flex items-center justify-center">
            <div className="text-center">
              <BarChart3 size={28} className="text-slate-200 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-400 dark:text-slate-500">
                Select a date range and click Show to generate the report
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── Print-only report (always light, landscape; portalled outside #root) ── */}
      {hasData &&
        createPortal(
          <div className="hidden print:block bg-white text-black p-4 text-[9px]">
            <style>{`@media print { @page { size: A4 landscape; margin: 10mm; } }`}</style>
            <h2 className="text-center text-base font-semibold text-[#004687] [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
              MONTHWISE PROFITABILITY
            </h2>
            {applied?.companyName && (
              <p className="text-center text-[10px] font-medium text-slate-600">{applied.companyName}</p>
            )}
            <p className="text-center text-[10px] text-slate-500 mb-3">
              {periodLabel}
              {subLabel}
            </p>

            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#004687] text-white font-semibold uppercase [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                  {columns.map((c, idx) => (
                    <th key={c.key} className={`px-1.5 py-1 ${idx === 0 ? "text-left" : "text-right"}`}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((r: any) => (
                  <tr key={r.Period} className="border-b border-slate-300 break-inside-avoid">
                    {columns.map((c, idx) =>
                      idx === 0 ? (
                        <td key={c.key} className="px-1.5 py-1 font-medium">
                          {r.Period}
                        </td>
                      ) : (
                        <td
                          key={c.key}
                          className={`px-1.5 py-1 text-right tabular-nums ${
                            c.key === "profit_loss" ? "font-bold" : ""
                          }`}
                        >
                          {formatAmount(toNum(r[c.key]))}
                        </td>
                      )
                    )}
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

export default ProfitabilityReport;
