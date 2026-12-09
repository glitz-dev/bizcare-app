"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { Landmark, CalendarDays, Layers, List, Download } from "lucide-react";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";

import type { RootState, AppDispatch } from "@/store";
import {
  fetchBalanceSheetMajor,
  fetchBalanceSheetGroupwise,
  clearBalanceSheetMajor,
  clearBalanceSheetGroup,
  type BalanceSheetGroupItem,
} from "../../../store/features/Accounts/reports/balanceSheetSlice"; // adjust path to match actual slice location

import { PageHeader } from "../../../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ─── Types ────────────────────────────────────────────────────────────────────
type ViewMode = "major" | "group";

interface Line {
  label: string;
  amount: number;
}

interface BodyRow {
  left?: Line;   // liability
  right?: Line;  // asset
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// en-US grouping to match the existing screen (758,284,450.46)
const amountFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const formatAmount = (n: number) => amountFormatter.format(n);

// "YYYY-MM-DD" in local time (avoids the UTC shift of toISOString)
const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Indian financial year starts on 1 April
const getFyStart = (d: Date) => {
  const year = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${year}-04-01`;
};

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

const VIEW_LABEL: Record<ViewMode, string> = {
  major: "Major Groups",
  group: "Groups",
};

// ─── Component ────────────────────────────────────────────────────────────────
export function BalanceSheet() {
  const now = new Date();

  const dispatch = useDispatch<AppDispatch>();
  const {
    balanceSheetMajorList,
    balanceSheetMajorLoading,
    balanceSheetMajorError,
    balanceSheetGroupList,
    balanceSheetGroupLoading,
    balanceSheetGroupError,
  } = useSelector((state: RootState) => state.balanceSheet);

  const [fromDate, setFromDate] = useState(getFyStart(now));
  const [toDate, setToDate] = useState(toIsoDate(now));
  const [includeInventory, setIncludeInventory] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode | null>(null);

  const isLoading = balanceSheetMajorLoading || balanceSheetGroupLoading;
  const activeError = viewMode === "group" ? balanceSheetGroupError : balanceSheetMajorError;

  useEffect(() => {
    return () => {
      dispatch(clearBalanceSheetMajor());
      dispatch(clearBalanceSheetGroup());
    };
  }, [dispatch]);

  useEffect(() => {
    if (balanceSheetMajorError) toast.error(balanceSheetMajorError);
  }, [balanceSheetMajorError]);

  useEffect(() => {
    if (balanceSheetGroupError) toast.error(balanceSheetGroupError);
  }, [balanceSheetGroupError]);

  const handleShow = useCallback(
    (mode: ViewMode) => {
      if (!fromDate || !toDate) {
        toast.error("Please select both From Date and To Date.");
        return;
      }
      if (fromDate > toDate) {
        toast.error("From Date cannot be after To Date.");
        return;
      }

      setViewMode(mode);
      const params = { fromDate, toDate, showStockValue: includeInventory };
      dispatch(mode === "major" ? fetchBalanceSheetMajor(params) : fetchBalanceSheetGroupwise(params));
    },
    [dispatch, fromDate, toDate, includeInventory]
  );

  // ── Build the two-sided statement from the active list ──
  const report = useMemo(() => {
    const source: BalanceSheetGroupItem[] =
      viewMode === "group" ? balanceSheetGroupList : viewMode === "major" ? balanceSheetMajorList : [];

    // OrderID keeps the NET LOSS / profit line (OrderID 3) after the group rows;
    // Array.sort is stable, so the API order is kept within the same OrderID.
    const ordered = [...source].sort((a, b) => a.OrderID - b.OrderID);

    const liabilities: Line[] = [];
    const assets: Line[] = [];

    for (const item of ordered) {
      const side = (item.MajorGroupName ?? "").trim().toUpperCase();
      const net = item.NetBalance ?? 0;
      const label = item.AcGroupName ?? "";

      // NetBalance is signed (debit +, credit −): assets show as-is,
      // liabilities are flipped so a normal credit balance reads positive.
      if (side === "ASSETS") assets.push({ label, amount: round2(net) });
      else if (side === "LIABILITIES") liabilities.push({ label, amount: round2(-net) });
    }

    const totalLiability = round2(liabilities.reduce((s, l) => s + l.amount, 0));
    const totalAsset = round2(assets.reduce((s, l) => s + l.amount, 0));

    const rows: BodyRow[] = Array.from(
      { length: Math.max(liabilities.length, assets.length) },
      (_, i) => ({ left: liabilities[i], right: assets[i] })
    );

    return { rows, totalLiability, totalAsset, hasData: rows.length > 0 };
  }, [viewMode, balanceSheetMajorList, balanceSheetGroupList]);

  const periodLabel = `${fromDate} to ${toDate}`;

  // ── Export (CSV) ──
  const handleExport = useCallback(() => {
    const lines: string[] = [["Liability", "Amount", "Asset", "Amount"].map(csvCell).join(",")];

    for (const r of report.rows) {
      lines.push(
        [
          r.left?.label ?? "",
          r.left ? r.left.amount.toFixed(2) : "",
          r.right?.label ?? "",
          r.right ? r.right.amount.toFixed(2) : "",
        ]
          .map(csvCell)
          .join(",")
      );
    }
    lines.push(
      ["TOTAL LIABILITY", report.totalLiability.toFixed(2), "TOTAL ASSET", report.totalAsset.toFixed(2)]
        .map(csvCell)
        .join(",")
    );

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Balance_Sheet_${fromDate}_to_${toDate}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [report, fromDate, toDate]);

  const showReportSection = viewMode !== null;

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Balance Sheet"
        subtitle="Financial Reports"
        icon={<Landmark size={16} className="text-white" />}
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
                onClick={() => handleShow("major")}
                disabled={isLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer"
              >
                <Layers size={12} />
                {balanceSheetMajorLoading ? "Loading…" : "Show Major Groups"}
              </Button>
              <Button
                variant="outline"
                onClick={() => handleShow("group")}
                disabled={isLoading}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer border-[#004687] text-[#004687] dark:border-[#3091ff] dark:text-[#3091ff]"
              >
                <List size={12} />
                {balanceSheetGroupLoading ? "Loading…" : "Show Groups"}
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
                BALANCE SHEET
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                {periodLabel}
                {viewMode ? ` · ${VIEW_LABEL[viewMode]}` : ""}
              </p>
            </div>

            {/* Export */}
            <div className="flex justify-end mt-3 mb-2">
              <Button
                onClick={handleExport}
                disabled={!report.hasData || isLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
              >
                <Download size={12} />
                Export
              </Button>
            </div>

            {isLoading ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
                Generating balance sheet…
              </div>
            ) : activeError ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-red-500">
                {activeError}
              </div>
            ) : !report.hasData ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
                No data found for the selected period.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse table-fixed min-w-[760px]">
                    <colgroup>
                      <col className="w-[28%]" />
                      <col className="w-[22%]" />
                      <col className="w-[28%]" />
                      <col className="w-[22%]" />
                    </colgroup>
                    <thead>
                      <tr className="bg-[#004687] dark:bg-[#3091ff] text-white text-[11px] font-semibold uppercase tracking-wide">
                        <th className="text-left px-2.5 py-2">Liability</th>
                        <th className="text-right px-2.5 py-2">Amount</th>
                        <th className="text-left px-2.5 py-2">Asset</th>
                        <th className="text-right px-2.5 py-2">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.rows.map((r, i) => (
                        <tr key={i} className="border-b border-slate-200 dark:border-slate-800 h-7">
                          <td className="px-2.5 py-1.5 text-slate-600 dark:text-slate-300">{r.left?.label ?? ""}</td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">
                            {r.left ? formatAmount(r.left.amount) : ""}
                          </td>
                          <td className="px-2.5 py-1.5 text-slate-600 dark:text-slate-300">{r.right?.label ?? ""}</td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                            {r.right ? formatAmount(r.right.amount) : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="grid grid-cols-[28%_22%_28%_22%] min-w-[760px] mt-4 px-2.5 text-[#0d2a4d] dark:text-slate-100 font-bold">
                  <span className="text-sm">TOTAL LIABILITY :</span>
                  <span className="text-right text-base tabular-nums">{formatAmount(report.totalLiability)}</span>
                  <span className="text-sm pl-2.5">TOTAL ASSET :</span>
                  <span className="text-right text-base tabular-nums">{formatAmount(report.totalAsset)}</span>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm min-h-[300px] flex items-center justify-center">
            <div className="text-center">
              <Landmark size={28} className="text-slate-200 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-400 dark:text-slate-500">
                Select a date range and click Show Major Groups or Show Groups
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BalanceSheet;
