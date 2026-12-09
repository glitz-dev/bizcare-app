"use client";

import { useMemo, useState } from "react";
import { Landmark, Search, X, CalendarDays } from "lucide-react";

import { PageHeader } from "../../../../common/PageHeader";
import { DataTable, FilterHeader, ActionsCell } from "../../../../common/DataTable";
import type { Column } from "react-data-grid";

import BankReconciliationDetails from "../../../../components/Bankreconciliationdetails";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ─── Types ────────────────────────────────────────────────────────────────────
interface BankReconciliationRow {
  ReconID: number;
  ReconNo: string;
  ReconcileDate: string;
  Party: string;
  Amount: number;
  CreatedOn: string;
}

// Static placeholder data, purely for UI display
const dummyBanks = [
  { BankID: 1, BankName: "HDFC Bank" },
  { BankID: 2, BankName: "ICICI Bank" },
  { BankID: 3, BankName: "SBI" },
];

const dummyRows: BankReconciliationRow[] = [];

const LABEL_CLS =
  "text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1";
const DATE_INPUT_CLS =
  "h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]";

// ─── Bank Filter Card (Bank / From Date / To Date / Search) ─────────────────
interface BankFiltersProps {
  selectedBank: string;
  setSelectedBank: (value: string) => void;
  fromDate: string;
  setFromDate: (value: string) => void;
  toDate: string;
  setToDate: (value: string) => void;
}

function BankFilters({
  selectedBank,
  setSelectedBank,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
}: BankFiltersProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
      <div className="flex items-end gap-3 flex-wrap">
        {/* Bank */}
        <div className="flex flex-col gap-1">
          <label className={LABEL_CLS}>
            <Landmark size={10} /> Bank
          </label>
          <div className="relative">
            <Select value={selectedBank} onValueChange={setSelectedBank}>
              <SelectTrigger className="h-8 text-sm border-slate-200 rounded-lg w-64 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700">
                <SelectValue placeholder="Select Bank" />
              </SelectTrigger>
              <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
                {dummyBanks.map((bank) => (
                  <SelectItem
                    key={bank.BankID}
                    value={String(bank.BankID)}
                    className="dark:text-slate-200 dark:focus:bg-slate-800"
                  >
                    {bank.BankName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedBank && (
              <button
                type="button"
                onClick={() => setSelectedBank("")}
                className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* From Date */}
        <div className="flex flex-col gap-1">
          <label className={LABEL_CLS}>
            <CalendarDays size={10} /> From Date
          </label>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className={DATE_INPUT_CLS}
          />
        </div>

        {/* To Date */}
        <div className="flex flex-col gap-1">
          <label className={LABEL_CLS}>
            <CalendarDays size={10} /> To Date
          </label>
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className={DATE_INPUT_CLS}
          />
        </div>

        {/* Search */}
        <div className="pb-0.5">
          <Button className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer">
            <Search size={12} /> Search
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatDisplayDate = (value: string) => {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}-${mm}-${d.getFullYear()}`;
};

const formatAmount = (value: number) =>
  new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2 }).format(value ?? 0);

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function BankReconciliationPage() {
  const [view, setView] = useState<"list" | "details">("list");
  const [selectedBank, setSelectedBank] = useState("");
  const [fromDate, setFromDate] = useState("2024-04-01");
  const [toDate, setToDate] = useState("2026-07-14");

  const columns: Column<BankReconciliationRow>[] = useMemo(
    () => [
      {
        key: "ReconNo",
        name: "Recon.No.",
        width: 130,
        renderHeaderCell: (props: any) => <FilterHeader {...props} />,
        renderCell: ({ row }) => (
          <span className="font-semibold text-[#004687] dark:text-sky-400 text-xs">{row.ReconNo}</span>
        ),
      },
      {
        key: "ReconcileDate",
        name: "Reconcile Date",
        width: 140,
        renderHeaderCell: (props: any) => <FilterHeader {...props} />,
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">
            {formatDisplayDate(row.ReconcileDate)}
          </span>
        ),
      },
      {
        key: "Party",
        name: "Party",
        minWidth: 200,
        renderHeaderCell: (props: any) => <FilterHeader {...props} />,
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-700 dark:text-slate-200 truncate">{row.Party || "—"}</span>
        ),
      },
      {
        key: "Amount",
        name: "Amount",
        width: 150,
        renderHeaderCell: (props: any) => <FilterHeader {...props} />,
        renderCell: ({ row }) => (
          <div className="text-right w-full pr-2 text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
            {formatAmount(row.Amount)}
          </div>
        ),
      },
      {
        key: "CreatedOn",
        name: "Created On",
        width: 130,
        renderHeaderCell: (props: any) => <FilterHeader {...props} />,
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {formatDisplayDate(row.CreatedOn)}
          </span>
        ),
      },
      {
        key: "actions",
        name: "Actions",
        width: 100,
        resizable: false,
        renderHeaderCell: () => (
          <div className="px-2 py-1 text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
            Actions
          </div>
        ),
        renderCell: ({ row }) => <ActionsCell row={row} onView={() => {}} />,
      },
    ],
    []
  );

  if (view === "details") {
    return <BankReconciliationDetails onBack={() => setView("list")} />;
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Bank Reconciliation"
        subtitle="Accounts · Bank Reconciliation"
        icon={<Landmark size={16} className="text-white" />}
        createButtonLabel="Create Bank Reconciliation"
        showCreateButton
        onCreateClick={() => setView("details")}
      />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">
        <BankFilters
          selectedBank={selectedBank}
          setSelectedBank={setSelectedBank}
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
        />

        {/* ── Table ── */}
        <div className="space-y-3">
          {/* Results summary */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Bank Reconciliations
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {dummyRows.length} {dummyRows.length === 1 ? "record" : "records"}
            </span>
          </div>

          <DataTable
            columns={columns}
            rows={dummyRows}
            rowKey="ReconID"
            rowHeight={36}
            headerRowHeight={58}
          />
        </div>
      </div>
    </div>
  );
}
