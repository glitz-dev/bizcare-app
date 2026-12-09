"use client";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Check, ChevronsUpDown, FileText, RotateCcw, Search, X } from "lucide-react";
import type { Column } from "react-data-grid";

import type { AppDispatch, RootState } from "@/store";
// Adjust this path to wherever inventoryreportSlice.ts lives in your store
import {
  fetchInventoryItems,
  fetchInventoryReport,
  clearInventoryReport,
  setInventoryItem,
  resetInventoryItem,
  INVENTORY_REPORTS,
} from "../../store/features/inventory/reports/inventoryreportSlice";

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
import { DataTable, FilterHeader } from "@/common/DataTable";

const PAGE_SIZE = 50;
const DEFAULT_REPORT = "StockSummary";

const REPORT_OPTIONS = INVENTORY_REPORTS.map((r) => ({ value: r.value, label: r.label }));

// ─── Helpers ──────────────────────────────────────────────────────────────────
const pad = (n: number) => String(n).padStart(2, "0");

/** yyyy-mm-dd (native date input value) */
const toInputDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Default range start: 9 months back (matches the legacy screen) */
const defaultFromDate = () => {
  const d = new Date();
  d.setMonth(d.getMonth() - 9);
  return d;
};

const qty = (n: number) =>
  Number(n ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 3 });

// ─── Searchable select ────────────────────────────────────────────────────────
function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  loading = false,
  onSearch,
  selectedLabelOverride,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  loading?: boolean;
  /** When set, filtering is done by the API: called with the typed text */
  onSearch?: (text: string) => void;
  /** Label to show when the selected option is no longer in `options` */
  selectedLabelOverride?: string;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label ?? selectedLabelOverride;

  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
        {label}
      </label>
      <div className="relative">
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            // input unmounts on close, so reload the full list for the next open
            if (!next) onSearch?.("");
          }}
        >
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
            <Command shouldFilter={!onSearch}>
              <CommandInput
                placeholder="Search..."
                className="h-8 text-sm"
                onValueChange={onSearch}
              />
              <CommandList>
                <CommandEmpty className="py-6 text-center text-xs text-slate-400">
                  {loading ? "Loading..." : "No results found."}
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

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Inventoryreports() {
  const dispatch = useDispatch<AppDispatch>();
  const {
    inventoryReportList,
    inventoryReportLoading,
    inventoryReportError,
    inventoryItems,
    inventoryItemsLoading,
    inventoryItemsError,
    selectedItemId,
    selectedItemName,
  } = useSelector((state: RootState) => state.inventoryReport);

  const [report, setReport] = useState(DEFAULT_REPORT);
  const [fromDate, setFromDate] = useState(toInputDate(defaultFromDate()));
  const [toDate, setToDate] = useState(toInputDate(new Date()));
  const [itemSearch, setItemSearch] = useState("");
  const [showZeroStock, setShowZeroStock] = useState(false);

  // Item dropdown: Item/GetItemBySearch?searchStr=<typed text>, debounced.
  // Runs once on mount with "" to load the full list.
  useEffect(() => {
    const t = setTimeout(() => {
      dispatch(fetchInventoryItems({ searchStr: itemSearch }));
    }, 300);
    return () => clearTimeout(t);
  }, [dispatch, itemSearch]);

  useEffect(() => {
    return () => {
      dispatch(clearInventoryReport());
      dispatch(resetInventoryItem());
    };
  }, [dispatch]);

  useEffect(() => {
    if (inventoryReportError) toast.error(inventoryReportError);
  }, [inventoryReportError]);

  useEffect(() => {
    if (inventoryItemsError) toast.error(inventoryItemsError);
  }, [inventoryItemsError]);

  const itemOptions = useMemo(
    () => inventoryItems.map((i: any) => ({ value: String(i.ItemID), label: i.ItemName })),
    [inventoryItems]
  );

  const data = useMemo(
    () => inventoryReportList.map((r: any, i: number) => ({ ...r, RowID: i + 1 })),
    [inventoryReportList]
  );

  // Legacy setItem / resetItem
  const handleItemChange = (value: string) => {
    if (!value) return void dispatch(resetInventoryItem());
    const found = inventoryItems.find((i: any) => String(i.ItemID) === value);
    if (found) dispatch(setInventoryItem(found));
  };

  // Switching report clears the previous report's rows
  const handleReportChange = (value: string) => {
    setReport(value);
    dispatch(clearInventoryReport());
  };

  const handleShow = async () => {
    if (!report) return void toast.error("Select a report.");
    if (!fromDate || !toDate) return void toast.error("Select From Date and To Date.");
    if (fromDate > toDate) return void toast.error("From Date cannot be after To Date.");

    const config = INVENTORY_REPORTS.find((r) => r.value === report);
    if (!config?.buildSpUrl) {
      return void toast.info(`"${config?.label ?? report}" is not connected to an API yet.`);
    }

    try {
      const list = await dispatch(
        fetchInventoryReport({ report, fromDate, toDate, itemId: selectedItemId, showZeroStock })
      ).unwrap();
      if (list.length === 0) toast.info("No records found for the selected filters.");
    } catch {
      // error toast is shown by the inventoryReportError effect
    }
  };

  const handleClear = () => {
    setReport(DEFAULT_REPORT);
    setFromDate(toInputDate(defaultFromDate()));
    setToDate(toInputDate(new Date()));
    setItemSearch("");
    setShowZeroStock(false);
    dispatch(resetInventoryItem());
    dispatch(clearInventoryReport());
  };

  const filterHeader = (props: any) => (
    <FilterHeader
      column={props.column}
      filterValue={props.filterValue ?? ""}
      onFilterChange={props.onFilterChange ?? (() => {})}
    />
  );

  // Columns = the report's configured columns (hides ID columns); reports without
  // a config fall back to the keys of the response object
  const columns: Column<any>[] = useMemo(() => {
    const sample = data[0] as Record<string, any> | undefined;
    const defs: { key: string; name: string }[] =
      INVENTORY_REPORTS.find((r) => r.value === report)?.columns ??
      (sample
        ? Object.keys(sample)
            .filter((k) => k !== "RowID")
            .map((k) => ({ key: k, name: k }))
        : []);

    return defs.map(({ key, name }): Column<any> => {
      const width = key === "Item" ? 260 : Math.max(110, name.length * 9 + 60);
      const base: Column<any> = { key, name, width, renderHeaderCell: filterHeader };
      if (sample && typeof sample[key] === "number") {
        return {
          ...base,
          renderCell: ({ row }: { row: any }) => (
            <div className="text-right tabular-nums">{qty(row[key])}</div>
          ),
        };
      }
      return base;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, report]);

  return (
    <div className="bg-slate-50 font-sans">
      <PageHeader
        title="General Report"
        subtitle="Bizcare ERP · Inventory Reports"
        icon={<FileText size={16} className="text-white" />}
        showCreateButton={false}
      />

      <div className="p-4 space-y-3 min-w-0">
        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
          <div
            className="grid gap-3 items-end"
            style={{ gridTemplateColumns: "2fr 1fr 1fr 2fr auto auto" }}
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
              value={selectedItemId > 0 ? String(selectedItemId) : ""}
              onChange={handleItemChange}
              options={itemOptions}
              placeholder="Select Item"
              loading={inventoryItemsLoading}
              onSearch={setItemSearch}
              selectedLabelOverride={selectedItemName || undefined}
            />

            <label className="flex h-8 items-center gap-2 text-sm text-slate-600 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={showZeroStock}
                onChange={(e) => setShowZeroStock(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#004687] cursor-pointer"
              />
              Show Zero Stock Items
            </label>

            <div className="flex items-center gap-2">
              <Button
                onClick={handleShow}
                disabled={inventoryReportLoading}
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
          loading={inventoryReportLoading}
          loadingLabel="Loading report…"
          pageSize={PAGE_SIZE}
        />
      </div>
    </div>
  );
}
