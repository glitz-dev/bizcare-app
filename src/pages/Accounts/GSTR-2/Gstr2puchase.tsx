"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { CalendarDays, Check, ChevronsUpDown, FileSpreadsheet, RotateCcw, Search, X } from "lucide-react";
import type { Column } from "react-data-grid";

import type { AppDispatch, RootState } from "@/store";
import {
  fetchGstr2Purchase,
  clearGstr2Purchase,
  GSTR2_REPORT_SP,
  type Gstr2PurchaseItem,
} from "../.../../../../store/features/Accounts/gstr2/gstr2purchaseSlice";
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

const PURCHASE_REPORT = "GSTR2_PURCHASE";

// Report options map to stored procedures in the slice (GSTR2_REPORT_SP)
const REPORT_OPTIONS: string[] = Object.keys(GSTR2_REPORT_SP);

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

const money = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Searchable select ────────────────────────────────────────────────────────
function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
        {label}
      </label>
      <div className="relative">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              role="combobox"
              aria-expanded={open}
              className="flex h-8 w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#004687]/30 dark:border-slate-700 dark:bg-slate-900 dark:focus-visible:ring-[#3091ff]/40 cursor-pointer"
            >
              <span className={`truncate ${value ? "text-slate-900 dark:text-slate-200" : "text-slate-500 dark:text-slate-500"}`}>
                {value || placeholder}
              </span>
              <ChevronsUpDown size={14} className="shrink-0 text-slate-400 dark:text-slate-500" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-[180px] p-0 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200">
            <Command>
              <CommandInput placeholder="Search..." className="h-8 text-sm dark:text-slate-200" />
              <CommandList>
                <CommandEmpty className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                  No results found.
                </CommandEmpty>
                <CommandGroup>
                  {options.map((opt) => (
                    <CommandItem
                      key={opt}
                      value={opt}
                      onSelect={() => {
                        onChange(opt);
                        setOpen(false);
                      }}
                      className="text-sm dark:text-slate-300 dark:data-[selected=true]:bg-slate-800"
                    >
                      <Check
                        size={14}
                        className={`mr-2 ${value === opt ? "opacity-100 text-[#004687] dark:text-[#3091ff]" : "opacity-0"}`}
                      />
                      {opt}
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
            className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 cursor-pointer"
          >
            <X size={12} />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────
type Gstr2PurchaseRow = Gstr2PurchaseItem & { RowID: number };

// ─── Cell renderers ───────────────────────────────────────────────────────────
const NumCell = ({ value }: { value: number }) => (
  <div className="text-right tabular-nums">{money(value ?? 0)}</div>
);

const StatusPill = ({ status }: { status: string }) => {
  const approved = status === "Approved";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
        approved
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
      }`}
    >
      {status}
    </span>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Gstr2purchase() {
  const dispatch = useDispatch<AppDispatch>();
  const { gstr2PurchaseList, gstr2PurchaseLoading, gstr2PurchaseError } = useSelector(
    (state: RootState) => state.gstr2Purchase
  );

  const [report, setReport] = useState(PURCHASE_REPORT);
  // Report the rows currently in the grid belong to (drives columns + totals)
  const [loadedReport, setLoadedReport] = useState(PURCHASE_REPORT);
  const [fromDate, setFromDate] = useState(toInputDate(fyStart()));
  const [toDate, setToDate] = useState(toInputDate(new Date()));
  const [approvedOnly, setApprovedOnly] = useState(false);

  useEffect(() => {
    return () => {
      dispatch(clearGstr2Purchase());
    };
  }, [dispatch]);

  useEffect(() => {
    if (gstr2PurchaseError) toast.error(gstr2PurchaseError);
  }, [gstr2PurchaseError]);

  const data: Gstr2PurchaseRow[] = useMemo(
    () => gstr2PurchaseList.map((r: any, i: number) => ({ ...r, RowID: i + 1 })),
    [gstr2PurchaseList]
  );

  // Switching report clears the previous report's rows
  const handleReportChange = (value: string) => {
    setReport(value);
    dispatch(clearGstr2Purchase());
  };

  const handleShow = async () => {
    if (!report) return void toast.error("Select a report.");
    if (!fromDate || !toDate) return void toast.error("Select From Date and To Date.");
    if (fromDate > toDate) return void toast.error("From Date cannot be after To Date.");

    try {
      const list = await dispatch(
        fetchGstr2Purchase({ report, fromDate, toDate, approved: approvedOnly })
      ).unwrap();
      setLoadedReport(report);
      if (list.length === 0) toast.info("No transactions found for the selected filters.");
    } catch {
      // error toast is shown by the gstr2PurchaseError effect
    }
  };

  const handleClear = () => {
    setReport(PURCHASE_REPORT);
    setLoadedReport(PURCHASE_REPORT);
    setFromDate(toInputDate(fyStart()));
    setToDate(toInputDate(new Date()));
    setApprovedOnly(false);
    dispatch(clearGstr2Purchase());
  };

  const isPurchase = loadedReport === PURCHASE_REPORT;

  const totals = useMemo(
    () =>
      data.reduce(
        (t, r) => ({
          InvoiceValue: t.InvoiceValue + (r.InvoiceValue ?? 0),
          TaxableValue: t.TaxableValue + (r.TaxableValue ?? 0),
          IntegratedTaxPaid: t.IntegratedTaxPaid + (r.IntegratedTaxPaid ?? 0),
          CentralTaxPaid: t.CentralTaxPaid + (r.CentralTaxPaid ?? 0),
          State_UTTaxPaid: t.State_UTTaxPaid + (r.State_UTTaxPaid ?? 0),
          CessPaid: t.CessPaid + (r.CessPaid ?? 0),
        }),
        {
          InvoiceValue: 0,
          TaxableValue: 0,
          IntegratedTaxPaid: 0,
          CentralTaxPaid: 0,
          State_UTTaxPaid: 0,
          CessPaid: 0,
        }
      ),
    [data]
  );

  const filterHeader = (props: any) => (
    <FilterHeader
      column={props.column}
      filterValue={props.filterValue ?? ""}
      onFilterChange={props.onFilterChange ?? (() => {})}
    />
  );

  const num = (key: keyof Gstr2PurchaseRow, name: string, width: number): Column<any> => ({
    key,
    name,
    width,
    renderHeaderCell: filterHeader,
    renderCell: ({ row }: { row: Gstr2PurchaseRow }) => <NumCell value={row[key] as number} />,
  });

  const purchaseColumns: Column<any>[] = useMemo(
    () => [
      { key: "Company", name: "Company", width: 90, renderHeaderCell: filterHeader },
      { key: "DocumentName", name: "Document", width: 130, renderHeaderCell: filterHeader },
      { key: "GSTIN_UINofRecipient", name: "GSTIN_UIN", width: 160, renderHeaderCell: filterHeader },
      { key: "Supplier", name: "Supplier", width: 160, renderHeaderCell: filterHeader },
      { key: "InvoiceNumber", name: "Invoice No", width: 110, renderHeaderCell: filterHeader },
      { key: "InvoiceDate", name: "Invoice Date", width: 120, renderHeaderCell: filterHeader },
      { key: "SupInvoiceNo", name: "SupInvoice No", width: 130, renderHeaderCell: filterHeader },
      { key: "SupInvoiceDate", name: "SupInvoice Date", width: 140, renderHeaderCell: filterHeader },
      num("InvoiceValue", "Invoice Value", 130),
      { key: "PlaceOfSupply", name: "Place Of Supply", width: 140, renderHeaderCell: filterHeader },
      { key: "ReverseCharge", name: "Reverse Charge", width: 130, renderHeaderCell: filterHeader },
      { key: "InvoiceType", name: "Invoice Type", width: 120, renderHeaderCell: filterHeader },
      num("Rate", "Rate", 90),
      num("TaxableValue", "Taxable Value", 130),
      num("IntegratedTaxPaid", "Integrated Tax Paid", 150),
      num("CentralTaxPaid", "Central Tax Paid", 140),
      num("State_UTTaxPaid", "State_UT Tax Paid", 150),
      num("CessPaid", "Cess Paid", 110),
      {
        key: "Status",
        name: "Status",
        width: 120,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }: { row: Gstr2PurchaseRow }) => <StatusPill status={row.Status} />,
      },
      { key: "AssetPurchase", name: "Asset Purchase", width: 140, renderHeaderCell: filterHeader },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Journal / DebitNote-CreditNote: columns generated from the response keys
  // until their response shapes are defined.
  const dynamicColumns: Column<any>[] = useMemo(() => {
    if (!data.length) return [];
    const sample = data[0] as Record<string, any>;
    return Object.keys(sample)
      .filter((k) => k !== "RowID")
      .map((key) => ({
        key,
        name: key,
        width: 150,
        renderHeaderCell: filterHeader,
        ...(typeof sample[key] === "number"
          ? { renderCell: ({ row }: { row: any }) => <NumCell value={row[key]} /> }
          : {}),
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const columns = isPurchase ? purchaseColumns : dynamicColumns;

  const totalItems: { label: string; value: number }[] = [
    { label: "Invoice Value", value: totals.InvoiceValue },
    { label: "Taxable Value", value: totals.TaxableValue },
    { label: "Integrated Tax", value: totals.IntegratedTaxPaid },
    { label: "Central Tax", value: totals.CentralTaxPaid },
    { label: "State_UT Tax", value: totals.State_UTTaxPaid },
    { label: "Cess", value: totals.CessPaid },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117] font-sans">
      <PageHeader
        title="GSTR2 - Purchase"
        subtitle="Bizcare ERP · GST Reports"
        icon={<FileSpreadsheet size={16} className="text-white" />}
        showCreateButton={false}
      />

      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto min-w-0">
        {/* Filters */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
          <div className="flex items-end gap-3 flex-wrap">
            <div className="w-72 max-w-full">
            <SelectField
              label="Select Report"
              value={report}
              onChange={handleReportChange}
              options={REPORT_OPTIONS}
              placeholder="Select Report"
            />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> From Date
              </label>
              <Input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> To Date
              </label>
              <Input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            <label className="flex h-8 items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={approvedOnly}
                onChange={(e) => setApprovedOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#004687] dark:accent-[#3091ff] cursor-pointer"
              />
              Approved Transactions
            </label>

            {/* Spacer */}
            <div className="flex-1" />

            <div className="flex items-center gap-2 pb-0.5">
              <Button
                onClick={handleShow}
                disabled={gstr2PurchaseLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer"
              >
                <Search size={12} /> Show
              </Button>
              <Button
                variant="outline"
                onClick={handleClear}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer border-[#004687] text-[#004687] dark:border-[#3091ff] dark:text-[#3091ff]"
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
          loading={gstr2PurchaseLoading}
          loadingLabel="Loading GSTR2 report…"
          pageSize={PAGE_SIZE}
        />

        {/* Totals (Purchase report only) */}
        {isPurchase && data.length > 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {totalItems.map((t) => (
              <div key={t.label} className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  {t.label}
                </span>
                <span className="text-sm font-bold text-[#004687] dark:text-[#3091ff] tabular-nums">{money(t.value)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
