"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Check, ChevronsUpDown, FileText, RotateCcw, Search, X } from "lucide-react";
import type { Column } from "react-data-grid";

import type { AppDispatch, RootState } from "@/store";
// Adjust this path to wherever procurementreportSlice.ts lives in your store
import {
  fetchProcurementItems,
  fetchProcurementReport,
  clearProcurementReport,
  PROCUREMENT_REPORTS,
} from "../../store/features/inventory/reports/procurementreportSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { PageHeader } from "@/common/PageHeader";
import { DataTable, FilterHeader, StatusBadge } from "@/common/DataTable";

const PAGE_SIZE = 50;
const DEFAULT_REPORT = "PurchaseIndent";

const REPORT_OPTIONS = PROCUREMENT_REPORTS.map((r: any) => ({ value: r.value, label: r.label }));

// ─── Helpers ──────────────────────────────────────────────────────────────────
const pad = (n: number) => String(n).padStart(2, "0");

/** yyyy-mm-dd (native date input value) */
const toInputDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Indian financial year starts on 1 April */
const fyStart = () => {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return new Date(year, 3, 1);
};

const qty = (n: number) =>
  Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 3 });

// ─── Searchable select ────────────────────────────────────────────────────────
function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  loading = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label;

  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
        {label}
      </label>
      <div className="relative">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              role="combobox"
              aria-expanded={open}
              className="flex h-8 w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#004687]/30"
            >
              <span className={`truncate ${selectedLabel ? "text-slate-900" : "text-slate-500"}`}>
                {selectedLabel ?? placeholder}
              </span>
              <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-[180px] p-0">
            <Command>
              <CommandInput placeholder="Search..." className="h-8 text-sm" />
              <CommandList>
                {loading ? (
                  <div className="py-6 text-center text-xs text-slate-400">Loading...</div>
                ) : (
                  <>
                    <CommandEmpty className="py-6 text-center text-xs text-slate-400">
                      No results found.
                    </CommandEmpty>
                    <CommandGroup>
                      {options.map((opt) => (
                        <CommandItem
                          key={opt.value}
                          value={`${opt.label} ${opt.value}`}
                          onSelect={() => {
                            onChange(opt.value);
                            setOpen(false);
                          }}
                          className="text-sm"
                        >
                          <Check
                            size={14}
                            className={`mr-2 ${value === opt.value ? "opacity-100 text-[#004687]" : "opacity-0"}`}
                          />
                          {opt.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {value && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => onChange("")}
            className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X size={12} />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Cell renderers ───────────────────────────────────────────────────────────
const NumCell = ({ value }: { value: number }) => (
  <div className="text-right tabular-nums">{qty(value)}</div>
);

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Procurementreport() {
  const dispatch = useDispatch<AppDispatch>();
  const {
    procurementReportList,
    procurementReportLoading,
    procurementReportError,
    procurementItems,
    procurementItemsLoading,
    procurementItemsError,
  } = useSelector((state: RootState) => state.procurementReport);

  const [report, setReport] = useState(DEFAULT_REPORT);
  const [fromDate, setFromDate] = useState(toInputDate(fyStart()));
  const [toDate, setToDate] = useState(toInputDate(new Date()));
  const [item, setItem] = useState("");

  // Item dropdown data
  useEffect(() => {
    dispatch(fetchProcurementItems());
  }, [dispatch]);

  useEffect(() => {
    return () => {
      dispatch(clearProcurementReport());
    };
  }, [dispatch]);

  useEffect(() => {
    if (procurementReportError) toast.error(procurementReportError);
  }, [procurementReportError]);

  useEffect(() => {
    if (procurementItemsError) toast.error(procurementItemsError);
  }, [procurementItemsError]);

  const itemOptions = useMemo(
    () => procurementItems.map((i: any) => ({ value: String(i.ItemID), label: i.ItemName })),
    [procurementItems]
  );

  const data = useMemo(
    () => procurementReportList.map((r: any, i: number) => ({ ...r, RowID: i + 1 })),
    [procurementReportList]
  );

  // Switching report clears the previous report's rows
  const handleReportChange = (value: string) => {
    setReport(value);
    dispatch(clearProcurementReport());
  };

  const handleShow = async () => {
    if (!report) return void toast.error("Select a report.");
    if (!fromDate || !toDate) return void toast.error("Select From Date and To Date.");
    if (fromDate > toDate) return void toast.error("From Date cannot be after To Date.");

    const config = PROCUREMENT_REPORTS.find((r: any) => r.value === report);
    if (!config?.buildSpUrl) {
      return void toast.info(`"${config?.label ?? report}" is not connected to an API yet.`);
    }

    try {
      const list = await dispatch(
        fetchProcurementReport({ report, fromDate, toDate, itemId: item })
      ).unwrap();
      if (list.length === 0) toast.info("No records found for the selected filters.");
    } catch {
      // error toast is shown by the procurementReportError effect
    }
  };

  const handleClear = () => {
    setReport(DEFAULT_REPORT);
    setFromDate(toInputDate(fyStart()));
    setToDate(toInputDate(new Date()));
    setItem("");
    dispatch(clearProcurementReport());
  };

  const filterHeader = (props: any) => (
    <FilterHeader
      column={props.column}
      filterValue={props.filterValue ?? ""}
      onFilterChange={props.onFilterChange ?? (() => {})}
    />
  );

  // Columns = keys of the response object (known keys of the selected report until rows load)
  const columns: Column<any>[] = useMemo(() => {
    const sample = data[0] as Record<string, any> | undefined;
    const keys = sample
      ? Object.keys(sample).filter((k) => k !== "RowID")
      : PROCUREMENT_REPORTS.find((r: any) => r.value === report)?.columns ?? [];

    return keys.map((key: any): Column<any> => {
      const width = Math.max(110, key.length * 9 + 60);
      const base: Column<any> = { key, name: key, width, renderHeaderCell: filterHeader };

      if (/status$/i.test(key)) {
        return {
          ...base,
          renderCell: ({ row }: { row: any }) =>
            row[key] ? <StatusBadge label={String(row[key])} /> : null,
        };
      }
      if (sample && typeof sample[key] === "number") {
        return { ...base, renderCell: ({ row }: { row: any }) => <NumCell value={row[key]} /> };
      }
      return base;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, report]);

  return (
    <div className="bg-slate-50 font-sans">
      <PageHeader
        title="General Report"
        subtitle="Bizcare ERP · Procurement Reports"
        icon={<FileText size={16} className="text-white" />}
        showCreateButton={false}
      />

      <div className="p-4 space-y-3 min-w-0">
        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
          <div
            className="grid gap-3 items-end"
            style={{ gridTemplateColumns: "2fr 1fr 1fr 2fr auto" }}
          >
            <SelectField
              label="Select Report"
              value={report}
              onChange={handleReportChange}
              options={REPORT_OPTIONS}
              placeholder="Select Report"
            />

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                From Date
              </label>
              <Input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg px-3"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                To Date
              </label>
              <Input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg px-3"
              />
            </div>

            <SelectField
              label="Item"
              value={item}
              onChange={setItem}
              options={itemOptions}
              placeholder="Select Item"
              loading={procurementItemsLoading}
            />

            <div className="flex items-center gap-2">
              <Button
                onClick={handleShow}
                disabled={procurementReportLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer"
              >
                <Search size={12} /> Show
              </Button>
              <Button
                variant="outline"
                onClick={handleClear}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 border-amber-300 text-amber-600 hover:bg-amber-50 cursor-pointer"
              >
                <RotateCcw size={12} /> Clear
              </Button>
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={data}
          rowKey="RowID"
          loading={procurementReportLoading}
          loadingLabel="Loading report…"
          pageSize={PAGE_SIZE}
        />
      </div>
    </div>
  );
}