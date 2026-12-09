"use client";
import React, { useState, useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "@/store";
import {
  fetchDocumentMasters,
  fetchDefaultStore,
  fetchStores,
  fetchInvoiceTaxTypeDetails,
  fetchAllInvoiceTaxTypes,
  fetchAllCustomers,
  fetchSalesmen,
  fetchPendingSalesQuotations,
  fetchPendingSalesOrders,
  fetchItemDetailsForOpeningStock,
  fetchBatchDetails,
  fetchQtnDetailsForDN,
  fetchSelectedSalesOrder,
  fetchSelectedDeliveryNote,
  saveDeliveryNote,
  updateDeliveryNote,
  clearSelectedDeliveryNote,
  clearItemDetailsForOpeningStock,
  clearPendingSalesQuotations,
  clearPendingSalesOrders,
  clearCustomers,
  clearSalesmen,
  clearBatchDetails,
  clearAllInvoiceTaxTypes,
  clearInvoiceTaxTypeDetails,
  clearStores,
  clearSaveDeliveryNote,
} from "../store/features/inventory/sales/deliveryNoteSlice";
import type { ItemDetailsForOpeningStock, BatchDetail, QtnDetailsForDN, SalesOrderDetail, Store as StoreOption, DeliveryNoteM, DeliveryNoteDetail, SelectedDeliveryNote, SelectedDeliveryNoteDetail, UpdateDeliveryNotePayload } from "../store/features/inventory/sales/deliveryNoteSlice";
import type { RootState } from "@/store";
import {
  FileText,
  Hash,
  Calendar,
  Receipt,
  Tag,
  Store,
  Users,
  UserCheck,
  ShoppingCart,
  ClipboardList,
  Plus,
  Trash2,
  Settings2,
  Barcode,
  Package,
  Layers,
  MapPin,
  Check,
  X,
  Save,
  RefreshCcw,
  StickyNote,
  AlertCircle,
  Loader2,
  ChevronsUpDown,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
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

// ─── Shared style tokens (mirrors CreateSalesReturn / CreateSalesInvoice) ─────
const fieldInputCls = "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark]";
const textareaCls = "w-full px-3 py-2 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 dark:placeholder:text-slate-500 placeholder:text-slate-300 resize-none transition-all";
const comboTriggerCls = "flex items-center gap-2 h-9 px-3 text-[13px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg transition-all outline-none text-left cursor-pointer select-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400";
const labelCls = "flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const labelIconCls = "text-[#004687] dark:text-blue-400";
const sectionCls = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm h-full";
const sectionHeaderCls = "px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center gap-2";
const tableHeaderCls = "px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center justify-between";
const sectionBodyCls = "px-5 pt-5 pb-5";
const tableInputCls = "w-full min-w-[80px] h-7 px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500";
const summaryInputCls = "h-8 px-2 text-[13px] text-right font-mono text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all";
const thCls = "py-2.5 px-3 font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide whitespace-nowrap";
const headerBtnCls = "h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer";
const primaryBtnCls = "bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white";
const amberBtnCls = "border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800";
const checkBoxCls = (checked: boolean) =>
  cn(
    "w-4 h-4 rounded border-2 flex items-center justify-center cursor-pointer transition-colors shrink-0",
    checked
      ? "border-[#004687] bg-[#004687] dark:border-blue-500 dark:bg-blue-500"
      : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
  );

// ─── Stable selector fallbacks (must be module-level so reference is constant) ─
const EMPTY_ARRAY: never[] = [];
const EMPTY_NULL = null;

// ─── Toast ────────────────────────────────────────────────────────────────────
type ToastType = "success" | "error" | "warning";
interface ToastProps { message: string; type: ToastType; onClose: () => void }
function Toast({ message, type, onClose }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  const colors = {
    success: { bg: "#f0fdf4", border: "#bbf7d0", iconBg: "#dcfce7", iconColor: "#16a34a", titleColor: "#15803d", textColor: "#166534" },
    error: { bg: "#fef2f2", border: "#fecaca", iconBg: "#fee2e2", iconColor: "#dc2626", titleColor: "#b91c1c", textColor: "#991b1b" },
    warning: { bg: "#fffbeb", border: "#fde68a", iconBg: "#fef3c7", iconColor: "#d97706", titleColor: "#92400e", textColor: "#78350f" },
  }[type];

  const titles = { success: "Note Saved", error: "Save Failed", warning: "Action Required" };

  return (
    <div
      className="fixed bottom-6 right-6 z-[9999] flex items-start gap-3 px-5 py-4 rounded-2xl shadow-2xl min-w-[280px] max-w-sm"
      style={{ background: colors.bg, border: `1.5px solid ${colors.border}`, fontFamily: "'DM Sans', sans-serif" }}
    >
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: colors.iconBg }}
      >
        {type === "success"
          ? <Check size={16} strokeWidth={2.5} style={{ color: colors.iconColor }} />
          : type === "warning"
            ? <AlertCircle size={16} strokeWidth={2.5} style={{ color: colors.iconColor }} />
            : <AlertCircle size={16} strokeWidth={2.5} style={{ color: colors.iconColor }} />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold" style={{ color: colors.titleColor }}>{titles[type]}</p>
        <p className="text-xs mt-0.5 break-words" style={{ color: colors.textColor }}>{message}</p>
      </div>
      <button onClick={onClose} className="shrink-0 mt-0.5 hover:opacity-60 transition-opacity">
        <X size={14} style={{ color: colors.iconColor }} />
      </button>
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────
type LineItem = {
  id: number;
  itemId: number | null;
  barcode: string;
  itemCode: string;
  item: string;
  description: string;
  store: string;
  sqQty: string;
  quantity: string;
  sRate: string;
  discountPct: string;
  discount: string;
  taxPct: string;
  taxAmt: string;
  netAmount: string;
  vatPct: string;
  cessPct: string;
  vatAmt: string;
  cessAmt: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getTodayFormatted(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}


// "2023-04-21T00:00:00" → "21-04-2023"
function formatDnDate(iso: string | null | undefined): string {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  return m ? `${m[3]}-${m[2]}-${m[1]}` : getTodayFormatted();
}

// ─── Shared sub-components ────────────────────────────────────────────────────
function FieldLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <label className={labelCls}>
      <span className={labelIconCls}><Icon size={11} /></span>
      {label}
    </label>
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

function SectionCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div className={sectionCls}>
      <SectionHeader icon={icon} title={title} />
      <div className={sectionBodyCls}>{children}</div>
    </div>
  );
}

function InputField({
  placeholder,
  value,
  onChange,
  type = "text",
  readOnly,
  className,
}: {
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  type?: string;
  readOnly?: boolean;
  className?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      className={cn(fieldInputCls, className)}
    />
  );
}

// ─── Generic Searchable Combobox ──────────────────────────────────────────────
function SearchableCombobox({
  value,
  onChange,
  options,
  loading,
  onOpen,
  placeholder,
  searchPlaceholder,
  emptyText,
  fallbackLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
  loading: boolean;
  onOpen: () => void;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  // Shown for the current value while the option list hasn't been loaded yet (edit mode)
  fallbackLabel?: string;
}) {
  const [open, setOpen] = React.useState(false);

  const selectedLabel = options.find((o) => o.value === value)?.label ?? (value ? fallbackLabel ?? "" : "");

  const handleOpenChange = (next: boolean) => {
    if (next) onOpen();
    setOpen(next);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            comboTriggerCls,
            "w-full",
            open && "ring-2 ring-sky-500/30 border-sky-400",
            selectedLabel ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"
          )}
        >
          <span className="flex-1 truncate">
            {loading ? "Loading…" : selectedLabel || placeholder}
          </span>
          {loading ? (
            <Loader2 size={14} className="shrink-0 animate-spin text-slate-400" />
          ) : (
            <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        className="p-0 w-[var(--radix-popover-trigger-width)] dark:bg-slate-900 dark:border-slate-700"
        style={{ zIndex: 50 }}
        align="start"
        sideOffset={4}
      >
        <Command className="dark:bg-slate-900">
          <CommandInput
            placeholder={searchPlaceholder}
            className="text-sm dark:text-slate-200 dark:placeholder:text-slate-500"
          />
          <CommandList>
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-400 dark:text-slate-500">
                <Loader2 size={15} className="animate-spin text-[#004687] dark:text-blue-400" />
                Loading…
              </div>
            ) : (
              <>
                <CommandEmpty className="py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                  {emptyText}
                </CommandEmpty>
                <CommandGroup>
                  {options.map((opt) => (
                    <CommandItem
                      key={opt.value}
                      value={opt.label}
                      onSelect={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                    >
                      <Check
                        size={14}
                        className={cn(
                          "shrink-0 text-[#004687] dark:text-blue-400",
                          value === opt.value ? "opacity-100" : "opacity-0"
                        )}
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
  );
}

// ─── Item Combobox (for Order Items table) ───────────────────────────────────
function ItemCombobox({
  value,
  onSelect,
  items,
  loading,
  onOpen,
  taxType,
  onTaxTypeMissing,
}: {
  value: string;
  onSelect: (item: ItemDetailsForOpeningStock) => void;
  items: ItemDetailsForOpeningStock[];
  loading: boolean;
  onOpen: () => void;
  taxType: string;
  onTaxTypeMissing: () => void;
}) {
  const [open, setOpen] = React.useState(false);

  const selectedLabel =
    items.find((i) => String(i.ItemID) === value)?.ItemName ?? value;

  const handleOpenChange = (next: boolean) => {
    if (next) {
      if (!taxType) {
        // Block the dropdown and fire the warning toast — do NOT open
        onTaxTypeMissing();
        return;
      }
      onOpen(); // fetch items list if not already loaded
    }
    setOpen(next);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "relative w-full min-w-[150px] h-7 flex items-center gap-1 pl-2 pr-6 text-[12px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-all outline-none text-left cursor-pointer focus:ring-1 focus:ring-sky-400 focus:border-sky-400",
            open && "ring-1 ring-sky-400 border-sky-400",
            value ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500"
          )}
        >
          {loading ? (
            <Loader2 size={11} className="animate-spin shrink-0 text-[#004687] dark:text-blue-400" />
          ) : (
            <Package size={11} className="shrink-0 text-slate-400" />
          )}
          <span className="flex-1 truncate">
            {loading ? "Loading…" : selectedLabel || "Select Item"}
          </span>
          <ChevronsUpDown
            size={11}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400"
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        className="p-0 w-72 dark:bg-slate-900 dark:border-slate-700"
        style={{ zIndex: 9999 }}
        align="start"
        side="bottom"
      >
        <Command className="dark:bg-slate-900">
          <CommandInput
            placeholder="Search item…"
            className="h-8 text-xs dark:text-slate-200 dark:placeholder:text-slate-500"
          />
          <CommandList className="max-h-56">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-5 text-xs text-slate-400 dark:text-slate-500">
                <Loader2 size={13} className="animate-spin text-[#004687] dark:text-blue-400" />
                Loading items…
              </div>
            ) : (
              <>
                <CommandEmpty className="py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                  No items found.
                </CommandEmpty>
                <CommandGroup>
                  {items.map((item) => (
                    <CommandItem
                      key={item.ItemID}
                      value={`${item.ItemName} ${item.ItemCode ?? ""}`}
                      onSelect={() => {
                        onSelect(item);
                        setOpen(false);
                      }}
                      className="flex flex-col items-start gap-0.5 text-xs cursor-pointer py-2 dark:data-[selected=true]:bg-slate-800"
                    >
                      <div className="flex items-center gap-1.5 w-full">
                        <Check
                          size={11}
                          className={cn(
                            "shrink-0 text-[#004687] dark:text-blue-400",
                            String(item.ItemID) === value ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                          {item.ItemName}
                        </span>
                      </div>
                      {item.ItemCode && (
                        <span className="ml-5 text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                          {item.ItemCode}
                        </span>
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
  );
}

// ─── Line Items Table ─────────────────────────────────────────────────────────
function LineItemsTable({
  items,
  onAdd,
  onRemove,
  onUpdate,
  itemOptions,
  itemOptionsLoading,
  onItemFieldOpen,
  taxType,
  onItemSelect,
  onTaxTypeMissing,
}: {
  items: LineItem[];
  onAdd: () => void;
  onRemove: (id: number) => void;
  onUpdate: (id: number, field: keyof LineItem, value: string | number | null) => void;
  itemOptions: ItemDetailsForOpeningStock[];
  itemOptionsLoading: boolean;
  onItemFieldOpen: () => void;
  taxType: string;
  onItemSelect: (rowId: number, selected: ItemDetailsForOpeningStock) => void;
  onTaxTypeMissing: () => void;
}) {
  const [colSettingsOpen, setColSettingsOpen] = useState(false);

  const allCols = [
    { key: "barcode", label: "Barcode" },
    { key: "itemCode", label: "Item Code" },
    { key: "item", label: "Item" },
    { key: "description", label: "Description" },
    { key: "store", label: "Store" },
    { key: "sqQty", label: "SQ.Qty" },
    { key: "quantity", label: "Quantity" },
    { key: "sRate", label: "S.Rate" },
    { key: "discountPct", label: "Discount %" },
    { key: "discount", label: "Discount" },
    { key: "taxPct", label: "Tax %" },
    { key: "taxAmt", label: "Tax Amt" },
    { key: "netAmount", label: "Net Amount" },
    { key: "vatPct", label: "VAT %" },
    { key: "cessPct", label: "CESS %" },
    { key: "vatAmt", label: "VAT Amt" },
    { key: "cessAmt", label: "CESS Amt" },
  ];

  const [visibleCols, setVisibleCols] = useState<Set<string>>(
    () => new Set(allCols.map((c) => c.key))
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
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const cellInput = (
    row: LineItem,
    field: Exclude<keyof LineItem, "id" | "itemId">,
    placeholder: string,
    width: string,
    type: "text" | "number" = "text",
    numeric = false
  ) => (
    <input
      type={type}
      value={row[field]}
      onChange={(e) => onUpdate(row.id, field, e.target.value)}
      placeholder={placeholder}
      className={cn(tableInputCls, width, numeric && "text-right")}
    />
  );

  return (
    <div className={sectionCls}>
      {/* Table section header */}
      <div className={tableHeaderCls}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
            <Package size={13} className="text-white" />
          </div>
          <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Order Items</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">{items.length}</span>
        </div>
        <button type="button" onClick={openColSettings} className={headerBtnCls}>
          <Settings2 size={13} /> Column Settings
        </button>
      </div>

      {/* Column Settings Modal */}
      {colSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/65"
          onClick={() => setColSettingsOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-transparent dark:border-slate-700 w-full max-w-md mx-4 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-3.5 bg-[#004687] dark:bg-[#0278ff]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                  <Settings2 size={14} className="text-white" />
                </div>
                <span className="text-sm font-bold text-white tracking-widest uppercase">Column Settings</span>
              </div>
              <button
                type="button"
                onClick={() => setColSettingsOpen(false)}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                <X size={15} strokeWidth={2.5} />
              </button>
            </div>

            <div className="px-5 py-3.5 flex gap-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setDraftVisible(new Set(allCols.map(c => c.key)))}
                className="flex-1 h-8 text-[12px] font-semibold rounded-lg bg-[#004687]/10 dark:bg-blue-900/30 text-[#004687] dark:text-blue-400 hover:bg-[#004687]/15 dark:hover:bg-blue-900/40 transition-colors cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setDraftVisible(new Set())}
                className="flex-1 h-8 text-[12px] font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Clear All
              </button>
            </div>

            <div className="px-5 py-4 grid grid-cols-2 gap-2.5 max-h-72 overflow-y-auto">
              {allCols.map((col) => (
                <label key={col.key} className="flex items-center gap-2.5 cursor-pointer group">
                  <div
                    className={checkBoxCls(draftVisible.has(col.key))}
                    onClick={() => toggleDraft(col.key)}
                  >
                    {draftVisible.has(col.key) && <Check size={10} className="text-white" strokeWidth={3} />}
                  </div>
                  <span className="text-[12px] font-medium text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                    {col.label}
                  </span>
                </label>
              ))}
            </div>

            <div className="px-6 py-4 border-t border-[#ccdff2] dark:border-slate-700 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setColSettingsOpen(false)}
                className="h-9 px-5 text-[13px] font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyColSettings}
                className={cn("h-9 px-6 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer", primaryBtnCls)}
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
          <table className="w-full text-[12px] text-left border-collapse" style={{ minWidth: 1500 }}>
            <thead>
              <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                <th className={cn(thCls, "w-10 text-center")}>#</th>
                <th className={cn(thCls, "w-8")} />
                {visibleCols.has("barcode") && (
                  <th className={cn(thCls, "text-left")}>Barcode</th>
                )}
                {visibleCols.has("itemCode") && (
                  <th className={cn(thCls, "text-left")}>Item Code</th>
                )}
                {visibleCols.has("item") && (
                  <th className={cn(thCls, "text-left")}>Item</th>
                )}
                {visibleCols.has("description") && (
                  <th className={cn(thCls, "text-left")}>Description</th>
                )}
                <th className={cn(thCls, "w-8")} />
                {visibleCols.has("store") && (
                  <th className={cn(thCls, "text-left")}>Store</th>
                )}
                {visibleCols.has("sqQty") && (
                  <th className={cn(thCls, "text-left")}>SQ.Qty</th>
                )}
                {visibleCols.has("quantity") && (
                  <th className={cn(thCls, "text-left")}>Quantity</th>
                )}
                {visibleCols.has("sRate") && (
                  <th className={cn(thCls, "text-left")}>S.Rate</th>
                )}
                {visibleCols.has("discountPct") && (
                  <th className={cn(thCls, "text-left")}>Discount %</th>
                )}
                {visibleCols.has("discount") && (
                  <th className={cn(thCls, "text-left")}>Discount</th>
                )}
                {visibleCols.has("taxPct") && (
                  <th className={cn(thCls, "text-left")}>Tax %</th>
                )}
                {visibleCols.has("taxAmt") && (
                  <th className={cn(thCls, "text-left")}>Tax Amt</th>
                )}
                {visibleCols.has("netAmount") && (
                  <th className={cn(thCls, "text-left")}>Net Amount</th>
                )}
                {visibleCols.has("vatPct") && (
                  <th className={cn(thCls, "text-left")}>VAT %</th>
                )}
                {visibleCols.has("cessPct") && (
                  <th className={cn(thCls, "text-left")}>CESS %</th>
                )}
                {visibleCols.has("vatAmt") && (
                  <th className={cn(thCls, "text-left")}>VAT Amt</th>
                )}
                {visibleCols.has("cessAmt") && (
                  <th className={cn(thCls, "text-left")}>CESS Amt</th>
                )}
                <th className={cn(thCls, "w-10 text-center")} />
              </tr>
            </thead>
            <tbody>
              {items.map((row, idx) => (
                <tr
                  key={row.id}
                  className={cn(
                    "border-t border-slate-100 dark:border-slate-800 transition-colors group",
                    idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/40 dark:bg-slate-800/50",
                    "hover:bg-sky-50/30 dark:hover:bg-blue-900/30"
                  )}
                >
                  <td className="px-3 py-1 text-center">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-900/30 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                      {idx + 1}
                    </span>
                  </td>
                  <td className="px-2 py-1">
                    <button type="button" className="text-[#004687] dark:text-blue-400 hover:opacity-70 transition-opacity">
                      <Barcode size={13} />
                    </button>
                  </td>
                  {visibleCols.has("barcode") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "barcode", "Barcode", "min-w-[90px]")}
                    </td>
                  )}
                  {visibleCols.has("itemCode") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "itemCode", "Item Code", "min-w-[80px]")}
                    </td>
                  )}
                  {visibleCols.has("item") && (
                    <td className="px-1 py-1">
                      <ItemCombobox
                        value={row.itemId !== null ? String(row.itemId) : ""}
                        items={itemOptions}
                        loading={itemOptionsLoading}
                        onOpen={onItemFieldOpen}
                        taxType={taxType}
                        onTaxTypeMissing={onTaxTypeMissing}
                        onSelect={(selected) => {
                          onItemSelect(row.id, selected);
                        }}
                      />
                    </td>
                  )}
                  {visibleCols.has("description") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "description", "Description", "min-w-[130px]")}
                    </td>
                  )}
                  <td className="px-2 py-1">
                    <button type="button" className="text-[#004687] dark:text-blue-400 hover:opacity-70 transition-opacity">
                      <Layers size={13} />
                    </button>
                  </td>
                  {visibleCols.has("store") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "store", "Store", "min-w-[70px]")}
                    </td>
                  )}
                  {visibleCols.has("sqQty") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "sqQty", "SQ.Qty", "w-16", "text", true)}
                    </td>
                  )}
                  {visibleCols.has("quantity") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "quantity", "Qty", "w-16", "text", true)}
                    </td>
                  )}
                  {visibleCols.has("sRate") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "sRate", "Rate", "w-20", "text", true)}
                    </td>
                  )}
                  {visibleCols.has("discountPct") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "discountPct", "0", "w-16", "number", true)}
                    </td>
                  )}
                  {visibleCols.has("discount") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "discount", "0.000", "w-20", "number", true)}
                    </td>
                  )}
                  {visibleCols.has("taxPct") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "taxPct", "0", "w-16", "number", true)}
                    </td>
                  )}
                  {visibleCols.has("taxAmt") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "taxAmt", "0.000", "w-20", "number", true)}
                    </td>
                  )}
                  {visibleCols.has("netAmount") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "netAmount", "0.000", "w-20", "number", true)}
                    </td>
                  )}
                  {visibleCols.has("vatPct") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "vatPct", "VAT", "w-16", "number", true)}
                    </td>
                  )}
                  {visibleCols.has("cessPct") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "cessPct", "CESS", "w-16", "number", true)}
                    </td>
                  )}
                  {visibleCols.has("vatAmt") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "vatAmt", "0", "w-16", "number", true)}
                    </td>
                  )}
                  {visibleCols.has("cessAmt") && (
                    <td className="px-1 py-1">
                      {cellInput(row, "cessAmt", "0", "w-16", "number", true)}
                    </td>
                  )}
                  <td className="py-1.5 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => onRemove(row.id)}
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

          {/* Add Row */}
          <button
            type="button"
            onClick={onAdd}
            className="w-full py-2.5 text-[11px] font-bold text-[#004687] dark:text-blue-400 hover:bg-[#004687]/5 dark:hover:bg-blue-900/20 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer group"
          >
            <span className="w-5 h-5 rounded-full border-2 border-dashed border-[#004687]/40 dark:border-blue-400/40 group-hover:border-[#004687] dark:group-hover:border-blue-400 flex items-center justify-center transition-colors">
              <Plus size={10} />
            </span>
            Add Row
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Sales Quotation Table ────────────────────────────────────────────────────
type SalesQuotationRow = {
  id: number;
  quotationNo: string;
  quotationDate: string;
  customer: string;
  netAmount: number;
  addAll: boolean;
};

// ── Props now accept customerId driven from parent ──
function SalesQuotationTable({
  customerId,
  taxType,
  onCheck,
}: {
  customerId: number;
  taxType: string;
  onCheck: (quotationId: number, invoiceTaxTypeId: number, checked: boolean) => void;
}) {
  const pendingSalesQuotations = useSelector(
    (state: RootState) => state.deliveryNote?.pendingSalesQuotations ?? EMPTY_ARRAY
  );
  const loading = useSelector(
    (state: RootState) => state.deliveryNote?.pendingSalesQuotationsLoading ?? false
  );
  const error = useSelector(
    (state: RootState) => state.deliveryNote?.pendingSalesQuotationsError ?? EMPTY_NULL
  );

  // Local addAll toggle state keyed by SalesQuotationID
  const [addAllMap, setAddAllMap] = useState<Record<number, boolean>>({});

  // No self-dispatching useEffect — parent (handleCustomerChange) drives the fetch

  const rows: SalesQuotationRow[] = pendingSalesQuotations.map((q) => ({
    id: q.SalesQuotationID,
    quotationNo: q.QuotationNo,
    quotationDate: q.QuotationDate,
    customer: q.CustomerName ?? "",
    netAmount: q.NetAmount,
    addAll: addAllMap[q.SalesQuotationID] ?? false,
  }));

  const toggleAddAll = (id: number) => {
    const newChecked = !addAllMap[id];
    setAddAllMap((prev) => ({ ...prev, [id]: newChecked }));
    // Use the currently selected tax type (or 0 as fallback)
    const invoiceTaxTypeId = taxType ? Number(taxType) : 0;
    onCheck(id, invoiceTaxTypeId, newChecked);
  };

  return (
    <div className={sectionCls}>
      {/* Table header bar */}
      <div className={tableHeaderCls}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
            <ShoppingCart size={13} className="text-white" />
          </div>
          <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Pending Quotations</span>
        </div>
        {loading && <Loader2 size={14} className="animate-spin text-white/70" />}
      </div>

      <div className="px-5 py-4">
        {/* Error state */}
        {error && (
          <div className="flex items-center gap-2 px-4 py-2.5 mb-3 rounded-lg text-[12px] font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40">
            <AlertCircle size={13} />
            {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && rows.length === 0 && (
          <div className="flex items-center justify-center gap-2 py-8 text-[12px] text-slate-400 dark:text-slate-500">
            <Loader2 size={14} className="animate-spin text-[#004687] dark:text-blue-400" />
            Loading quotations…
          </div>
        )}

        {/* Empty state — show prompt when no customer selected yet */}
        {!loading && !error && rows.length === 0 && (
          <div className="flex items-center justify-center py-8 text-[12px] text-slate-400 dark:text-slate-500">
            {customerId === 0
              ? "Select a customer to load pending quotations."
              : "No pending quotations found."}
          </div>
        )}

        {/* Scrollable table */}
        {rows.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[640px] text-[12px] text-left border-collapse">
              <thead>
                <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                  <th className={cn(thCls, "text-left")}>Sales Quotation No.</th>
                  <th className={cn(thCls, "text-left")}>Sales Quotation Date</th>
                  <th className={cn(thCls, "text-left")}>Customer</th>
                  <th className={cn(thCls, "text-right")}>Net Amount</th>
                  <th className={cn(thCls, "text-center")}>Add All</th>
                  <th className={cn(thCls, "text-center")}>Select Items</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={cn(
                      "border-t border-slate-100 dark:border-slate-800 transition-colors",
                      idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/40 dark:bg-slate-800/50",
                      "hover:bg-sky-50/30 dark:hover:bg-blue-900/30"
                    )}
                  >
                    {/* Quotation No */}
                    <td className="px-3 py-2 font-semibold text-[#004687] dark:text-blue-400">
                      {row.quotationNo}
                    </td>

                    {/* Date */}
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                      {row.quotationDate}
                    </td>

                    {/* Customer */}
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-200 font-medium">
                      {row.customer || (
                        <span className="text-slate-300 dark:text-slate-600 italic">—</span>
                      )}
                    </td>

                    {/* Net Amount */}
                    <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-200 font-semibold font-mono tabular-nums">
                      {row.netAmount.toLocaleString()}
                    </td>

                    {/* Add All checkbox */}
                    <td className="px-3 py-2 text-center">
                      <div className="flex justify-center">
                        <div
                          className={checkBoxCls(row.addAll)}
                          onClick={() => toggleAddAll(row.id)}
                        >
                          {row.addAll && (
                            <Check size={10} className="text-white" strokeWidth={3} />
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Select Items */}
                    <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#004687]/10 dark:bg-blue-900/30 text-[#004687] dark:text-blue-400 hover:bg-[#004687]/15 dark:hover:bg-blue-900/40 transition-colors active:scale-95 cursor-pointer"
                        title="Select items from this quotation"
                      >
                        <ShoppingCart size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer count */}
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#004687] dark:text-blue-400">
            {rows.length} quotation{rows.length !== 1 ? "s" : ""}
          </span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500">
            Check &quot;Add All&quot; or click the cart icon to select items
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Sales Orders Table ───────────────────────────────────────────────────────
type SalesOrderRow = {
  id: number;
  soNo: string;
  soDate: string;
  customer: string;
  netAmount: number;
  addToDelivery: boolean;
};

// ── Props now accept customerId driven from parent ──
function SalesOrdersTable({
  customerId,
  onCheck,
}: {
  customerId: number;
  onCheck: (salesOrderId: number, checked: boolean) => void;
}) {
  const pendingSalesOrders = useSelector(
    (state: RootState) => state.deliveryNote?.pendingSalesOrders ?? EMPTY_ARRAY
  );
  const loading = useSelector(
    (state: RootState) => state.deliveryNote?.pendingSalesOrdersLoading ?? false
  );
  const error = useSelector(
    (state: RootState) => state.deliveryNote?.pendingSalesOrdersError ?? EMPTY_NULL
  );

  // Local addToDelivery toggle state keyed by SalesOrderID
  const [addToDeliveryMap, setAddToDeliveryMap] = useState<Record<number, boolean>>({});

  // No self-dispatching useEffect — parent (handleCustomerChange) drives the fetch

  const rows: SalesOrderRow[] = pendingSalesOrders.map((o) => ({
    id: o.SalesOrderID,
    soNo: o.SalesOrderNo,
    soDate: o.SalesOrderDate,
    customer: o.CustomerName ?? "",
    netAmount: o.NetAmount,
    addToDelivery: addToDeliveryMap[o.SalesOrderID] ?? false,
  }));

  const toggleAddToDelivery = (id: number) => {
    const newChecked = !addToDeliveryMap[id];
    setAddToDeliveryMap((prev) => ({ ...prev, [id]: newChecked }));
    onCheck(id, newChecked);
  };

  const selectedCount = rows.filter((r) => r.addToDelivery).length;

  return (
    <div className={sectionCls}>
      {/* Table header bar */}
      <div className={tableHeaderCls}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
            <ClipboardList size={13} className="text-white" />
          </div>
          <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Pending Sales Orders</span>
          {loading && (
            <Loader2 size={14} className="animate-spin text-white/70" />
          )}
        </div>
        {selectedCount > 0 && (
          <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">
            {selectedCount} selected
          </span>
        )}
      </div>

      <div className="px-5 py-4">
        {/* Error state */}
        {error && (
          <div className="flex items-center gap-2 px-4 py-2.5 mb-3 rounded-lg text-[12px] font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40">
            <AlertCircle size={13} />
            {error}
          </div>
        )}

        {/* Loading state */}
        {loading && rows.length === 0 && (
          <div className="flex items-center justify-center gap-2 py-8 text-[12px] text-slate-400 dark:text-slate-500">
            <Loader2 size={14} className="animate-spin text-[#004687] dark:text-blue-400" />
            Loading orders…
          </div>
        )}

        {/* Empty state — show prompt when no customer selected yet */}
        {!loading && !error && rows.length === 0 && (
          <div className="flex items-center justify-center py-8 text-[12px] text-slate-400 dark:text-slate-500">
            {customerId === 0
              ? "Select a customer to load pending sales orders."
              : "No pending sales orders found."}
          </div>
        )}

        {/* Scrollable table */}
        {rows.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[600px] text-[12px] text-left border-collapse">
              <thead>
                <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                  <th className={cn(thCls, "text-left")}>SO No</th>
                  <th className={cn(thCls, "text-left")}>SO Date</th>
                  <th className={cn(thCls, "text-left")}>Customer</th>
                  <th className={cn(thCls, "text-right")}>Net Amount</th>
                  <th className={cn(thCls, "text-center")}>Add To Delivery</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={cn(
                      "border-t border-slate-100 dark:border-slate-800 transition-colors",
                      idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/40 dark:bg-slate-800/50",
                      "hover:bg-sky-50/30 dark:hover:bg-blue-900/30",
                      row.addToDelivery && "ring-1 ring-inset ring-[#004687]/40 dark:ring-blue-500/40"
                    )}
                  >
                    {/* SO No */}
                    <td className="px-3 py-2 font-semibold text-[#004687] dark:text-blue-400">
                      {row.soNo}
                    </td>

                    {/* SO Date */}
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{row.soDate}</td>

                    {/* Customer */}
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-200 font-medium">
                      {row.customer || <span className="text-slate-300 dark:text-slate-600 italic">—</span>}
                    </td>

                    {/* Net Amount */}
                    <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-200 font-semibold font-mono tabular-nums">
                      {row.netAmount.toLocaleString(undefined, {
                        minimumFractionDigits: row.netAmount % 1 !== 0 ? 3 : 0,
                        maximumFractionDigits: 3,
                      })}
                    </td>

                    {/* Add To Delivery checkbox */}
                    <td className="px-3 py-2 text-center">
                      <div className="flex justify-center">
                        <div
                          className={cn(checkBoxCls(row.addToDelivery), "hover:scale-110")}
                          onClick={() => toggleAddToDelivery(row.id)}
                        >
                          {row.addToDelivery && (
                            <Check size={10} className="text-white" strokeWidth={3} />
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#004687] dark:text-blue-400">
            {rows.length} order{rows.length !== 1 ? "s" : ""}
          </span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500">
            Check &quot;Add To Delivery&quot; to include an order
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
interface SavedNoteData {
  dnNo: string;
  dnDate: string;
  customer: string;
  challanNo: string;
  store: string;
  salesman: string;
  amount: number;
  message: string;
  isUpdate?: boolean;
}

interface CreateDeliveryNoteProps {
  editId?: number; // when set the form loads this delivery note and submits via UpdateChanges
  onBack?: () => void;
  onSaveSuccess?: (note: SavedNoteData) => void;
}

const CreateDeliveryNote: React.FC<CreateDeliveryNoteProps> = ({ editId, onBack, onSaveSuccess }) => {
  const dispatch = useDispatch<AppDispatch>();
  const isEdit = !!editId;

  // ── Redux: document masters ──────────────────────────────────────────────────
  const documentMasters = useSelector((s: RootState) => s.deliveryNote?.documentMasters ?? EMPTY_ARRAY);
  const documentMastersLoading = useSelector((s: RootState) => s.deliveryNote?.documentMastersLoading ?? false);

  // ── Redux: default store ─────────────────────────────────────────────────────
  const defaultStore = useSelector((s: RootState) => s.deliveryNote?.defaultStore ?? EMPTY_NULL);
  const defaultStoreLoading = useSelector((s: RootState) => s.deliveryNote?.defaultStoreLoading ?? false);

  // ── Redux: stores (searchable dropdown) ──────────────────────────────────────
  const stores = useSelector((s: RootState) => s.deliveryNote?.stores ?? EMPTY_ARRAY);
  const storesLoading = useSelector((s: RootState) => s.deliveryNote?.storesLoading ?? false);

  // ── Redux: tax types ─────────────────────────────────────────────────────────
  const allInvoiceTaxTypes = useSelector((s: RootState) => s.deliveryNote?.allInvoiceTaxTypes ?? EMPTY_ARRAY);
  const allInvoiceTaxTypesLoading = useSelector((s: RootState) => s.deliveryNote?.allInvoiceTaxTypesLoading ?? false);

  // ── Redux: customers ─────────────────────────────────────────────────────────
  const customers = useSelector((s: RootState) => s.deliveryNote?.customers ?? EMPTY_ARRAY);
  const customersLoading = useSelector((s: RootState) => s.deliveryNote?.customersLoading ?? false);

  // ── Redux: salesmen ──────────────────────────────────────────────────────────
  const salesmen = useSelector((s: RootState) => s.deliveryNote?.salesmen ?? EMPTY_ARRAY);
  const salesmenLoading = useSelector((s: RootState) => s.deliveryNote?.salesmenLoading ?? false);

  // ── Redux: item details for opening stock ────────────────────────────────────
  const itemDetailsForOpeningStock = useSelector((s: RootState) => s.deliveryNote?.itemDetailsForOpeningStock ?? EMPTY_ARRAY);
  const itemDetailsForOpeningStockLoading = useSelector((s: RootState) => s.deliveryNote?.itemDetailsForOpeningStockLoading ?? false);

  // ── Redux: batch details ─────────────────────────────────────────────────────
  const batchDetailsLoading = useSelector((s: RootState) => s.deliveryNote?.batchDetailsLoading ?? false);

  // ── Redux: pending quotations (for QtnNos / QuotationID on submit) ───────────
  const pendingSalesQuotations = useSelector((s: RootState) => s.deliveryNote?.pendingSalesQuotations ?? EMPTY_ARRAY);

  // ── Redux: save delivery note ────────────────────────────────────────────────
  const saveDeliveryNoteLoading = useSelector((s: RootState) => s.deliveryNote?.saveDeliveryNoteLoading ?? false);
  const updateDeliveryNoteLoading = useSelector((s: RootState) => s.deliveryNote?.updateDeliveryNoteLoading ?? false);
  const submitting = saveDeliveryNoteLoading || updateDeliveryNoteLoading;

  // ── Redux: selected delivery note (edit mode) ────────────────────────────────
  const selectedDeliveryNote = useSelector((s: RootState) => s.deliveryNote?.selectedDeliveryNote ?? EMPTY_NULL);
  const selectedDeliveryNoteLoading = useSelector((s: RootState) => s.deliveryNote?.selectedDeliveryNoteLoading ?? false);
  const selectedDeliveryNoteError = useSelector((s: RootState) => s.deliveryNote?.selectedDeliveryNoteError ?? EMPTY_NULL);

  // Pick the default document (SetDefault === true) or fall back to the first one
  const defaultDoc = documentMasters.find((d) => d.SetDefault) ?? documentMasters[0] ?? null;

  // Prefilled field values derived from the API response
  const documentName = defaultDoc ? defaultDoc.DocumentName : "";
  const dnNo = isEdit
    ? selectedDeliveryNote?.DeliveryNoteNo ?? ""
    : defaultDoc ? `${defaultDoc.Prefix}-${defaultDoc.StartingNo}` : "";

  // ── Fetch on mount ───────────────────────────────────────────────────────────
  useEffect(() => {
    // Clear all Redux state from any previous session before fetching fresh data
    dispatch(clearPendingSalesQuotations());
    dispatch(clearPendingSalesOrders());
    dispatch(clearCustomers());
    dispatch(clearSalesmen());
    dispatch(clearAllInvoiceTaxTypes());
    dispatch(clearInvoiceTaxTypeDetails());
    dispatch(clearItemDetailsForOpeningStock());
    dispatch(clearBatchDetails());
    dispatch(clearStores());
    dispatch(clearSaveDeliveryNote());
    dispatch(clearSelectedDeliveryNote());
    dispatch(fetchDocumentMasters());
    dispatch(fetchDefaultStore());
    if (editId) dispatch(fetchSelectedDeliveryNote({ deliveryNoteID: editId }));
    return () => { dispatch(clearSelectedDeliveryNote()); };
  }, [dispatch, editId]);

  const [dnDate, setDnDate] = useState(getTodayFormatted());
  const [taxType, setTaxType] = useState("");

  // Called when the Tax Type combobox is opened — fires both API calls.
  const handleTaxTypeOpen = useCallback(() => {
    if (defaultDoc) {
      dispatch(fetchInvoiceTaxTypeDetails({ documentID: defaultDoc.DocumentID }));
      dispatch(fetchAllInvoiceTaxTypes({ taxMasterId: defaultDoc.TaxMasterID }));
    }
  }, [dispatch, defaultDoc]);

  // Edit mode: load tax types up-front so the saved Tax Type resolves to its label
  useEffect(() => {
    if (isEdit && defaultDoc) {
      dispatch(fetchAllInvoiceTaxTypes({ taxMasterId: defaultDoc.TaxMasterID }));
    }
  }, [dispatch, isEdit, defaultDoc?.TaxMasterID]); // eslint-disable-line react-hooks/exhaustive-deps

  const [challanNo, setChallanNo] = useState("");
  const [storeId, setStoreId] = useState<string>("");

  // Prefill storeId from defaultStore once it loads (create mode only — edit keeps the saved store)
  useEffect(() => {
    if (!isEdit && defaultStore?.StoreID) {
      setStoreId(String(defaultStore.StoreID));
    }
  }, [defaultStore, isEdit]);

  const handleStoreOpen = useCallback(() => {
    if (stores.length === 0) {
      dispatch(fetchStores());
    }
  }, [dispatch, stores.length]);

  const [customer, setCustomer] = useState("");
  const [salesman, setSalesman] = useState("");
  const [billingAddress, setBillingAddress] = useState("");

  const handleCustomerOpen = useCallback(() => {
    dispatch(fetchAllCustomers());
  }, [dispatch]);

  // ── Customer change: autofill billing address + fetch both pending tables ──
  const handleCustomerChange = useCallback((customerId: string) => {
    setCustomer(customerId);

    // Autofill billing address from the already-loaded customers list
    const selected = customers.find((c) => String(c.CustomerID) === customerId);
    setBillingAddress(selected?.CustomerAddress ?? "");

    // Fetch pending quotations and orders filtered by the selected customer
    const numericId = Number(customerId);
    dispatch(fetchPendingSalesQuotations({ customerId: numericId, deliveryNoteId: editId ?? 0 }));
    dispatch(fetchPendingSalesOrders({ customerId: numericId, deliveryNoteId: editId ?? 0 }));
  }, [dispatch, customers, editId]);

  const handleSalesmanOpen = useCallback(() => {
    dispatch(fetchSalesmen());
  }, [dispatch]);

  const handleItemFieldOpen = useCallback(() => {
    if (itemDetailsForOpeningStock.length === 0) {
      dispatch(fetchItemDetailsForOpeningStock());
    }
  }, [dispatch, itemDetailsForOpeningStock.length]);

  const [lineItems, setLineItems] = useState<LineItem[]>([
    { id: 1, itemId: null, barcode: "", itemCode: "", item: "", description: "", store: "", sqQty: "", quantity: "", sRate: "", discountPct: "", discount: "", taxPct: "", taxAmt: "", netAmount: "", vatPct: "", cessPct: "", vatAmt: "", cessAmt: "" },
  ]);
  const [nextId, setNextId] = useState(2);

  const [remarks, setRemarks] = useState("");
  const [billwiseDiscountPct, setBillwiseDiscountPct] = useState("0");
  const [roundOff, setRoundOff] = useState("0.000");
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  const handleAddRow = useCallback(() => {
    setLineItems((prev) => [
      ...prev,
      { id: nextId, itemId: null, barcode: "", itemCode: "", item: "", description: "", store: "", sqQty: "", quantity: "", sRate: "", discountPct: "", discount: "", taxPct: "", taxAmt: "", netAmount: "", vatPct: "", cessPct: "", vatAmt: "", cessAmt: "" },
    ]);
    setNextId((n) => n + 1);
  }, [nextId]);

  const handleRemoveRow = useCallback((id: number) => {
    setLineItems((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const handleUpdateRow = useCallback((id: number, field: keyof LineItem, value: string | number | null) => {
    setLineItems((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  }, []);

  // Show a warning toast when user tries to open the item combobox without a tax type
  const handleTaxTypeMissing = useCallback(() => {
    if (!taxType) {
      setToast({ message: "Please select tax type before selecting item.", type: "warning" });
    }
  }, [taxType]);

  // Called when user picks an item from the combobox — guard, fetch batch details, prefill row
  const handleItemSelect = useCallback(async (rowId: number, selected: ItemDetailsForOpeningStock) => {
    if (!taxType) {
      setToast({ message: "Please select tax type before selecting item.", type: "warning" });
      return;
    }

    // Prefill basic identity fields from the item master immediately
    handleUpdateRow(rowId, "itemId", selected.ItemID);
    handleUpdateRow(rowId, "item", selected.ItemName);
    handleUpdateRow(rowId, "itemCode", selected.ItemCode ?? "");
    handleUpdateRow(rowId, "description", selected.Description ?? "");

    // Fetch batch details
    const storeId = defaultStore?.StoreID ?? 0;
    const result = await dispatch(
      fetchBatchDetails({
        itemId: selected.ItemID,
        itemCode: selected.ItemCode ?? "",
        invoiceTaxTypeId: Number(taxType),
        storeId,
      })
    );

    if (fetchBatchDetails.fulfilled.match(result)) {
      const batch: BatchDetail | undefined = result.payload.Table?.[0];
      const storeRow = result.payload.Table1?.[0];

      if (batch) {
        // ── Identity / descriptive fields ───────────────────────────────────
        if (batch.Barcode) handleUpdateRow(rowId, "barcode", batch.Barcode);
        if (batch.ItemCode) handleUpdateRow(rowId, "itemCode", batch.ItemCode);
        if (batch.ItemName) handleUpdateRow(rowId, "item", batch.ItemName);
        if (batch.Description) handleUpdateRow(rowId, "description", batch.Description);

        // ── Store from Table1 ────────────────────────────────────────────────
        if (storeRow?.StoreName) handleUpdateRow(rowId, "store", storeRow.StoreName);

        // ── Rates & tax percentages ──────────────────────────────────────────
        const sRate = batch.SalesRate ?? 0;
        const taxPct = batch.TaxValue ?? 0;
        const vatPct = batch.VAT ?? 0;
        const cessPct = batch.CESS ?? 0;

        handleUpdateRow(rowId, "sRate", String(sRate));
        handleUpdateRow(rowId, "taxPct", String(taxPct));
        handleUpdateRow(rowId, "vatPct", String(vatPct));
        handleUpdateRow(rowId, "cessPct", String(cessPct));

        // ── Available stock qty from Table1 ──────────────────────────────────
        if (storeRow?.CurrentQuantity != null)
          handleUpdateRow(rowId, "sqQty", String(storeRow.CurrentQuantity));

        // ── Derived amounts (based on qty = 1 until user edits quantity) ─────
        const qty = 1;
        const discPct = 0;
        const discount = parseFloat(((qty * sRate * discPct) / 100).toFixed(3));
        const taxAmt = parseFloat(((qty * sRate * taxPct) / 100).toFixed(3));
        const vatAmt = parseFloat(((qty * sRate * vatPct) / 100).toFixed(3));
        const cessAmt = parseFloat(((qty * sRate * cessPct) / 100).toFixed(3));
        const netAmt = parseFloat((qty * sRate - discount + taxAmt).toFixed(3));

        handleUpdateRow(rowId, "discount", String(discount));
        handleUpdateRow(rowId, "taxAmt", String(taxAmt));
        handleUpdateRow(rowId, "vatAmt", String(vatAmt));
        handleUpdateRow(rowId, "cessAmt", String(cessAmt));
        handleUpdateRow(rowId, "netAmount", String(netAmt));
      }
    }
  }, [taxType, defaultStore, dispatch, handleUpdateRow]);

  // ── Helper: convert QtnDetailsForDN[] → LineItem[] ──────────────────────────
  const mapQtnToLineItems = useCallback(
    (details: QtnDetailsForDN[], startId: number): LineItem[] => {
      return details.map((d, i) => ({
        id: startId + i,
        itemId: d.ItemID,
        barcode: d.BarCode ?? "",
        itemCode: d.ItemCode ?? "",
        item: d.ItemName ?? "",
        description: d.ItemDescription ?? "",
        store: d.StoreName ?? "",
        sqQty: String(d.SQQty ?? ""),
        quantity: String(d.Quantity ?? ""),
        sRate: String(d.SalesRate ?? ""),
        discountPct: String(d.DiscountPercentage ?? ""),
        discount: String(d.DiscountAmount ?? ""),
        taxPct: String(d.TaxValue ?? ""),
        taxAmt: "0",
        netAmount: "0",
        vatPct: String(d.VAT ?? ""),
        cessPct: String(d.CESS ?? ""),
        vatAmt: "0",
        cessAmt: "0",
      }));
    },
    []
  );

  // ── Helper: convert SalesOrderDetail[] → LineItem[] ──────────────────────────
  const mapSOToLineItems = useCallback(
    (details: SalesOrderDetail[], startId: number): LineItem[] => {
      return details.map((d, i) => ({
        id: startId + i,
        itemId: d.ItemID,
        barcode: d.Barcode ?? "",
        itemCode: d.ItemCode ?? "",
        item: d.ItemName ?? "",
        description: d.ItemDescription ?? "",
        store: d.ItemStoreName ?? "",
        sqQty: String(d.SQQty ?? ""),
        quantity: String(d.Quantity ?? ""),
        sRate: String(d.SalesRate ?? ""),
        discountPct: String(d.DiscountPercentage ?? ""),
        discount: String(d.DiscountAmount ?? ""),
        taxPct: String(d.TaxPercentage ?? ""),
        taxAmt: String(d.TaxRate ?? 0),
        netAmount: String(d.Amount ?? ""),
        vatPct: String(d.VATPer ?? ""),
        cessPct: String(d.CESSPer ?? ""),
        vatAmt: String(d.VATAmt ?? ""),
        cessAmt: String(d.CESSAmt ?? ""),
      }));
    },
    []
  );

  // ── Called when user checks/unchecks "Add All" on a quotation row ────────────
  const handleQuotationCheck = useCallback(
    async (quotationId: number, invoiceTaxTypeId: number, checked: boolean) => {
      if (!checked) return; // unchecking → do nothing (keep existing rows)
      const result = await dispatch(
        fetchQtnDetailsForDN({ quotationMID: quotationId, invoiceTaxTypeID: invoiceTaxTypeId })
      );
      if (fetchQtnDetailsForDN.fulfilled.match(result)) {
        const newRows = mapQtnToLineItems(result.payload, nextId);
        if (newRows.length > 0) {
          setLineItems((prev) => {
            // Remove the single blank placeholder row if it is the only row and still empty
            const isPlaceholder =
              prev.length === 1 &&
              !prev[0].itemId &&
              !prev[0].barcode &&
              !prev[0].item;
            return isPlaceholder ? newRows : [...prev, ...newRows];
          });
          setNextId((n) => n + newRows.length);
        }
      }
    },
    [dispatch, mapQtnToLineItems, nextId]
  );

  // ── Called when user checks/unchecks "Add To Delivery" on a sales order row ──
  const handleSalesOrderCheck = useCallback(
    async (salesOrderId: number, checked: boolean) => {
      if (!checked) return;
      const result = await dispatch(fetchSelectedSalesOrder({ salesOrderID: salesOrderId }));
      if (fetchSelectedSalesOrder.fulfilled.match(result)) {
        const so = result.payload;
        // Fill the amount summary section from the sales order response
        setBillwiseDiscountPct(String(so.BillwiseDiscountPer ?? 0));
        setRoundOff((so.RoundOffAmount ?? 0).toFixed(3));
        const details = so.LstSalesOrderDetails ?? [];
        const newRows = mapSOToLineItems(details, nextId);
        if (newRows.length > 0) {
          setLineItems((prev) => {
            const isPlaceholder =
              prev.length === 1 &&
              !prev[0].itemId &&
              !prev[0].barcode &&
              !prev[0].item;
            return isPlaceholder ? newRows : [...prev, ...newRows];
          });
          setNextId((n) => n + newRows.length);
        }
      }
    },
    [dispatch, mapSOToLineItems, nextId]
  );

  // ── Edit mode: original detail rows keyed by LineItem id (keeps IDs the form doesn't show) ──
  const originalDetailsRef = useRef<Map<number, SelectedDeliveryNoteDetail>>(new Map());

  const hydrateFromNote = useCallback((n: SelectedDeliveryNote) => {
    setDnDate(formatDnDate(n.DeliveryNoteDate));
    setTaxType(n.InvoiceTaxTypeID ? String(n.InvoiceTaxTypeID) : "");
    setChallanNo(n.DeliveryChallanNo ?? "");
    setStoreId(n.StoreID ? String(n.StoreID) : "");
    setCustomer(n.CustomerID ? String(n.CustomerID) : "");
    setSalesman(n.SalesmanID ? String(n.SalesmanID) : "");
    setBillingAddress(n.BillingAddress ?? "");
    setRemarks(n.Remarks ?? "");
    setBillwiseDiscountPct(String(n.BillwiseDiscountPer ?? 0));
    setRoundOff((n.RoundOffAmount ?? 0).toFixed(3));

    originalDetailsRef.current = new Map();
    const rows: LineItem[] = (n.LstDeliveryNoteDetails ?? []).map((d, i) => {
      const id = i + 1;
      originalDetailsRef.current.set(id, d);
      return {
        id,
        itemId: d.ItemID,
        barcode: d.Barcode ?? "",
        itemCode: d.ItemCode ?? "",
        item: d.ItemName ?? "",
        description: d.ItemDescription ?? "",
        store: d.ItemStoreName ?? "",
        sqQty: String(d.SOQty ?? d.SQQty ?? ""),
        quantity: String(d.Quantity ?? ""),
        sRate: String(d.SalesRate ?? ""),
        discountPct: String(d.DiscountPercentage ?? ""),
        discount: String(d.DiscountAmount ?? ""),
        taxPct: String(d.TaxPercentage ?? ""),
        taxAmt: String(d.TaxRate ?? 0),
        netAmount: String(d.Amount ?? ""),
        vatPct: String(d.VATPer ?? ""),
        cessPct: String(d.CESSPer ?? ""),
        vatAmt: String(d.VATAmt ?? ""),
        cessAmt: String(d.CESSAmt ?? ""),
      };
    });
    if (rows.length > 0) {
      setLineItems(rows);
      setNextId(rows.length + 1);
    }

    // Dropdown lists so the saved customer / salesman / store resolve to labels
    dispatch(fetchAllCustomers());
    dispatch(fetchSalesmen());
    dispatch(fetchStores());
    // Pending quotations / orders for this customer, including those already on this note
    if (n.CustomerID) {
      dispatch(fetchPendingSalesQuotations({ customerId: n.CustomerID, deliveryNoteId: n.DeliveryNoteID }));
      dispatch(fetchPendingSalesOrders({ customerId: n.CustomerID, deliveryNoteId: n.DeliveryNoteID }));
    }
  }, [dispatch]);

  // Hydrate once per loaded note
  const hydratedForRef = useRef<number | null>(null);
  useEffect(() => {
    if (!editId || !selectedDeliveryNote || selectedDeliveryNote.DeliveryNoteID !== editId) return;
    if (hydratedForRef.current === editId) return;
    hydratedForRef.current = editId;
    hydrateFromNote(selectedDeliveryNote);
  }, [editId, selectedDeliveryNote, hydrateFromNote]);

  useEffect(() => {
    if (selectedDeliveryNoteError) {
      setToast({ message: selectedDeliveryNoteError, type: "error" });
    }
  }, [selectedDeliveryNoteError]);

  const subtotal = lineItems.reduce((sum, r) => sum + (parseFloat(r.quantity) || 0) * (parseFloat(r.sRate) || 0), 0);
  const totalTaxAmt = lineItems.reduce((sum, r) => sum + (parseFloat(r.taxAmt) || 0), 0);
  const discountAmt = subtotal * (parseFloat(billwiseDiscountPct) / 100 || 0);
  const netAmount = subtotal - discountAmt + totalTaxAmt + (parseFloat(roundOff) || 0);

  const handleSubmit = useCallback(async () => {
    // ── Validation ────────────────────────────────────────────────────────────
    if (!taxType) {
      setToast({ message: "Please select a tax type.", type: "warning" });
      return;
    }
    if (!challanNo.trim()) {
      setToast({ message: "Please enter a challan number.", type: "warning" });
      return;
    }
    if (!storeId) {
      setToast({ message: "Please select a store.", type: "warning" });
      return;
    }
    if (!customer) {
      setToast({ message: "Please select a customer.", type: "warning" });
      return;
    }
    if (!salesman) {
      setToast({ message: "Please select a salesman.", type: "warning" });
      return;
    }
    const validItems = lineItems.filter((r) => r.itemId !== null && r.quantity !== "" && r.sRate !== "");
    if (validItems.length === 0) {
      setToast({ message: "Please add at least one item with quantity and rate.", type: "warning" });
      return;
    }

    // ── Derived lookups ───────────────────────────────────────────────────────
    const selectedCustomer = customers.find((c) => String(c.CustomerID) === customer);
    const selectedSalesman = salesmen.find((s) => String(s.SalesAgentID) === salesman);
    const selectedStore    = stores.length > 0
      ? stores.find((s) => String(s.StoreID) === storeId)
      : defaultStore?.StoreID === Number(storeId) ? defaultStore : null;
    const selectedTaxType  = allInvoiceTaxTypes.find((t) => String(t.InvoiceTaxTypeID) === taxType);
    const checkedQuotations = pendingSalesQuotations.filter((q) => q.SalesQuotationID > 0);

    // ── Totals ────────────────────────────────────────────────────────────────
    const fmt3 = (n: number) => n.toFixed(3);
    const totalQty      = validItems.reduce((s, r) => s + (parseFloat(r.quantity) || 0), 0);
    const grossAmt      = validItems.reduce((s, r) => s + (parseFloat(r.quantity) || 0) * (parseFloat(r.sRate) || 0), 0);
    const totalDiscount = validItems.reduce((s, r) => s + (parseFloat(r.discount) || 0), 0);
    const totalTax      = validItems.reduce((s, r) => s + (parseFloat(r.taxAmt) || 0), 0);
    const totalSGST     = validItems.reduce((s, r) => s + (parseFloat(r.taxAmt) || 0) / 2, 0);
    const totalCGST     = totalSGST;
    const totalVAT      = validItems.reduce((s, r) => s + (parseFloat(r.vatAmt) || 0), 0);
    const totalCESS     = validItems.reduce((s, r) => s + (parseFloat(r.cessAmt) || 0), 0);
    const discAmt       = grossAmt * (parseFloat(billwiseDiscountPct) / 100 || 0);
    const preNet        = grossAmt - discAmt;
    const netAmt        = preNet + totalTax + (parseFloat(roundOff) || 0);

    const nowISO = new Date().toISOString();

    // ── Line items → DeliveryNoteDetail[] ────────────────────────────────────
    const details: DeliveryNoteDetail[] = validItems.map((r, idx) => {
      const qty      = parseFloat(r.quantity) || 0;
      const rate     = parseFloat(r.sRate) || 0;
      const discPct  = parseFloat(r.discountPct) || 0;
      const discAmt  = parseFloat(r.discount) || 0;
      const taxPct   = parseFloat(r.taxPct) || 0;
      const taxAmt   = parseFloat(r.taxAmt) || 0;
      const vatPct   = parseFloat(r.vatPct) || 0;
      const vatAmt   = parseFloat(r.vatAmt) || 0;
      const cessPct  = parseFloat(r.cessPct) || 0;
      const cessAmt  = parseFloat(r.cessAmt) || 0;
      const gross    = qty * rate;
      const sgst     = taxAmt / 2;
      const cgst     = sgst;
      const orig     = originalDetailsRef.current.get(r.id);

      return {
        ...(isEdit ? { DeliveryNoteTID: orig?.DeliveryNoteTID ?? 0, DeliveryNoteMID: editId } : {}),
        SalesOrderTID:        orig?.SalesOrderTID ?? 0,
        SalesOrderMID:        orig?.SalesOrderMID ?? 0,
        SalesOrderM:          null,
        SalesQuotationMID:    orig?.SalesQuotationMID ?? 0,
        SalesQuotationTID:    orig?.SalesQuotationTID ?? 0,
        CompanyID:            1,
        CompanyM:             null,
        ItemID:               r.itemId ?? 0,
        ItemM:                null,
        ItemDescription:      r.description || null,
        BatchID:              0,
        ItemBatchM:           null,
        Quantity:             qty,
        UnitMultiplier:       orig?.UnitMultiplier ?? 1,
        SalesRate:            fmt3(rate),
        DiscountPercentage:   discPct,
        DiscountAmount:       fmt3(discAmt),
        SalesUnitID:          orig?.SalesUnitID ?? 1,
        SGSTPer:              taxPct > 0 ? taxPct / 2 : null,
        CGSTPer:              taxPct > 0 ? taxPct / 2 : null,
        IGSTPer:              null,
        UTGSTPer:             null,
        CESSPer:              cessPct > 0 ? cessPct : null,
        VATPer:               vatPct > 0 ? vatPct : null,
        SGSTAmt:              fmt3(sgst),
        CGSTAmt:              fmt3(cgst),
        IGSTAmt:              0,
        UTGSTAmt:             0,
        CESSAmt:              cessAmt,
        VATAmt:               vatAmt,
        TaxID:                null,
        AccTaxM:              null,
        TaxPercentage:        taxPct,
        TaxRate:              fmt3(taxAmt),
        ServiceTaxID:         null,
        ServiceTax:           null,
        ServiceTaxPercentage: null,
        Amount:               fmt3(gross - discAmt + taxAmt),
        BranchID:             null,
        FinYearID:            null,
        Status:               false,
        UserID:               0,
        EntryDate:            "0001-01-01T00:00:00",
        ModifiedUserID:       null,
        ModifiedDate:         null,
        SalesOrderTGuid:      "00000000-0000-0000-0000-000000000000",
        SoldQuantity:         0,
        InvoicedQty:          null,
        SpecID:               null,
        Specifications:       null,
        CompanyName:          null,
        ItemName:             r.item || null,
        ItemCode:             r.itemCode || null,
        ItemStoreName:        r.store || null,
        SizeName:             null,
        DesignName:           null,
        DesignCode:           null,
        ImagePath:            null,
        SlNo:                 idx + 1,
        Barcode:              r.barcode || null,
        StockTypeID:          orig?.StockTypeID ?? 0,
        BatchName:            null,
        SQQty:                parseFloat(r.sqQty) || 0,
        SOQty:                parseFloat(r.sqQty) || 0,
        ItemLength:           null,
        ItemBreadth:          null,
        ItemSqrMeter:         null,
        SalesUnit:            null,
        GrossAmount:          fmt3(gross),
        CustomerCode:         null,
        RateBasedOnID:        0,
        RateOn:               null,
        SqmQuantity:          null,
        PileHeight:           null,
        Spec:                 null,
        InvDtlCount:          0,
        InvQty:               0,
        PackingItemCount:     0,
        StoreID:              Number(storeId) || 0,
        SplittedDiscAmt:      0,
        Label:                `${nowISO} # ${dnNo}`,
      };
    });

    // ── Master payload → DeliveryNoteM ────────────────────────────────────────
    const payload: DeliveryNoteM = {
      DeliveryNoteID:              editId ?? 0,
      DeliveryNoteNo:              dnNo,
      DeliveryNoteDateStr:         dnDate,
      DeliveryNoteDate:            nowISO,
      DocumentID:                  (isEdit ? selectedDeliveryNote?.DocumentID : undefined) ?? defaultDoc?.DocumentID ?? 0,
      DocumentName:                defaultDoc?.DocumentName ?? null,
      CustomerID:                  Number(customer),
      CustomerName:                selectedCustomer?.CustomerName ?? null,
      StoreID:                     Number(storeId),
      StoreName:                   selectedStore?.StoreName ?? null,
      InvoiceTaxTypeID:            Number(taxType),
      InvoiceTaxType:              selectedTaxType?.InvoiceTaxType ?? null,
      TaxMasterID:                 defaultDoc?.TaxMasterID ?? 1,
      IsGST:                       defaultDoc?.IsGST ?? false,
      SalesmanID:                  Number(salesman) || 0,
      Salesman:                    selectedSalesman?.Name ?? null,
      PaymentTypeID:               (isEdit ? selectedDeliveryNote?.PaymentTypeID : undefined) ?? 1,
      PaymentTypeName:             (isEdit ? selectedDeliveryNote?.PaymentTypeName : undefined) ?? "Cash",
      CurrencyID:                  selectedCustomer?.CurrencyID ?? (isEdit ? selectedDeliveryNote?.CurrencyID || 4 : 4),
      Currency:                    selectedCustomer?.Currency ?? null,
      DeliveryChallanNo:           challanNo || null,
      BillingAddress:              billingAddress || null,
      QtnNos:                      checkedQuotations.map((q) => q.QuotationNo).join(", ") || null,
      QuotationID:                 checkedQuotations[0]?.SalesQuotationID ?? 0,
      BillwiseDiscountPer:         parseFloat(billwiseDiscountPct) || 0,
      BillwiseDiscountAmt:         fmt3(discAmt),
      BillwiseDiscountAmtBase:     "0.000",
      GrossAmount:                 fmt3(grossAmt),
      GrossAmountBase:             "0.000",
      TotalDiscount:               fmt3(totalDiscount),
      TotalDiscountBase:           "0.000",
      TotalTax:                    fmt3(totalTax),
      TotalTaxBase:                "0.000",
      TotalSGSTAmt:                totalSGST,
      TotalCGSTAmt:                totalCGST,
      TotalIGSTAmt:                0,
      TotalUTGSTAmt:               0,
      TotalCESSAmt:                totalCESS,
      TotalVATAmount:              totalVAT,
      OtherAdditionalAmount:       "0.000",
      OtherAdditionalAmountBase:   "0.000",
      OtherDeductionAmount:        "0.000",
      OtherDeductionAmountBase:    "0.000",
      PreNetAmount:                fmt3(preNet),
      PreNetAmountBase:            "0.000",
      NetAmount:                   fmt3(netAmt),
      NetAmountBase:               "0.000",
      NetTotal:                    fmt3(netAmt),
      NetTotalBase:                "0.000",
      TotalQuantity:               fmt3(totalQty),
      TaxPercHead:                 "Tax %",
      TaxAmountHead:               "Tax Amt",
      CategoryID:                  null,
      CategoryName:                null,
      SubCategoryID:               null,
      SubCategoryName:             null,
      ChequeDate:                  null,
      DocumentUpload:              null,
      LstDeliveryNoteDetails:      details,
      LstDeliveryNoteAdditionalDetails: [],
    };

    // ── Dispatch ──────────────────────────────────────────────────────────────
    // ── Update (edit mode) → DeliveryNote/UpdateChanges ──────────────────────
    if (isEdit) {
      if (!selectedDeliveryNote) {
        setToast({ message: "Delivery note is still loading. Please try again.", type: "warning" });
        return;
      }
      const n = selectedDeliveryNote;
      const r3 = (v: number) => Number(v.toFixed(3));
      const num = (v: string) => parseFloat(v) || 0;

      // Detail rows: same shape as GetSelectedDeliveryNote (incl. LstDNSubItemsDetails / LstDeliveryNoteOutDetails)
      const updDetails: SelectedDeliveryNoteDetail[] = validItems.map((r, idx) => {
        const qty     = num(r.quantity);
        const rate    = num(r.sRate);
        const rowDisc = num(r.discount);
        const taxPct  = num(r.taxPct);
        const rowTax  = num(r.taxAmt);
        const vatPct  = num(r.vatPct);
        const cessPct = num(r.cessPct);
        const gross   = qty * rate;

        const base: SelectedDeliveryNoteDetail = originalDetailsRef.current.get(r.id) ?? {
          DeliveryNoteTID: 0,
          DeliveryNoteMID: n.DeliveryNoteID,
          DeliveryNoteM: null,
          SalesQuotationMID: null,
          SalesQuotationTID: null,
          SalesOrderMID: null,
          SalesOrderTID: null,
          ItemID: r.itemId ?? 0,
          ItemM: null,
          ItemDescription: null,
          Quantity: 0,
          UnitMultiplier: 1,
          SalesRate: 0,
          DiscountPercentage: 0,
          DiscountAmount: 0,
          SalesUnitID: 1,
          StoreID: Number(storeId) || 0,
          SGSTPer: null, CGSTPer: null, IGSTPer: null, UTGSTPer: null, CESSPer: null, VATPer: null,
          SGSTAmt: 0, CGSTAmt: 0, IGSTAmt: 0, UTGSTAmt: 0, CESSAmt: 0, VATAmt: 0,
          TaxID: null,
          AccTaxM: null,
          TaxPercentage: 0,
          TaxRate: 0,
          ServiceTaxID: null,
          ServiceTax: null,
          ServiceTaxPercentage: null,
          Amount: 0,
          Returned: false,
          ReturnQty: 0,
          CompanyID: n.CompanyID || 1,
          BranchID: n.BranchID || 1,
          FinYearID: n.FinYearID || 1,
          Status: false,
          UserID: n.UserID || 1,
          EntryDate: "0001-01-01T00:00:00",
          ModifiedUserID: null,
          ModifiedDate: null,
          DTGuid: "00000000-0000-0000-0000-000000000000",
          StockConsumed: false,
          SoldQuantity: 0,
          SalesTID: null,
          DNCompleted: null,
          IsNonStockItem: false,
          StockVerifiedDate: null,
          StockVerifiedUserID: null,
          SplittedDiscAmt: null,
          BaseSalesRate: null,
          LstDNSubItemsDetails: [],
          LstDeliveryNoteOutDetails: [],
          ItemName: null,
          ItemCode: null,
          ItemStoreName: null,
          SlNo: 0,
          Barcode: null,
          StockTypeID: 0,
          BatchName: null,
          SOQty: null,
          SQQty: null,
          DNQty: null,
          BalanceQty: null,
          SalesUnit: null,
          ExactStockCheck: false,
        };

        return {
          ...base,
          DeliveryNoteMID:    n.DeliveryNoteID,
          ItemID:             r.itemId ?? base.ItemID,
          ItemDescription:    r.description || null,
          Quantity:           qty,
          SalesRate:          rate,
          DiscountPercentage: num(r.discountPct),
          DiscountAmount:     rowDisc,
          StoreID:            Number(storeId) || base.StoreID,
          SGSTPer:            taxPct > 0 ? taxPct / 2 : null,
          CGSTPer:            taxPct > 0 ? taxPct / 2 : null,
          CESSPer:            cessPct > 0 ? cessPct : null,
          VATPer:             vatPct > 0 ? vatPct : null,
          SGSTAmt:            r3(rowTax / 2),
          CGSTAmt:            r3(rowTax / 2),
          CESSAmt:            num(r.cessAmt),
          VATAmt:             num(r.vatAmt),
          TaxPercentage:      taxPct,
          TaxRate:            r3(rowTax),
          Amount:             r3(gross - rowDisc + rowTax),
          ItemName:           r.item || base.ItemName,
          ItemCode:           r.itemCode || base.ItemCode,
          ItemStoreName:      r.store || base.ItemStoreName,
          Barcode:            r.barcode || null,
          SlNo:               idx + 1,
        };
      });

      // Master: start from the loaded note so every key/datatype matches, then override edited values
      const updPayload: UpdateDeliveryNotePayload = {
        ...n,
        DeliveryNoteDateStr:   dnDate,
        DocumentUpload:        null,
        DeliveryChallanNo:     challanNo || null,
        BillingAddress:        billingAddress || null,
        Remarks:               remarks || null,
        CustomerID:            Number(customer),
        StoreID:               Number(storeId),
        StoreName:             selectedStore?.StoreName ?? n.StoreName,
        SalesmanID:            Number(salesman) || 0,
        Salesman:              selectedSalesman?.Name ?? n.Salesman,
        InvoiceTaxTypeID:      Number(taxType),
        InvoiceTaxType:        selectedTaxType?.InvoiceTaxType ?? n.InvoiceTaxType,
        TotalQuantity:         r3(totalQty),
        GrossAmount:           r3(grossAmt),
        TotalDiscount:         r3(totalDiscount),
        TotalTax:              r3(totalTax),
        TotalSGSTAmt:          r3(totalSGST),
        TotalCGSTAmt:          r3(totalCGST),
        TotalIGSTAmt:          0,
        TotalUTGSTAmt:         0,
        TotalCESSAmt:          r3(totalCESS),
        TotalVATAmount:        r3(totalVAT),
        BillwiseDiscountPer:   parseFloat(billwiseDiscountPct) || 0,
        BillwiseDiscountAmt:   r3(discAmt),
        RoundOffAmount:        parseFloat(roundOff) || 0,
        NetAmount:             r3(netAmt),
        LstDeliveryNoteDetails: updDetails,
      };

      const updateResult = await dispatch(updateDeliveryNote({ payload: updPayload }));
      if (updateDeliveryNote.fulfilled.match(updateResult)) {
        onSaveSuccess?.({
          dnNo: updateResult.payload.Info || dnNo,
          dnDate,
          customer: selectedCustomer?.CustomerName ?? "",
          challanNo: challanNo || "—",
          store: selectedStore?.StoreName ?? "—",
          salesman: selectedSalesman?.Name ?? "—",
          amount: netAmt,
          message: updateResult.payload.Message || "Delivery note updated successfully.",
          isUpdate: true,
        });
        onBack?.();
      } else {
        const errMsg = typeof updateResult.payload === "string"
          ? updateResult.payload
          : "Failed to update delivery note. Please try again.";
        setToast({ message: errMsg, type: "error" });
      }
      return;
    }

    // ── Create → DeliveryNote/SaveChanges ────────────────────────────────────
    const result = await dispatch(saveDeliveryNote({ payload }));

    if (saveDeliveryNote.fulfilled.match(result)) {
      const message = result.payload.Message || "Delivery note saved successfully.";
      onSaveSuccess?.({
        dnNo,
        dnDate,
        customer: selectedCustomer?.CustomerName ?? "",
        challanNo: challanNo || "—",
        store: selectedStore?.StoreName ?? "—",
        salesman: selectedSalesman?.Name ?? "—",
        amount: netAmt,
        message,
      });
      onBack?.();
    } else {
      const errMsg = typeof result.payload === "string"
        ? result.payload
        : "Failed to save delivery note. Please try again.";
      setToast({ message: errMsg, type: "error" });
    }
  }, [
    customer, taxType, storeId, salesman, lineItems, billingAddress, remarks,
    billwiseDiscountPct, roundOff, dnNo, dnDate, challanNo,
    customers, salesmen, stores, defaultStore, allInvoiceTaxTypes,
    pendingSalesQuotations, defaultDoc, dispatch, onSaveSuccess, onBack,
    isEdit, editId, selectedDeliveryNote,
  ]);

  const handleClear = () => {
    // Edit mode: reset the form back to the saved note instead of wiping it
    if (isEdit && selectedDeliveryNote) {
      hydrateFromNote(selectedDeliveryNote);
      return;
    }
    setTaxType("");
    setChallanNo("");
    setStoreId(defaultStore?.StoreID ? String(defaultStore.StoreID) : "");
    setCustomer("");
    setSalesman("");
    setBillingAddress("");
    setLineItems([{ id: 1, itemId: null, barcode: "", itemCode: "", item: "", description: "", store: "", sqQty: "", quantity: "", sRate: "", discountPct: "", discount: "", taxPct: "", taxAmt: "", netAmount: "", vatPct: "", cessPct: "", vatAmt: "", cessAmt: "" }]);
    setNextId(2);
    setRemarks("");
    setBillwiseDiscountPct("0");
    setRoundOff("0.000");
  };

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* ── Page Header ── */}
      <PageHeader
        title="Delivery Note"
        subtitle={isEdit ? "Edit Delivery Note" : "Create Delivery Note"}
        icon={<ClipboardList size={16} className="text-white" />}
        createButtonLabel="Delivery Note List"
        onCreateClick={() => onBack?.()}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">

          {/* ── Section 1: General ── */}
          <SectionCard title="Delivery Note Information" icon={FileText}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <FieldLabel icon={FileText} label="Document" />
                <InputField
                  placeholder={documentMastersLoading ? "Loading…" : "Document"}
                  value={documentName}
                  readOnly
                />
              </div>
              <div>
                <FieldLabel icon={Hash} label="DeliveryNote No." />
                <InputField
                  placeholder={documentMastersLoading ? "Loading…" : "DN No."}
                  value={dnNo}
                  readOnly
                  className="font-mono font-semibold text-[#004687] dark:text-blue-400"
                />
              </div>
              <div>
                <FieldLabel icon={Calendar} label="DeliveryNote Date" />
                <InputField placeholder="DN Date" value={dnDate} readOnly />
              </div>
              <div>
                <FieldLabel icon={Receipt} label="Tax Type" />
                <SearchableCombobox
                  value={taxType}
                  onChange={setTaxType}
                  loading={allInvoiceTaxTypesLoading}
                  onOpen={handleTaxTypeOpen}
                  fallbackLabel={selectedDeliveryNote?.InvoiceTaxType ?? undefined}
                  placeholder="Invoice Tax Type"
                  searchPlaceholder="Search tax type…"
                  emptyText="No tax type found."
                  options={allInvoiceTaxTypes.map((t) => ({
                    label: t.InvoiceTaxType,
                    value: String(t.InvoiceTaxTypeID),
                  }))}
                />
              </div>
              <div>
                <FieldLabel icon={Tag} label="Challan No." />
                <InputField
                  placeholder="Enter Challan No."
                  value={challanNo}
                  onChange={setChallanNo}
                />
              </div>
              <div>
                <FieldLabel icon={Store} label="Store" />
                <SearchableCombobox
                  value={storeId}
                  onChange={setStoreId}
                  loading={storesLoading || defaultStoreLoading}
                  onOpen={handleStoreOpen}
                  fallbackLabel={selectedDeliveryNote?.StoreName ?? undefined}
                  placeholder="Select Store"
                  searchPlaceholder="Search store…"
                  emptyText="No store found."
                  options={(stores.length > 0 ? stores : defaultStore ? [{ StoreID: defaultStore.StoreID, StoreName: defaultStore.StoreName, CompanyStore: null }] : []).map((s: StoreOption) => ({
                    label: s.StoreName,
                    value: String(s.StoreID),
                  }))}
                />
              </div>
              <div>
                <FieldLabel icon={Users} label="Customer" />
                <SearchableCombobox
                  value={customer}
                  onChange={handleCustomerChange}
                  loading={customersLoading}
                  onOpen={handleCustomerOpen}
                  fallbackLabel={selectedDeliveryNote ? (selectedDeliveryNote.CustomerName ?? `Customer #${selectedDeliveryNote.CustomerID}`) : undefined}
                  placeholder="Select Customer"
                  searchPlaceholder="Search customer…"
                  emptyText="No customer found."
                  options={customers.map((c) => ({
                    label: c.CustomerName,
                    value: String(c.CustomerID),
                  }))}
                />
              </div>
              <div>
                <FieldLabel icon={UserCheck} label="Salesman" />
                <SearchableCombobox
                  value={salesman}
                  onChange={setSalesman}
                  loading={salesmenLoading}
                  onOpen={handleSalesmanOpen}
                  fallbackLabel={selectedDeliveryNote?.Salesman ?? undefined}
                  placeholder="Select Salesman"
                  searchPlaceholder="Search salesman…"
                  emptyText="No salesman found."
                  options={salesmen.map((s) => ({
                    label: s.Name,
                    value: String(s.SalesAgentID),
                  }))}
                />
              </div>
            </div>
          </SectionCard>

          {/* ── Section 2: Billing Address & Remarks ── */}
          <div className={sectionCls}>
            <SectionHeader icon={MapPin} title="Address & Remarks" />
            <div className={cn(sectionBodyCls, "grid grid-cols-1 md:grid-cols-2 gap-4")}>
              <div>
                <FieldLabel icon={MapPin} label="Billing Address" />
                <textarea
                  rows={3}
                  placeholder="Enter Billing Address"
                  value={billingAddress}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  className={textareaCls}
                />
              </div>
              <div>
                <FieldLabel icon={StickyNote} label="Remarks" />
                <textarea
                  rows={3}
                  placeholder="Enter Remarks, If Any"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className={textareaCls}
                />
              </div>
            </div>
          </div>

          {/* ── Section 3: Sales Quotation ── */}
          {/* Pass the numeric customerId so the table knows its context */}
          <SalesQuotationTable
            customerId={customer ? Number(customer) : 0}
            taxType={taxType}
            onCheck={handleQuotationCheck}
          />

          {/* ── Section 4: Sales Orders ── */}
          {/* Pass the numeric customerId so the table knows its context */}
          <SalesOrdersTable
            customerId={customer ? Number(customer) : 0}
            onCheck={handleSalesOrderCheck}
          />

          {/* ── Section 5: Order Items ── */}
          <LineItemsTable
            items={lineItems}
            onAdd={handleAddRow}
            onRemove={handleRemoveRow}
            onUpdate={handleUpdateRow}
            itemOptions={itemDetailsForOpeningStock}
            itemOptionsLoading={itemDetailsForOpeningStockLoading || batchDetailsLoading}
            onItemFieldOpen={handleItemFieldOpen}
            taxType={taxType}
            onItemSelect={handleItemSelect}
            onTaxTypeMissing={handleTaxTypeMissing}
          />

          {/* ── Section 6: Amount Summary ── */}
          <div className="flex justify-end">
            <div className="rounded-xl border border-[#004687]/20 dark:border-blue-800/50 bg-gradient-to-br from-[#004687]/5 to-[#6F8FAF]/5 dark:from-slate-900 dark:to-slate-900 shadow-sm px-6 py-4 min-w-[360px] space-y-2.5">
              {/* Gross Amount */}
              <div className="flex items-center justify-between gap-8">
                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Gross Amount</p>
                <span className="text-slate-300 dark:text-slate-600 text-[12px]">:</span>
                <span className="text-[14px] font-semibold text-slate-600 dark:text-slate-300 font-mono min-w-[90px] text-right">
                  {subtotal.toFixed(3)}
                </span>
              </div>

              {/* Total Tax */}
              <div className="flex items-center justify-between gap-8">
                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Total Tax</p>
                <span className="text-slate-300 dark:text-slate-600 text-[12px]">:</span>
                <span className="text-[14px] font-semibold text-slate-600 dark:text-slate-300 font-mono min-w-[90px] text-right">
                  {totalTaxAmt.toFixed(3)}
                </span>
              </div>

              {/* Billwise Discount */}
              <div className="flex items-center justify-between gap-8">
                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Billwise Discount</p>
                <span className="text-slate-300 dark:text-slate-600 text-[12px]">:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={billwiseDiscountPct}
                    onChange={(e) => setBillwiseDiscountPct(e.target.value)}
                    className={cn(summaryInputCls, "w-16")}
                  />
                  <span className="text-[13px] text-slate-500 dark:text-slate-400 font-semibold">%</span>
                  <span className="text-[14px] font-semibold text-slate-600 dark:text-slate-300 font-mono w-24 text-right">
                    {discountAmt.toFixed(3)}
                  </span>
                </div>
              </div>

              {/* Round Off */}
              <div className="flex items-center justify-between gap-8">
                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">RoundOff Amount</p>
                <span className="text-slate-300 dark:text-slate-600 text-[12px]">:</span>
                <input
                  type="number"
                  value={roundOff}
                  onChange={(e) => setRoundOff(e.target.value)}
                  className={cn(summaryInputCls, "w-28")}
                />
              </div>

              {/* Divider */}
              <div className="border-t border-[#004687]/15 dark:border-blue-800/40 pt-2">
                {/* Net Amount */}
                <div className="flex items-center justify-between gap-8">
                  <p className="text-[13px] font-bold text-[#004687] dark:text-blue-400 uppercase tracking-widest">Net Amount</p>
                  <span className="text-slate-400 dark:text-slate-500 text-[13px]">:</span>
                  <p className="text-[20px] font-bold text-[#004687] dark:text-blue-400 font-mono min-w-[90px] text-right">
                    {netAmount.toFixed(3)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <Info size={10} /> All required fields must be filled before submission
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              className={cn("h-9 px-5 text-[13px] font-medium rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer", amberBtnCls)}
            >
              <RefreshCcw size={13} />
              Clear
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || selectedDeliveryNoteLoading}
              className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting
                ? <Loader2 size={13} className="animate-spin" />
                : <Save size={13} />}
              {submitting ? "Saving…" : isEdit ? "Update Note" : "Submit Note"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateDeliveryNote;
