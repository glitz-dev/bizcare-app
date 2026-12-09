"use client";
import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchDocumentMasters,
  fetchPaymentTypes,
  fetchCustomersForReturn,
  fetchDefaultStores,
  fetchSalesDetailsForReturn,
  fetchSelectedSalesForReturn,
  fetchAccountHeads,
  fetchAllAccountHeads,
  fetchStoresStartWith,
  clearSalesDetails,
  clearStoresStartWith,
  clearSelectedSalesForReturn,
  saveSalesReturn,
  clearSaveSalesReturnStatus,
} from "../store/features/inventory/sales/salesReturnSlice";
import {
  FileText,
  Hash,
  Calendar,
  Store,
  Users,
  CreditCard,
  BookOpen,
  Plus,
  Trash2,
  Settings2,
  Package,
  MessageSquare,
  Check,
  X,
  Save,
  RefreshCcw,
  Loader2,
  ChevronsUpDown,
  Receipt,
  ReceiptText,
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

// ─── Shared style tokens (mirrors CreateSalesInvoice) ─────────────────────────
const fieldInputCls = "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark]";
const textareaCls = "w-full px-3 py-2 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 dark:placeholder:text-slate-500 placeholder:text-slate-300 resize-none transition-all";
const comboTriggerCls = "flex items-center gap-2 h-9 px-3 text-[13px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg transition-all outline-none text-left cursor-pointer select-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400";
const labelCls = "flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const labelIconCls = "text-[#004687] dark:text-blue-400";
const sectionCls = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm h-full";
const sectionHeaderCls = "px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center gap-2";
const sectionBodyCls = "px-5 pt-5 pb-5";
const tableInputCls = "w-full min-w-[80px] h-7 px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500";
const thCls = "py-2.5 px-3 font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide whitespace-nowrap";
const headerBtnCls = "h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer";
const primaryBtnCls = "bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white";
const amberBtnCls = "border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800";

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, onDone, type = "success" }: { message: string; onDone: () => void; type?: "success" | "error" }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-2.5 px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold text-white animate-in fade-in slide-in-from-bottom-4 duration-300"
      style={{ background: type === "error" ? "#7f1d1d" : "#1e3a5f", minWidth: 280 }}
    >
      <span
        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
        style={{ background: "rgba(255,255,255,0.15)" }}
      >
        {type === "error" ? <X size={13} strokeWidth={2.5} /> : <Check size={13} strokeWidth={2.5} />}
      </span>
      {message}
    </div>
  );
}

function getTodayFormatted(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

// ─── Types ────────────────────────────────────────────────────────────────────
type ReturnLineItem = {
  id: number;
  itemCode: string;
  item: string;
  salesQty: string;
  returnQty: string;
  sRate: string;
  discountPct: string;
  discount: string;
  taxPct: string;
  taxAmount: string;
  netAmount: string;
  sgstPct: string;
  cgstPct: string;
  igstPct: string;
  utgstPct: string;
  sgstAmount: string;
  cgstAmount: string;
  igstAmount: string;
  utgstAmount: string;
};

function makeEmptyRow(id: number): ReturnLineItem {
  return {
    id,
    itemCode: "",
    item: "",
    salesQty: "",
    returnQty: "",
    sRate: "",
    discountPct: "",
    discount: "",
    taxPct: "",
    taxAmount: "",
    netAmount: "",
    sgstPct: "",
    cgstPct: "",
    igstPct: "",
    utgstPct: "",
    sgstAmount: "",
    cgstAmount: "",
    igstAmount: "",
    utgstAmount: "",
  };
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

function SearchableCombobox({
  value,
  onChange,
  options,
  loading = false,
  placeholder,
  searchPlaceholder,
  emptyText,
  onOpenAttempt,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
  loading?: boolean;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  onOpenAttempt?: () => boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";

  const handleOpenChange = (next: boolean) => {
    if (next && onOpenAttempt) {
      const allowed = onOpenAttempt();
      if (!allowed) return;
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
        <Command key={loading ? "loading" : "ready"} className="dark:bg-slate-900">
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
                <CommandEmpty className="py-4 text-center text-xs text-slate-400 dark:text-slate-500">{emptyText}</CommandEmpty>
                <CommandGroup>
                  {options.map((opt) => (
                    <CommandItem
                      key={opt.value}
                      value={opt.label}
                      onSelect={() => { onChange(opt.value); setOpen(false); }}
                      className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                    >
                      <Check
                        size={14}
                        className={cn("shrink-0 text-[#004687] dark:text-blue-400", value === opt.value ? "opacity-100" : "opacity-0")}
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

// ─── Return Items Table ───────────────────────────────────────────────────────
function ReturnItemsTable({
  items,
  onAdd,
  onRemove,
  onUpdate,
}: {
  items: ReturnLineItem[];
  onAdd: () => void;
  onRemove: (id: number) => void;
  onUpdate: (id: number, field: keyof ReturnLineItem, value: string) => void;
}) {
  const [colSettingsOpen, setColSettingsOpen] = useState(false);

  const allCols = [
    { key: "itemCode",    label: "Item Code" },
    { key: "item",        label: "Item" },
    { key: "salesQty",   label: "Sales Qty" },
    { key: "returnQty",  label: "Ret. Qty" },
    { key: "sRate",       label: "S.Rate" },
    { key: "discountPct", label: "Discount %" },
    { key: "discount",    label: "Discount" },
    { key: "taxPct",      label: "Tax %" },
    { key: "taxAmount",   label: "Tax Amount" },
    { key: "netAmount",   label: "Net Amount" },
    { key: "sgstPct",     label: "SGST %" },
    { key: "cgstPct",     label: "CGST %" },
    { key: "igstPct",     label: "IGST %" },
    { key: "utgstPct",    label: "UTGST %" },
    { key: "sgstAmount",  label: "SGST Amount" },
    { key: "cgstAmount",  label: "CGST Amount" },
    { key: "igstAmount",  label: "IGST Amount" },
    { key: "utgstAmount", label: "UTGST Amount" },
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
    row: ReturnLineItem,
    field: keyof ReturnLineItem,
    placeholder: string,
    width = "w-20",
    numeric = false
  ) => (
    <input
      type={numeric ? "number" : "text"}
      value={row[field]}
      onChange={(e) => onUpdate(row.id, field, e.target.value)}
      placeholder={placeholder}
      className={cn(tableInputCls, width, numeric && "text-right")}
    />
  );

  return (
    <div className={sectionCls}>
      {/* Header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
            <Package size={13} className="text-white" />
          </div>
          <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Return Items</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">{items.length}</span>
        </div>
        <button
          type="button"
          onClick={openColSettings}
          className={headerBtnCls}
        >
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
                onClick={() => setDraftVisible(new Set(allCols.map((c) => c.key)))}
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
                    className={cn(
                      "w-4 h-4 rounded flex items-center justify-center border-2 transition-colors shrink-0 cursor-pointer",
                      draftVisible.has(col.key)
                        ? "border-[#004687] bg-[#004687] dark:border-blue-500 dark:bg-blue-500"
                        : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    )}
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
          <table className="w-full text-[12px] text-left border-collapse" style={{ minWidth: 1200 }}>
            <thead>
              <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                <th className={cn(thCls, "w-10 text-center")}>#</th>
              {visibleCols.has("itemCode") && (
                <th className={cn(thCls, "text-left")}>Item Code</th>
              )}
              {visibleCols.has("item") && (
                <th className={cn(thCls, "text-left")}>Item</th>
              )}
              {visibleCols.has("salesQty") && (
                <th className={cn(thCls, "text-left")}>Sales Qty</th>
              )}
              {visibleCols.has("returnQty") && (
                <th className={cn(thCls, "text-left")}>Ret. Qty</th>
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
              {visibleCols.has("taxAmount") && (
                <th className={cn(thCls, "text-left")}>Tax Amount</th>
              )}
              {visibleCols.has("netAmount") && (
                <th className={cn(thCls, "text-left")}>Net Amount</th>
              )}
              {visibleCols.has("sgstPct") && (
                <th className={cn(thCls, "text-left")}>SGST %</th>
              )}
              {visibleCols.has("cgstPct") && (
                <th className={cn(thCls, "text-left")}>CGST %</th>
              )}
              {visibleCols.has("igstPct") && (
                <th className={cn(thCls, "text-left")}>IGST %</th>
              )}
              {visibleCols.has("utgstPct") && (
                <th className={cn(thCls, "text-left")}>UTGST %</th>
              )}
              {visibleCols.has("sgstAmount") && (
                <th className={cn(thCls, "text-left")}>SGST Amount</th>
              )}
              {visibleCols.has("cgstAmount") && (
                <th className={cn(thCls, "text-left")}>CGST Amount</th>
              )}
              {visibleCols.has("igstAmount") && (
                <th className={cn(thCls, "text-left")}>IGST Amount</th>
              )}
              {visibleCols.has("utgstAmount") && (
                <th className={cn(thCls, "text-left")}>UTGST Amount</th>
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
                {visibleCols.has("itemCode") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "itemCode", "Item Code", "w-24")}
                  </td>
                )}
                {visibleCols.has("item") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "item", "Item Name", "min-w-[140px]")}
                  </td>
                )}
                {visibleCols.has("salesQty") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "salesQty", "0", "w-16", true)}
                  </td>
                )}
                {visibleCols.has("returnQty") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "returnQty", "0", "w-16", true)}
                  </td>
                )}
                {visibleCols.has("sRate") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "sRate", "0.000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("discountPct") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "discountPct", "0", "w-16", true)}
                  </td>
                )}
                {visibleCols.has("discount") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "discount", "0.000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("taxPct") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "taxPct", "0", "w-16", true)}
                  </td>
                )}
                {visibleCols.has("taxAmount") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "taxAmount", "0.000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("netAmount") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "netAmount", "0.000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("sgstPct") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "sgstPct", "0", "w-14", true)}
                  </td>
                )}
                {visibleCols.has("cgstPct") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "cgstPct", "0", "w-14", true)}
                  </td>
                )}
                {visibleCols.has("igstPct") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "igstPct", "0", "w-14", true)}
                  </td>
                )}
                {visibleCols.has("utgstPct") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "utgstPct", "0", "w-14", true)}
                  </td>
                )}
                {visibleCols.has("sgstAmount") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "sgstAmount", "0.000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("cgstAmount") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "cgstAmount", "0.000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("igstAmount") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "igstAmount", "0.000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("utgstAmount") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "utgstAmount", "0.000", "w-20", true)}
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

// ─── Main Component ───────────────────────────────────────────────────────────
interface CreateSalesReturnProps {
  onBack?: () => void;
}

const CreateSalesReturn: React.FC<CreateSalesReturnProps> = ({ onBack }) => {
  const dispatch = useDispatch<AppDispatch>();

  // ── Redux state ──────────────────────────────────────────────────────────
  const {
    documentMasters,
    documentMastersLoading,
    paymentTypes,
    paymentTypesLoading,
    customers,
    customersLoading,
    defaultStores,
    defaultStoresLoading,
    storesStartWith,
    storesStartWithLoading,
    salesDetails,
    salesDetailsLoading,
    accountHeads,
    accountHeadsLoading,
    selectedSalesForReturn,
    selectedSalesForReturnLoading,
    saveSalesReturnLoading,
  } = useSelector((state: RootState) => state.salesReturn);

  // ── Fetch on mount ───────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchDocumentMasters());
    dispatch(fetchPaymentTypes());
    dispatch(fetchCustomersForReturn());
    dispatch(fetchDefaultStores());
    dispatch(fetchAccountHeads());
  }, [dispatch]);

  // ── Header fields ────────────────────────────────────────────────────────
  const [document_, setDocument_] = useState("");
  const [returnNo, setReturnNo] = useState("");
  const [returnDate] = useState(getTodayFormatted());
  const [customer, setCustomer] = useState("");
  const [salesNo, setSalesNo] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [storeId, setStoreId] = useState("");
  const [accountHead, setAccountHead] = useState("");

  // ── Prefill Document + Return No. when documentMasters loads ─────────────
  useEffect(() => {
    if (documentMasters.length > 0) {
      const defaultDoc = documentMasters.find((d: any) => d.SetDefault) ?? documentMasters[0];
      setDocument_(String(defaultDoc.DocumentID));
      setReturnNo(
        defaultDoc.Suffix
          ? `${defaultDoc.Prefix}-${defaultDoc.StartingNo}-${defaultDoc.Suffix}`
          : `${defaultDoc.Prefix}-${defaultDoc.StartingNo}`
      );
    }
  }, [documentMasters]);

  // ── Derived combobox options ─────────────────────────────────────────────
  const documentOptions = documentMasters.map((d: any) => ({
    label: d.DocumentName,
    value: String(d.DocumentID),
  }));

  const paymentTypeOptions = paymentTypes.map((p: any) => ({
    label: p.PaymentTypeName,
    value: String(p.PaymentTypeID),
  }));

  const customerOptions = customers.map((c: any) => ({
    label: c.CustomerName,
    value: String(c.CustomerID),
  }));

  const storeOptions = (storesStartWith.length > 0 ? storesStartWith : defaultStores).map((s: any) => ({
    label: s.StoreName,
    value: String(s.StoreID),
  }));

  // ── Track whether stores have been fetched ───────────────────────────────
  const storesFetched = React.useRef(false);

  // ── Store open attempt: fetch on first open ──────────────────────────────
  const handleStoreOpenAttempt = (): boolean => {
    if (!storesFetched.current) {
      storesFetched.current = true;
      dispatch(fetchStoresStartWith());
    }
    return true;
  };

  const salesNoOptions = salesDetails.map((s: any) => ({
    label: `${s.SalesNo} — ${s.firstDescr}`,
    value: String(s.SalesID),
  }));

  const accountHeadOptions = accountHeads.map((h: any) => ({
    label: h.HeadName,
    value: String(h.HeadID),
  }));

  // ── Track whether full account heads list has been fetched ───────────────
  const allAccountHeadsFetched = React.useRef(false);

  // ── Prefill Account Head from fetchAccountHeads() response on mount ──────
  useEffect(() => {
    if (accountHeads.length > 0 && !allAccountHeadsFetched.current && !accountHead) {
      setAccountHead(String(accountHeads[0].HeadID));
    }
  }, [accountHeads]);

  // ── Account Head open attempt: fetch full list on first open ─────────────
  const handleAccountHeadOpenAttempt = (): boolean => {
    if (!allAccountHeadsFetched.current) {
      allAccountHeadsFetched.current = true;
      dispatch(fetchAllAccountHeads());
    }
    return true;
  };

  // ── Toast state ──────────────────────────────────────────────────────────
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error">("success");

  const showNotification = (message: string, type: "success" | "error" = "success") => {
    setToastType(type);
    setToastMsg(message);
  };

  // ── Customer change: clear sales details & selection ────────────────────
  const handleCustomerChange = (val: string) => {
    setCustomer(val);
    setSalesNo("");
    dispatch(clearSalesDetails());
    dispatch(clearSelectedSalesForReturn());
    setLineItems([makeEmptyRow(1)]);
    setNextId(2);
  };

  // ── Sales No. change: set value + fetch full sales detail ────────────────
  const handleSalesNoChange = (val: string) => {
    setSalesNo(val);
    if (val) {
      dispatch(fetchSelectedSalesForReturn({ salesInvoiceID: Number(val) }));
    } else {
      dispatch(clearSelectedSalesForReturn());
      setLineItems([makeEmptyRow(1)]);
      setNextId(2);
    }
  };

  // ── Populate line items when selectedSalesForReturn loads ────────────────
  useEffect(() => {
    if (!selectedSalesForReturn) return;
    const rows: ReturnLineItem[] = selectedSalesForReturn.LstSalesDetails.map((item, idx) => ({
      id: idx + 1,
      itemCode: item.ItemCode ?? "",
      item: item.ItemName ?? "",
      salesQty: item.Quantity != null ? String(item.Quantity) : "",
      returnQty: item.Quantity != null ? String(item.Quantity) : "",
      sRate: item.SalesRate != null ? String(item.SalesRate) : "",
      discountPct: item.DiscountPercentage != null ? String(item.DiscountPercentage) : "",
      discount: item.DiscountAmount != null ? String(item.DiscountAmount) : "",
      taxPct: item.TaxPercentage != null ? String(item.TaxPercentage) : "",
      taxAmount: item.TaxAmount != null ? String(item.TaxAmount) : "",
      netAmount: item.Amount != null ? String(item.Amount + (item.TaxAmount ?? 0)) : "",
      sgstPct: item.SGSTPer != null ? String(item.SGSTPer) : "",
      cgstPct: item.CGSTPer != null ? String(item.CGSTPer) : "",
      igstPct: item.IGSTPer != null ? String(item.IGSTPer) : "",
      utgstPct: item.UTGSTPer != null ? String(item.UTGSTPer) : "",
      sgstAmount: item.SGSTAmt != null ? String(item.SGSTAmt) : "",
      cgstAmount: item.CGSTAmt != null ? String(item.CGSTAmt) : "",
      igstAmount: item.IGSTAmt != null ? String(item.IGSTAmt) : "",
      utgstAmount: item.UTGSTAmt != null ? String(item.UTGSTAmt) : "",
    }));
    setLineItems(rows.length > 0 ? rows : [makeEmptyRow(1)]);
    setNextId(rows.length + 1);
  }, [selectedSalesForReturn]);

  // ── Sales No. open attempt: guard + fetch ────────────────────────────────
  const handleSalesNoOpenAttempt = (): boolean => {
    if (!customer) {
      showNotification("Please select customer before selecting Sales No.", "error");
      return false;
    }
    dispatch(fetchSalesDetailsForReturn({ customerID: Number(customer) }));
    return true;
  };

  // ── Prefill Store when defaultStores loads ───────────────────────────────
  useEffect(() => {
    if (defaultStores.length > 0 && !storeId) {
      setStoreId(String(defaultStores[0].StoreID));
    }
  }, [defaultStores]);

  // ── When user manually changes Document, sync Return No. ────────────────
  const handleDocumentChange = (val: string) => {
    setDocument_(val);
    const doc = documentMasters.find((d: any) => String(d.DocumentID) === val);
    if (doc) {
      setReturnNo(
        doc.Suffix
          ? `${doc.Prefix}-${doc.StartingNo}-${doc.Suffix}`
          : `${doc.Prefix}-${doc.StartingNo}`
      );
    }
  };

  // ── Line items ────────────────────────────────────────────────────────────
  const [lineItems, setLineItems] = useState<ReturnLineItem[]>([makeEmptyRow(1)]);
  const [nextId, setNextId] = useState(2);

  const handleAddRow = () => {
    setLineItems((prev) => [...prev, makeEmptyRow(nextId)]);
    setNextId((n) => n + 1);
  };

  const handleRemoveRow = (id: number) => {
    setLineItems((prev) => prev.filter((r) => r.id !== id));
  };

  const handleUpdateRow = (id: number, field: keyof ReturnLineItem, value: string) => {
    setLineItems((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  // ── Footer ────────────────────────────────────────────────────────────────
  const [remarks, setRemarks] = useState("");

  const handleClear = () => {
    if (documentMasters.length > 0) {
      const defaultDoc = documentMasters.find((d: any) => d.SetDefault) ?? documentMasters[0];
      setDocument_(String(defaultDoc.DocumentID));
      setReturnNo(
        defaultDoc.Suffix
          ? `${defaultDoc.Prefix}-${defaultDoc.StartingNo}-${defaultDoc.Suffix}`
          : `${defaultDoc.Prefix}-${defaultDoc.StartingNo}`
      );
    } else {
      setDocument_("");
      setReturnNo("");
    }
    setCustomer("");
    setSalesNo("");
    setPaymentType("");
    setStoreId("");
    storesFetched.current = false;
    dispatch(clearStoresStartWith());
    dispatch(clearSelectedSalesForReturn());
    setAccountHead("");
    allAccountHeadsFetched.current = false;
    setRemarks("");
    setLineItems([makeEmptyRow(1)]);
    setNextId(2);
  };

  // ── Totals ────────────────────────────────────────────────────────────────
  const fmt = (n: number) => n.toFixed(2);

  const totals = React.useMemo(() => {
    if (!salesNo || selectedSalesForReturnLoading || !selectedSalesForReturn) return null;

    const hasReturnQty = lineItems.some((r) => parseFloat(r.returnQty) > 0);

    if (hasReturnQty) {
      let gross = 0;
      let tax = 0;
      for (const row of lineItems) {
        const qty    = parseFloat(row.returnQty)   || 0;
        const rate   = parseFloat(row.sRate)        || 0;
        const discPct = parseFloat(row.discountPct) || 0;
        const taxPct  = parseFloat(row.taxPct)      || 0;

        const lineGross = qty * rate;
        const discAmt   = lineGross * (discPct / 100);
        const preTax    = lineGross - discAmt;
        const lineTax   = preTax * (taxPct / 100);

        gross += lineGross;
        tax   += lineTax;
      }
      const preNet = gross - lineItems.reduce((sum, r) => sum + (parseFloat(r.discount) || 0), 0);
      const net    = preNet + tax;
      return { gross: fmt(gross), tax: fmt(tax), preNet: fmt(preNet), net: fmt(net) };
    }

    const s    = selectedSalesForReturn;
    const gross = s.GrossAmount  != null ? s.GrossAmount  : s.NetAmount;
    const tax   = s.TotalTax     != null ? s.TotalTax     : 0;
    const net   = s.NetAmount;
    const preNet = net - tax;
    return {
      gross:  fmt(gross),
      tax:    fmt(tax),
      preNet: fmt(preNet),
      net:    fmt(net),
    };
  }, [salesNo, selectedSalesForReturn, selectedSalesForReturnLoading, lineItems]);

  const grossAmount  = totals ? totals.gross  : "—";
  const totalTax     = totals ? totals.tax     : "—";
  const preNetAmount = totals ? totals.preNet  : "—";
  const netAmount    = totals ? totals.net     : "—";

  // ── Submit handler ────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    const selectedDocObj = documentMasters.find((d: any) => String(d.DocumentID) === document_);
    const selectedCustObj = customers.find((c: any) => String(c.CustomerID) === customer);
    const selectedPayObj = paymentTypes.find((p: any) => String(p.PaymentTypeID) === paymentType);
    const selectedStoreObj = (storesStartWith.length > 0 ? storesStartWith : defaultStores).find((s: any) => String(s.StoreID) === storeId);
    const selectedHeadObj = accountHeads.find((h: any) => String(h.HeadID) === accountHead);

    if (!selectedDocObj) {
      showNotification("Please select a valid Document.", "error");
      return;
    }
    if (!selectedCustObj) {
      showNotification("Please select a Customer.", "error");
      return;
    }
    if (!salesNo) {
      showNotification("Please select a Sales Invoice No.", "error");
      return;
    }
    
    const validItems = lineItems.filter(item => (parseFloat(item.returnQty) || 0) > 0);
    if (validItems.length === 0) {
      showNotification("Please specify a return quantity greater than 0 on at least one line item.", "error");
      return;
    }

    const payload = {
      SalesReturnDateStr: returnDate,
      SalesReturnDate: new Date().toISOString(),
      ReturnNo: returnNo || "",
      DocumentID: selectedDocObj.DocumentID,
      DocumentName: selectedDocObj.DocumentName,
      CustomerID: selectedCustObj.CustomerID,
      CustomerName: selectedCustObj.CustomerName,
      SupplierID: 0,
      TaxPercHead: "Tax %",
      TaxAmountHead: "Tax Amt",
      BillwiseDiscountAmt: "0.000",
      BillwiseDiscountPer: 0,
      ChequeDate: null,
      InvoiceTypeID: 3,
      IsGST: selectedDocObj.IsGST || false,
      TaxMasterID: selectedDocObj.TaxMasterID || 0,
      OtherAdditionalAmount: "0.000",
      OtherDeductionAmount: "0.000",

      SalesMID: selectedSalesForReturn?.SalesID || 0,
      SalesNo: selectedSalesForReturn?.SalesNo || "",
      SalesInvoiceNo: selectedSalesForReturn?.SalesNo || "",
      StoreID: selectedStoreObj?.StoreID || 1,
      StoreName: selectedStoreObj?.StoreName || "",
      PaymentTypeID: selectedPayObj?.PaymentTypeID || 1,
      PaymentTypeName: selectedPayObj?.PaymentTypeName || "",
      InvoiceTaxTypeID: selectedSalesForReturn?.InvoiceTaxTypeID || 0,
      InvoiceTaxType: "", 
      DebitHeadName: selectedHeadObj?.HeadName || "",
      SalesAcHeadID: selectedHeadObj?.HeadID || 0,

      GrossAmount: String(grossAmount),
      TotalDiscount: String(lineItems.reduce((acc, item) => acc + (parseFloat(item.discount) || 0), 0)),
      TotalTax: String(totalTax),
      NetAmount: String(netAmount),
      NetTotal: String(netAmount),
      PreNetAmount: String(preNetAmount),
      TotalQuantity: String(validItems.reduce((acc, item) => acc + (parseFloat(item.returnQty) || 0), 0)),

      TotalCGSTAmt: validItems.reduce((acc, item) => acc + (parseFloat(item.cgstAmount) || 0), 0),
      TotalSGSTAmt: validItems.reduce((acc, item) => acc + (parseFloat(item.sgstAmount) || 0), 0),
      TotalIGSTAmt: validItems.reduce((acc, item) => acc + (parseFloat(item.igstAmount) || 0), 0),
      TotalUTGSTAmt: validItems.reduce((acc, item) => acc + (parseFloat(item.utgstAmount) || 0), 0),
      TotalCESSAmt: 0,
      TotalVATAmount: 0,
      TotalVATAmt: 0,

      LstsalesReturnDetails: validItems.map((item, idx) => {
        const originalDetail = selectedSalesForReturn?.LstSalesDetails[idx];
        return {
          SalesTID: originalDetail?.SalesTID || 0,
          SalesMID: originalDetail?.SalesMID || 0,
          ItemID: originalDetail?.ItemID || 0,
          ItemCode: item.itemCode,
          ItemName: item.item,
          ItemDescription: originalDetail?.ItemDescription || null,
          BatchID: originalDetail?.BatchID || null,
          BatchNo: originalDetail?.BatchNo || null,
          Quantity: parseFloat(item.returnQty) || 0,
          SalesRate: parseFloat(item.sRate) || 0,
          UnitMultiplier: originalDetail?.UnitMultiplier || 1,
          DiscountPercentage: parseFloat(item.discountPct) || 0,
          DiscountAmount: parseFloat(item.discount) || 0,
          TaxID: originalDetail?.TaxID || null,
          TaxPercentage: parseFloat(item.taxPct) || 0,
          TaxAmount: parseFloat(item.taxAmount) || 0,
          Amount: parseFloat(item.netAmount) || 0,
          GrossAmount: (parseFloat(item.returnQty) || 0) * (parseFloat(item.sRate) || 0),
          TotalAmount: parseFloat(item.netAmount) || 0,
          SalesUnitID: originalDetail?.SalesUnitID || 0,
          ItemUnitName: originalDetail?.ItemUnitName || null,
          SGSTPer: parseFloat(item.sgstPct) || 0,
          CGSTPer: parseFloat(item.cgstPct) || 0,
          IGSTPer: parseFloat(item.igstPct) || 0,
          UTGSTPer: parseFloat(item.utgstPct) || 0,
          CESSPer: 0,
          VATPer: 0,
          SGSTAmt: parseFloat(item.sgstAmount) || 0,
          CGSTAmt: parseFloat(item.cgstAmount) || 0,
          IGSTAmt: parseFloat(item.igstAmount) || 0,
          UTGSTAmt: parseFloat(item.utgstAmount) || 0,
          CESSAmt: 0,
          VATAmt: 0,
          ReturnedQty: originalDetail?.ReturnedQty || 0,
          Returned: originalDetail?.Returned || false,
          StoreID: selectedStoreObj?.StoreID || null,
          Remarks: remarks || null,
        };
      }),
    };

    const resultAction = await dispatch(saveSalesReturn(payload));

    if (saveSalesReturn.fulfilled.match(resultAction)) {
      showNotification("Sales return saved successfully", "success");
      handleClear();
    } else {
      showNotification(resultAction.payload || "Failed to save sales return changes.", "error");
    }
    dispatch(clearSaveSalesReturnStatus());
  };

  return (
    <div>
      {/* ── Page Header ── */}
      <PageHeader
        title="Sales Return"
        subtitle="Create Sales Return"
        icon={<ReceiptText size={16} className="text-white" />}
        createButtonLabel="Sales Return List"
        onCreateClick={() => onBack?.()}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">

          {/* ── Section 1: General ── */}
          <SectionCard title="Sales Return Information" icon={FileText}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <FieldLabel icon={FileText} label="Document" />
                <SearchableCombobox
                  value={document_}
                  onChange={handleDocumentChange}
                  placeholder="Select Document"
                  searchPlaceholder="Search document…"
                  emptyText="No document found."
                  loading={documentMastersLoading}
                  options={documentOptions}
                />
              </div>
              <div>
                <FieldLabel icon={Hash} label="Sales Return No." />
                <InputField
                  placeholder="Enter Return No."
                  value={returnNo}
                  onChange={setReturnNo}
                  className="font-mono font-semibold text-[#004687] dark:text-blue-400"
                />
              </div>
              <div>
                <FieldLabel icon={Calendar} label="Sales Return Date" />
                <InputField
                  placeholder="Return Date"
                  value={returnDate}
                  readOnly
                />
              </div>
              <div>
                <FieldLabel icon={Users} label="Customer" />
                <SearchableCombobox
                  value={customer}
                  onChange={handleCustomerChange}
                  placeholder="Select Customer"
                  searchPlaceholder="Search customer…"
                  emptyText="No customer found."
                  loading={customersLoading}
                  options={customerOptions}
                />
              </div>
              <div>
                <FieldLabel icon={Receipt} label="Sales No." />
                <SearchableCombobox
                  value={salesNo}
                  onChange={handleSalesNoChange}
                  placeholder="Select Sales Invoice No."
                  searchPlaceholder="Search invoice…"
                  emptyText="No invoice found."
                  loading={salesDetailsLoading || selectedSalesForReturnLoading}
                  options={salesNoOptions}
                  onOpenAttempt={handleSalesNoOpenAttempt}
                />
              </div>
              <div>
                <FieldLabel icon={CreditCard} label="Payment Type" />
                <SearchableCombobox
                  value={paymentType}
                  onChange={setPaymentType}
                  placeholder="Select Payment Type"
                  searchPlaceholder="Search payment type…"
                  emptyText="No payment type found."
                  loading={paymentTypesLoading}
                  options={paymentTypeOptions}
                />
              </div>
              <div>
                <FieldLabel icon={Store} label="Store" />
                <SearchableCombobox
                  value={storeId}
                  onChange={setStoreId}
                  placeholder="Select Store"
                  searchPlaceholder="Search store…"
                  emptyText="No store found."
                  loading={defaultStoresLoading || storesStartWithLoading}
                  options={storeOptions}
                  onOpenAttempt={handleStoreOpenAttempt}
                />
              </div>
              <div>
                <FieldLabel icon={BookOpen} label="Account Head" />
                <SearchableCombobox
                  value={accountHead}
                  onChange={setAccountHead}
                  placeholder="Select Dr. Head"
                  searchPlaceholder="Search account…"
                  emptyText="No account found."
                  loading={accountHeadsLoading}
                  options={accountHeadOptions}
                  onOpenAttempt={handleAccountHeadOpenAttempt}
                />
              </div>
            </div>
          </SectionCard>

          {/* ── Section 2: Remarks ── */}
          <div className={sectionCls}>
            <SectionHeader icon={MessageSquare} title="Remarks" />
            <div className={sectionBodyCls}>
              <textarea
                rows={3}
                placeholder="Enter Remarks, If Any"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className={textareaCls}
              />
            </div>
          </div>

          {/* ── Section 3: Return Items Table ── */}
          <ReturnItemsTable
            items={lineItems}
            onAdd={handleAddRow}
            onRemove={handleRemoveRow}
            onUpdate={handleUpdateRow}
          />

          {/* ── Section 4: Amount Summary ── */}
          <div className="flex justify-end">
            <div className="rounded-xl border border-[#004687]/20 dark:border-blue-800/50 bg-gradient-to-br from-[#004687]/5 to-[#6F8FAF]/5 dark:from-slate-900 dark:to-slate-900 shadow-sm px-6 py-4 min-w-[320px] space-y-2">

              <div className="flex items-center justify-between gap-8">
                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Gross Amount</p>
                <span className="text-slate-300 dark:text-slate-600 text-[12px]">:</span>
                <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300 font-mono min-w-[90px] text-right">
                  {selectedSalesForReturnLoading ? (
                    <span className="flex justify-end"><Loader2 size={14} className="animate-spin text-[#004687] dark:text-blue-400" /></span>
                  ) : grossAmount}
                </p>
              </div>

              <div className="flex items-center justify-between gap-8">
                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Total Tax</p>
                <span className="text-slate-300 dark:text-slate-600 text-[12px]">:</span>
                <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300 font-mono min-w-[90px] text-right">
                  {selectedSalesForReturnLoading ? (
                    <span className="flex justify-end"><Loader2 size={14} className="animate-spin text-[#004687] dark:text-blue-400" /></span>
                  ) : totalTax}
                </p>
              </div>

              <div className="flex items-center justify-between gap-8">
                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Pre Net Amount</p>
                <span className="text-slate-300 dark:text-slate-600 text-[12px]">:</span>
                <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300 font-mono min-w-[90px] text-right">
                  {selectedSalesForReturnLoading ? (
                    <span className="flex justify-end"><Loader2 size={14} className="animate-spin text-[#004687] dark:text-blue-400" /></span>
                  ) : preNetAmount}
                </p>
              </div>

              {/* Divider */}
              <div className="border-t border-[#004687]/15 dark:border-blue-800/40 pt-2">
                {/* Net Amount */}
                <div className="flex items-center justify-between gap-8">
                  <p className="text-[13px] font-bold text-[#004687] dark:text-blue-400 uppercase tracking-widest">Net Amount</p>
                  <span className="text-slate-400 dark:text-slate-500 text-[13px]">:</span>
                  <p className="text-[20px] font-bold text-[#004687] dark:text-blue-400 font-mono min-w-[90px] text-right">
                    {selectedSalesForReturnLoading ? (
                      <span className="flex justify-end"><Loader2 size={18} className="animate-spin text-[#004687] dark:text-blue-400" /></span>
                    ) : netAmount}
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
              disabled={saveSalesReturnLoading}
              className={cn("h-9 px-5 text-[13px] font-medium rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed", amberBtnCls)}
            >
              <RefreshCcw size={13} />
              Clear
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saveSalesReturnLoading}
              className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {saveSalesReturnLoading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={13} />
                  Submit
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Toast ── */}
      {toastMsg && (
        <Toast message={toastMsg} type={toastType} onDone={() => setToastMsg(null)} />
      )}
    </div>
  );
};

export default CreateSalesReturn;
