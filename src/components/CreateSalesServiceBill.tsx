"use client";

import React, { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
  fetchDocumentMasters,
  fetchPaymentTypes,
  fetchCustomers,
  fetchBaseCurrencies,
  fetchCurrencyOptions,
  fetchCurrencyExRate,
  fetchInvoiceTaxTypeDetails,
  fetchAllInvoiceTaxTypes,
  fetchServiceItems,
  fetchItemDetailsWithTax,
  saveServiceBill,
  clearSaveServiceBill,
  fetchSelectedServiceBill,
  updateServiceBill,
  clearSelectedServiceBill,
  clearUpdateServiceBill,
  SaveServiceBillPayload,
  UpdateServiceBillPayload,
  SelectedServiceBill,
  ServiceBillDetailItem,
  DocumentMaster,
  PaymentType,
  Customer,
  BaseCurrency,
  CurrencyOption,
  ServiceItem,
} from "../store/features/inventory/sales/salesServiceBillSlice";
import {
  FileText,
  Hash,
  Calendar,
  Users,
  CreditCard,
  Plus,
  Trash2,
  Settings2,
  Package,
  Check,
  X,
  Save,
  RefreshCw,
  ChevronsUpDown,
  Globe,
  BadgeDollarSign,
  Tag,
  ReceiptText,
  ShoppingBag,
  Receipt,
  CalendarDays,
  MessageSquare,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/common/PageHeader";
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

// ─── Shared style tokens (mirrors CreateRetailInvoice) ─────────────────────────
const fieldInputCls = "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark]";
const textareaCls = "w-full px-3 py-2 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 dark:placeholder:text-slate-500 placeholder:text-slate-300 resize-none transition-all";
const comboTriggerCls = "flex items-center gap-2 h-9 px-3 text-[13px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg transition-all outline-none text-left cursor-pointer select-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400";
const labelCls = "flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const labelIconCls = "text-[#004687] dark:text-blue-400";
const sectionCls = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm h-full";
const sectionHeaderCls = "px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center gap-2";
const sectionBodyCls = "px-5 pt-5 pb-5";
const cellInputCls = "h-7 px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500 dark:[color-scheme:dark]";
const thCls = "py-2.5 px-3 font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide whitespace-nowrap text-left";
const headerBtnCls = "h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer";
const amberBtnCls = "border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800";

// ─── Types ─────────────────────────────────────────────────────────────────────
type ServiceBillLineItem = {
  id: number;
  item: string;
  hsn: string;
  crDr: string;
  sRate: string;
  gstPct: string;
  gstAmount: string;
  taxAmount: string;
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
};

function makeEmptyRow(id: number): ServiceBillLineItem {
  return {
    id,
    item: "",
    hsn: "",
    crDr: "",
    sRate: "",
    gstPct: "",
    gstAmount: "",
    taxAmount: "",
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
  };
}

function getTodayFormatted(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

// API dates may come back as ISO ("2026-10-12T00:00:00") or "dd-mm-yyyy".
// .NET's default date (year 0001) means "not set".
function toDisplayDate(raw?: string | null): string {
  if (!raw) return "";
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[1] === "0001" ? "" : `${iso[3]}-${iso[2]}-${iso[1]}`;
  return raw;
}

// → yyyy-mm-dd, as required by <input type="date">
function toInputDate(raw?: string | null): string {
  if (!raw) return "";
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[1] === "0001" ? "" : `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = raw.match(/^(\d{2})-(\d{2})-(\d{4})/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return "";
}

// In edit mode the saved value may not be in a lazily-fetched option list yet;
// make sure the combobox can still show its label.
function withFallback(
  options: { label: string; value: string }[],
  value: string,
  label?: string | null
) {
  if (!value || !label || options.some((o) => o.value === value)) return options;
  return [...options, { label, value }];
}

// ─── Mock data ─────────────────────────────────────────────────────────────────
const MOCK_CR_DR = [
  { label: "Credit", value: "credit" },
  { label: "Debit", value: "debit" },
];


// ─── Shared sub-components ─────────────────────────────────────────────────────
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
    <div className="relative">
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className={cn(fieldInputCls, readOnly && "bg-slate-50 dark:bg-slate-800/60")}
      />
    </div>
  );
}

function SearchableCombobox({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  compact,
  onOpen,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  icon?: React.ReactNode;
  compact?: boolean;
  onOpen?: () => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";

  const handleOpenChange = (next: boolean) => {
    if (disabled) return;
    setOpen(next);
    if (next) onOpen?.();
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            comboTriggerCls,
            "w-full",
            disabled && "opacity-60 cursor-not-allowed bg-slate-50 dark:bg-slate-800/60",
            open && "ring-2 ring-sky-500/30 border-sky-400",
            value ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500",
            compact && "h-7 px-2 text-[12px] rounded-md min-w-[160px] dark:bg-slate-800"
          )}
        >
          <span className="flex-1 truncate">{selectedLabel || placeholder}</span>
          <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 w-[var(--radix-popover-trigger-width)] min-w-[200px] dark:bg-slate-900 dark:border-slate-700"
        style={{ zIndex: 50 }}
        align="start"
        sideOffset={4}
      >
        <Command className="dark:bg-slate-900">
          <CommandInput
            placeholder={searchPlaceholder}
            className="h-9 text-sm dark:text-slate-200 dark:placeholder:text-slate-500"
          />
          <CommandList>
            <CommandEmpty className="py-4 text-center text-xs text-slate-400 dark:text-slate-500">{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => { onChange(opt.value); setOpen(false); }}
                  className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer dark:data-[selected=true]:bg-slate-800"
                >
                  <Check
                    size={14}
                    className={cn("shrink-0 text-[#004687] dark:text-blue-400 transition-opacity", value === opt.value ? "opacity-100" : "opacity-0")}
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

// ─── Service Bill Items Table ──────────────────────────────────────────────────
function ServiceBillItemsTable({
  items,
  onAdd,
  onRemove,
  onUpdate,
  onItemSelect,
  serviceItems,
  serviceItemsLoading,
  onItemOpen,
  extraItemOptions,
}: {
  items: ServiceBillLineItem[];
  onAdd: () => void;
  onRemove: (id: number) => void;
  onUpdate: (id: number, field: keyof ServiceBillLineItem, value: string) => void;
  onItemSelect: (rowId: number, itemId: string) => void;
  serviceItems: ServiceItem[];
  serviceItemsLoading: boolean;
  onItemOpen: () => void;
  extraItemOptions?: { label: string; value: string }[];
}) {
  const [colSettingsOpen, setColSettingsOpen] = useState(false);

  const allCols = [
    { key: "item", label: "Item" },
    { key: "hsn", label: "HSN" },
    { key: "crDr", label: "Cr / Dr" },
    { key: "sRate", label: "S.Rate" },
    { key: "gstPct", label: "GST %" },
    { key: "gstAmount", label: "GST Amt" },
    { key: "taxAmount", label: "Tax Amount" },
    { key: "sgstPct", label: "SGST %" },
    { key: "cgstPct", label: "CGST %" },
    { key: "igstPct", label: "IGST %" },
    { key: "utgstPct", label: "UTGST %" },
    { key: "cessPct", label: "CESS %" },
    { key: "sgstAmt", label: "SGST Amt" },
    { key: "cgstAmt", label: "CGST Amt" },
    { key: "igstAmt", label: "IGST Amt" },
    { key: "utgstAmt", label: "UTGST Amt" },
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
    row: ServiceBillLineItem,
    field: keyof ServiceBillLineItem,
    placeholder: string,
    width = "w-20",
    numeric = false
  ) => (
    <input
      type={numeric ? "number" : "text"}
      value={row[field]}
      onChange={(e) => onUpdate(row.id, field, e.target.value)}
      placeholder={placeholder}
      className={cn(cellInputCls, width)}
    />
  );

  // Merge in items already on the bill (edit mode) so their labels resolve even
  // before the lazily-fetched service item list has been loaded.
  const serviceItemOptions = (() => {
    const byValue = new Map<string, { label: string; value: string }>();
    serviceItems.forEach((s) =>
      byValue.set(String(s.ItemID), { label: `${s.ItemCode} - ${s.ItemName}`, value: String(s.ItemID) })
    );
    (extraItemOptions ?? []).forEach((o) => { if (!byValue.has(o.value)) byValue.set(o.value, o); });
    return Array.from(byValue.values());
  })();

  return (
    <div className={sectionCls}>
      {/* Header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
            <Package size={13} className="text-white" />
          </div>
          <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Service Bill Items</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">{items.length}</span>
        </div>
        <button type="button" onClick={openColSettings} className={headerBtnCls}>
          <Settings2 size={13} /> Column Settings
        </button>
      </div>

      {/* Column Settings Modal */}
      {colSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={() => setColSettingsOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-md mx-4 flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff]">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                  <Settings2 size={13} className="text-white" />
                </div>
                <span className="text-[13px] font-semibold uppercase tracking-wide text-white">Column Settings</span>
              </div>
              <button
                type="button"
                onClick={() => setColSettingsOpen(false)}
                className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors cursor-pointer"
              >
                <X size={13} className="text-white" />
              </button>
            </div>

            {/* Select All / Clear All */}
            <div className="px-5 py-4 flex gap-2 border-b border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDraftVisible(new Set(allCols.map((c) => c.key)))}
                className="flex-1 h-8 rounded-lg text-[12px] font-semibold bg-[#004687]/10 dark:bg-blue-900/30 text-[#004687] dark:text-blue-400 hover:bg-[#004687]/15 dark:hover:bg-blue-900/50 transition-colors cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setDraftVisible(new Set())}
                className="flex-1 h-8 rounded-lg text-[12px] font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Clear All
              </button>
            </div>

            {/* 2-column checkbox grid */}
            <div className="px-5 py-4 grid grid-cols-2 gap-2 max-h-72 overflow-y-auto">
              {allCols.map((col) => (
                <label key={col.key} className="flex items-center gap-2.5 cursor-pointer group">
                  <div
                    className={cn(
                      "w-4 h-4 rounded flex items-center justify-center border-2 transition-colors shrink-0",
                      draftVisible.has(col.key)
                        ? "bg-[#004687] dark:bg-blue-500 border-[#004687] dark:border-blue-500"
                        : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600"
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

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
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
                className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg transition-colors cursor-pointer"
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
          <table className="w-full min-w-[700px] text-[12px] text-left border-collapse">
            <thead>
              <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                <th className={cn(thCls, "w-10 text-center")}>#</th>
                <th className={cn(thCls, "w-8")}>...</th>
                {allCols.filter((c) => visibleCols.has(c.key)).map((c) => (
                  <th
                    key={c.key}
                    className={cn(thCls, c.key === "item" && "min-w-[160px]", c.key === "crDr" && "min-w-[120px]")}
                  >
                    {c.label}
                  </th>
                ))}
                <th className="px-3 py-2.5 w-10" />
              </tr>
            </thead>
            <tbody>
              {items.map((row, idx) => (
                <tr
                  key={row.id}
                  className={cn(
                    "border-t border-slate-100 dark:border-slate-800 transition-colors",
                    idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/40 dark:bg-slate-800/50",
                    "hover:bg-sky-50/30 dark:hover:bg-blue-900/30"
                  )}
                >
                  <td className="px-3 py-1 text-center">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-900/30 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                      {idx + 1}
                    </span>
                  </td>
                  <td className="px-1 py-1">
                    <div className="w-6 h-6 flex items-center justify-center rounded-md text-slate-400 dark:text-slate-500 mx-auto">
                      <Settings2 size={11} />
                    </div>
                  </td>
                  {visibleCols.has("item") && (
                    <td className="px-1 py-1">
                      <SearchableCombobox
                        value={row.item}
                        onChange={(val) => onItemSelect(row.id, val)}
                        options={serviceItemOptions}
                        placeholder={serviceItemsLoading ? "Loading…" : "Select Item"}
                        searchPlaceholder="Search item…"
                        emptyText="No item found."
                        icon={<Package size={12} />}
                        compact
                        onOpen={onItemOpen}
                      />
                    </td>
                  )}
                  {visibleCols.has("hsn") && (
                    <td className="px-1 py-1">{cellInput(row, "hsn", "HSN", "w-20")}</td>
                  )}
                  {visibleCols.has("crDr") && (
                    <td className="px-1 py-1">
                      <SearchableCombobox
                        value={row.crDr}
                        onChange={(val) => onUpdate(row.id, "crDr", val)}
                        options={MOCK_CR_DR}
                        placeholder="Cr/Dr"
                        searchPlaceholder="Search…"
                        emptyText="No option."
                        icon={<CreditCard size={12} />}
                        compact
                      />
                    </td>
                  )}
                  {visibleCols.has("sRate") && (
                    <td className="px-1 py-1">{cellInput(row, "sRate", "S. Rate", "w-20", true)}</td>
                  )}
                  {visibleCols.has("gstPct") && (
                    <td className="px-1 py-1">{cellInput(row, "gstPct", "0", "w-14", true)}</td>
                  )}
                  {visibleCols.has("gstAmount") && (
                    <td className="px-1 py-1">{cellInput(row, "gstAmount", "0.000", "w-20", true)}</td>
                  )}
                  {visibleCols.has("taxAmount") && (
                    <td className="px-1 py-1">{cellInput(row, "taxAmount", "Tax", "w-20", true)}</td>
                  )}
                  {visibleCols.has("sgstPct") && (
                    <td className="px-1 py-1">{cellInput(row, "sgstPct", "0", "w-14", true)}</td>
                  )}
                  {visibleCols.has("cgstPct") && (
                    <td className="px-1 py-1">{cellInput(row, "cgstPct", "0", "w-14", true)}</td>
                  )}
                  {visibleCols.has("igstPct") && (
                    <td className="px-1 py-1">{cellInput(row, "igstPct", "0", "w-14", true)}</td>
                  )}
                  {visibleCols.has("utgstPct") && (
                    <td className="px-1 py-1">{cellInput(row, "utgstPct", "0", "w-14", true)}</td>
                  )}
                  {visibleCols.has("cessPct") && (
                    <td className="px-1 py-1">{cellInput(row, "cessPct", "0", "w-14", true)}</td>
                  )}
                  {visibleCols.has("sgstAmt") && (
                    <td className="px-1 py-1">{cellInput(row, "sgstAmt", "0", "w-20", true)}</td>
                  )}
                  {visibleCols.has("cgstAmt") && (
                    <td className="px-1 py-1">{cellInput(row, "cgstAmt", "0", "w-20", true)}</td>
                  )}
                  {visibleCols.has("igstAmt") && (
                    <td className="px-1 py-1">{cellInput(row, "igstAmt", "0", "w-20", true)}</td>
                  )}
                  {visibleCols.has("utgstAmt") && (
                    <td className="px-1 py-1">{cellInput(row, "utgstAmt", "UTGST Amt", "w-24")}</td>
                  )}
                  {visibleCols.has("cessAmt") && (
                    <td className="px-1 py-1">{cellInput(row, "cessAmt", "0.0000", "w-20", true)}</td>
                  )}
                  <td className="px-1 py-1">
                    <button
                      type="button"
                      onClick={() => onRemove(row.id)}
                      className="w-6 h-6 rounded-md flex items-center justify-center transition-colors hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
                    >
                      <Trash2 size={12} className="text-red-400 hover:text-red-600 transition-colors" />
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

// ─── Main Component ────────────────────────────────────────────────────────────
interface CreateSalesServiceBillProps {
  onBack?: () => void;
  onSaved?: () => void;
  /** When provided the form loads this service bill and submits an update instead of a new save. */
  serviceBillId?: number;
}

const CreateSalesServiceBill: React.FC<CreateSalesServiceBillProps> = ({ onBack, onSaved, serviceBillId }) => {
  const isEditMode = serviceBillId !== undefined;
  const dispatch = useDispatch<AppDispatch>();
  const {
    documentMasters,
    documentMastersLoading,
    paymentTypes,
    paymentTypesLoading,
    customers,
    customersLoading,
    baseCurrencies,
    currencyOptions,
    currencyOptionsLoading,
    currencyExRate,
    invoiceTaxTypeDetails,
    allInvoiceTaxTypes,
    allInvoiceTaxTypesLoading,
    serviceItems,
    serviceItemsLoading,
    itemDetailsWithTax,
    saveServiceBillLoading,
    saveServiceBillError,
    savedInvoiceNo,
    selectedServiceBill,
    selectedServiceBillError,
    updateServiceBillLoading,
  } = useSelector((state: RootState) => state.salesServiceBill);

  // ── Toast ──────────────────────────────────────────────────────────────────
  // Using sonner — call toast.success() / toast.error() directly

  // ── Header fields ──────────────────────────────────────────────────────────
  const [document_, setDocument_] = useState("");
  const [salesNo, setSalesNo] = useState("");
  const [salesDate, setSalesDate] = useState(getTodayFormatted());
  const [invoiceTaxType, setInvoiceTaxType] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [customer, setCustomer] = useState("");
  const [custRefDate, setCustRefDate] = useState("");
  const [custRefNo, setCustRefNo] = useState("");
  const [currency, setCurrency] = useState("");
  const [exRate, setExRate] = useState("1");
  const [selectedSales, setSelectedSales] = useState("");
  const [remarks, setRemarks] = useState("");
  const [generateRemarks, setGenerateRemarks] = useState(false);
  const [roundOff, setRoundOff] = useState(false);

  // Tracks whether the user has manually selected a currency (vs. mount prefill)
  const currencyUserSelected = useRef(false);

  // Edit mode: false until the selected bill has been loaded and applied to the form
  const [editReady, setEditReady] = useState(!isEditMode);
  // Edit mode: row id → ServiceBillTID of the persisted detail the row was loaded from
  const detailTidByRow = useRef<Map<number, number>>(new Map());

  // ── Line items ─────────────────────────────────────────────────────────────
  const [lineItems, setLineItems] = useState<ServiceBillLineItem[]>([makeEmptyRow(1)]);
  const [nextId, setNextId] = useState(2);

  const handleAddRow = () => {
    setLineItems((prev) => [...prev, makeEmptyRow(nextId)]);
    setNextId((n) => n + 1);
  };
  const handleRemoveRow = (id: number) => {
    setLineItems((prev) => prev.length > 1 ? prev.filter((r) => r.id !== id) : prev);
  };
  const handleUpdateRow = (id: number, field: keyof ServiceBillLineItem, value: string) => {
    setLineItems((prev) => prev.map((r) => r.id === id ? { ...r, [field]: value } : r));
  };

  // ── Edit mode: apply a loaded service bill to the form ────────────────────
  const applySelectedBill = (b: SelectedServiceBill) => {
    setDocument_(String(b.DocumentID));
    setSalesNo(b.InvoiceNo);
    setSalesDate(toDisplayDate(b.InvoiceDate) || getTodayFormatted());
    setInvoiceTaxType(String(b.InvoiceTaxTypeID));
    setPaymentType(String(b.PaymentTypeID));
    setCustomer(String(b.CustomerID));
    setCustRefDate(toInputDate(b.CustRefDate));
    setCustRefNo(b.CustRefNo ?? "");
    setCurrency(String(b.CurrencyID));
    setExRate(String(b.ExchRate));
    currencyUserSelected.current = false;
    setSelectedSales(b.SalesPurchaseNo ?? "");
    setRemarks(b.Remarks ?? "");
    setGenerateRemarks(false);
    setRoundOff((b.RoundOffAmount ?? 0) !== 0);

    const map = new Map<number, number>();
    const rows: ServiceBillLineItem[] = (b.LstServiceBillDetails ?? []).map((d, i) => {
      const id = i + 1;
      map.set(id, d.ServiceBillTID);
      const pct = (v: number | null | undefined) => (v != null ? String(v) : "");
      return {
        id,
        item: String(d.ItemID),
        hsn: d.GstCategoryDesc ?? "",
        crDr: d.CreditOrDebit === 2 ? "debit" : "credit",
        sRate: String(d.SalesRate ?? ""),
        gstPct: pct(d.TaxPercentage),
        gstAmount: pct(d.TaxRate),
        taxAmount: pct(d.TaxRate),
        sgstPct: pct(d.SGSTPer),
        cgstPct: pct(d.CGSTPer),
        igstPct: pct(d.IGSTPer),
        utgstPct: pct(d.UTGSTPer),
        cessPct: pct(d.CESSPer),
        sgstAmt: pct(d.SGSTAmt),
        cgstAmt: pct(d.CGSTAmt),
        igstAmt: pct(d.IGSTAmt),
        utgstAmt: pct(d.UTGSTAmt),
        cessAmt: pct(d.CESSAmt),
      };
    });
    detailTidByRow.current = map;
    setLineItems(rows.length > 0 ? rows : [makeEmptyRow(1)]);
    setNextId(rows.length > 0 ? rows.length + 1 : 2);
    setEditReady(true);
  };

  // Load the bill when opened for editing; clear edit state on leave.
  useEffect(() => {
    if (!isEditMode) return;
    dispatch(clearSelectedServiceBill());
    dispatch(clearUpdateServiceBill());
    dispatch(fetchSelectedServiceBill({ serviceBillId: serviceBillId! }));
    return () => {
      dispatch(clearSelectedServiceBill());
      dispatch(clearUpdateServiceBill());
    };
  }, [dispatch, isEditMode, serviceBillId]);

  // Prefill the form once the requested bill arrives.
  useEffect(() => {
    if (!isEditMode || !selectedServiceBill) return;
    if (Number(selectedServiceBill.ServiceBillID) !== serviceBillId) return; // ignore stale data
    applySelectedBill(selectedServiceBill);
    // Load the full tax-type list so the saved tax type can be changed/displayed
    dispatch(fetchAllInvoiceTaxTypes({ taxMasterId: selectedServiceBill.TaxMasterID }));
  }, [selectedServiceBill]);

  // ── Fetch on mount ─────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchDocumentMasters());
    dispatch(fetchPaymentTypes());
    dispatch(fetchCustomers());
    dispatch(fetchBaseCurrencies());
    dispatch(fetchCurrencyOptions());
  }, [dispatch]);

  // ── Prefill document + sales no. when document masters arrive ─────────────
  useEffect(() => {
    if (isEditMode || documentMasters.length === 0) return;
    const defaultDoc: DocumentMaster =
      documentMasters.find((d) => d.SetDefault) ?? documentMasters[0];
    setDocument_(String(defaultDoc.DocumentID));
    setSalesNo(`${defaultDoc.Prefix}-${defaultDoc.StartingNo}`);
  }, [documentMasters]);

  // ── Prefill currency + exchange rate when base currencies arrive ──────────
  useEffect(() => {
    if (isEditMode || baseCurrencies.length === 0) return;
    const defaultCurrency: BaseCurrency = baseCurrencies[0];
    setCurrency(String(defaultCurrency.CurrencyID));
    setExRate(String(defaultCurrency.ExchRate));
  }, [baseCurrencies]);

  // ── Fetch invoice tax type details when selected document changes ─────────
  useEffect(() => {
    if (isEditMode || !document_) return;
    dispatch(fetchInvoiceTaxTypeDetails({ documentID: Number(document_) }));
  }, [dispatch, document_]);

  // ── Prefill invoice tax type when invoiceTaxTypeDetails arrives ───────────
  //    This sets the default value; the dropdown options come from
  //    allInvoiceTaxTypes (fetched lazily on dropdown open).
  useEffect(() => {
    if (isEditMode || invoiceTaxTypeDetails.length === 0) return;
    setInvoiceTaxType(String(invoiceTaxTypeDetails[0].InvoiceTaxTypeID));
  }, [invoiceTaxTypeDetails]);

  // ── Prefill payment type when data arrives ────────────────────────────────
  useEffect(() => {
    if (isEditMode || paymentTypes.length === 0) return;
    setPaymentType(String(paymentTypes[0].PaymentTypeID));
  }, [paymentTypes]);

  // ── Update exchange rate when user picks a different currency ─────────────
  useEffect(() => {
    if (!currencyExRate || !currencyUserSelected.current) return;
    setExRate(String(currencyExRate.ExchRate));
  }, [currencyExRate]);

  // ── Derived options ────────────────────────────────────────────────────────

  const editBill = isEditMode ? selectedServiceBill : null;

  const documentOptions = withFallback(
    documentMasters.map((d) => ({
      label: d.DocumentName,
      value: String(d.DocumentID),
    })),
    document_,
    editBill?.DocumentName
  );

  // Invoice Tax Type dropdown uses allInvoiceTaxTypes (full list from
  // GetAllInvoiceTaxTypes), fetched lazily when the user opens the dropdown.
  // The selected value comes from invoiceTaxTypeDetails (the document default).
  // ── Derived options ────────────────────────────────────────────────────────
  const taxTypeOptions = withFallback(
    (allInvoiceTaxTypes.length > 0 ? allInvoiceTaxTypes : invoiceTaxTypeDetails).map((t) => ({
      label: t.InvoiceTaxType,
      value: String(t.InvoiceTaxTypeID),
    })),
    invoiceTaxType,
    editBill?.InvoiceTaxType
  );

  const paymentTypeOptions = withFallback(
    paymentTypes.map((p: PaymentType) => ({
      label: p.PaymentTypeName,
      value: String(p.PaymentTypeID),
    })),
    paymentType,
    editBill?.PaymentTypeName
  );

  const customerOptions = withFallback(
    customers.map((c: Customer) => ({
      label: c.CustomerName,
      value: String(c.CustomerID),
    })),
    customer,
    editBill?.CustomerName
  );

  const currencyComboOptions = withFallback(
    currencyOptions.map((c: CurrencyOption) => ({
      label: c.Currency,
      value: String(c.CurrencyID),
    })),
    currency,
    editBill?.Currency
  );

  // Items already on the bill (edit mode) so the item combobox can label them
  const extraItemOptions = (editBill?.LstServiceBillDetails ?? []).map((d) => ({
    label: `${d.ItemCode} - ${d.ItemName}`,
    value: String(d.ItemID),
  }));

  // ── Generate Remarks ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!generateRemarks) return;
    const parts: string[] = [];
    if (custRefDate) parts.push(custRefDate);
    if (custRefNo) parts.push(custRefNo);
    setRemarks(parts.join(" / "));
  }, [generateRemarks, custRefDate, custRefNo]);

  // ── React to save result ───────────────────────────────────────────────────
  useEffect(() => {
    if (savedInvoiceNo) {
      toast.success("Service bill saved successfully",{
           style: {
          background: "#097969",
          color: "white",
          border: "1px solid #d97706",
        },
        description: `Invoice No: ${savedInvoiceNo}`,
        });
      dispatch(clearSaveServiceBill());
      handleClear();
      onSaved?.();
    }
  }, [savedInvoiceNo]);

  useEffect(() => {
    if (saveServiceBillError) {
      toast.error("Failed to save service bill", {
        description: saveServiceBillError,
      });
      dispatch(clearSaveServiceBill());
    }
  }, [saveServiceBillError]);

  // ── Net Amount ─────────────────────────────────────────────────────────────
  const netAmount = React.useMemo(() => {
    const total = lineItems.reduce((sum, row) => sum + (parseFloat(row.sRate) || 0), 0);
    return total.toFixed(2);
  }, [lineItems]);

  // ── Handle tax type dropdown open ─────────────────────────────────────────
  // Derive taxMasterId from the currently selected document so the right set
  // of tax types is fetched. Falls back to 1 if document not yet resolved.
  const handleTaxTypeOpen = () => {
    const selectedDoc = documentMasters.find((d) => String(d.DocumentID) === document_);
    const taxMasterId = selectedDoc?.TaxMasterID ?? 1;
    dispatch(fetchAllInvoiceTaxTypes({ taxMasterId }));
  };

  const handleItemOpen = () => {
    dispatch(fetchServiceItems({ itemTypeID: 3, searchStr: "" }));
  };

  // Tracks which row is waiting for item tax details to come back
  const pendingItemRowId = useRef<number | null>(null);

  const handleItemSelect = (rowId: number, itemId: string) => {
    // Immediately set the item value on the row
    setLineItems((prev) =>
      prev.map((r) => r.id === rowId ? { ...r, item: itemId } : r)
    );
    // Store which row triggered the fetch so the effect below knows where to prefill
    pendingItemRowId.current = rowId;
    dispatch(
      fetchItemDetailsWithTax({
        invoiceTaxTypeId: Number(invoiceTaxType) || 1,
        itemID: Number(itemId),
      })
    );
  };

  // ── Prefill row fields when item tax details arrive ────────────────────────
  useEffect(() => {
    if (!itemDetailsWithTax || pendingItemRowId.current === null) return;
    const rowId = pendingItemRowId.current;
    const d = itemDetailsWithTax;

    setLineItems((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return {
          ...r,
          hsn:      d.TaxCategoryCode ?? r.hsn,
          gstPct:   d.TaxValue    != null ? String(d.TaxValue)  : r.gstPct,
          sgstPct:  d.SGST        != null ? String(d.SGST)      : r.sgstPct,
          cgstPct:  d.CGST        != null ? String(d.CGST)      : r.cgstPct,
          igstPct:  d.IGST        != null ? String(d.IGST)      : r.igstPct,
          utgstPct: d.UTGST       != null ? String(d.UTGST)     : r.utgstPct,
          cessPct:  d.CESS        != null ? String(d.CESS)      : r.cessPct,
        };
      })
    );
    pendingItemRowId.current = null;
  }, [itemDetailsWithTax]);

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = () => {
    // Basic validation
    if (!customer) { toast.error("Please select a customer."); return; }
    if (!document_) { toast.error("Please select a document."); return; }
    if (!paymentType) { toast.error("Please select a payment type."); return; }
    if (!invoiceTaxType) { toast.error("Please select an invoice tax type."); return; }
    if (lineItems.every((r) => !r.item)) { toast.error("Please add at least one item."); return; }

    const selectedDoc = documentMasters.find((d) => String(d.DocumentID) === document_);
    const selectedPaymentType = paymentTypes.find((p) => String(p.PaymentTypeID) === paymentType);
    const selectedCustomer = customers.find((c) => String(c.CustomerID) === customer);
    const selectedTaxType = (allInvoiceTaxTypes.length > 0 ? allInvoiceTaxTypes : invoiceTaxTypeDetails)
      .find((t) => String(t.InvoiceTaxTypeID) === invoiceTaxType);
    const bill = isEditMode ? selectedServiceBill : null;
    if (isEditMode && !bill) { toast.error("Service bill is still loading."); return; }
    if (isEditMode && !selectedCustomer) { toast.error("Customer details are still loading. Please try again."); return; }
    const currencyName =
      currencyOptions.find((c) => String(c.CurrencyID) === currency)?.Currency ??
      baseCurrencies.find((c) => String(c.CurrencyID) === currency)?.Currency ??
      bill?.Currency ??
      "Rupees";

    const now = new Date().toISOString();
    const todayStr = getTodayFormatted(); // dd-mm-yyyy

    // Aggregate tax totals from line items
    const totalSGST = lineItems.reduce((s, r) => s + (parseFloat(r.sgstAmt) || 0), 0);
    const totalCGST = lineItems.reduce((s, r) => s + (parseFloat(r.cgstAmt) || 0), 0);
    const totalIGST = lineItems.reduce((s, r) => s + (parseFloat(r.igstAmt) || 0), 0);
    const totalUTGST = lineItems.reduce((s, r) => s + (parseFloat(r.utgstAmt) || 0), 0);
    const totalCESS = lineItems.reduce((s, r) => s + (parseFloat(r.cessAmt) || 0), 0);
    const totalTax = totalSGST + totalCGST + totalIGST + totalUTGST + totalCESS;
    const grossAmt = lineItems.reduce((s, r) => s + (parseFloat(r.sRate) || 0), 0);
    const netAmt = parseFloat(netAmount);

    const lstServiceBillDetails: ServiceBillDetailItem[] = lineItems
      .filter((r) => r.item)
      .map((r) => {
        const itemObj = serviceItems.find((si) => String(si.ItemID) === r.item);
        // Edit mode: the persisted detail this row was loaded from (if any)
        const origTid = detailTidByRow.current.get(r.id);
        const orig = bill && origTid !== undefined
          ? bill.LstServiceBillDetails?.find((d) => d.ServiceBillTID === origTid)
          : undefined;
        const origSameItem = orig && String(orig.ItemID) === r.item ? orig : undefined;
        const sRate = parseFloat(r.sRate) || 0;
        const gstPct = parseFloat(r.gstPct) || 0;
        const taxAmt = parseFloat(r.taxAmount) || (sRate * gstPct) / 100;
        const grossAmount = sRate.toFixed(2);
        const amount = (sRate + taxAmt).toFixed(2);
        const fields: ServiceBillDetailItem = {
          ItemID: Number(r.item),
          ItemCode: itemObj?.ItemCode ?? origSameItem?.ItemCode ?? r.item,
          ItemName: itemObj?.ItemName ?? origSameItem?.ItemName ?? r.item,
          CreditOrDebit: r.crDr === "debit" ? 2 : 1,
          Name: r.crDr === "debit" ? "Debit" : "Credit",
          colDisabled: false,
          HeadID: itemObj?.HeadID ?? origSameItem?.HeadID ?? 0,
          StockTypeID: itemObj?.StockTypeID ?? origSameItem?.StockTypeID ?? 1,
          PurchaseUnitID: itemObj?.PurchaseUnitID ?? 4,
          SalesUnitID: itemObj?.SalesUnitID ?? origSameItem?.SalesUnitID ?? 4,
          UnitMultiplier: itemObj?.UnitMultiplier ?? origSameItem?.UnitMultiplier ?? 1,
          Quantity: 1,
          OrderedQty: 0,
          SalesRate: sRate.toFixed(2),
          GrossAmount: grossAmount,
          DiscountPercentage: 0,
          DiscountAmount: "0.000",
          TaxPercentage: gstPct,
          TaxRate: taxAmt.toFixed(2),
          SGSTPer: parseFloat(r.sgstPct) || null,
          SGSTAmt: r.sgstAmt || "0.00",
          CGSTPer: parseFloat(r.cgstPct) || null,
          CGSTAmt: r.cgstAmt || "0.00",
          IGSTPer: parseFloat(r.igstPct) || null,
          IGSTAmt: parseFloat(r.igstAmt) || 0,
          UTGSTPer: parseFloat(r.utgstPct) || null,
          UTGSTAmt: parseFloat(r.utgstAmt) || 0,
          CESSPer: parseFloat(r.cessPct) || null,
          CESSAmt: parseFloat(r.cessAmt) || 0,
          VATAmt: 0,
          NetPRate: amount,
          Amount: amount,
          Label: `${now} # ${salesNo}`,
        };
        // Edit mode: keep the persisted-only fields (ServiceBillTID, ServiceBillMID, …)
        // so the server can match the row, and override everything the form edits.
        return orig ? { ...orig, ...fields } : fields;
      });

    // ── Edit mode: update the existing bill ──────────────────────────────────
    if (isEditMode && bill && selectedCustomer) {
      const selectedTaxTypeName =
        selectedTaxType?.InvoiceTaxType ??
        (String(bill.InvoiceTaxTypeID) === invoiceTaxType ? bill.InvoiceTaxType : "");

      const updatePayload: UpdateServiceBillPayload = {
        ServiceBillID: bill.ServiceBillID,
        TaxPercHead: "GST %",
        TaxAmountHead: "GST Amt",
        ServiceBillShow: true,
        DocumentID: Number(document_),
        DocumentName: selectedDoc?.DocumentName ?? bill.DocumentName,
        InvoiceNo: salesNo,
        InvoiceDate: bill.InvoiceDate, // the original invoice date is never changed on edit
        InvoiceDateStr: salesDate,
        InvoiceTypeID: bill.InvoiceTypeID ?? 3,
        InvoiceTaxTypeID: Number(invoiceTaxType),
        InvoiceTaxType: selectedTaxTypeName,
        TaxMasterID: selectedDoc?.TaxMasterID ?? bill.TaxMasterID,
        IsGST: selectedDoc?.IsGST ?? bill.IsGST,
        GSTPayableHeadID: selectedCustomer.PartyAcHeadID,
        PaymentTypeID: Number(paymentType),
        PaymentTypeName: selectedPaymentType?.PaymentTypeName ?? bill.PaymentTypeName,
        CustomerID: Number(customer),
        CustomerName: selectedCustomer.CustomerName,
        HeadName: ` : ${selectedCustomer.CustomerName}`,
        CustRefNo: custRefNo,
        CustRefDate: custRefDate ? new Date(custRefDate).toISOString() : (bill.CustRefDate ?? now),
        SupInvoiceDateStr: custRefDate || todayStr,
        CurrencyID: Number(currency),
        Currency: currencyName,
        CurrencyExchRate: parseFloat(exRate) || 1,
        ExchRate: parseFloat(exRate) || 1,
        GrossAmount: grossAmt.toFixed(3),
        GrossAmountBase: grossAmt,
        NetAmount: netAmt.toFixed(2),
        NetAmountBase: netAmt.toFixed(2),
        NetTotal: netAmt.toFixed(3),
        NetTotalBase: netAmt.toFixed(3),
        PreNetAmount: netAmt.toFixed(3),
        PreNetAmountBase: netAmt.toFixed(3),
        Amount: netAmt,
        TotalQuantity: String(lstServiceBillDetails.length.toFixed(3)),
        TotalDiscount: "0.000",
        TotalDiscountBase: 0,
        TotalTax: totalTax.toFixed(3),
        TotalTaxBase: totalTax.toFixed(3),
        TotalSGSTAmt: totalSGST,
        TotalCGSTAmt: totalCGST,
        TotalIGSTAmt: totalIGST,
        TotalUTGSTAmt: totalUTGST,
        TotalCESSAmt: totalCESS,
        TotalVATAmount: 0,
        TotalTDS: "0.000",
        TDSApplicableOn: "0.00",
        RoundOff: roundOff,
        RoundOffAmount: roundOff ? (bill.RoundOffAmount ?? 0) : 0,
        Remarks: remarks,
        SalesPurchaseNo: selectedSales,
        StartDateStr: todayStr,
        EndDateStr: todayStr,
        ChequeDate: "Invalid date",
        LstServiceBillDetails: lstServiceBillDetails,
        LstSalesPurchaseDetail: [],

        // Existing-record fields echoed back from the loaded bill
        Approve: bill.Approve,
        ApprovedBy: bill.ApprovedBy,
        ApprovedDate: bill.ApprovedDate,
        BillwiseDiscountAmt: bill.BillwiseDiscountAmt,
        BillwiseDiscountPer: bill.BillwiseDiscountPer,
        BranchID: bill.BranchID,
        Cancelled: bill.Cancelled,
        CompanyID: bill.CompanyID,
        CrAmount: bill.CrAmount,
        DrAmount: bill.DrAmount,
        DebitHeadID: bill.DebitHeadID,
        DebitHeadName: bill.DebitHeadName,
        DisApprovedBy: bill.DisApprovedBy,
        DisApprovedDate: bill.DisApprovedDate,
        DisapproveRemark: bill.DisapproveRemark,
        DiscTransID: bill.DiscTransID,
        DiscountAmount: bill.DiscountAmount,
        DisplayDocName: bill.DisplayDocName,
        DocumentTypeName: bill.DocumentTypeName,
        DueDate: bill.DueDate,
        EntryDate: bill.EntryDate,
        FinYearID: bill.FinYearID,
        GSTType: bill.GSTType,
        GSTTypeID: bill.GSTTypeID,
        InvoiceAmt: bill.InvoiceAmt,
        ModifiedDate: bill.ModifiedDate,
        ModifiedUserID: bill.ModifiedUserID,
        MsgSent: bill.MsgSent,
        OtherAdditionalAmount: bill.OtherAdditionalAmount,
        OtherDeductionAmount: bill.OtherDeductionAmount,
        Returned: bill.Returned,
        RoundOffTransID: bill.RoundOffTransID,
        ServiceBillMGuid: bill.ServiceBillMGuid,
        Settled: bill.Settled,
        SettledAmount: bill.SettledAmount,
        Status: bill.Status,
        StoreID: bill.StoreID,
        StoreName: bill.StoreName,
        TCSApplicableOn: bill.TCSApplicableOn,
        TCSHeadID: bill.TCSHeadID,
        TCSHeadName: bill.TCSHeadName,
        TCSPaidStatus: bill.TCSPaidStatus,
        TCSPer: bill.TCSPer,
        TotalTCSAmt: bill.TotalTCSAmt,
        UserID: bill.UserID,
        VoucherTypeID: bill.VoucherTypeID,
        currencyInfo: bill.currencyInfo,
        userDetails: bill.userDetails,
      };

      dispatch(updateServiceBill({ payload: updatePayload }))
        .unwrap()
        .then((res) => {
          toast.success("Service bill updated successfully", {
            style: {
              background: "#097969",
              color: "white",
              border: "1px solid #d97706",
            },
            description: `Invoice No: ${res.invoiceNo || salesNo}`,
          });
          dispatch(clearUpdateServiceBill());
          onSaved?.();
        })
        .catch((err: unknown) => {
          toast.error("Failed to update service bill", {
            description:
              typeof err === "string" ? err : (err as { message?: string })?.message ?? "Unknown error",
          });
          dispatch(clearUpdateServiceBill());
        });
      return;
    }

    const payload: SaveServiceBillPayload = {
      TaxPercHead: "GST %",
      TaxAmountHead: "GST Amt",
      ServiceBillShow: true,
      LocalPurchaseShow: false,
      Generate: generateRemarks,
      DocumentID: Number(document_),
      DocumentName: selectedDoc?.DocumentName ?? "SALES SERVICE BILL",
      InvoiceNo: salesNo,
      InvoiceDate: now,
      InvoiceDateStr: todayStr,
      InvoiceTypeID: 3,
      InvoiceTaxTypeID: Number(invoiceTaxType),
      InvoiceTaxType: selectedTaxType?.InvoiceTaxType ?? "",
      TaxMasterID: selectedDoc?.TaxMasterID ?? 1,
      IsGST: selectedDoc?.IsGST ?? true,
      GSTPayableHeadID: selectedCustomer?.PartyAcHeadID ?? 0,
      GstReverse: false,
      PaymentTypeID: Number(paymentType),
      PaymentTypeName: selectedPaymentType?.PaymentTypeName ?? "",
      CustomerID: Number(customer),
      CustomerName: selectedCustomer?.CustomerName ?? "",
      HeadName: selectedCustomer ? ` : ${selectedCustomer.CustomerName}` : "",
      CustRefNo: custRefNo,
      CustRefDate: custRefDate ? new Date(custRefDate).toISOString() : now,
      SupInvoiceDateStr: custRefDate || todayStr,
      CurrencyID: Number(currency),
      Currency: currencyName,
      CurrencyExchRate: parseFloat(exRate) || 1,
      ExchRate: parseFloat(exRate) || 1,
      GrossAmount: grossAmt.toFixed(3),
      GrossAmountBase: grossAmt,
      NetAmount: netAmt.toFixed(2),
      NetAmountBase: netAmt.toFixed(2),
      NetTotal: netAmt.toFixed(3),
      NetTotalBase: netAmt.toFixed(3),
      PreNetAmount: netAmt.toFixed(3),
      PreNetAmountBase: netAmt.toFixed(3),
      Amount: netAmt,
      TotalQuantity: String(lstServiceBillDetails.length.toFixed(3)),
      TotalDiscount: "0.000",
      TotalDiscountBase: 0,
      TotalTax: totalTax.toFixed(3),
      TotalTaxBase: totalTax.toFixed(3),
      TotalSGSTAmt: totalSGST,
      TotalCGSTAmt: totalCGST,
      TotalIGSTAmt: totalIGST,
      TotalUTGSTAmt: totalUTGST,
      TotalCESSAmt: totalCESS,
      TotalVATAmount: 0,
      TotalTDS: "0.000",
      TDSApplicableOn: "0.00",
      RoundOff: roundOff,
      RoundOffAmount: 0,
      Remarks: remarks,
      RemarksappendStr1: "",
      SalesPurchaseNo: selectedSales,
      SalesPurchaseRemarks: "",
      StartDateStr: todayStr,
      EndDateStr: todayStr,
      ChequeDate: "Invalid date",
      LstServiceBillDetails: lstServiceBillDetails,
      LstSalesPurchaseDetail: [],
    };

    dispatch(saveServiceBill({ payload }));
  };

  const handleClear = () => {
    // Edit mode: "Reset" restores the values the bill was loaded with
    if (isEditMode) {
      if (selectedServiceBill) applySelectedBill(selectedServiceBill);
      return;
    }
    const defaultDoc: DocumentMaster | undefined =
      documentMasters.find((d) => d.SetDefault) ?? documentMasters[0];
    setDocument_(defaultDoc ? String(defaultDoc.DocumentID) : "");
    setSalesNo(defaultDoc ? `${defaultDoc.Prefix}-${defaultDoc.StartingNo}` : "");
    setInvoiceTaxType(
      invoiceTaxTypeDetails.length > 0
        ? String(invoiceTaxTypeDetails[0].InvoiceTaxTypeID)
        : ""
    );
    setPaymentType(
      paymentTypes.length > 0 ? String(paymentTypes[0].PaymentTypeID) : ""
    );
    setCustomer("");
    setCustRefDate("");
    setCustRefNo("");
    setCurrency(
      baseCurrencies.length > 0 ? String(baseCurrencies[0].CurrencyID) : ""
    );
    setExRate(
      baseCurrencies.length > 0 ? String(baseCurrencies[0].ExchRate) : "1"
    );
    currencyUserSelected.current = false;
    setSelectedSales("");
    setRemarks("");
    setGenerateRemarks(false);
    setRoundOff(false);
    setLineItems([makeEmptyRow(1)]);
    setNextId(2);
  };

  const submitLoading = isEditMode ? updateServiceBillLoading : saveServiceBillLoading;

  // Edit mode: show a loader (or the load error) until the bill is applied to the form
  if (isEditMode && !editReady) {
    return (
      <div>
        <PageHeader
          title="Service Bill"
          subtitle="Edit Service Bill"
          icon={<ReceiptText size={16} className="text-white" />}
          createButtonLabel="Service Bill List"
          onCreateClick={() => onBack?.()}
        />
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md p-10 flex flex-col items-center justify-center gap-3">
          {selectedServiceBillError ? (
            <>
              <p className="text-[13px] font-medium text-red-500">{selectedServiceBillError}</p>
              <button
                type="button"
                onClick={() => onBack?.()}
                className="h-9 px-5 text-[13px] font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Back to list
              </button>
            </>
          ) : (
            <>
              <span className="w-6 h-6 border-2 border-[#004687]/30 border-t-[#004687] dark:border-blue-400/30 dark:border-t-blue-400 rounded-full animate-spin" />
              <p className="text-[12px] text-slate-500 dark:text-slate-400">Loading service bill…</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* ── Page Header ── */}
      <PageHeader
        title="Service Bill"
        subtitle={isEditMode ? "Edit Service Bill" : "Create Service Bill"}
        icon={<ReceiptText size={16} className="text-white" />}
        createButtonLabel="Service Bill List"
        onCreateClick={() => onBack?.()}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">

          {/* ═══════════════ GENERAL ═══════════════ */}
          <SectionCard title="General" icon={FileText}>
            {/* Row 1: Document | Sales No. | Sales Date | Invoice Tax Type | Payment Type */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
              <div>
                <FieldLabel icon={FileText} label="Document" />
                <SearchableCombobox
                  value={document_}
                  onChange={(val) => {
                    setDocument_(val);
                    const selected = documentMasters.find((d) => String(d.DocumentID) === val);
                    if (selected) {
                      setSalesNo(`${selected.Prefix}-${selected.StartingNo}`);
                    }
                  }}
                  options={documentOptions}
                  placeholder={documentMastersLoading ? "Loading…" : "Select Document"}
                  searchPlaceholder="Search document…"
                  emptyText="No document found."
                  icon={<FileText size={14} />}
                  disabled={isEditMode}
                />
              </div>
              <div>
                <FieldLabel icon={Hash} label="Sales No." />
                <InputField
                  icon={<Hash size={14} />}
                  placeholder="Sales No."
                  value={salesNo}
                  onChange={setSalesNo}
                  readOnly
                />
              </div>
              <div>
                <FieldLabel icon={Calendar} label="Sales Date" />
                <InputField
                  icon={<Calendar size={14} />}
                  placeholder="Sales Date"
                  value={salesDate}
                  readOnly
                />
              </div>
              <div>
                <FieldLabel icon={Tag} label="Invoice Tax Type" />
                <SearchableCombobox
                  value={invoiceTaxType}
                  onChange={setInvoiceTaxType}
                  options={taxTypeOptions}
                  placeholder={allInvoiceTaxTypesLoading ? "Loading…" : "Select Tax Type"}
                  searchPlaceholder="Search tax type…"
                  emptyText="No tax type found."
                  icon={<Tag size={14} />}
                  onOpen={handleTaxTypeOpen}
                />
              </div>
              <div>
                <FieldLabel icon={CreditCard} label="Payment Type" />
                <SearchableCombobox
                  value={paymentType}
                  onChange={setPaymentType}
                  options={paymentTypeOptions}
                  placeholder={paymentTypesLoading ? "Loading…" : "Select Payment Type"}
                  searchPlaceholder="Search payment…"
                  emptyText="No payment type found."
                  icon={<CreditCard size={14} />}
                />
              </div>
            </div>

            {/* Row 2: Customer | Cust. Ref Date | Cust. Ref No. | Currency | Ex. Rate */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mt-4 items-end">
              <div className="xl:col-span-2">
                <FieldLabel icon={Users} label="Customer" />
                <SearchableCombobox
                  value={customer}
                  onChange={setCustomer}
                  options={customerOptions}
                  placeholder={customersLoading ? "Loading…" : "Select Customer"}
                  searchPlaceholder="Search customer…"
                  emptyText="No customer found."
                  icon={<Users size={14} />}
                />
              </div>
              <div>
                <FieldLabel icon={CalendarDays} label="Cust. Ref Date" />
                <InputField
                  icon={<CalendarDays size={14} />}
                  placeholder="Cust. Ref Date"
                  value={custRefDate}
                  onChange={setCustRefDate}
                  type="date"
                />
              </div>
              <div>
                <FieldLabel icon={Receipt} label="Cust. Ref No." />
                <InputField
                  icon={<Receipt size={14} />}
                  placeholder="Cust. Ref No."
                  value={custRefNo}
                  onChange={setCustRefNo}
                />
              </div>
              <div>
                <FieldLabel icon={BadgeDollarSign} label="Currency" />
                <SearchableCombobox
                  value={currency}
                  onChange={(val) => {
                    currencyUserSelected.current = true;
                    setCurrency(val);
                    dispatch(fetchCurrencyExRate({
                      currencyID: Number(val),
                      date: new Date().toISOString(),
                    }));
                  }}
                  onOpen={() => dispatch(fetchCurrencyOptions())}
                  options={currencyComboOptions}
                  placeholder={currencyOptionsLoading ? "Loading…" : "Select Currency"}
                  searchPlaceholder="Search currency…"
                  emptyText="No currency found."
                  icon={<BadgeDollarSign size={14} />}
                />
              </div>
              <div>
                <FieldLabel icon={Globe} label="Exchange Rate" />
                <InputField
                  icon={<Globe size={14} />}
                  placeholder="1"
                  value={exRate}
                  onChange={setExRate}
                  type="number"
                />
              </div>
            </div>

            {/* Row 3: Round Off */}
            <div className="mt-4">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={roundOff}
                  onChange={(e) => setRoundOff(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#004687] dark:accent-blue-500 dark:[color-scheme:dark] cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Round Off</span>
              </label>
            </div>
          </SectionCard>

          {/* ═══════════════ SELECTED SALES ═══════════════ */}
          <SectionCard title="Selected Sales" icon={ShoppingBag}>
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex-1 min-w-[260px]">
                <FieldLabel icon={ShoppingBag} label="Selected Sales And Purchase" />
                <InputField
                  icon={<ShoppingBag size={14} />}
                  placeholder="Selected Sales And Purchase"
                  value={selectedSales}
                  onChange={setSelectedSales}
                />
              </div>
              <button
                type="button"
                className="h-9 px-5 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center shrink-0 transition-colors cursor-pointer"
              >
                <ShoppingBag size={13} />
                Sales
              </button>
            </div>
          </SectionCard>

          {/* ═══════════════ SERVICE BILL ITEMS TABLE ═══════════════ */}
          <ServiceBillItemsTable
            items={lineItems}
            onAdd={handleAddRow}
            onRemove={handleRemoveRow}
            onUpdate={handleUpdateRow}
            onItemSelect={handleItemSelect}
            serviceItems={serviceItems}
            serviceItemsLoading={serviceItemsLoading}
            onItemOpen={handleItemOpen}
            extraItemOptions={extraItemOptions}
          />

          {/* ── Remarks + Options ── */}
          <div className={sectionCls}>
            <SectionHeader icon={MessageSquare} title="Remarks & Options" />
            <div className={cn(sectionBodyCls, "flex items-start gap-6")}>
              <div className="flex-1">
                <textarea
                  rows={3}
                  placeholder="Enter Remarks, If Any"
                  value={remarks}
                  readOnly={generateRemarks}
                  onChange={(e) => { if (!generateRemarks) setRemarks(e.target.value); }}
                  className={cn(textareaCls, generateRemarks && "bg-slate-50 dark:bg-slate-800/60 cursor-default")}
                />
              </div>
              <div className="flex items-center gap-6 pt-2 shrink-0">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={generateRemarks}
                    onChange={(e) => setGenerateRemarks(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#004687] dark:accent-blue-500 dark:[color-scheme:dark] cursor-pointer"
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Generate Remarks</span>
                </label>
              </div>
            </div>
          </div>

          {/* ── Amount Summary ── */}
          <div className="flex justify-end">
            <div className="rounded-xl border border-[#004687]/20 dark:border-blue-800/50 bg-gradient-to-br from-[#004687]/5 to-[#6F8FAF]/5 dark:from-slate-900 dark:to-slate-900 shadow-sm px-6 py-4 min-w-[320px]">
              <div className="flex items-center justify-between gap-8">
                <p className="text-[13px] font-bold text-[#004687] dark:text-blue-400 uppercase tracking-widest">Net Amount</p>
                <span className="text-slate-400 dark:text-slate-500 text-[13px]">:</span>
                <p className="text-[20px] font-bold text-[#004687] dark:text-blue-400 font-mono min-w-[90px] text-right">
                  {netAmount}
                </p>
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
              onClick={() => onBack?.()}
              className="h-9 px-5 text-[13px] font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleClear}
              className={cn("h-9 px-5 text-[13px] font-medium rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer", amberBtnCls)}
            >
              <RefreshCw size={13} />
              {isEditMode ? "Reset" : "Clear"}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitLoading}
              className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitLoading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {isEditMode ? "Updating…" : "Saving…"}
                </>
              ) : (
                <>
                  <Save size={13} />
                  {isEditMode ? "Update" : "Submit"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateSalesServiceBill;
