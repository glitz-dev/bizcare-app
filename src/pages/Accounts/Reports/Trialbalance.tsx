import { useState, useMemo, useCallback, useEffect } from "react";
import type { Column } from "react-data-grid";
import { Scale, CalendarDays, FileBarChart, Search, Check, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";

import type { RootState, AppDispatch } from "@/store";
import {
  checkFinancialYear,
  fetchTrialBalance,
  clearTrialBalance,
  type TrialBalanceRow as TrialBalanceApiRow,
  type TrialBalanceMode,
} from "../../../store/features/Accounts/reports/trialbalanceSlice"; 

import { PageHeader } from "../../../common/PageHeader";
import { DataTable, FilterHeader } from "../../../common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

// ─── Static report options ────────────────────────────────────────────────────
interface ReportOption {
  value: TrialBalanceMode;
  label: string;
}

const REPORT_OPTIONS: ReportOption[] = [
  { value: "groupwise", label: "Trial Balance - Groupwise" },
  { value: "headwise", label: "Trial Balance - Headwise" },
];

// ─── Column definitions (per report mode) ─────────────────────────────────────
interface ColumnDef {
  key: string;
  name: string;
  numeric?: boolean;
  width?: number;
}

const AMOUNT_COLUMNS: ColumnDef[] = [
  { key: "DebitOP", name: "Debit OP", numeric: true, width: 130 },
  { key: "CreditOP", name: "Credit OP", numeric: true, width: 130 },
  { key: "DebitCur", name: "Debit Current", numeric: true, width: 130 },
  { key: "CreditCur", name: "Credit Current", numeric: true, width: 130 },
  { key: "DebitClose", name: "Debit Closing", numeric: true, width: 130 },
  { key: "CreditClose", name: "Credit Closing", numeric: true, width: 130 },
];

const COLUMN_DEFS: Record<TrialBalanceMode, ColumnDef[]> = {
  groupwise: [
    { key: "MajorGroupName", name: "Major Group" },
    { key: "GroupName", name: "Group" },
    { key: "LinkGroup", name: "Link Group" },
    ...AMOUNT_COLUMNS,
  ],
  headwise: [
    { key: "MajorGroupName", name: "Major Group" },
    { key: "GroupName", name: "Group" },
    { key: "HeadName", name: "Head" },
    ...AMOUNT_COLUMNS,
  ],
};

const GRAND_TOTAL_ID = "grand-total";

type TrialBalanceTableRow = TrialBalanceApiRow & { id: string };

const amountFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatAmount = (value: unknown) =>
  typeof value === "number" ? amountFormatter.format(value) : "";

// "YYYY-MM-DD" in local time (avoids the UTC shift of toISOString)
const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Indian financial year starts on 1 April
const getFyStart = (d: Date) => {
  const year = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${year}-04-01`;
};

// ─── Report Combobox (shadcn searchable dropdown) ────────────────────────────
function ReportCombobox({
  value,
  onChange,
}: {
  value: TrialBalanceMode;
  onChange: (value: TrialBalanceMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = REPORT_OPTIONS.find((opt) => opt.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className="h-8 text-sm border border-slate-200 dark:border-slate-700 rounded-lg w-full px-3 flex items-center justify-between bg-transparent dark:bg-slate-900 cursor-pointer"
        >
          <span className="truncate text-slate-700 dark:text-slate-200">
            {selected?.label}
          </span>
          <ChevronsUpDown size={12} className="text-slate-400" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[260px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search report..." className="h-8 text-sm" />
          <CommandList>
            <CommandEmpty>No report found.</CommandEmpty>
            <CommandGroup>
              {REPORT_OPTIONS.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className="text-sm cursor-pointer"
                >
                  <Check
                    className={cn(
                      "mr-2 h-3.5 w-3.5",
                      value === opt.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {opt.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export function TrialBalance() {
  const now = new Date();
  const today = toIsoDate(now);
  const fyStart = getFyStart(now);

  const dispatch = useDispatch<AppDispatch>();
  const {
    trialBalanceList,
    grandTotalRow,
    reportMode,
    trialBalanceLoading,
    trialBalanceError,
    finYearChecking,
  } = useSelector((state: RootState) => state.trialBalance);

  const [reportType, setReportType] = useState<TrialBalanceMode>("groupwise");
  const [fromDate, setFromDate] = useState(fyStart);
  const [toDate, setToDate] = useState(today);
  const [hasSearched, setHasSearched] = useState(false);

  const isLoading = finYearChecking || trialBalanceLoading;

  // 1) validate the date range against the financial year
  // 2) only if valid, fetch the selected report
  const handleShow = useCallback(async () => {
    if (!fromDate || !toDate) {
      toast.error("Please select both From Date and To Date.");
      return;
    }
    if (fromDate > toDate) {
      toast.error("From Date cannot be after To Date.");
      return;
    }

    setHasSearched(true);
    dispatch(clearTrialBalance());

    try {
      const isValid = await dispatch(checkFinancialYear({ fromDate, toDate })).unwrap();

      if (!isValid) {
        toast.error("The selected date range is not within a valid financial year.");
        return;
      }

      // fetch errors are surfaced through trialBalanceError (see effect below)
      await dispatch(
        fetchTrialBalance({ fromDate, toDate, isHeadwise: reportType === "headwise" })
      );
    } catch (err) {
      // checkFinancialYear rejected (auth / network / server message)
      toast.error(typeof err === "string" ? err : "Failed to validate financial year.");
    }
  }, [dispatch, fromDate, toDate, reportType]);

  useEffect(() => {
    if (trialBalanceError) toast.error(trialBalanceError);
  }, [trialBalanceError]);

  // Detail rows + grand total appended as the last row
  const tableRows: TrialBalanceTableRow[] = useMemo(() => {
    const rows: TrialBalanceTableRow[] = trialBalanceList.map((item, idx) => ({
      id: String(idx),
      ...item,
    }));
    if (grandTotalRow && rows.length) {
      rows.push({ id: GRAND_TOTAL_ID, ...grandTotalRow });
    }
    return rows;
  }, [trialBalanceList, grandTotalRow]);

  // Columns follow the mode the loaded rows belong to (not the dropdown),
  // so changing the dropdown doesn't re-shape stale data before Show is clicked.
  const columns: Column<TrialBalanceTableRow>[] = useMemo(() => {
    if (!reportMode) return [];
    return COLUMN_DEFS[reportMode].map((def) => ({
      key: def.key,
      name: def.name,
      width: def.width,
      renderHeaderCell: (props: any) => <FilterHeader {...props} />,
      renderCell: ({ row }: { row: TrialBalanceTableRow }) => {
        const raw = (row as unknown as Record<string, unknown>)[def.key];
        const isTotal = row.id === GRAND_TOTAL_ID;
        return (
          <span
            className={cn(
              "text-slate-600 dark:text-slate-300",
              def.numeric && "block text-right tabular-nums",
              isTotal && "font-bold text-slate-800 dark:text-slate-100"
            )}
          >
            {def.numeric ? formatAmount(raw) : String(raw ?? "")}
          </span>
        );
      },
    }));
  }, [reportMode]);

  const reportLabel =
    REPORT_OPTIONS.find((opt) => opt.value === (reportMode ?? reportType))?.label ?? "";

  // records count excludes the grand-total row
  const recordCount = trialBalanceList.length;

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Trial Balance"
        subtitle="Financial Reports"
        icon={<Scale size={16} className="text-white" />}
        showCreateButton={false}
      />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

        {/* ── Filters Card ── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
          <div className="flex items-end gap-3 flex-wrap">

            {/* Report */}
            <div className="flex flex-col gap-1 w-72">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <FileBarChart size={10} /> Report
              </label>
              <ReportCombobox value={reportType} onChange={setReportType} />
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

            {/* Spacer */}
            <div className="flex-1" />

            {/* Show button */}
            <div className="flex items-center gap-2 pb-0.5">
              <Button
                onClick={handleShow}
                disabled={isLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer"
              >
                <Search size={12} />
                {isLoading ? "Loading…" : "Show"}
              </Button>
            </div>

          </div>
        </div>

        {/* ── Table ── */}
        {hasSearched || isLoading || trialBalanceError ? (
          <div className="space-y-3">
            {/* ── Results summary ── */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
                {reportLabel}
              </p>

              <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
                {recordCount} {recordCount === 1 ? "record" : "records"}
              </span>
            </div>

            <DataTable
              columns={columns}
              rows={tableRows}
              rowKey="id"
              loading={isLoading}
              error={trialBalanceError}
              loadingLabel={
                finYearChecking ? "Validating financial year…" : "Generating trial balance…"
              }
            />
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm min-h-[300px] flex items-center justify-center">
            <div className="text-center">
              <Scale size={28} className="text-slate-200 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-400 dark:text-slate-500">
                Select a date range and click Show to generate the report
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
