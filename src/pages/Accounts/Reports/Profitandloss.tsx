"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { TrendingUp, CalendarDays, Search, Printer, Download } from "lucide-react";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";

import type { RootState, AppDispatch } from "@/store";
import {
  fetchUnclosedFinancialYear,
  fetchProfitAndLoss,
  clearProfitAndLoss,
  type ProfitAndLossItem,
} from "../../../store/features/Accounts/reports/profitandlossSlice"; // adjust path to match actual slice location

import { PageHeader } from "../../../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Line {
  label: string;
  amount: number;
}

interface BodyRow {
  left?: Line;
  right?: Line;
  isNet?: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// en-US grouping to match the existing screen (1,055,554,017.01)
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

// Which side of the P&L a group belongs to, from the slice field MajorGroupName only
// (ProfitAndLossItem.MajorGroupName: "EXPENSE" / "INCOME"). Rows without it are skipped.
const classify = (item: ProfitAndLossItem): "expense" | "income" | null => {
  const name = (item.MajorGroupName ?? "").trim().toUpperCase();
  if (name === "EXPENSE") return "expense";
  if (name === "INCOME") return "income";
  return null;
};

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

// ─── Component ────────────────────────────────────────────────────────────────
export function ProfitAndLoss() {
  const now = new Date();

  const dispatch = useDispatch<AppDispatch>();
  const {
    unclosedFinYear,
    unclosedFinYearError,
    profitAndLossList,
    profitAndLossLoading,
    profitAndLossError,
  } = useSelector((state: RootState) => state.profitAndLoss);

  const [fromDate, setFromDate] = useState(getFyStart(now));
  const [toDate, setToDate] = useState(toIsoDate(now));
  const [includeInventory, setIncludeInventory] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // ── Load the open financial year once; use it for the default date range ──
  const datesInitialised = useRef(false);

  useEffect(() => {
    dispatch(fetchUnclosedFinancialYear());
    return () => {
      dispatch(clearProfitAndLoss());
    };
  }, [dispatch]);

  useEffect(() => {
    if (!unclosedFinYear || datesInitialised.current) return;
    datesInitialised.current = true;

    const fyFrom = unclosedFinYear.FromDate.slice(0, 10);
    const fyTo = unclosedFinYear.ToDate.slice(0, 10);
    const today = toIsoDate(new Date());

    setFromDate(fyFrom);
    // default To Date = today, kept inside the financial year
    setToDate(today > fyTo ? fyTo : today < fyFrom ? fyFrom : today);
  }, [unclosedFinYear]);

  useEffect(() => {
    if (unclosedFinYearError) toast.error(unclosedFinYearError);
  }, [unclosedFinYearError]);

  useEffect(() => {
    if (profitAndLossError) toast.error(profitAndLossError);
  }, [profitAndLossError]);

  const handleShow = useCallback(() => {
    if (!fromDate || !toDate) {
      toast.error("Please select both From Date and To Date.");
      return;
    }
    if (fromDate > toDate) {
      toast.error("From Date cannot be after To Date.");
      return;
    }

    setHasSearched(true);
    dispatch(
      fetchProfitAndLoss({
        fromDate,
        toDate,
        showStockValue: includeInventory,
        finYearId: unclosedFinYear?.FinYearID,
      })
    );
  }, [dispatch, fromDate, toDate, includeInventory, unclosedFinYear]);

  // ── Build the two-sided statement ──
  const report = useMemo(() => {
    const expense: Line[] = [];
    const income: Line[] = [];

    for (const item of profitAndLossList) {
      const side = classify(item);
      if (!side) continue;
      const line: Line = { label: item.AcGroupName ?? "", amount: round2(item.NetBalance ?? 0) };
      (side === "expense" ? expense : income).push(line);
    }

    const expenseSum = round2(expense.reduce((s, l) => s + l.amount, 0));
    const incomeSum = round2(income.reduce((s, l) => s + l.amount, 0));
    const diff = round2(expenseSum - incomeSum);

    // expenses > income → NET LOSS balances the income side
    // income > expenses → NET PROFIT balances the expense side
    const net =
      diff > 0
        ? { side: "income" as const, line: { label: "NET LOSS", amount: diff } }
        : diff < 0
        ? { side: "expense" as const, line: { label: "NET PROFIT", amount: -diff } }
        : null;

    const totalExpense = round2(expenseSum + (net?.side === "expense" ? net.line.amount : 0));
    const totalIncome = round2(incomeSum + (net?.side === "income" ? net.line.amount : 0));

    const rows: BodyRow[] = Array.from(
      { length: Math.max(expense.length, income.length) },
      (_, i) => ({ left: expense[i], right: income[i] })
    );
    if (net) {
      rows.push({
        left: net.side === "expense" ? net.line : undefined,
        right: net.side === "income" ? net.line : undefined,
        isNet: true,
      });
    }

    return { rows, totalExpense, totalIncome, hasData: expense.length + income.length > 0 };
  }, [profitAndLossList]);

  const periodLabel = `${fromDate} to ${toDate}`;

  // ── Export (CSV) ──
  const handleExport = useCallback(() => {
    const lines: string[] = [["Expense", "Amount", "Income", "Amount"].map(csvCell).join(",")];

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
      ["TOTAL EXPENSE", report.totalExpense.toFixed(2), "TOTAL INCOME", report.totalIncome.toFixed(2)]
        .map(csvCell)
        .join(",")
    );

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Profit_and_Loss_${fromDate}_to_${toDate}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [report, fromDate, toDate]);

  // ── Print ──
  // The printable report is rendered by <PrintableReport /> (Tailwind `print:` classes,
  // portalled to <body>). While printing, the app root is hidden with `print:hidden`.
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

  const showReportSection = hasSearched || profitAndLossLoading || !!profitAndLossError;

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Profit & Loss"
        subtitle="Financial Reports"
        icon={<TrendingUp size={16} className="text-white" />}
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
                onClick={handleShow}
                disabled={profitAndLossLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer"
              >
                <Search size={12} />
                {profitAndLossLoading ? "Loading…" : "Show"}
              </Button>
              <Button
                variant="outline"
                onClick={handlePrint}
                disabled={!report.hasData || profitAndLossLoading}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer"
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
                PROFIT &amp; LOSS
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                {periodLabel}
                {unclosedFinYear ? ` · FY ${unclosedFinYear.FinYearName}` : ""}
              </p>
            </div>

            {/* Export */}
            <div className="flex justify-end mt-3 mb-2">
              <Button
                onClick={handleExport}
                disabled={!report.hasData || profitAndLossLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
              >
                <Download size={12} />
                Export
              </Button>
            </div>

            {profitAndLossLoading ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
                Generating profit &amp; loss…
              </div>
            ) : profitAndLossError ? (
              <div className="min-h-[200px] flex items-center justify-center text-sm text-red-500">
                {profitAndLossError}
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
                        <th className="text-left px-2.5 py-2">Expense</th>
                        <th className="text-right px-2.5 py-2">Amount</th>
                        <th className="text-left px-2.5 py-2">Income</th>
                        <th className="text-right px-2.5 py-2">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.rows.map((r, i) => {
                        const strong = r.isNet ? "font-bold text-slate-800 dark:text-slate-100" : "text-slate-600 dark:text-slate-300";
                        return (
                          <tr key={i} className="border-b border-slate-200 dark:border-slate-800 h-7">
                            <td className={`px-2.5 py-1.5 ${strong}`}>{r.left?.label ?? ""}</td>
                            <td className={`px-2.5 py-1.5 text-right tabular-nums border-r border-slate-200 dark:border-slate-800 ${strong}`}>
                              {r.left ? formatAmount(r.left.amount) : ""}
                            </td>
                            <td className={`px-2.5 py-1.5 ${strong}`}>{r.right?.label ?? ""}</td>
                            <td className={`px-2.5 py-1.5 text-right tabular-nums ${strong}`}>
                              {r.right ? formatAmount(r.right.amount) : ""}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="grid grid-cols-[28%_22%_28%_22%] min-w-[760px] mt-4 px-2.5 text-[#0d2a4d] dark:text-slate-100 font-bold">
                  <span className="text-sm">TOTAL EXPENSE :</span>
                  <span className="text-right text-base tabular-nums">{formatAmount(report.totalExpense)}</span>
                  <span className="text-sm pl-2.5">TOTAL INCOME :</span>
                  <span className="text-right text-base tabular-nums">{formatAmount(report.totalIncome)}</span>
                </div>
              </>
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

      {/* ── Print-only report (outside #root so it survives print:hidden on the app) ── */}
      {report.hasData &&
        createPortal(
          <div className="hidden print:block bg-white text-black p-6 text-xs">
            <h2 className="text-center text-base font-semibold text-[#004687] [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
              PROFIT &amp; LOSS
            </h2>
            <p className="text-center text-[11px] text-slate-500 mb-4">
              {periodLabel}
              {unclosedFinYear ? ` · FY ${unclosedFinYear.FinYearName}` : ""}
            </p>

            <table className="w-full border-collapse table-fixed">
              <colgroup>
                <col className="w-[28%]" />
                <col className="w-[22%]" />
                <col className="w-[28%]" />
                <col className="w-[22%]" />
              </colgroup>
              <thead>
                <tr className="bg-[#004687] text-white text-[11px] font-semibold uppercase [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
                  <th className="text-left px-2 py-1.5">Expense</th>
                  <th className="text-right px-2 py-1.5">Amount</th>
                  <th className="text-left px-2 py-1.5">Income</th>
                  <th className="text-right px-2 py-1.5">Amount</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r, i) => {
                  const weight = r.isNet ? "font-bold" : "";
                  return (
                    <tr key={i} className="border-b border-slate-300 break-inside-avoid">
                      <td className={`px-2 py-1 ${weight}`}>{r.left?.label ?? ""}</td>
                      <td className={`px-2 py-1 text-right tabular-nums border-r border-slate-300 ${weight}`}>
                        {r.left ? formatAmount(r.left.amount) : ""}
                      </td>
                      <td className={`px-2 py-1 ${weight}`}>{r.right?.label ?? ""}</td>
                      <td className={`px-2 py-1 text-right tabular-nums ${weight}`}>
                        {r.right ? formatAmount(r.right.amount) : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="grid grid-cols-[28%_22%_28%_22%] mt-4 px-2 font-bold text-sm">
              <span>TOTAL EXPENSE :</span>
              <span className="text-right tabular-nums">{formatAmount(report.totalExpense)}</span>
              <span className="pl-2">TOTAL INCOME :</span>
              <span className="text-right tabular-nums">{formatAmount(report.totalIncome)}</span>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export default ProfitAndLoss;
