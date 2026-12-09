"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import { fetchCustomers, fetchBanks, fetchPaymentTypes, fetchPaymentTerms, fetchPendingSalesQuotations, fetchProductDetails, fetchProductionItemDetail, fetchSalesOrderDocuments, fetchInvoiceTaxTypes, fetchDefaultStore, fetchStoreStartWith, fetchCurrencyList, fetchCustomerCodes, fetchPartyCategories, fetchTaxPayerTypes, fetchCountries, fetchStates, clearStates, createNewParty, clearCreateNewParty, saveSalesOrder, clearSaveSalesOrder } from "../store/features/inventory/sales/salesOrder";
import type { PendingSalesQuotation, ProductDetail, SalesOrderDocument, InvoiceTaxType, SaveSalesOrderPayload, SalesOrderDetailItem, CreateNewPartyPayload } from "../store/features/inventory/sales/salesOrder";
import { DataGrid, type Column } from "react-data-grid";
import "react-data-grid/lib/styles.css";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ShoppingCart,
  Hash,
  Calendar,
  User,
  Store,
  DollarSign,
  Truck,
  FileText,
  MapPin,
  Tag,
  Plus,
  Trash2,
  ChevronDown,
  Save,
  RefreshCw,
  Settings2,
  Receipt,
  CreditCard,
  ClipboardList,
  AlertCircle,
  Check,
  ChevronsUpDown,
  Loader2,
  X,
  RefreshCcw,
  ClipboardCheck,
  CheckCircle2,
  MessageSquare,
  SlidersHorizontal,
} from "lucide-react";
import { PageHeader } from "@/common/PageHeader";

// ─── Brand tokens ────────────────────────────────────────────────────────────
const BRAND = "#004687";
const BRAND_MID = "#ccdff2";

// ─── Shared style tokens (mirrors SalesQuotationCreate) ──────────────────────
const fieldInputCls = "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark]";
const fieldInputReadOnlyCls = "w-full h-9 px-3 text-[13px] text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg cursor-not-allowed";
const textareaCls = "w-full px-3 py-2 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 dark:placeholder:text-slate-500 placeholder:text-slate-300 resize-none transition-all";
const textareaReadOnlyCls = "w-full px-3 py-2 text-[13px] text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg cursor-not-allowed resize-none placeholder:text-slate-300 dark:placeholder:text-slate-500";
const comboTriggerCls = "flex items-center gap-2 h-9 px-3 text-[13px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg transition-all outline-none text-left cursor-pointer select-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400";
const labelCls = "flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const labelIconCls = "text-[#004687] dark:text-blue-400";
const sectionCls = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm h-full";
const sectionHeaderCls = "px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center gap-2";
const sectionBodyCls = "px-5 pt-5 pb-5";

// ─── Toast ───────────────────────────────────────────────────────────────────
type ToastType = "success" | "error";
interface ToastProps { message: string; type: ToastType; onClose: () => void }
function Toast({ message, type, onClose }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);
  const Icon = type === "success" ? CheckCircle2 : AlertCircle;
  return (
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none">
      <div
        className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl shadow-lg min-w-[280px] max-w-[360px] text-[13px] font-medium animate-fade-in ${type === "success" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"}`}
      >
        <Icon size={16} className="shrink-0 mt-0.5" />
        <span className="flex-1 leading-snug break-words">{message}</span>
        <button onClick={onClose} className="shrink-0 opacity-70 hover:opacity-100 transition-opacity">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

interface GstBreakdownRow {
  id: number;
  itemId: number | null;
  itemCode: string;
  item: string;
  image: string;
  sqm: string;
  quantity: string;
  unit: string;
  salesRate: string;
  grossAmt: string;
  discPct: string;
  discount: string;
  gstPct: string;
  gstAmt: string;
  netAmount: string;
  specification: string;
  sgstPct: string;
  cgstPct: string;
  igstPct: string;
  utgstPct: string;
  cessPct: string;
  sgstAmt: string;
  cgstAmt: string;
  igstAmt: string;
  utgstAmt: string;
  cessAmt: string;
}

const emptyGstRow = (): GstBreakdownRow => ({
  id: Date.now(),
  itemId: null,
  itemCode: "",
  item: "",
  image: "",
  sqm: "",
  quantity: "",
  unit: "",
  salesRate: "",
  grossAmt: "",
  discPct: "",
  discount: "",
  gstPct: "",
  gstAmt: "",
  netAmount: "",
  specification: "",
  sgstPct: "",
  cgstPct: "",
  igstPct: "",
  utgstPct: "",
  cessPct: "",
  sgstAmt: "",
  cgstAmt: "",
  igstAmt: "",
  utgstAmt: "",
  cessAmt: "",
});


// ─── Shared sub-components ───────────────────────────────────────────────────
function FieldLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <label className={labelCls}>
      <span className={labelIconCls}><Icon size={11} /></span>
      {label}
    </label>
  );
}

function InputField({
  placeholder,
  value,
  onChange,
  type = "text",
  readOnly,
}: {
  icon?: React.ReactNode;
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  type?: string;
  readOnly?: boolean;
}) {
  return (
    <input
      type={type}
      value={value}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      className={readOnly ? fieldInputReadOnlyCls : fieldInputCls}
    />
  );
}

function SectionHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className={sectionHeaderCls}>
      <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
        <Icon size={13} className="text-white" />
      </div>
      <span className="text-[13px] font-semibold text-white uppercase tracking-wide">{title}</span>
    </div>
  );
}

// ─── FilterHeader (inline from DataTable.tsx) ─────────────────────────────────
function FilterHeader({
  column,
  filterValue,
  onFilterChange,
}: {
  column: { key: string; name: string };
  filterValue: string;
  onFilterChange: (key: string, value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1 py-1 px-2">
      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
        {column.name}
      </div>
      <Input
        placeholder="Filter..."
        value={filterValue}
        onChange={(e) => onFilterChange(column.key, e.target.value)}
        className="h-6 text-[10px] border-slate-200 bg-slate-50 placeholder:text-slate-300 focus-visible:ring-1 focus-visible:ring-[#004687]/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus-visible:ring-blue-500/40"
      />
    </div>
  );
}

// ─── Inline DataTable ─────────────────────────────────────────────────────────
function QuotationDataTable({
  columns,
  rows,
  loading = false,
  error = null,
}: {
  columns: Column<PendingSalesQuotation>[];
  rows: PendingSalesQuotation[];
  loading?: boolean;
  error?: string | null;
}) {
  const [filters, setFilters] = useState<Record<string, string>>({});

  const handleFilterChange = (key: string, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const clearFilters = () => setFilters({});

  const columnsWithFilters: Column<PendingSalesQuotation>[] = useMemo(
    () =>
      columns.map((col) => {
        if (!col.renderHeaderCell) return col;
        const original = col.renderHeaderCell;
        return {
          ...col,
          renderHeaderCell: (props: any) =>
            original({
              ...props,
              filterValue: filters[col.key as string] ?? "",
              onFilterChange: handleFilterChange,
            }),
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columns, filters]
  );

  const filteredRows = useMemo(
    () =>
      rows.filter((row) =>
        Object.entries(filters).every(([key, val]) => {
          if (!val) return true;
          return String((row as any)[key] ?? "").toLowerCase().includes(val.toLowerCase());
        })
      ),
    [rows, filters]
  );

  // every row gets an explicit background, so light zebra stripes and dark rows can't clash
  const getRowClass = useCallback(
    (_row: PendingSalesQuotation, rowIndex: number) =>
      rowIndex % 2 === 1
        ? "!bg-blue-50 dark:!bg-slate-800"
        : "dark:!bg-slate-900",
    []
  );

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 min-h-[200px] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <RefreshCcw size={22} className="text-slate-300 dark:text-slate-600 animate-spin" />
          <p className="text-sm font-medium text-slate-400 dark:text-slate-500">Loading quotations…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 min-h-[200px] flex items-center justify-center">
        <div className="text-center">
          <p className="text-sm font-semibold text-red-500 dark:text-red-400">Error: {error}</p>
          <p className="text-xs text-slate-300 dark:text-slate-600 mt-1">Please try again</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
      <DataGrid
        columns={columnsWithFilters}
        rows={filteredRows}
        rowKeyGetter={(row) => row.SalesQuotationID}
        className="rdg dark:[color-scheme:dark] dark:!bg-slate-900 dark:[&_.rdg-header-row]:!bg-slate-800 dark:[&_.rdg-cell]:!bg-transparent dark:[&_.rdg-cell]:!border-slate-800"
        style={{ height: "auto", width: "100%" }}
        rowHeight={36}
        headerRowHeight={58}
        enableVirtualization
        rowClass={getRowClass}
      />
      <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          Showing{" "}
          <span className="font-semibold text-slate-600 dark:text-slate-300">1–{filteredRows.length}</span>{" "}
          of{" "}
          <span className="font-semibold text-slate-600 dark:text-slate-300">{rows.length}</span> results
        </p>
        {Object.values(filters).some((v) => v) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="h-7 text-xs flex items-center gap-1 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800"
          >
            <X size={13} />
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── GST Item Dropdown ────────────────────────────────────────────────────────
function GstItemDropdown({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (item: ProductDetail) => void;
}) {
  const dispatch = useDispatch<AppDispatch>();
  const products = useSelector((state: RootState) => state.salesOrder?.productDetails ?? []);
  const loading = useSelector((state: RootState) => state.salesOrder?.productDetailsLoading ?? false);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  // Fetch product list when popover first opens
  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen && products.length === 0) {
      dispatch(fetchProductDetails());
    }
  };

  // Re-fetch when search string changes (debounced)
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      dispatch(fetchProductDetails({ searchStr: search }));
    }, 300);
    return () => clearTimeout(timer);
  }, [search, open, dispatch]);

  const filtered = useMemo(() => {
    if (!search) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        p.ItemName.toLowerCase().includes(q) ||
        (p.ItemCode ?? "").toLowerCase().includes(q)
    );
  }, [products, search]);

  return (
    <Popover open={open} onOpenChange={handleOpen}>
      <PopoverTrigger asChild>
        <div
          role="combobox"
          aria-expanded={open}
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && handleOpen(true)}
          className={`flex items-center gap-1.5 w-full min-w-[160px] h-7 px-2 text-[12px] rounded-md border bg-white dark:bg-slate-800 outline-none cursor-pointer select-none transition-all ${open ? "ring-1 ring-sky-400 border-sky-400" : "border-slate-200 dark:border-slate-700"} ${value ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"}`}
        >
          <span className="flex-1 truncate">{value || "Select Item"}</span>
          <ChevronsUpDown size={11} className="shrink-0 text-slate-400" />
        </div>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 w-72"
        align="start"
        style={{ zIndex: 9999 }}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search item..."
            className="text-xs h-8"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList className="max-h-52 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-400">
                <Loader2 size={13} className="animate-spin" />
                Loading items…
              </div>
            ) : filtered.length === 0 ? (
              <CommandEmpty className="text-xs py-4 text-center text-slate-400">
                No items found.
              </CommandEmpty>
            ) : (
              <CommandGroup>
                {filtered.map((p) => (
                  <CommandItem
                    key={p.ItemID}
                    value={String(p.ItemID)}
                    onSelect={() => {
                      onSelect(p);
                      setOpen(false);
                      setSearch("");
                    }}
                    className="flex items-center gap-2 cursor-pointer px-3 py-2"
                  >
                    <Check
                      size={12}
                      className={value === p.ItemName ? "opacity-100" : "opacity-0"}
                      style={{ color: BRAND }}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">{p.ItemName}</span>
                      {p.ItemCode && (
                        <span className="text-[10px] text-slate-400 truncate">{p.ItemCode}</span>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── GST Breakdown Table ──────────────────────────────────────────────────────
const GST_COLS: { key: keyof GstBreakdownRow; label: string; isPct?: boolean; isImage?: boolean; isText?: boolean; isItemDropdown?: boolean }[] = [
  { key: "itemCode", label: "Item Code", isText: true },
  { key: "item", label: "Item", isItemDropdown: true },
  { key: "image", label: "Image", isImage: true },
  { key: "sqm", label: "Sqm" },
  { key: "quantity", label: "Quantity" },
  { key: "unit", label: "Unit", isText: true },
  { key: "salesRate", label: "Sales Rate" },
  { key: "grossAmt", label: "Gross Amt" },
  { key: "discPct", label: "Disc. %", isPct: true },
  { key: "discount", label: "Discount" },
  { key: "gstPct", label: "GST %", isPct: true },
  { key: "gstAmt", label: "GST Amt" },
  { key: "netAmount", label: "Net Amount" },
  { key: "specification", label: "Specification", isText: true },
  { key: "sgstPct", label: "SGST %", isPct: true },
  { key: "cgstPct", label: "CGST %", isPct: true },
  { key: "igstPct", label: "IGST %", isPct: true },
  { key: "utgstPct", label: "UTGST %", isPct: true },
  { key: "cessPct", label: "CESS %", isPct: true },
  { key: "sgstAmt", label: "SGST Amt" },
  { key: "cgstAmt", label: "CGST Amt" },
  { key: "igstAmt", label: "IGST Amt" },
  { key: "utgstAmt", label: "UTGST Amt" },
  { key: "cessAmt", label: "CESS Amt" },
];

function GstBreakdownTable({
  gstRows,
  setGstRows,
}: {
  gstRows: GstBreakdownRow[];
  setGstRows: React.Dispatch<React.SetStateAction<GstBreakdownRow[]>>;
}) {
  const dispatch = useDispatch<AppDispatch>();
  const [loadingRowId, setLoadingRowId] = useState<number | null>(null);

  // ── Column Settings ──────────────────────────────────────────────────────────
  const [colSettingsOpen, setColSettingsOpen] = useState(false);
  const [visibleCols, setVisibleCols] = useState<Set<string>>(
    () => new Set(GST_COLS.map((c) => c.key))
  );
  const [draftVisible, setDraftVisible] = useState<Set<string>>(new Set());

  const openColSettings = () => {
    setDraftVisible(new Set(visibleCols));
    setColSettingsOpen(true);
  };
  const applyColSettings = () => {
    setVisibleCols(new Set(draftVisible));
    setColSettingsOpen(false);
  };
  const toggleDraft = (key: string) => {
    setDraftVisible((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const selectAll = () => setDraftVisible(new Set(GST_COLS.map((c) => c.key)));
  const clearAll = () => setDraftVisible(new Set());

  const updateRow = (id: number, field: keyof GstBreakdownRow, value: string) =>
    setGstRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));

  // Step 1 — optimistically fill basic fields from ProductDetail (fast)
  // Step 2 — fetch ProductionItemDetail and fill remaining fields (async)
  const selectItem = async (rowId: number, product: ProductDetail) => {
    // Optimistic update with data we already have
    setGstRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? {
            ...r,
            itemId: product.ItemID,
            itemCode: product.ItemCode ?? "",
            item: product.ItemName,
            unit: product.SalesUnit ?? "",
          }
          : r
      )
    );

    // Fetch full production item detail
    setLoadingRowId(rowId);
    try {
      const result = await dispatch(
        fetchProductionItemDetail({
          itemId: product.ItemID,
          itemCode: product.ItemCode ?? "",
        })
      ).unwrap();

      // Map every available field from ProductionItemDetail → GstBreakdownRow
      setGstRows((prev) =>
        prev.map((r) =>
          r.id === rowId
            ? {
              ...r,
              itemCode: result.ItemCode ?? r.itemCode,
              item: result.ItemName ?? r.item,
              unit: result.SalesUnit ?? r.unit,
              salesRate: result.SalesRate != null ? String(result.SalesRate) : r.salesRate,
              specification: result.Description ?? r.specification,
              // GST % (TaxValue is the combined GST rate)
              gstPct: result.TaxValue != null ? String(result.TaxValue) : r.gstPct,
              // Component-wise percentages
              sgstPct: result.SGST != null ? String(result.SGST) : r.sgstPct,
              cgstPct: result.CGST != null ? String(result.CGST) : r.cgstPct,
              igstPct: result.IGST != null ? String(result.IGST) : r.igstPct,
              utgstPct: result.UTGST != null ? String(result.UTGST) : r.utgstPct,
              cessPct: result.CESS != null ? String(result.CESS) : r.cessPct,
            }
            : r
        )
      );
    } catch {
      // Silently keep the optimistic data already set above
    } finally {
      setLoadingRowId(null);
    }
  };

  const removeRow = (id: number) =>
    setGstRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));

  return (
    <div className={sectionCls}>
      {/* Section header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
            <Receipt size={13} className="text-white" />
          </div>
          <span className="text-[13px] font-semibold text-white uppercase tracking-wide">GST Breakdown</span>
        </div>
        <button
          onClick={openColSettings}
          className="h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer"
        >
          <Settings2 size={13} />
          Column Settings
        </button>
      </div>

      {/* ── Column Settings Modal ─────────────────────────────────────────────── */}
      {colSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.35)" }}
          onClick={() => setColSettingsOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md mx-4 flex flex-col overflow-hidden"
            style={{ border: `1.5px solid ${BRAND_MID}` }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div
              className="flex items-center justify-between px-5 py-4"
              style={{ background: BRAND }}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                  <Settings2 size={14} color="white" strokeWidth={2.2} />
                </div>
                <span className="text-sm font-bold tracking-widest uppercase text-white">
                  Column Settings
                </span>
              </div>
              <button
                onClick={() => setColSettingsOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
              >
                <X size={14} color="white" />
              </button>
            </div>

            {/* Select All / Clear All */}
            <div
              className="flex items-center justify-between px-5 py-3 border-b bg-white dark:bg-slate-900"
            >
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {draftVisible.size} of {GST_COLS.length} columns visible
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={selectAll}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-colors hover:opacity-80"
                  style={{ color: BRAND, background: BRAND_MID }}
                >
                  Select All
                </button>
                <button
                  onClick={clearAll}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-colors hover:opacity-80"
                  style={{ color: "#ef4444", background: "#fee2e2" }}
                >
                  Clear All
                </button>
              </div>
            </div>

            {/* Column checkboxes */}
            <div className="overflow-y-auto max-h-72 px-5 py-3 grid grid-cols-2 gap-x-4 gap-y-1.5 dark:text-white">
              {GST_COLS.map((col) => {
                const checked = draftVisible.has(col.key);
                return (
                  <label
                    key={col.key}
                    className="flex items-center gap-2.5 cursor-pointer group py-1 px-2 rounded-lg transition-colors hover:bg-blue-50"
                  >
                    <span
                      className="w-4 h-4 rounded flex items-center justify-center border-2 shrink-0 transition-colors"
                      style={{
                        borderColor: checked ? BRAND : "#d1d5db",
                        background: checked ? BRAND : "white",
                      }}
                      onClick={() => toggleDraft(col.key)}
                    >
                      {checked && <Check size={10} color="white" strokeWidth={3} />}
                    </span>
                    <span
                      className={`text-xs font-medium truncate ${checked
                          ? "text-slate-800 dark:text-white"
                          : "text-slate-400 dark:text-slate-500"
                        }`}
                      onClick={() => toggleDraft(col.key)}
                    >
                      {col.label}
                    </span>
                  </label>
                );
              })}
            </div>

            {/* Modal footer */}
            <div
              className="flex justify-end gap-2.5 px-5 py-4 border-t"
              style={{ borderColor: BRAND_MID }}
            >
              <button
                onClick={() => setColSettingsOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border-2 transition-all hover:opacity-80"
                style={{ borderColor: BRAND, color: BRAND, background: "white" }}
              >
                Cancel
              </button>
              <button
                onClick={applyColSettings}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white transition-all hover:opacity-90 shadow-md"
                style={{ background: BRAND }}
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scrollable table */}
      <div className="px-5 py-4">
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-[12px] text-left border-collapse" style={{ minWidth: 2000 }}>
            <thead>
              <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                <th
                  className="py-2.5 px-3 text-left font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide whitespace-nowrap"
                  style={{ width: 36 }}
                >
                  #
                </th>
                {GST_COLS.filter((col) => visibleCols.has(col.key)).map((col) => (
                  <th
                    key={col.key}
                    className="py-2.5 px-3 text-left font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide whitespace-nowrap"
                  >
                    {col.label}
                  </th>
                ))}
                <th
                  className="py-2.5 px-3 text-center font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide"
                  style={{ width: 44 }}
                >
                  ···
                </th>
              </tr>
            </thead>
            <tbody>
              {gstRows.map((row, idx) => (
                <tr
                  key={row.id}
                  className={`border-t border-slate-100 dark:border-slate-800 transition-colors group ${idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/40 dark:bg-slate-800/50"} hover:bg-sky-50/30 dark:hover:bg-blue-900/30`}
                >
                  <td className="px-3 py-1 text-center">
                    {loadingRowId === row.id ? (
                      <Loader2 size={13} className="animate-spin mx-auto text-[#004687] dark:text-blue-400" />
                    ) : (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-900/30 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                        {idx + 1}
                      </span>
                    )}
                  </td>
                  {GST_COLS.filter((col) => visibleCols.has(col.key)).map((col) => (
                    <td key={col.key} className="px-1 py-1">
                      {col.isItemDropdown ? (
                        <GstItemDropdown
                          value={(row as any)[col.key]}
                          onSelect={(product) => selectItem(row.id, product)}
                        />
                      ) : col.isImage ? (
                        <input
                          type="text"
                          value={(row as any)[col.key]}
                          onChange={(e) => updateRow(row.id, col.key, e.target.value)}
                          placeholder="Image URL"
                          className="w-full min-w-[80px] h-7 px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                        />
                      ) : col.isText ? (
                        <input
                          type="text"
                          value={(row as any)[col.key]}
                          onChange={(e) => updateRow(row.id, col.key, e.target.value)}
                          placeholder={col.label}
                          className="w-full min-w-[80px] h-7 px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                        />
                      ) : (
                        <input
                          type="number"
                          min={0}
                          step={col.isPct ? "0.01" : "0.01"}
                          value={(row as any)[col.key]}
                          onChange={(e) => updateRow(row.id, col.key, e.target.value)}
                          placeholder={col.label}
                          className="w-full min-w-[80px] h-7 px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                        />
                      )}
                    </td>
                  ))}
                  <td className="py-1.5 px-2 text-center">
                    <button
                      onClick={() => removeRow(row.id)}
                      className="w-6 h-6 rounded-md flex items-center justify-center text-slate-300 dark:text-slate-500 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 opacity-0 group-hover:opacity-100 transition-all mx-auto cursor-pointer"
                      title="Remove row"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Sales Quotation Section ──────────────────────────────────────────────────
function SalesQuotationSection() {
  const dispatch = useDispatch<AppDispatch>();

  const quotations = useSelector((state: RootState) => state.salesOrder?.pendingSalesQuotations ?? []);
  const loading = useSelector((state: RootState) => state.salesOrder?.pendingSalesQuotationsLoading ?? false);
  const error = useSelector((state: RootState) => state.salesOrder?.pendingSalesQuotationsError ?? null);

  const [checkedIds, setCheckedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    dispatch(fetchPendingSalesQuotations());
  }, [dispatch]);

  const toggleCheck = useCallback((row: PendingSalesQuotation) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      next.has(row.SalesQuotationID) ? next.delete(row.SalesQuotationID) : next.add(row.SalesQuotationID);
      return next;
    });
  }, []);

  const columns: Column<PendingSalesQuotation>[] = useMemo(
    () => [
      {
        key: "QuotationNo",
        name: "Sales Quotation No.",
        minWidth: 180,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={{ key: "QuotationNo", name: "Sales Quotation No." }}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: PendingSalesQuotation }) => (
          <span className="font-semibold text-[#004687] dark:text-blue-400 text-xs">{row.QuotationNo}</span>
        ),
      },
      {
        key: "QuotationDate",
        name: "Sales Quotation Date",
        minWidth: 180,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={{ key: "QuotationDate", name: "Sales Quotation Date" }}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: PendingSalesQuotation }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.QuotationDate}</span>
        ),
      },
      {
        key: "CustomerName",
        name: "Customer",
        minWidth: 220,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={{ key: "CustomerName", name: "Customer" }}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: PendingSalesQuotation }) => (
          <span className="text-xs text-slate-700 dark:text-slate-200 font-medium">{row.CustomerName ?? "—"}</span>
        ),
      },
      {
        key: "NetAmount",
        name: "Net Amount",
        minWidth: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={{ key: "NetAmount", name: "Net Amount" }}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: PendingSalesQuotation }) => (
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
            {row.NetAmount.toLocaleString("en-IN")}
          </span>
        ),
      },
      {
        key: "add",
        name: "Add",
        width: 70,
        renderHeaderCell: () => (
          <div className="flex flex-col gap-1 py-1 px-2">
            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Add
            </div>
            <div className="h-6" />
          </div>
        ),
        renderCell: ({ row }: { row: PendingSalesQuotation }) => (
          <div className="flex items-center justify-center h-full">
            <input
              type="checkbox"
              checked={checkedIds.has(row.SalesQuotationID)}
              onChange={() => toggleCheck(row)}
              className="w-4 h-4 rounded accent-[#004687] dark:accent-blue-500 dark:[color-scheme:dark] cursor-pointer"
            />
          </div>
        ),
      },
    ],
    [checkedIds, toggleCheck]
  );

  return (
    <div className="space-y-4">
      {checkedIds.size > 0 && (
        <div className="flex items-center gap-2 px-1">
          <ClipboardCheck size={14} className="text-[#004687] dark:text-blue-400" />
          <span className="text-xs font-semibold text-[#004687] dark:text-blue-400">
            {checkedIds.size} quotation{checkedIds.size > 1 ? "s" : ""} selected
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[#e8f0f9] dark:bg-blue-900/30 text-[#004687] dark:text-blue-300 border border-[#004687]/20 dark:border-blue-700/40">
            {checkedIds.size}
          </span>
        </div>
      )}

      <QuotationDataTable
        columns={columns}
        rows={quotations}
        loading={loading}
        error={error}
      />
    </div>
  );
}

// ─── Party Master searchable select ───────────────────────────────────────────
interface PmOption { id: number; label: string; hint?: string }

function PmCombobox({
  options, value, onSelect, loading = false, disabled = false,
  placeholder, searchPlaceholder, emptyText,
}: {
  options: PmOption[];
  value: number | null;
  onSelect: (id: number) => void;
  loading?: boolean;
  disabled?: boolean;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.id === value);

  return (
    <Popover open={open} onOpenChange={(o) => !disabled && setOpen(o)}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded border outline-none font-medium text-left transition-all cursor-pointer
            bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700
            focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400
            disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-slate-50 dark:disabled:bg-slate-800/50
            ${open ? "ring-2 ring-sky-500/30 border-sky-400" : ""}
            ${selected ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"}`}
        >
          <span className={`flex-1 truncate ${loading ? "text-slate-400 dark:text-slate-500" : ""}`}>
            {loading && options.length === 0 ? "Loading..." : selected ? selected.label : placeholder}
          </span>
          {loading
            ? <Loader2 size={13} className="animate-spin shrink-0 text-slate-400 dark:text-slate-500" />
            : <ChevronsUpDown size={13} className="shrink-0 text-slate-400 dark:text-slate-500" />}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 w-[--radix-popover-trigger-width] dark:bg-slate-900 dark:border-slate-700"
        align="start"
        style={{ zIndex: 60 }}
      >
        <Command className="dark:bg-slate-900">
          <CommandInput placeholder={searchPlaceholder} className="text-sm dark:text-slate-200 dark:placeholder:text-slate-500" />
          <CommandList>
            {loading && options.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-400 dark:text-slate-500">Loading...</div>
            ) : (
              <>
                <CommandEmpty className="text-slate-400 dark:text-slate-500">{emptyText}</CommandEmpty>
                <CommandGroup>
                  {options.map((o) => (
                    <CommandItem
                      key={o.id}
                      value={`${o.label} ${o.hint ?? ""}`}
                      onSelect={() => { onSelect(o.id); setOpen(false); }}
                      className="flex items-center gap-2 cursor-pointer dark:data-[selected=true]:bg-slate-800"
                    >
                      <Check
                        size={14}
                        className={`text-[#004687] dark:text-blue-400 ${value === o.id ? "opacity-100" : "opacity-0"}`}
                      />
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200 flex-1">{o.label}</span>
                      {o.hint && <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">{o.hint}</span>}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── Party Master Modal ───────────────────────────────────────────────────────
function PartyMasterModal({ onClose, onSaved }: { onClose: () => void; onSaved?: (message: string) => void }) {
  const [pmName, setPmName] = useState("");
  const [pmCode, setPmCode] = useState("");
  const [pmPhone, setPmPhone] = useState("");
  const [pmAddress, setPmAddress] = useState("");
  const [pmRemarks, setPmRemarks] = useState("");
  const [pmCreditDays, setPmCreditDays] = useState("");
  const [pmCreditAmount, setPmCreditAmount] = useState("");
  const [pmCreditLimitDaysAlert, setPmCreditLimitDaysAlert] = useState(false);
  const [pmCreditLimitAmountAlert, setPmCreditLimitAmountAlert] = useState(false);
  const [pmRemarksAlert, setPmRemarksAlert] = useState(false);
  const [pmPrintChallan, setPmPrintChallan] = useState(false);
  const [pmActive, setPmActive] = useState(true);
  const [pmCommon, setPmCommon] = useState(true);

  // ── Lookup data (Redux) ─────────────────────────────────────────────────────
  const dispatch = useDispatch<AppDispatch>();
  const partyCategories = useSelector((state: RootState) => state.salesOrder?.partyCategories ?? []);
  const partyCategoriesLoading = useSelector((state: RootState) => state.salesOrder?.partyCategoriesLoading ?? false);
  const taxPayerTypes = useSelector((state: RootState) => state.salesOrder?.taxPayerTypes ?? []);
  const taxPayerTypesLoading = useSelector((state: RootState) => state.salesOrder?.taxPayerTypesLoading ?? false);
  const currencyList = useSelector((state: RootState) => state.salesOrder?.currencyList ?? []);
  const currencyListLoading = useSelector((state: RootState) => state.salesOrder?.currencyListLoading ?? false);
  const countries = useSelector((state: RootState) => state.salesOrder?.countries ?? []);
  const countriesLoading = useSelector((state: RootState) => state.salesOrder?.countriesLoading ?? false);
  const states = useSelector((state: RootState) => state.salesOrder?.states ?? []);
  const statesLoading = useSelector((state: RootState) => state.salesOrder?.statesLoading ?? false);

  const [pmPartyCategoryId, setPmPartyCategoryId] = useState<number | null>(null);
  const [pmTaxPayerTypeId, setPmTaxPayerTypeId] = useState<number | null>(null);
  const [pmCurrencyId, setPmCurrencyId] = useState<number | null>(null);
  const [pmCountryId, setPmCountryId] = useState<number | null>(null);
  const [pmStateId, setPmStateId] = useState<number | null>(null);
  const [pmError, setPmError] = useState<string | null>(null);
  const createNewPartyLoading = useSelector((state: RootState) => state.salesOrder?.createNewPartyLoading ?? false);

  useEffect(() => {
    dispatch(fetchPartyCategories());
    dispatch(fetchTaxPayerTypes());
    dispatch(fetchCurrencyList());
    dispatch(fetchCountries());
    return () => {
      dispatch(clearStates());
    };
  }, [dispatch]);

  // Default Party Category to CUSTOMER once the list arrives
  useEffect(() => {
    if (pmPartyCategoryId === null && partyCategories.length > 0) {
      const def = partyCategories.find((c) => c.PartyCategory?.trim().toUpperCase() === "CUSTOMER");
      if (def) setPmPartyCategoryId(def.ID);
    }
  }, [partyCategories, pmPartyCategoryId]);

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    const name = pmName.trim();
    const category = partyCategories.find((c) => c.ID === pmPartyCategoryId);
    const taxType = taxPayerTypes.find((t) => t.TaxPayerTypeId === pmTaxPayerTypeId);
    const currencyItem = currencyList.find((c) => c.CurrencyID === pmCurrencyId);
    const country = countries.find((c) => c.CountryID === pmCountryId);
    const stateItem = states.find((st) => st.StateID === pmStateId);

    if (!name) return setPmError("Name is required.");
    if (!category) return setPmError("Please select a Party Category.");
    if (!taxType) return setPmError("Please select a Taxpayer Type.");
    if (!currencyItem) return setPmError("Please select a Currency.");
    if (!country) return setPmError("Please select a Country.");
    if (states.length > 0 && !stateItem) return setPmError("Please select a State.");

    setPmError(null);

    const body: CreateNewPartyPayload = {
      PartyID: 0,
      PartyCode: pmCode.trim(),
      PartyName: name,
      PartyAcHeadName: name,
      PartyPhone1: pmPhone.trim(),
      PartyCategoryID: category.ID,
      PartyCategory: category.PartyCategory,
      TaxPayerTypeID: taxType.TaxPayerTypeId,
      TaxPayerType: taxType.TaxPayerType,
      TaxApplicable: taxType.TaxApplicable,
      CurrencyID: currencyItem.CurrencyID,
      Currency: currencyItem.Currency,
      CountryName: country.CountryName,
      StateName: stateItem?.StateName ?? "",
      PartyCreditLimitAmt: pmCreditAmount.trim() || "0",
      PartyCreditLimitDays: pmCreditDays.trim() || "0",
      DrorCr: "Dr",
      Active: pmActive,
      Common: pmCommon,
      StoreID: null,
      StoreName: "",
      PartyMasterT: null,
      PartyBankT: [],
      LoyalityCardCutomerT: { IsValid: true },
      LstCustomerItems: [],
      LstCustomerSizes: [],
      LstCustomerSampleAddress: [],
      LstCustomerSampleAddressDetails: { Name: name },
      LstCustomerShippingAddress: [],
      LstCustomerShippingAddressDetails: { ShippingName: name },
    };

    try {
      await dispatch(createNewParty({ body })).unwrap();
      dispatch(clearCreateNewParty());
      onSaved?.(`Party "${name}" saved successfully.`);
    } catch (err: any) {
      dispatch(clearCreateNewParty());
      setPmError(typeof err === "string" ? err : "Failed to save party.");
    }
  };

  // States depend on the selected country
  const handleCountrySelect = (countryId: number) => {
    setPmCountryId(countryId);
    setPmStateId(null);
    dispatch(clearStates());
    dispatch(fetchStates({ countryId }));
  };

  // Close on backdrop click
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  // ── Theme-aware classes (same tokens as the rest of the page) ───────────────
  const fieldBase =
    "w-full px-3 py-2 text-sm rounded border outline-none font-medium " +
    "text-slate-700 dark:text-slate-200 " +
    "bg-white dark:bg-slate-800 " +
    "border-slate-200 dark:border-slate-700 " +
    "placeholder:text-slate-300 dark:placeholder:text-slate-500 " +
    "focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 " +
    "transition-all dark:[color-scheme:dark]";

  const labelCls = "block text-xs font-semibold mb-1 text-[#004687] dark:text-blue-400";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 dark:bg-black/65"
      onClick={handleBackdropClick}
    >
      <div
        className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-transparent dark:border-slate-700"
        style={{ fontFamily: "'DM Sans', sans-serif" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#004687] dark:bg-[#0278ff]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
              <User size={14} color="white" strokeWidth={2.2} />
            </div>
            <h2 className="text-sm font-bold tracking-widest uppercase text-white">Party Master</h2>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer"
          >
            <X size={15} color="white" strokeWidth={2.5} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4 max-h-[80vh] overflow-y-auto bg-white dark:bg-slate-900">
          {/* Row 1: Name / Code / Party Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className={labelCls}>Name</label>
              <input className={fieldBase} placeholder="Name" value={pmName}
                onChange={(e) => setPmName(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Code</label>
              <input className={fieldBase} placeholder="Code" value={pmCode}
                onChange={(e) => setPmCode(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Party Category</label>
              <PmCombobox
                options={partyCategories.map((c) => ({ id: c.ID, label: c.PartyCategory }))}
                value={pmPartyCategoryId}
                onSelect={setPmPartyCategoryId}
                loading={partyCategoriesLoading}
                placeholder="Select Party Category"
                searchPlaceholder="Search party category..."
                emptyText="No party category found."
              />
            </div>
          </div>

          {/* Row 2: Phone / Taxpayer Type / Currency / Credit Days / Credit Amount */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label className={labelCls}>Phone</label>
              <input className={fieldBase} placeholder="Phone" value={pmPhone}
                onChange={(e) => setPmPhone(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Taxpayer Type</label>
              <PmCombobox
                options={taxPayerTypes.map((t) => ({ id: t.TaxPayerTypeId, label: t.TaxPayerType }))}
                value={pmTaxPayerTypeId}
                onSelect={setPmTaxPayerTypeId}
                loading={taxPayerTypesLoading}
                placeholder="Select Taxpayer Type"
                searchPlaceholder="Search taxpayer type..."
                emptyText="No taxpayer type found."
              />
            </div>
            <div>
              <label className={labelCls}>Currency</label>
              <PmCombobox
                options={currencyList
                  .filter((c) => c.Currency?.trim())
                  .map((c) => ({ id: c.CurrencyID, label: c.Currency, hint: c.CurrencyCode?.trim() || undefined }))}
                value={pmCurrencyId}
                onSelect={setPmCurrencyId}
                loading={currencyListLoading}
                placeholder="Select Currency"
                searchPlaceholder="Search currency..."
                emptyText="No currency found."
              />
            </div>
            <div>
              <label className={labelCls}>Credit Days</label>
              <input className={fieldBase} placeholder="Days" value={pmCreditDays}
                onChange={(e) => setPmCreditDays(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Credit Amount</label>
              <input className={fieldBase} placeholder="Credit Amount" value={pmCreditAmount}
                onChange={(e) => setPmCreditAmount(e.target.value)} />
            </div>
          </div>

          {/* Row 3: Country / State / Grade / Loading Port */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className={labelCls}>Country</label>
              <PmCombobox
                options={countries.map((c) => ({ id: c.CountryID, label: c.CountryName }))}
                value={pmCountryId}
                onSelect={handleCountrySelect}
                loading={countriesLoading}
                placeholder="Select Country"
                searchPlaceholder="Search country..."
                emptyText="No country found."
              />
            </div>
            <div>
              <label className={labelCls}>State</label>
              <PmCombobox
                options={states.map((st) => ({ id: st.StateID, label: st.StateName }))}
                value={pmStateId}
                onSelect={setPmStateId}
                loading={statesLoading}
                disabled={pmCountryId === null}
                placeholder={pmCountryId === null ? "Select Country first" : "Select State"}
                searchPlaceholder="Search state..."
                emptyText="No state found."
              />
            </div>
            {[
              { label: "Grade", placeholder: "Select Grade" },
              { label: "Loading Port", placeholder: "Select Port" },
            ].map(({ label, placeholder }) => (
              <div key={label}>
                <label className={labelCls}>{label}</label>
                <div className="relative">
                  <select className={`${fieldBase} appearance-none pr-8`} defaultValue="">
                    <option value="" disabled>{placeholder}</option>
                  </select>
                  <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-slate-500" />
                </div>
              </div>
            ))}
          </div>

          {/* Row 4: Address / Remarks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Address</label>
              <textarea rows={3} className={`${fieldBase} resize-none`} placeholder="Address"
                value={pmAddress} onChange={(e) => setPmAddress(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Remarks</label>
              <textarea rows={3} className={`${fieldBase} resize-none`} placeholder="Remarks"
                value={pmRemarks} onChange={(e) => setPmRemarks(e.target.value)} />
            </div>
          </div>

          {/* Row 5: Checkboxes */}
          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
            {[
              { label: "CreditLimit Days Alert", value: pmCreditLimitDaysAlert, set: setPmCreditLimitDaysAlert },
              { label: "CreditLimit Amount Alert", value: pmCreditLimitAmountAlert, set: setPmCreditLimitAmountAlert },
              { label: "Remarks Alert", value: pmRemarksAlert, set: setPmRemarksAlert },
              { label: "Print Challan", value: pmPrintChallan, set: setPmPrintChallan },
              { label: "Active", value: pmActive, set: setPmActive },
              { label: "Common", value: pmCommon, set: setPmCommon },
            ].map(({ label, value, set }) => (
              <label key={label} className="flex items-center gap-1.5 cursor-pointer select-none">
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border-2 transition-all shrink-0 ${value
                      ? "bg-[#004687] border-[#004687] dark:bg-[#3091ff] dark:border-[#3091ff]"
                      : "bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-600"
                    }`}
                  onClick={() => set(!value)}
                >
                  {value && <Check size={10} color="white" strokeWidth={3} />}
                </span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</span>
              </label>
            ))}
          </div>

          {pmError && (
            <div className="flex items-center gap-2 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg px-3 py-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{pmError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-[#ccdff2] dark:border-slate-700 bg-white dark:bg-slate-900">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-semibold border-2 transition-all cursor-pointer bg-white dark:bg-transparent border-amber-500 dark:border-amber-500/60 text-amber-500 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20"
          >
            CLEAR
          </button>
          <button
            onClick={handleSubmit}
            disabled={createNewPartyLoading}
            className="px-6 py-2 rounded-xl text-xs font-bold text-white shadow-md transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer bg-[#004687] hover:bg-[#003a73] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
          >
            {createNewPartyLoading ? <><Loader2 size={13} className="animate-spin" /> SAVING...</> : "SUBMIT"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────
interface CreateSalesOrderProps {
  onBack?: () => void;
  onSaveSuccess?: (message: string) => void;
}

export default function CreateSalesOrder({ onBack, onSaveSuccess }: CreateSalesOrderProps) {
  const dispatch = useDispatch<AppDispatch>();
  const customers = useSelector((state: RootState) => state.salesOrder?.customers ?? []);
  const customersLoading = useSelector((state: RootState) => state.salesOrder?.customersLoading ?? false);
  const banks = useSelector((state: RootState) => state.salesOrder?.banks ?? []);
  const banksLoading = useSelector((state: RootState) => state.salesOrder?.banksLoading ?? false);
  const paymentTypes = useSelector((state: RootState) => state.salesOrder?.paymentTypes ?? []);
  const paymentTypesLoading = useSelector((state: RootState) => state.salesOrder?.paymentTypesLoading ?? false);
  const paymentTerms = useSelector((state: RootState) => state.salesOrder?.paymentTerms ?? []);
  const paymentTermsLoading = useSelector((state: RootState) => state.salesOrder?.paymentTermsLoading ?? false);
  const defaultStore = useSelector((state: RootState) => state.salesOrder?.defaultStore ?? null);
  const storeStartWith = useSelector((state: RootState) => state.salesOrder?.storeStartWith ?? []);
  const storeStartWithLoading = useSelector((state: RootState) => state.salesOrder?.storeStartWithLoading ?? false);
  const currencyList = useSelector((state: RootState) => state.salesOrder?.currencyList ?? []);
  const currencyListLoading = useSelector((state: RootState) => state.salesOrder?.currencyListLoading ?? false);
  const customerCodes = useSelector((state: RootState) => state.salesOrder?.customerCodes ?? []);
  const customerCodesLoading = useSelector((state: RootState) => state.salesOrder?.customerCodesLoading ?? false);
  const saveSalesOrderLoading = useSelector((state: RootState) => state.salesOrder?.saveSalesOrderLoading ?? false);

  const [gstRows, setGstRows] = useState<GstBreakdownRow[]>([emptyGstRow()]);
  const [remarks, setRemarks] = useState("");
  const [document, setDocument] = useState("");
  const [orderNo, setOrderNo] = useState("");
  const [currency, setCurrency] = useState("");
  const [supplyType, setSupplyType] = useState("");

  // ── Tracked form state for payload ──────────────────────────────────────────
  const [orderDate, setOrderDate] = useState<string>("2026-05-16");
  const [custRefDate, setCustRefDate] = useState<string>("");
  const [documentId, setDocumentId] = useState<number>(0);
  const [documentName, setDocumentName] = useState<string>("");
  const [prefix, setPrefix] = useState<string>("");
  const [startingNo, setStartingNo] = useState<number>(0);
  const [invoiceTaxType, setInvoiceTaxType] = useState<string>("");
  const [invoiceTaxTypeId, setInvoiceTaxTypeId] = useState<number>(0);
  const [taxMasterId, setTaxMasterId] = useState<number>(0);
  const [isGst, setIsGst] = useState<boolean>(true);
  const [exRate, setExRate] = useState<number>(1);

  // ── Toast state ─────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const [customerOpen, setCustomerOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [partyMasterOpen, setPartyMasterOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [paymentTypeOpen, setPaymentTypeOpen] = useState(false);
  const [selectedPaymentTypeId, setSelectedPaymentTypeId] = useState<number | null>(null);
  const [paymentTermOpen, setPaymentTermOpen] = useState(false);
  const [selectedPaymentTermId, setSelectedPaymentTermId] = useState<number | null>(null);
  const [storeOpen, setStoreOpen] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState<number | null>(null);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [selectedCurrencyId, setSelectedCurrencyId] = useState<number | null>(null);
  const [customerCodeOpen, setCustomerCodeOpen] = useState(false);
  const [selectedCustomerCodeId, setSelectedCustomerCodeId] = useState<number | null>(null);

  useEffect(() => {
    dispatch(fetchCustomers());
    dispatch(fetchBanks());
    dispatch(fetchPaymentTypes());
    dispatch(fetchPaymentTerms());
    dispatch(fetchDefaultStore());
    dispatch(fetchSalesOrderDocuments()).then((action: any) => {
      const docs: SalesOrderDocument[] = action?.payload;
      if (Array.isArray(docs) && docs.length > 0) {
        const first = docs[0];
        setDocument(first.DocumentName ?? "");
        setDocumentId(first.DocumentID ?? 0);
        setDocumentName(first.DocumentName ?? "");
        setPrefix(first.Prefix ?? "");
        setStartingNo(first.StartingNo ?? 0);
        setTaxMasterId(first.TaxMasterID ?? 0);
        setIsGst(first.IsGST ?? true);
        setExRate(first.ExchRate ?? 1);
        setOrderNo(first.Prefix != null && first.StartingNo != null ? `${first.Prefix}-${first.StartingNo}` : "");
        setCurrency(first.Currency ?? "");
        setSelectedCurrencyId(first.CurrencyID ?? null);
        dispatch(fetchInvoiceTaxTypes({ documentID: first?.DocumentID })).then((taxAction: any) => {
          const types: InvoiceTaxType[] = taxAction?.payload;
          if (Array.isArray(types) && types.length > 0) {
            setSupplyType(types[0].InvoiceTaxType ?? "");
            setInvoiceTaxType(types[0].InvoiceTaxType ?? "");
            setInvoiceTaxTypeId(types[0].InvoiceTaxTypeID ?? 0);
          }
        });
      }
    });
  }, [dispatch]);

  useEffect(() => {
    if (defaultStore && selectedStoreId === null) {
      setSelectedStoreId(defaultStore.StoreID);
    }
  }, [defaultStore]);

  const selectedCustomer = customers.find((c) => c.CustomerID === selectedCustomerId);
  const selectedBank = banks.find((b) => b.BankID === selectedBankId);
  const selectedPaymentType = paymentTypes.find((pt) => pt.PaymentTypeID === selectedPaymentTypeId);
  const selectedPaymentTerm = paymentTerms.find((t) => t.TermsID === selectedPaymentTermId);
  const selectedStore = storeStartWith.find((s) => s.StoreID === selectedStoreId);
  const selectedCurrency = currencyList.find((c) => c.CurrencyID === selectedCurrencyId);
  const selectedCustomerCode = customerCodes.find((c) => c.CustomerID === selectedCustomerCodeId);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const formatDateStr = (isoDate: string): string => {
    // Convert "YYYY-MM-DD" → "DD-MM-YYYY" as the API expects
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
    return isoDate;
  };

  const toIso = (dateStr: string): string => {
    // Convert "YYYY-MM-DD" → full ISO string as the API stores dates
    if (!dateStr) return new Date().toISOString();
    return new Date(dateStr).toISOString();
  };

  // ── Submit handler ───────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    const now = new Date().toISOString();
    const saleDateIso = toIso(orderDate);
    const saleDateStr = formatDateStr(orderDate);

    const deliveryWeekIso = saleDateIso;
    const deliveryWeekStr = saleDateStr;

    const custRefDateIso = custRefDate ? toIso(custRefDate) : saleDateIso;
    const custRefDateStr = custRefDate ? formatDateStr(custRefDate) : saleDateStr;

    // Map gstRows → LstSalesOrderDetails
    const lstSalesOrderDetails: SalesOrderDetailItem[] = gstRows
      .filter((r) => r.itemId != null)
      .map((r, idx) => ({
        SlNo: idx + 1,
        ItemID: r.itemId!,
        ItemCode: r.itemCode,
        ItemName: r.item,
        SalesUnitID: 0,          // not collected in UI — default
        SalesUnit: r.unit,
        Quantity: r.quantity || "0",
        OrderedQty: 0,
        SalesRate: parseFloat(r.salesRate) || 0,
        DiscountPercentage: parseFloat(r.discPct) || 0,
        DiscountAmount: r.discount || "0.0000",
        GrossAmount: parseFloat(r.grossAmt) || 0,
        Amount: r.grossAmt || "0.0000",
        TaxRate: r.gstPct || "0.0000",
        CGSTPer: parseFloat(r.cgstPct) || 0,
        SGSTPer: parseFloat(r.sgstPct) || 0,
        CGSTAmt: r.cgstAmt || "0.0000",
        SGSTAmt: r.sgstAmt || "0.0000",
        IGSTAmt: r.igstAmt || "0.0000",
        UTGSTAmt: r.utgstAmt || "0.0000",
        CESSAmt: r.cessAmt || "0.0000",
        VATAmt: "0.0000",
        BatchID: 0,
        Barcode: r.itemCode,
        RateOn: r.unit,
        RateBasedOnSqm: false,
        UnitMultiplier: 1,
        StockAvailable: true,
        Label: `undefined # ${orderNo}`,
      }));

    const totalQty = lstSalesOrderDetails
      .reduce((sum, item) => sum + parseFloat(item.Quantity), 0)
      .toFixed(3);

    const body: SaveSalesOrderPayload = {
      SalesOrderDate: saleDateIso,
      SalesOrderDateStr: saleDateStr,
      DeliveryWeek: deliveryWeekIso,
      DeliveryWeekStr: deliveryWeekStr,
      CustRefDate: custRefDateIso,
      CustRefDateStr: custRefDateStr,
      ReviewDate: saleDateIso,
      ReviewDateStr: saleDateStr,
      ReviewedOn: now,
      TaxPercHead: isGst ? "GST %" : "VAT %",
      TaxAmountHead: isGst ? "GST Amt" : "VAT Amt",
      Amendment: false,
      Approved: false,
      BankID: selectedBankId ?? 0,
      BankName: selectedBank?.BankName ?? "",
      BillwiseDiscountAmt: "0.000",
      BillwiseDiscountPer: 0,
      CBM: "0.0000",
      ChequeDate: null,
      Currency: selectedCurrency?.Currency ?? currency,
      CurrencyID: selectedCurrencyId ?? 0,
      CustomerAddress: selectedCustomer?.CustomerAddress ?? null,
      CustomerCode: selectedCustomer?.CustomerCode ?? "",
      CustomerID: selectedCustomerId ?? 0,
      CustomerName: selectedCustomer?.CustomerName ?? "",
      DaysToComplete: selectedCustomer?.DaysToComplete ?? null,
      DocumentID: documentId,
      DocumentName: documentName,
      ECGCLimit: selectedCustomer?.ECGCLimit ?? null,
      ExRate: exRate,
      FinanceAvailable: selectedCustomer?.FinanceAvailable ?? null,
      GrossAmount: "0.0000",
      GrossAmountBase: "0.0000",
      Intercompany: false,
      InvoiceTaxType: invoiceTaxType,
      InvoiceTaxTypeID: invoiceTaxTypeId,
      IsGST: isGst,
      IsLocalOrder: false,
      LstSalesOrderDetails: lstSalesOrderDetails,
      ManualyChangedDocNo: false,
      MerchantExpPer: selectedCustomer?.MerchantExpPer ?? 0,
      NetAmount: "0.0000",
      NetAmountBase: "0.0000",
      NetTotal: "0.0000",
      NetTotalBase: "0.0000",
      OtherAdditionalAmount: "0.0000",
      OtherAdditionalAmountBase: "0.0000",
      OtherDeductionAmount: "0.0000",
      OtherDeductionAmountBase: "0.0000",
      PayDaysFromBL: selectedCustomer?.PayDaysFromBL ?? null,
      PaymentTerm: selectedPaymentTerm?.PaymentTerm ?? "",
      PaymentTermsID: selectedPaymentTermId ?? 0,
      PaymentTypeID: selectedPaymentTypeId ?? 0,
      PaymentTypeName: selectedPaymentType?.PaymentTypeName ?? "",
      PreNetAmount: "0.0000",
      PreNetAmountBase: "0.0000",
      Prefix: prefix,
      ProbableAdvDate: null,
      ProdCompletionDate: null,
      ProjectedArrivalDate: null,
      ReviewedBy: 1,
      ReviewedByName: "admin",
      SalesOrderNo: orderNo,
      ShipmentDate: null,
      StartingNo: startingNo,
      StatusDetails: "Processing",
      StatusID: 1,
      StoreID: selectedStoreId ?? defaultStore?.StoreID ?? 0,
      StoreName: selectedStore?.StoreName ?? defaultStore?.StoreName ?? "",
      Suffix: null,
      SupplyType: supplyType,
      SupplyTypeID: 4,
      TaxInvoice: true,
      TaxMasterID: taxMasterId,
      TotalCESSAmt: 0,
      TotalCGSTAmt: 0,
      TotalDiscount: "0.0000",
      TotalDiscountBase: "0.0000",
      TotalIGSTAmt: 0,
      TotalQuantity: totalQty,
      TotalSGSTAmt: 0,
      TotalTax: "0.0000",
      TotalTaxBase: "0.0000",
      TotalUTGSTAmt: 0,
      TotalVATAmount: 0,
    };

    try {
      const result = await dispatch(saveSalesOrder({ body })).unwrap();
      dispatch(clearSaveSalesOrder());
      const msg = result.Message || "Sales order saved successfully.";
      if (onSaveSuccess) onSaveSuccess(msg);
      if (onBack) onBack();
    } catch (err: any) {
      dispatch(clearSaveSalesOrder());
      setToast({ message: typeof err === "string" ? err : "Failed to save sales order.", type: "error" });
    }
  };

  return (
    <div>
      {/* ── Toast ── */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* ── Page Header ── */}
      <PageHeader
        title="Sales Order"
        subtitle="Create Sales Order"
        icon={<ShoppingCart size={16} className="text-white" />}
        createButtonLabel="Sales Order List"
        onCreateClick={() => onBack?.()}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">

          {/* ── GENERAL INFORMATION ── */}
          <div className={sectionCls}>
            <SectionHeader icon={FileText} title="General Information" />
            <div className={sectionBodyCls}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <FieldLabel icon={FileText} label="Document" />
                  <InputField icon={<FileText size={14} />} placeholder="SALES ORDER - GST" value={document} readOnly />
                </div>
                <div>
                  <FieldLabel icon={Hash} label="Order No." />
                  <InputField icon={<Hash size={14} />} placeholder="Order No." value={orderNo} readOnly />
                </div>
                <div>
                  <FieldLabel icon={Calendar} label="Order Date" />
                  <InputField icon={<Calendar size={14} />} placeholder="Order Date" type="date" value={orderDate} onChange={setOrderDate} />
                </div>
                <div>
                  <FieldLabel icon={User} label="Customer" />
                  {/* Party Master Modal */}
                  {partyMasterOpen && (
                    <PartyMasterModal
                      onClose={() => setPartyMasterOpen(false)}
                      onSaved={(message) => {
                        setPartyMasterOpen(false);
                        setToast({ message, type: "success" });
                        dispatch(fetchCustomers());
                      }}
                    />
                  )}
                  <div className="flex items-center gap-1.5">
                    <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
                      <PopoverTrigger asChild>
                        <div
                          role="combobox"
                          aria-expanded={customerOpen}
                          tabIndex={0}
                          onKeyDown={(e) => e.key === "Enter" && setCustomerOpen(true)}
                          className={`${comboTriggerCls} flex-1 ${customerOpen ? "ring-2 ring-sky-500/30 border-sky-400" : ""} ${selectedCustomer ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"}`}
                        >
                          <span className="flex-1 truncate">
                            {selectedCustomer ? selectedCustomer.CustomerName : "Select Customer"}
                          </span>
                          <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
                        </div>
                      </PopoverTrigger>
                      <PopoverContent
                        className="p-0 w-[--radix-popover-trigger-width]"
                        align="start"
                        style={{ zIndex: 50 }}
                      >
                        <Command>
                          <CommandInput placeholder="Search customer..." className="text-sm" />
                          <CommandList>
                            {customersLoading ? (
                              <div className="py-6 text-center text-sm text-slate-400">Loading...</div>
                            ) : (
                              <>
                                <CommandEmpty>No customer found.</CommandEmpty>
                                <CommandGroup>
                                  {customers.map((customer) => (
                                    <CommandItem
                                      key={customer.CustomerID}
                                      value={customer.CustomerName}
                                      onSelect={() => {
                                        setSelectedCustomerId(customer.CustomerID);
                                        setCustomerOpen(false);
                                      }}
                                      className="flex items-center gap-2 cursor-pointer"
                                    >
                                      <Check
                                        size={14}
                                        className={selectedCustomerId === customer.CustomerID ? "opacity-100" : "opacity-0"}
                                        style={{ color: BRAND }}
                                      />
                                      <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                                          {customer.CustomerName}
                                        </span>
                                        {customer.CustomerCode && (
                                          <span className="text-xs text-slate-400">{customer.CustomerCode}</span>
                                        )}
                                      </div>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    {/* Add New Customer button */}
                    <button
                      type="button"
                      title="Add New Customer"
                      onClick={() => setPartyMasterOpen(true)}
                      className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg border border-[#004687]/40 dark:border-blue-500/50 text-[#004687] dark:text-blue-400 bg-white dark:bg-slate-900 hover:bg-[#004687]/5 dark:hover:bg-blue-900/30 transition-colors cursor-pointer"
                    >
                      <Plus size={15} strokeWidth={2.5} />
                    </button>
                  </div>
                </div>
                <div>
                  <FieldLabel icon={Store} label="Store" />
                  <Popover open={storeOpen} onOpenChange={(open) => {
                    setStoreOpen(open);
                    if (open) dispatch(fetchStoreStartWith());
                  }}>
                    <PopoverTrigger asChild>
                      <div
                        role="combobox"
                        aria-expanded={storeOpen}
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && setStoreOpen(true)}
                        className={`${comboTriggerCls} w-full ${storeOpen ? "ring-2 ring-sky-500/30 border-sky-400" : ""} ${(selectedStore || defaultStore) ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"}`}
                      >
                        <span className="flex-1 truncate">
                          {selectedStore?.StoreName ?? defaultStore?.StoreName ?? "Select Store"}
                        </span>
                        <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
                      </div>
                    </PopoverTrigger>
                    <PopoverContent
                      className="p-0 w-[--radix-popover-trigger-width]"
                      align="start"
                      style={{ zIndex: 50 }}
                    >
                      <Command>
                        <CommandInput placeholder="Search store..." className="text-sm" />
                        <CommandList>
                          {storeStartWithLoading ? (
                            <div className="py-6 text-center text-sm text-slate-400">Loading...</div>
                          ) : (
                            <>
                              <CommandEmpty>No store found.</CommandEmpty>
                              <CommandGroup>
                                {storeStartWith.map((store) => (
                                  <CommandItem
                                    key={store.StoreID}
                                    value={store.StoreName}
                                    onSelect={() => {
                                      setSelectedStoreId(store.StoreID);
                                      setStoreOpen(false);
                                    }}
                                    className="flex items-center gap-2 cursor-pointer"
                                  >
                                    <Check
                                      size={14}
                                      className={selectedStoreId === store.StoreID ? "opacity-100" : "opacity-0"}
                                      style={{ color: BRAND }}
                                    />
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                                      {store.StoreName}
                                    </span>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <FieldLabel icon={DollarSign} label="Currency" />
                  <Popover
                    open={currencyOpen}
                    onOpenChange={(open) => {
                      setCurrencyOpen(open);
                      if (open) dispatch(fetchCurrencyList());
                    }}
                  >
                    <PopoverTrigger asChild>
                      <div
                        role="combobox"
                        aria-expanded={currencyOpen}
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && setCurrencyOpen(true)}
                        className={`${comboTriggerCls} w-full ${currencyOpen ? "ring-2 ring-sky-500/30 border-sky-400" : ""} ${selectedCurrency ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"}`}
                      >
                        <span className="flex-1 truncate" style={{ color: currencyListLoading ? "#93b8d8" : undefined }}>
                          {currencyListLoading
                            ? "Loading..."
                            : selectedCurrency
                              ? `${selectedCurrency.Currency}${selectedCurrency.CurrencyCode ? ` (${selectedCurrency.CurrencyCode})` : ""}`
                              : currency || "Select Currency"}
                        </span>
                        <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
                      </div>
                    </PopoverTrigger>
                    <PopoverContent
                      className="p-0 w-[--radix-popover-trigger-width]"
                      align="start"
                      style={{ zIndex: 50 }}
                    >
                      <Command>
                        <CommandInput placeholder="Search currency..." className="text-sm" />
                        <CommandList>
                          {currencyListLoading ? (
                            <div className="py-6 text-center text-sm text-slate-400">Loading...</div>
                          ) : (
                            <>
                              <CommandEmpty>No currency found.</CommandEmpty>
                              <CommandGroup>
                                {currencyList
                                  .filter((c) => c.Currency?.trim())
                                  .map((c) => (
                                    <CommandItem
                                      key={c.CurrencyID}
                                      value={`${c.Currency} ${c.CurrencyCode}`}
                                      onSelect={() => {
                                        setSelectedCurrencyId(c.CurrencyID);
                                        setCurrency(c.Currency);
                                        setCurrencyOpen(false);
                                      }}
                                      className="flex items-center gap-2 cursor-pointer"
                                    >
                                      <Check
                                        size={14}
                                        className={selectedCurrencyId === c.CurrencyID ? "opacity-100" : "opacity-0"}
                                        style={{ color: BRAND }}
                                      />
                                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200 flex-1">
                                        {c.Currency}
                                      </span>
                                      {c.CurrencyCode?.trim() && (
                                        <span className="text-xs text-slate-400 font-mono">
                                          {c.CurrencyCode}
                                        </span>
                                      )}
                                      {c.FaClass && (
                                        <i className={`${c.FaClass} text-xs`} style={{ color: "#93b8d8" }} />
                                      )}
                                    </CommandItem>
                                  ))}
                              </CommandGroup>
                            </>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <FieldLabel icon={Truck} label="Supply Type" />
                  <InputField icon={<Truck size={14} />} placeholder="Supply Type" value={supplyType} readOnly />
                </div>
                <div>
                  <FieldLabel icon={Hash} label="Customer Order No." />
                  <InputField icon={<Hash size={14} />} placeholder="Enter Order No." />
                </div>
                <div>
                  <FieldLabel icon={Calendar} label="Customer Order Date" />
                  <InputField icon={<Calendar size={14} />} placeholder="Order Date" type="date" value={custRefDate} onChange={setCustRefDate} />
                </div>
                <div>
                  <FieldLabel icon={Tag} label="Customer Code" />
                  <Popover
                    open={customerCodeOpen}
                    onOpenChange={(open) => {
                      setCustomerCodeOpen(open);
                      if (open) dispatch(fetchCustomerCodes());
                    }}
                  >
                    <PopoverTrigger asChild>
                      <div
                        role="combobox"
                        aria-expanded={customerCodeOpen}
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && setCustomerCodeOpen(true)}
                        className={`${comboTriggerCls} w-full ${customerCodeOpen ? "ring-2 ring-sky-500/30 border-sky-400" : ""} ${selectedCustomerCode ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"}`}
                      >
                        <span className="flex-1 truncate" style={{ color: customerCodesLoading ? "#93b8d8" : undefined }}>
                          {customerCodesLoading
                            ? "Loading..."
                            : selectedCustomerCode
                              ? selectedCustomerCode.CustomerCode ?? selectedCustomerCode.CustomerName
                              : "Select Customer Code"}
                        </span>
                        <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
                      </div>
                    </PopoverTrigger>
                    <PopoverContent
                      className="p-0 w-[--radix-popover-trigger-width]"
                      align="start"
                      style={{ zIndex: 50 }}
                    >
                      <Command>
                        <CommandInput placeholder="Search customer code..." className="text-sm" />
                        <CommandList>
                          {customerCodesLoading ? (
                            <div className="py-6 text-center text-sm text-slate-400">Loading...</div>
                          ) : (
                            <>
                              <CommandEmpty>No customer code found.</CommandEmpty>
                              <CommandGroup>
                                {customerCodes.map((cc) => (
                                  <CommandItem
                                    key={cc.CustomerID}
                                    value={`${cc.CustomerCode ?? ""} ${cc.CustomerName}`}
                                    onSelect={() => {
                                      setSelectedCustomerCodeId(cc.CustomerID);
                                      setCustomerCodeOpen(false);
                                    }}
                                    className="flex items-center gap-2 cursor-pointer"
                                  >
                                    <Check
                                      size={14}
                                      className={selectedCustomerCodeId === cc.CustomerID ? "opacity-100" : "opacity-0"}
                                      style={{ color: BRAND }}
                                    />
                                    <div className="flex flex-col min-w-0">
                                      {cc.CustomerCode && (
                                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
                                          {cc.CustomerCode}
                                        </span>
                                      )}
                                      <span className="text-xs text-slate-400 truncate">{cc.CustomerName}</span>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="col-span-2">
                  <FieldLabel icon={MapPin} label="Address" />
                  <textarea
                    placeholder="Customer Address"
                    rows={3}
                    value={selectedCustomer?.CustomerAddress ?? ""}
                    readOnly
                    className={textareaReadOnlyCls}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ── PAYMENT DETAILS ── */}
          <div className={sectionCls}>
            <SectionHeader icon={CreditCard} title="Payment Details" />
            <div className={sectionBodyCls}>
              {!selectedCustomer ? (
                <div className="flex items-center gap-2 text-[13px] text-slate-400 italic">
                  <AlertCircle size={14} style={{ color: "#93b8d8" }} />
                  <span>Payment details will appear here once a customer is selected.</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <FieldLabel icon={CreditCard} label="Bank" />
                    <Popover open={bankOpen} onOpenChange={setBankOpen}>
                      <PopoverTrigger asChild>
                        <div
                          role="combobox"
                          aria-expanded={bankOpen}
                          tabIndex={0}
                          onKeyDown={(e) => e.key === "Enter" && setBankOpen(true)}
                          className={`${comboTriggerCls} w-full ${bankOpen ? "ring-2 ring-sky-500/30 border-sky-400" : ""} ${selectedBank ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"}`}
                        >
                          <span className="flex-1 truncate" style={{ color: banksLoading ? "#93b8d8" : undefined }}>
                            {banksLoading ? "Loading..." : selectedBank ? selectedBank.BankName : "Select Bank"}
                          </span>
                          <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
                        </div>
                      </PopoverTrigger>
                      <PopoverContent
                        className="p-0 w-[--radix-popover-trigger-width]"
                        align="start"
                        style={{ zIndex: 50 }}
                      >
                        <Command>
                          <CommandInput placeholder="Search bank..." className="text-sm" />
                          <CommandList>
                            {banksLoading ? (
                              <div className="py-6 text-center text-sm text-slate-400">Loading...</div>
                            ) : (
                              <>
                                <CommandEmpty>No bank found.</CommandEmpty>
                                <CommandGroup>
                                  {banks.map((bank) => (
                                    <CommandItem
                                      key={bank.BankID}
                                      value={bank.BankName}
                                      onSelect={() => {
                                        setSelectedBankId(bank.BankID);
                                        setBankOpen(false);
                                      }}
                                      className="flex items-center gap-2 cursor-pointer"
                                    >
                                      <Check
                                        size={14}
                                        className={selectedBankId === bank.BankID ? "opacity-100" : "opacity-0"}
                                        style={{ color: BRAND }}
                                      />
                                      <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                                          {bank.BankName}
                                        </span>
                                        {bank.AccountNo && (
                                          <span className="text-xs text-slate-400">{bank.AccountNo}</span>
                                        )}
                                      </div>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <FieldLabel icon={DollarSign} label="Payment Type" />
                    <Popover open={paymentTypeOpen} onOpenChange={setPaymentTypeOpen}>
                      <PopoverTrigger asChild>
                        <div
                          role="combobox"
                          aria-expanded={paymentTypeOpen}
                          tabIndex={0}
                          onKeyDown={(e) => e.key === "Enter" && setPaymentTypeOpen(true)}
                          className={`${comboTriggerCls} w-full ${paymentTypeOpen ? "ring-2 ring-sky-500/30 border-sky-400" : ""} ${selectedPaymentType ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"}`}
                        >
                          <span className="flex-1 truncate" style={{ color: paymentTypesLoading ? "#93b8d8" : undefined }}>
                            {paymentTypesLoading ? "Loading..." : selectedPaymentType ? selectedPaymentType.PaymentTypeName : "Select Payment Type"}
                          </span>
                          <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
                        </div>
                      </PopoverTrigger>
                      <PopoverContent
                        className="p-0 w-[--radix-popover-trigger-width]"
                        align="start"
                        style={{ zIndex: 50 }}
                      >
                        <Command>
                          <CommandInput placeholder="Search payment type..." className="text-sm" />
                          <CommandList>
                            {paymentTypesLoading ? (
                              <div className="py-6 text-center text-sm text-slate-400">Loading...</div>
                            ) : (
                              <>
                                <CommandEmpty>No payment type found.</CommandEmpty>
                                <CommandGroup>
                                  {paymentTypes.map((pt) => (
                                    <CommandItem
                                      key={pt.PaymentTypeID}
                                      value={pt.PaymentTypeName}
                                      onSelect={() => {
                                        setSelectedPaymentTypeId(pt.PaymentTypeID);
                                        setPaymentTypeOpen(false);
                                      }}
                                      className="flex items-center gap-2 cursor-pointer"
                                    >
                                      <Check
                                        size={14}
                                        className={selectedPaymentTypeId === pt.PaymentTypeID ? "opacity-100" : "opacity-0"}
                                        style={{ color: BRAND }}
                                      />
                                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        {pt.PaymentTypeName}
                                      </span>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <FieldLabel icon={Receipt} label="Payment Terms" />
                    <Popover open={paymentTermOpen} onOpenChange={setPaymentTermOpen}>
                      <PopoverTrigger asChild>
                        <div
                          role="combobox"
                          aria-expanded={paymentTermOpen}
                          tabIndex={0}
                          onKeyDown={(e) => e.key === "Enter" && setPaymentTermOpen(true)}
                          className={`${comboTriggerCls} w-full ${paymentTermOpen ? "ring-2 ring-sky-500/30 border-sky-400" : ""} ${selectedPaymentTerm ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"}`}
                        >
                          <span className="flex-1 truncate" style={{ color: paymentTermsLoading ? "#93b8d8" : undefined }}>
                            {paymentTermsLoading ? "Loading..." : selectedPaymentTerm ? selectedPaymentTerm.PaymentTerm : "Select Payment Terms"}
                          </span>
                          <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
                        </div>
                      </PopoverTrigger>
                      <PopoverContent
                        className="p-0 w-[--radix-popover-trigger-width]"
                        align="start"
                        style={{ zIndex: 50 }}
                      >
                        <Command>
                          <CommandInput placeholder="Search payment terms..." className="text-sm" />
                          <CommandList>
                            {paymentTermsLoading ? (
                              <div className="py-6 text-center text-sm text-slate-400">Loading...</div>
                            ) : (
                              <>
                                <CommandEmpty>No payment term found.</CommandEmpty>
                                <CommandGroup>
                                  {paymentTerms.map((term) => (
                                    <CommandItem
                                      key={term.TermsID}
                                      value={term.PaymentTerm}
                                      onSelect={() => {
                                        setSelectedPaymentTermId(term.TermsID);
                                        setPaymentTermOpen(false);
                                      }}
                                      className="flex items-center gap-2 cursor-pointer"
                                    >
                                      <Check
                                        size={14}
                                        className={selectedPaymentTermId === term.TermsID ? "opacity-100" : "opacity-0"}
                                        style={{ color: BRAND }}
                                      />
                                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        {term.PaymentTerm}
                                      </span>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── SALES QUOTATION ── */}
          <div className={sectionCls}>
            <SectionHeader icon={ClipboardList} title="Sales Quotation" />
            <div className={sectionBodyCls}>
              <SalesQuotationSection />
            </div>
          </div>

          {/* ── GST BREAKDOWN TABLE ── */}
          <GstBreakdownTable gstRows={gstRows} setGstRows={setGstRows} />

          {/* ── REMARKS ── */}
          <div className={sectionCls}>
            <SectionHeader icon={MessageSquare} title="Remarks" />
            <div className={sectionBodyCls}>
              <textarea
                rows={3}
                placeholder="Enter any remarks or notes here..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className={textareaCls}
              />
            </div>
          </div>

        </div>

        {/* ── Footer ── */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <SlidersHorizontal size={10} /> Sales Order Management
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={onBack}
              className="h-9 px-5 text-[13px] font-medium border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer"
            >
              <RefreshCw size={13} />
              Clear
            </button>
            <button
              onClick={handleSubmit}
              disabled={saveSalesOrderLoading}
              className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {saveSalesOrderLoading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Save size={13} />
                  Submit Order
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
