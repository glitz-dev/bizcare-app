"use client";
import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import { fetchDocumentMasters, fetchInvoiceTaxTypes, fetchAllInvoiceTaxTypes, fetchPaymentTypes, fetchDefaultStores, fetchGSTTypes, fetchCustomers, fetchStores, fetchDefaultStates, fetchStateStartWith, fetchProductDetails, fetchProductionItemDetails, saveRetailInvoice, clearSaveRetailInvoice, fetchCurrencies, clearCurrencies, fetchCurrencyExRate, clearCurrencyExRate, fetchSelectedRetailInvoice, updateRetailInvoice, clearSelectedRetailInvoice, clearUpdateRetailInvoice, buildUpdateRetailInvoicePayload } from "../store/features/inventory/sales/retailInvoiceSlice";
import type { SaveRetailInvoicePayload, RetailInvoiceSalesDetail, RetailInvoiceListItem, SelectedRetailInvoice, SelectedRetailInvoiceDetail } from "../store/features/inventory/sales/retailInvoiceSlice";
import { toast } from "sonner";
import {
  FileText,
  Hash,
  Calendar,
  Store,
  Users,
  CreditCard,
  MapPin,
  Plus,
  Trash2,
  Settings2,
  Package,
  Percent,
  Check,
  X,
  Save,
  Loader2,
  RefreshCw,
  ChevronsUpDown,
  Globe,
  BadgeDollarSign,
  Tag,
  ReceiptText,
  Info,
  MessageSquare,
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

// ─── Shared style tokens (mirrors CreateSalesInvoice) ──────────────────────────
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
type InvoiceLineItem = {
  id: number;
  item: string;
  specification: string;
  currentStock: string;
  quantity: string;
  sUnit: string;
  sRate: string;
  gstPct: string;
  gstAmount: string;
  amount: string;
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
  // Used by the update flow only (not rendered)
  itemName?: string;
  itemCode?: string;
  salesUnitId?: number;
  unitMultiplier?: number;
};

function makeEmptyRow(id: number): InvoiceLineItem {
  return {
    id,
    item: "",
    specification: "",
    currentStock: "",
    quantity: "",
    sUnit: "",
    sRate: "",
    gstPct: "",
    gstAmount: "",
    amount: "",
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

// "2026-11-03T00:00:00" → "03-11-2026"
function isoToDDMMYYYY(iso: string | null | undefined): string {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  return m ? `${m[3]}-${m[2]}-${m[1]}` : getTodayFormatted();
}

const numStr = (v: number | null | undefined): string => (v == null ? "" : String(v));

// "" / NaN → null, otherwise the number (keeps a genuine 0)
const toNullableNum = (v: string): number | null => {
  const n = parseFloat(v);
  return isNaN(n) ? null : n;
};

// Full detail row for an item added while editing (no original row to spread from)
function makeNewSalesDetail(s: SelectedRetailInvoice): SelectedRetailInvoiceDetail {
  return {
    SalesTID: 0, SalesMID: s.SalesID, SalesM: null, ItemID: 0, ItemDescription: null,
    BatchID: null, ItemBatchM: null, Quantity: 0, SalesRate: 0, UnitMultiplier: 1,
    DiscountPercentage: null, DiscountAmount: null, TaxID: null, TaxPercentage: 0, TaxAmount: 0,
    Amount: 0, GrossAmount: 0, TotalAmount: 0, SalesUnitID: 0, ItemUnitM: null,
    CompanyID: s.CompanyID, BranchID: s.BranchID, FinYearID: s.FinYearID, Status: true,
    UserID: s.UserID, EntryDate: new Date().toISOString(), ModifiedUserID: null, ModifiedDate: null,
    SalesTGuid: "00000000-0000-0000-0000-000000000000",
    ServiceTaxPercentage: null, ServiceTaxID: null, ServiceTax: null,
    SGSTPer: null, CGSTPer: null, IGSTPer: null, UTGSTPer: null, CESSPer: null, VATPer: null,
    SGSTAmt: null, CGSTAmt: null, IGSTAmt: null, UTGSTAmt: null, CESSAmt: null, VATAmt: null,
    SoldQuantity: 0, Remarks: null, InvoicedQty: null, SpecID: null, SalesOrderTID: null,
    SalesOrderT: null, SalesOrderID: null, DeliveryNoteMID: null, DeliveryNoteTID: null,
    TaxCategoryID: null, BatchNo: null, StoreID: null, StockID: null, PurchaseRate: null,
    NetPRate: null, Free: null, TaxOnMRP: null, BarCode: null, StockLedgerID: null,
    PromotionId: null, PromotionSlno: null, PromotionQty: null, PromotionPrice: null,
    PromoStatus: null, DiscountOfferId: null, BOMMasterID: null, OrderDetailID: null,
    CostCentreID: null, ReturnedQty: null, Returned: null, LstSalesOutDetails: null,
    SalesOrderMID: null, ItemCode: null, ItemName: null, SizeName: null, DesignName: null,
    Spec: null, CurrencyExchRate: null, GrossAmt: null, SalesOrderNo: null, ItemUnitName: null,
  };
}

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
  adornment,
}: {
  icon?: React.ReactNode;
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  type?: string;
  readOnly?: boolean;
  adornment?: React.ReactNode;
}) {
  return (
    <div className="relative">
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className={cn(fieldInputCls, readOnly && "bg-slate-50 dark:bg-slate-800/60", adornment && "pr-9")}
      />
      {adornment && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
          {adornment}
        </span>
      )}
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
  onOpen,
  compact,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  icon?: React.ReactNode;
  onOpen?: () => boolean | void;
  compact?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";

  const handleOpenChange = (next: boolean) => {
    if (disabled) return;
    if (next && onOpen) {
      const allowed = onOpen();
      if (!allowed) return; // blocked — don't open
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

// ─── Invoice Items Table ───────────────────────────────────────────────────────
function InvoiceItemsTable({
  items,
  onAdd,
  onRemove,
  onUpdate,
  productOptions,
  productDetailsLoading,
  onItemOpen,
  onItemSelect,
  loadingRowId,
}: {
  items: InvoiceLineItem[];
  onAdd: () => void;
  onRemove: (id: number) => void;
  onUpdate: (id: number, field: keyof InvoiceLineItem, value: string) => void;
  productOptions: { label: string; value: string }[];
  productDetailsLoading: boolean;
  onItemOpen: () => boolean;
  onItemSelect: (rowId: number, itemId: string) => void;
  loadingRowId: number | null;
}) {
  const [colSettingsOpen, setColSettingsOpen] = useState(false);

  const allCols = [
    { key: "item", label: "Item" },
    { key: "specification", label: "Specification" },
    { key: "currentStock", label: "Current Stock" },
    { key: "quantity", label: "Quantity" },
    { key: "sUnit", label: "S.Unit" },
    { key: "sRate", label: "S.Rate" },
    { key: "gstPct", label: "GST %" },
    { key: "gstAmount", label: "GST Amt" },
    { key: "amount", label: "Amount" },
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
    row: InvoiceLineItem,
    field: keyof InvoiceLineItem,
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

  return (
    <div className={sectionCls}>
      {/* Header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
            <Package size={13} className="text-white" />
          </div>
          <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Invoice Items</span>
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
                  <th key={c.key} className={thCls}>{c.label}</th>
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
                    <div className="relative">
                      <SearchableCombobox
                        value={row.item}
                        onChange={(val) => {
                          onUpdate(row.id, "item", val);
                          onItemSelect(row.id, val);
                        }}
                        options={productOptions}
                        placeholder={productDetailsLoading ? "Loading…" : "Select Item"}
                        searchPlaceholder="Search item…"
                        emptyText="No item found."
                        icon={<Package size={12} />}
                        onOpen={() => onItemOpen()}
                        compact
                      />
                      {loadingRowId === row.id && (
                        <div className="absolute inset-0 flex items-center justify-center rounded-md bg-white/70 dark:bg-slate-900/70 pointer-events-none">
                          <svg className="animate-spin w-3.5 h-3.5 text-[#004687] dark:text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </td>
                )}
                {visibleCols.has("specification") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "specification", "Specifiction", "w-24")}
                  </td>
                )}
                {visibleCols.has("currentStock") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "currentStock", "Stock", "w-16", true)}
                  </td>
                )}
                {visibleCols.has("quantity") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "quantity", "0", "w-16", true)}
                  </td>
                )}
                {visibleCols.has("sUnit") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "sUnit", "Unit", "w-16")}
                  </td>
                )}
                {visibleCols.has("sRate") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "sRate", "0.000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("gstPct") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "gstPct", "0", "w-14", true)}
                  </td>
                )}
                {visibleCols.has("gstAmount") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "gstAmount", "0.000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("amount") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "amount", "0.000", "w-20", true)}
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
                {visibleCols.has("cessPct") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "cessPct", "0", "w-14", true)}
                  </td>
                )}
                {visibleCols.has("sgstAmt") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "sgstAmt", "0", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("cgstAmt") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "cgstAmt", "0", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("igstAmt") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "igstAmt", "0.0000", "w-20", true)}
                  </td>
                )}
                {visibleCols.has("utgstAmt") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "utgstAmt", "UTGST Amt", "w-24")}
                  </td>
                )}
                {visibleCols.has("cessAmt") && (
                  <td className="px-1 py-1">
                    {cellInput(row, "cessAmt", "0.0000", "w-20", true)}
                  </td>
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
interface CreateRetailInvoiceProps {
  onBack?: () => void;
  onSaveSuccess?: (newInvoice: RetailInvoiceListItem) => void;
  /** When set, the form loads this invoice (SalesID) and submits via UpdateChanges. */
  invoiceId?: number;
  onUpdateSuccess?: () => void;
}

const CreateRetailInvoice: React.FC<CreateRetailInvoiceProps> = ({ onBack, onSaveSuccess, invoiceId, onUpdateSuccess }) => {
  const dispatch = useDispatch<AppDispatch>();
  const { documentMasters, documentMastersLoading, invoiceTaxTypes, invoiceTaxTypesLoading, paymentTypes, paymentTypesLoading, defaultStores, gstTypes, gstTypesLoading, customers, customersLoading, stores, storesLoading, defaultStates, states, statesLoading, productDetails, productDetailsLoading, saveRetailInvoiceLoading, currencies, currenciesLoading, currencyExRateLoading, selectedRetailInvoice, selectedRetailInvoiceLoading, selectedRetailInvoiceError, updateRetailInvoiceLoading } = useSelector(
    (state: RootState) => state.retailInvoice
  );

  // ── Header fields ──────────────────────────────────────────────────────────
  const [document_, setDocument_] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const isEdit = invoiceId != null;
  const [invoiceDate, setInvoiceDate] = useState(getTodayFormatted());
  const [invoiceTaxType, setInvoiceTaxType] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [store, setStore] = useState("");
  const [customer, setCustomer] = useState("");
  const [gstType, setGstType] = useState("");
  const [state_, setState_] = useState("");
  const [currency, setCurrency] = useState("");
  const [exRate, setExRate] = useState("1");
  const [currencyName, setCurrencyName] = useState("");
  // Original detail rows from GET, keyed by line-item row id (update flow)
  const originalDetails = useRef<Map<number, SelectedRetailInvoiceDetail>>(new Map());
  const [remarks, setRemarks] = useState("");

  // ── Address fields ─────────────────────────────────────────────────────────
  const [shippingGstNo, setShippingGstNo] = useState("");
  const [shippingPhoneNo, setShippingPhoneNo] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [billingGstNo, setBillingGstNo] = useState("");
  const [billingPhoneNo, setBillingPhoneNo] = useState("");
  const [billingAddress, setBillingAddress] = useState("");

  // ── Fetch document masters on mount ───────────────────────────────────────
  useEffect(() => {
    if (isEdit) {
      // Edit: drop any stale invoice, load the selected one + the lookups the form needs
      dispatch(clearSelectedRetailInvoice());
      dispatch(clearUpdateRetailInvoice());
      dispatch(fetchSelectedRetailInvoice({ invoiceId: invoiceId! }));
      dispatch(fetchPaymentTypes());
      dispatch(fetchGSTTypes());
      dispatch(fetchCustomers());
      return () => {
        dispatch(clearSelectedRetailInvoice());
      };
    }
    dispatch(fetchDocumentMasters());
    dispatch(fetchPaymentTypes());
    dispatch(fetchDefaultStores());
    dispatch(fetchGSTTypes());
    dispatch(fetchCustomers());
    dispatch(fetchDefaultStates());
  }, [dispatch, invoiceId]);

  // ── Prefill Document and Invoice No. from first result ────────────────────
  useEffect(() => {
    if (isEdit) return;
    if (documentMasters.length > 0) {
      const first = documentMasters[0];
      setDocument_(first.DocumentName);
      setInvoiceNo(`${first.Prefix}-${first.StartingNo}`);
      setCurrency(String(first.CurrencyID));
      setExRate(String(first.ExchRate));
      dispatch(fetchInvoiceTaxTypes({ documentID: first.DocumentID }));
    }
  }, [documentMasters]);

  // ── Prefill Invoice Tax Type from first result ────────────────────────────
  useEffect(() => {
    if (isEdit) return;
    if (invoiceTaxTypes.length > 0) {
      setInvoiceTaxType(String(invoiceTaxTypes[0].InvoiceTaxTypeID));
    }
  }, [invoiceTaxTypes]);

  // ── Prefill Store from first result ──────────────────────────────────────
  useEffect(() => {
    if (isEdit) return;
    if (defaultStores.length > 0) {
      setStore(String(defaultStores[0].StoreID));
    }
  }, [defaultStores]);

  // ── Prefill State from defaultStates ──────────────────────────────────────
  useEffect(() => {
    if (isEdit) return;
    if (defaultStates.length > 0) {
      setState_(String(defaultStates[0].StateID));
    }
  }, [defaultStates]);

  // ── Line items ─────────────────────────────────────────────────────────────
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([makeEmptyRow(1)]);
  const [nextId, setNextId] = useState(2);
  const [loadingRowId, setLoadingRowId] = useState<number | null>(null);

  // ── Edit: fill the form from the fetched invoice ──────────────────────────
  const populateFromInvoice = (s: SelectedRetailInvoice) => {
    setDocument_(s.DocumentName ?? "");
    setInvoiceNo(s.SalesNo);
    setInvoiceDate(isoToDDMMYYYY(s.SalesDate));
    setInvoiceTaxType(String(s.InvoiceTaxTypeID));
    setPaymentType(String(s.PaymentTypeID));
    setStore(String(s.StoreID));
    setCustomer(String(s.CustomerID));
    setGstType(String(s.GSTTypeID));
    setState_(String(s.StateID));
    setCurrency(String(s.CurrencyID));
    setCurrencyName(s.Currency ?? "");
    setExRate(String(s.ExRate ?? 1));
    setRemarks(s.Remarks ?? "");
    setShippingGstNo(s.ShippingGSTNo ?? "");
    setShippingPhoneNo(s.ShippingPhNo ?? "");
    setShippingAddress(s.ShippingAddress ?? "");
    setBillingGstNo(s.BillingGSTNo ?? "");
    setBillingPhoneNo(s.BillingPhNo ?? "");
    setBillingAddress(s.BillingAddress ?? "");
    setRegistered(s.Registered);
    setDirectPurchase(s.DirectPurchase);

    originalDetails.current = new Map();
    const rows: InvoiceLineItem[] = s.LstSalesDetails.map((d, i) => {
      const id = i + 1;
      originalDetails.current.set(id, d);
      return {
        id,
        item: String(d.ItemID),
        itemName: d.ItemName ?? d.ItemCode ?? `Item ${d.ItemID}`,
        itemCode: d.ItemCode ?? "",
        specification: d.ItemDescription ?? d.Spec ?? "",
        currentStock: "",
        quantity: numStr(d.Quantity),
        sUnit: d.ItemUnitName ?? "",
        sRate: numStr(d.SalesRate),
        gstPct: numStr(d.TaxPercentage),
        gstAmount: numStr(d.TaxAmount),
        amount: numStr(d.Amount),
        sgstPct: numStr(d.SGSTPer),
        cgstPct: numStr(d.CGSTPer),
        igstPct: numStr(d.IGSTPer),
        utgstPct: numStr(d.UTGSTPer),
        cessPct: numStr(d.CESSPer),
        sgstAmt: numStr(d.SGSTAmt),
        cgstAmt: numStr(d.CGSTAmt),
        igstAmt: numStr(d.IGSTAmt),
        utgstAmt: numStr(d.UTGSTAmt),
        cessAmt: numStr(d.CESSAmt),
      };
    });
    setLineItems(rows.length > 0 ? rows : [makeEmptyRow(1)]);
    setNextId(rows.length > 0 ? rows.length + 1 : 2);
  };

  useEffect(() => {
    if (!isEdit || !selectedRetailInvoice || selectedRetailInvoice.SalesID !== invoiceId) return;
    populateFromInvoice(selectedRetailInvoice);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRetailInvoice]);

  useEffect(() => {
    if (isEdit && selectedRetailInvoiceError) toast.error(selectedRetailInvoiceError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRetailInvoiceError]);

  const handleAddRow = () => {
    setLineItems((prev) => [...prev, makeEmptyRow(nextId)]);
    setNextId((n) => n + 1);
  };
  const handleRemoveRow = (id: number) => {
    setLineItems((prev) => prev.filter((r) => r.id !== id));
  };
  const handleUpdateRow = (id: number, field: keyof InvoiceLineItem, value: string) => {
    setLineItems((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };
  const handleBulkUpdateRow = (id: number, patch: Partial<InvoiceLineItem>) => {
    setLineItems((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  // ── Item select: fetch production details and prefill row ─────────────────
  const handleItemSelect = async (rowId: number, itemId: string) => {
    if (!itemId) return;

    // Find the selected product to get its ItemCode
    const selectedProduct = productDetails.find((p) => String(p.ItemID) === itemId);
    if (!selectedProduct) return;

    // Keep item identity on the row (used by the update payload)
    handleBulkUpdateRow(rowId, {
      itemName: selectedProduct.ItemName,
      itemCode: selectedProduct.ItemCode ?? "",
      salesUnitId: selectedProduct.SalesUnitID,
      unitMultiplier: selectedProduct.UnitMultiplier,
    });

    // Find the selected customer to get CustomerCode
    const selectedCustomer = customers.find((c) => String(c.CustomerID) === customer);

    setLoadingRowId(rowId);
    try {
      const result = await dispatch(
        fetchProductionItemDetails({
          customerId: Number(customer),
          customerCode: selectedCustomer?.CustomerCode ?? "",
          invoiceTaxTypeId: Number(invoiceTaxType),
          itemCode: selectedProduct.ItemCode ?? "",
          itemId: selectedProduct.ItemID,
        })
      ).unwrap();

      if (result.length > 0) {
        const d = result[0];
        handleBulkUpdateRow(rowId, {
          specification: d.Description ?? "",
          currentStock: String(d.CurrentQuantity ?? ""),
          sUnit: d.SalesUnit ?? "",
          sRate: d.SalesRate != null ? String(d.SalesRate) : "",
          gstPct: d.TaxValue != null ? String(d.TaxValue) : "",
          sgstPct: d.SGST != null ? String(d.SGST) : "",
          cgstPct: d.CGST != null ? String(d.CGST) : "",
          igstPct: d.IGST != null ? String(d.IGST) : "",
          utgstPct: d.UTGST != null ? String(d.UTGST) : "",
          cessPct: d.CESS != null ? String(d.CESS) : "",
        });
      }
    } catch {
      toast.error("Failed to fetch item details. Please try again.");
    } finally {
      setLoadingRowId(null);
    }
  };

  // ── Checkboxes ─────────────────────────────────────────────────────────────
  const [registered, setRegistered] = useState(false);
  const [directPurchase, setDirectPurchase] = useState(false);

  // ── Static options (replace with real Redux data) ─────────────────────────
  // Edit: lookup lists load lazily, so make sure the invoice's saved value still has a label
  const loaded = isEdit ? selectedRetailInvoice : null;
  const withSelected = (
    opts: { label: string; value: string }[],
    value: string,
    origId: string | number | null | undefined,
    origLabel: string | null | undefined
  ) =>
    loaded && value && origLabel && String(origId) === value && !opts.some((o) => o.value === value)
      ? [...opts, { label: origLabel, value }]
      : opts;

  const documentOptions = withSelected(
    documentMasters.map((d) => ({
      label: d.DocumentName,
      value: d.DocumentName,
    })),
    document_, document_, document_
  );
  const taxTypeOptions = withSelected(
    invoiceTaxTypes.map((t) => ({
      label: t.InvoiceTaxType,
      value: String(t.InvoiceTaxTypeID),
    })),
    invoiceTaxType, loaded?.InvoiceTaxTypeID, loaded?.InvoiceTaxType
  );
  const paymentTypeOptions = withSelected(
    paymentTypes.map((p) => ({
      label: p.PaymentTypeName,
      value: String(p.PaymentTypeID),
    })),
    paymentType, loaded?.PaymentTypeID, loaded?.PaymentTypeName
  );
  const storeOptions = withSelected(
    (stores.length > 0 ? stores : defaultStores).map((s) => ({
      label: s.StoreName,
      value: String(s.StoreID),
    })),
    store, loaded?.StoreID, loaded?.StoreName
  );
  const customerOptions = withSelected(
    customers.map((c) => ({
      label: c.CustomerName,
      value: String(c.CustomerID),
    })),
    customer, loaded?.CustomerID, loaded?.CustomerName
  );
  const gstTypeOptions = withSelected(
    gstTypes.map((g) => ({
      label: g.GSTType,
      value: String(g.GSTTypeID),
    })),
    gstType, loaded?.GSTTypeID, loaded?.GSTType
  );
  const stateOptions = withSelected(
    (states.length > 0 ? states : defaultStates).map((s) => ({
      label: s.StateName,
      value: String(s.StateID),
    })),
    state_, loaded?.StateID, loaded?.StateName
  );
  const currencyOptions = withSelected(
    currencies.map((c) => ({
      label: `${c.Currency}${c.CurrencyCode ? ` (${c.CurrencyCode})` : ""}`,
      value: String(c.CurrencyID),
    })),
    currency, currency, currencyName
  );

  const productOptions = productDetails.map((p) => ({
    label: p.ItemName,
    value: String(p.ItemID),
  }));
  if (isEdit) {
    lineItems.forEach((r) => {
      if (r.item && r.itemName && !productOptions.some((o) => o.value === r.item)) {
        productOptions.push({ label: r.itemName, value: r.item });
      }
    });
  }

  // Returns true if the dropdown is allowed to open; false if blocked (no customer)
  const handleItemOpen = (): boolean => {
    if (!customer) {
      toast.warning("Please select a customer before adding items.", {
        style: {
          background: "#FF4433",
          color: "white",
          border: "1px solid #d97706",
        },
      });
      return false;
    }
    dispatch(fetchProductDetails());
    return true;
  };

  const handleClear = () => {
    // Edit: reset back to the saved invoice rather than to an empty form
    if (isEdit && selectedRetailInvoice) {
      populateFromInvoice(selectedRetailInvoice);
      return;
    }
    const first = documentMasters[0];
    setDocument_(first ? first.DocumentName : "");
    setInvoiceNo(first ? `${first.Prefix}-${first.StartingNo}` : "");
    setCurrency(first ? String(first.CurrencyID) : "");
    setExRate(first ? String(first.ExchRate) : "1");
    setInvoiceTaxType("");
    setPaymentType("");
    setStore("");
    setCustomer("");
    setGstType("");
    setState_("");
    setRemarks("");
    setShippingGstNo("");
    setShippingPhoneNo("");
    setShippingAddress("");
    setBillingGstNo("");
    setBillingPhoneNo("");
    setBillingAddress("");
    setLineItems([makeEmptyRow(1)]);
    setNextId(2);
    setRegistered(false);
    setDirectPurchase(false);
  };

  // ── Update (edit mode) ─────────────────────────────────────────────────────
  const handleUpdateSubmit = async () => {
    const s = selectedRetailInvoice;
    if (!s) return;

    const rows = lineItems.filter((row) => row.item);
    if (rows.length === 0) {
      toast.error("Please add at least one item.");
      return;
    }

    const selectedCustomer = customers.find((c) => String(c.CustomerID) === customer);
    const selectedStore = (stores.length > 0 ? stores : defaultStores).find((x) => String(x.StoreID) === store);
    const selectedPayType = paymentTypes.find((p) => String(p.PaymentTypeID) === paymentType);
    const selectedGstType = gstTypes.find((g) => String(g.GSTTypeID) === gstType);
    const selectedState = (states.length > 0 ? states : defaultStates).find((x) => String(x.StateID) === state_);
    const selectedTaxType = invoiceTaxTypes.find((t) => String(t.InvoiceTaxTypeID) === invoiceTaxType);

    // Each row: start from the original GET row (or a blank one for a new item) and
    // overwrite only what the grid edits. Gross/Total shift by the edit so whatever
    // convention the server uses for them is preserved.
    const details: SelectedRetailInvoiceDetail[] = rows.map((row) => {
      const base = originalDetails.current.get(row.id) ?? makeNewSalesDetail(s);
      const amt = parseFloat(row.amount) || 0;
      const tax = parseFloat(row.gstAmount) || 0;
      return {
        ...base,
        ItemID: Number(row.item),
        ItemCode: row.itemCode ?? base.ItemCode,
        ItemName: row.itemName ?? base.ItemName,
        SalesUnitID: row.salesUnitId ?? base.SalesUnitID,
        UnitMultiplier: row.unitMultiplier ?? base.UnitMultiplier,
        ItemDescription: row.specification || null,
        ItemUnitName: row.sUnit || base.ItemUnitName,
        Quantity: parseFloat(row.quantity) || 0,
        SalesRate: parseFloat(row.sRate) || 0,
        TaxPercentage: parseFloat(row.gstPct) || 0,
        TaxAmount: tax,
        Amount: amt,
        GrossAmount: base.GrossAmount + (amt - base.Amount),
        TotalAmount: base.TotalAmount + (amt + tax - base.Amount - base.TaxAmount),
        SGSTPer: toNullableNum(row.sgstPct),
        CGSTPer: toNullableNum(row.cgstPct),
        IGSTPer: toNullableNum(row.igstPct),
        UTGSTPer: toNullableNum(row.utgstPct),
        CESSPer: toNullableNum(row.cessPct),
        SGSTAmt: toNullableNum(row.sgstAmt),
        CGSTAmt: toNullableNum(row.cgstAmt),
        IGSTAmt: toNullableNum(row.igstAmt),
        UTGSTAmt: toNullableNum(row.utgstAmt),
        CESSAmt: toNullableNum(row.cessAmt),
      };
    });

    const round4 = (v: number) => Number(v.toFixed(4));
    const sum = (f: (d: SelectedRetailInvoiceDetail) => number) => details.reduce((a, d) => a + f(d), 0);
    const gross = sum((d) => d.Amount);
    const tax = sum((d) => d.TaxAmount);
    const origGross = s.LstSalesDetails.reduce((a, d) => a + d.Amount, 0);
    const origTax = s.LstSalesDetails.reduce((a, d) => a + d.TaxAmount, 0);

    const payload = buildUpdateRetailInvoicePayload(s, {
      CustomerID: Number(customer),
      CustomerName: selectedCustomer?.CustomerName ?? s.CustomerName,
      InvoiceTaxTypeID: Number(invoiceTaxType),
      InvoiceTaxType: selectedTaxType?.InvoiceTaxType ?? s.InvoiceTaxType,
      PaymentTypeID: Number(paymentType),
      PaymentTypeName: selectedPayType?.PaymentTypeName ?? s.PaymentTypeName,
      StoreID: Number(store),
      StoreName: selectedStore?.StoreName ?? s.StoreName,
      GSTTypeID: Number(gstType),
      GSTType: selectedGstType?.GSTType ?? s.GSTType,
      StateID: Number(state_),
      StateName: selectedState?.StateName ?? s.StateName,
      CurrencyID: Number(currency),
      Currency: currencyName || s.Currency,
      BillingGSTNo: billingGstNo || null,
      BillingPhNo: billingPhoneNo || null,
      BillingAddress: billingAddress || null,
      ShippingGSTNo: shippingGstNo || null,
      ShippingPhNo: shippingPhoneNo || null,
      ShippingAddress: shippingAddress || null,
      Remarks: remarks || null,
      Registered: registered,
      DirectPurchase: directPurchase,
      LstSalesDetails: details,
      GrossAmount: round4(s.GrossAmount + (gross - origGross)),
      NetAmount: round4(s.NetAmount + (gross + tax) - (origGross + origTax)),
      TotalQuantity: round4(sum((d) => d.Quantity)),
      TotalTax: round4(tax),
      TotalSGSTAmt: round4(sum((d) => d.SGSTAmt ?? 0)),
      TotalCGSTAmt: round4(sum((d) => d.CGSTAmt ?? 0)),
      TotalIGSTAmt: round4(sum((d) => d.IGSTAmt ?? 0)),
      TotalUTGSTAmt: round4(sum((d) => d.UTGSTAmt ?? 0)),
      TotalCESSAmt: round4(sum((d) => d.CESSAmt ?? 0)),
    });

    try {
      const result = await dispatch(updateRetailInvoice({ payload })).unwrap();
      dispatch(clearUpdateRetailInvoice());
      toast.success(`Invoice ${result.MessageId ?? invoiceNo} updated successfully!`, {
        style: {
          background: "#097969",
          color: "white",
          border: "1px solid #d97706",
        },
      });
      onUpdateSuccess?.();
      onBack?.();
    } catch (err: unknown) {
      toast.error(typeof err === "string" ? err : err instanceof Error ? err.message : "Failed to update invoice. Please try again.");
    }
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    // ── Basic validation ───────────────────────────────────────────────────
    if (!customer) {
      toast.error("Please select a customer.");
      return;
    }
    if (!store) {
      toast.error("Please select a store.");
      return;
    }
    if (!paymentType) {
      toast.error("Please select a payment type.");
      return;
    }
    if (isEdit) {
      await handleUpdateSubmit();
      return;
    }

    // ── Lookup display values from selected IDs ────────────────────────────
    const selectedCustomer = customers.find((c) => String(c.CustomerID) === customer);
    const selectedStore = (stores.length > 0 ? stores : defaultStores).find((s) => String(s.StoreID) === store);
    const selectedPayType = paymentTypes.find((p) => String(p.PaymentTypeID) === paymentType);
    const selectedGstType = gstTypes.find((g) => String(g.GSTTypeID) === gstType);
    const selectedState = (states.length > 0 ? states : defaultStates).find((s) => String(s.StateID) === state_);
    const selectedDoc = documentMasters.find((d) => d.DocumentName === document_);
    const selectedTaxType = invoiceTaxTypes.find((t) => String(t.InvoiceTaxTypeID) === invoiceTaxType);
    const selectedCurrency = currencies.find((c) => String(c.CurrencyID) === currency);

    // ── Build LstSalesDetails from lineItems ──────────────────────────────
    const lstSalesDetails: RetailInvoiceSalesDetail[] = lineItems
      .filter((row) => row.item)
      .map((row) => {
        const product = productDetails.find((p) => String(p.ItemID) === row.item);
        return {
          ItemID: Number(row.item),
          ItemCode: product?.ItemCode ?? null,
          ItemName: product?.ItemName ?? "",
          Description: row.specification || null,
          Quantity: parseFloat(row.quantity) || 0,
          SalesUnitID: product?.SalesUnitID ?? 0,
          SalesUnit: row.sUnit || product?.SalesUnit || "",
          SalesRate: parseFloat(row.sRate) || 0,
          TaxValue: parseFloat(row.gstPct) || 0,
          TaxAmount: parseFloat(row.gstAmount) || 0,
          Amount: parseFloat(row.amount) || 0,
          SGST: parseFloat(row.sgstPct) || null,
          CGST: parseFloat(row.cgstPct) || null,
          IGST: parseFloat(row.igstPct) || null,
          UTGST: parseFloat(row.utgstPct) || null,
          CESS: parseFloat(row.cessPct) || null,
          SGSTAmount: parseFloat(row.sgstAmt) || null,
          CGSTAmount: parseFloat(row.cgstAmt) || null,
          IGSTAmount: parseFloat(row.igstAmt) || null,
          UTGSTAmount: parseFloat(row.utgstAmt) || null,
          CESSAmount: parseFloat(row.cessAmt) || null,
        };
      });

    // ── Compute totals from lineItems ──────────────────────────────────────
    const totalQty = lstSalesDetails.reduce((s, r) => s + r.Quantity, 0);
    const grossAmt = lstSalesDetails.reduce((s, r) => s + r.Amount, 0);
    const totalTax = lstSalesDetails.reduce((s, r) => s + r.TaxAmount, 0);
    const netAmt = grossAmt + totalTax;
    const totalSGST = lstSalesDetails.reduce((s, r) => s + (r.SGSTAmount ?? 0), 0);
    const totalCGST = lstSalesDetails.reduce((s, r) => s + (r.CGSTAmount ?? 0), 0);
    const totalIGST = lstSalesDetails.reduce((s, r) => s + (r.IGSTAmount ?? 0), 0);
    const totalUTGST = lstSalesDetails.reduce((s, r) => s + (r.UTGSTAmount ?? 0), 0);
    const totalCESS = lstSalesDetails.reduce((s, r) => s + (r.CESSAmount ?? 0), 0);

    const now = new Date().toISOString();

    const payload: SaveRetailInvoicePayload = {
      RetInvDateStr: invoiceDate,
      TaxPercHead: "GST %",
      TaxAmountHead: "GST Amt",
      Intercompany: false,
      BillingAddress: billingAddress || null,
      BillingPhNo: billingPhoneNo || null,
      ChequeDate: null,
      Currency: selectedCurrency?.Currency ?? "",
      CurrencyID: Number(currency),
      CustRefDate: null,
      CustomerCode: selectedCustomer?.CustomerCode ?? null,
      CustomerID: Number(customer),
      CustomerName: selectedCustomer?.CustomerName ?? "",
      DateTypeList: { Id: 0, Name: "Proforma Date" },
      DeliveryWeek: null,
      DirectPurchase: directPurchase,
      DocumentID: selectedDoc?.DocumentID ?? 0,
      DocumentName: document_,
      ExRate: parseFloat(exRate) || 1,
      ExpIncSalesOrderDocID: 0,
      GSTType: selectedGstType?.GSTType ?? "",
      GSTTypeID: Number(gstType),
      GrossAmount: grossAmt.toFixed(4),
      GrossAmountBase: grossAmt,
      IsGST: selectedDoc?.IsGST ?? true,
      IsLocalOrder: false,
      LstSalesDetails: lstSalesDetails,
      NetAmount: netAmt.toFixed(4),
      OtherAdditionalAmount: "0.0000",
      OtherAdditionalAmountBase: "0.000",
      OtherDeductionAmount: "0.0000",
      OtherDeductionAmountBase: "0.000",
      PaymentTypeID: Number(paymentType),
      PaymentTypeName: selectedPayType?.PaymentTypeName ?? "",
      PreNetAmount: netAmt.toFixed(3),
      PreNetAmountBase: netAmt.toFixed(3),
      ProbableAdvDate: null,
      ProdCompletionDate: null,
      ProjectedArrivalDate: null,
      Registered: registered,
      ReviewDate: now,
      ReviewDateStr: invoiceDate,
      ReviewedOn: now,
      SalesDate: now,
      SalesNo: invoiceNo,
      SalesRefDate: null,
      SameShippingAddress: false,
      ShipmentDate: null,
      ShippingAddress: shippingAddress || null,
      StateID: Number(state_),
      StateName: selectedState?.StateName ?? "",
      StoreID: Number(store),
      StoreName: selectedStore?.StoreName ?? "",
      TaxInvoice: true,
      TaxMasterID: selectedDoc?.TaxMasterID ?? 1,
      TotalCESSAmt: totalCESS,
      TotalCGSTAmt: totalCGST,
      TotalDiscount: "0.0000",
      TotalDiscountBase: 0,
      TotalIGSTAmt: totalIGST,
      TotalNetAmountWithOutRounding: netAmt.toFixed(4),
      TotalNetAmountWithOutTax: grossAmt.toFixed(4),
      TotalQuantity: totalQty.toFixed(4),
      TotalSGSTAmt: totalSGST,
      TotalTax: totalTax,
      TotalTaxBase: totalTax.toFixed(3),
      TotalUTGSTAmt: totalUTGST,
      TotalVATAmount: 0,
      InvoiceTaxType: selectedTaxType?.InvoiceTaxType ?? "",
      InvoiceTaxTypeID: Number(invoiceTaxType),
    };

    try {
      const result = await dispatch(saveRetailInvoice(payload)).unwrap();
      if (result.Success) {
        dispatch(clearSaveRetailInvoice());
        toast.success(`Invoice ${invoiceNo} saved successfully!`,{
           style: {
          background: "#097969",
          color: "white",
          border: "1px solid #d97706",
        }
        });
        onSaveSuccess?.({
          SalesID: result.Id,
          SalesNo: invoiceNo,
          SalesDate: invoiceDate,
          CustomerName: selectedCustomer?.CustomerName ?? "",
          NetAmount: netAmt,
          CreatedBy: "Admin",
          Approve: "Pending",
          ApprovedBY: "",
          CustomerCode: selectedCustomer?.CustomerCode ?? null,
          Document: document_,
          FaClass: selectedCustomer?.FaClass ?? "fas fa-rupee-sign",
          TotalRowCount: 0,
        });
        onBack?.();
      } else {
        toast.error(result.Message || "Failed to save invoice. Please try again.");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save invoice. Please try again.");
    }
  };

  // ── Net Amount ─────────────────────────────────────────────────────────────
  const netAmount = React.useMemo(() => {
    const total = lineItems.reduce((sum, row) => sum + (parseFloat(row.amount) || 0), 0);
    return total.toFixed(2);
  }, [lineItems]);

  // Edit: wait for the selected invoice before showing the form
  if (isEdit && (selectedRetailInvoiceLoading || !selectedRetailInvoice || selectedRetailInvoice.SalesID !== invoiceId)) {
    return (
      <div>
        <PageHeader
          title="Retail Invoice"
          subtitle="Edit Retail Invoice"
          icon={<ReceiptText size={16} className="text-white" />}
          createButtonLabel="Retail Invoice List"
          onCreateClick={() => onBack?.()}
        />
        <div className="flex items-center justify-center gap-2 py-24 text-[13px] text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
          {selectedRetailInvoiceError ? (
            selectedRetailInvoiceError
          ) : (
            <>
              <Loader2 size={16} className="animate-spin" /> Loading invoice…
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
        title="Retail Invoice"
        subtitle={isEdit ? "Edit Retail Invoice" : "Create Retail Invoice"}
        icon={<ReceiptText size={16} className="text-white" />}
        createButtonLabel="Retail Invoice List"
        onCreateClick={() => onBack?.()}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">

        {/* ═══════════════ ACCORDION SECTIONS ═══════════════ */}
        <SectionCard title="Invoice Information" icon={FileText}>
              {/* Row 1 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <FieldLabel icon={FileText} label="Document" />
                  <SearchableCombobox
                    value={document_}
                    onChange={(val) => {
                      setDocument_(val);
                      const selected = documentMasters.find((d) => d.DocumentName === val);
                      if (selected) setInvoiceNo(`${selected.Prefix}-${selected.StartingNo}`);
                    }}
                    placeholder={documentMastersLoading ? "Loading…" : "Select Document"}
                    searchPlaceholder="Search document…"
                    emptyText="No document found."
                    icon={<FileText size={14} />}
                    options={documentOptions}
                    disabled={isEdit}
                  />
                </div>
                <div>
                  <FieldLabel icon={Hash} label="Invoice No." />
                  <InputField
                    icon={<Hash size={14} />}
                    placeholder="Invoice No."
                    value={invoiceNo}
                    onChange={setInvoiceNo}
                    readOnly
                  />
                </div>
                <div>
                  <FieldLabel icon={Calendar} label="Invoice Date" />
                  <InputField
                    icon={<Calendar size={14} />}
                    placeholder="Invoice Date"
                    value={invoiceDate}
                    readOnly
                  />
                </div>
                <div>
                  <FieldLabel icon={Tag} label="Invoice Tax Type" />
                  <SearchableCombobox
                    value={invoiceTaxType}
                    onChange={setInvoiceTaxType}
                    placeholder={invoiceTaxTypesLoading ? "Loading…" : "Select Tax Type"}
                    searchPlaceholder="Search tax type…"
                    emptyText="No tax type found."
                    icon={<Tag size={14} />}
                    options={taxTypeOptions}
                    onOpen={() => {
                      const selectedDoc = documentMasters.find((d) => d.DocumentName === document_);
                      dispatch(fetchAllInvoiceTaxTypes({ taxMasterId: selectedDoc?.TaxMasterID ?? 1 }));
                      return true;
                    }}
                  />
                </div>
                <div>
                  <FieldLabel icon={CreditCard} label="Payment Type" />
                  <SearchableCombobox
                    value={paymentType}
                    onChange={setPaymentType}
                    placeholder={paymentTypesLoading ? "Loading…" : "Select Payment Type"}
                    searchPlaceholder="Search payment…"
                    emptyText="No payment type found."
                    icon={<CreditCard size={14} />}
                    options={paymentTypeOptions}
                  />
                </div>
                <div>
                  <FieldLabel icon={Store} label="Store" />
                  <SearchableCombobox
                    value={store}
                    onChange={setStore}
                    placeholder={storesLoading ? "Loading…" : "Select Store"}
                    searchPlaceholder="Search store…"
                    emptyText="No store found."
                    icon={<Store size={14} />}
                    options={storeOptions}
                    onOpen={() => {
                      dispatch(fetchStores());
                      return true;
                    }}
                  />
                </div>
              </div>

              {/* Row 2 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                <div className="md:col-span-2">
                  <FieldLabel icon={Users} label="Customer" />
                  <SearchableCombobox
                    value={customer}
                    onChange={(val) => {
                      setCustomer(val);
                      const selected = customers.find((c) => String(c.CustomerID) === val);
                      setBillingAddress(selected?.CustomerAddress ?? "");
                    }}
                    placeholder={customersLoading ? "Loading…" : "Select Customer"}
                    searchPlaceholder="Search customer…"
                    emptyText="No customer found."
                    icon={<Users size={14} />}
                    options={customerOptions}
                  />
                </div>
                <div>
                  <FieldLabel icon={Percent} label="GST Type" />
                  <SearchableCombobox
                    value={gstType}
                    onChange={setGstType}
                    placeholder={gstTypesLoading ? "Loading…" : "Select GST Type"}
                    searchPlaceholder="Search GST type…"
                    emptyText="No GST type found."
                    icon={<Percent size={14} />}
                    options={gstTypeOptions}
                    onOpen={() => { dispatch(fetchGSTTypes()); return true; }}
                  />
                </div>
                <div>
                  <FieldLabel icon={MapPin} label="State" />
                  <SearchableCombobox
                    value={state_}
                    onChange={setState_}
                    placeholder={statesLoading ? "Loading…" : "Select State"}
                    searchPlaceholder="Search state…"
                    emptyText="No state found."
                    icon={<MapPin size={14} />}
                    options={stateOptions}
                    onOpen={() => { dispatch(fetchStateStartWith()); return true; }}
                  />
                </div>
                <div>
                  <FieldLabel icon={BadgeDollarSign} label="Currency" />
                  <SearchableCombobox
                    value={currency}
                    onChange={async (val) => {
                      setCurrency(val);
                      setCurrencyName(currencies.find((c) => String(c.CurrencyID) === val)?.Currency ?? "");
                      dispatch(clearCurrencies());
                      dispatch(clearCurrencyExRate());
                      setExRate("1");
                      if (val) {
                        try {
                          const result = await dispatch(
                            fetchCurrencyExRate({
                              currencyID: Number(val),
                              date: new Date().toISOString(),
                            })
                          ).unwrap();
                          setExRate(String(result.ExchRate ?? "1"));
                        } catch {
                          // leave exRate as "1" if no rate found
                        }
                      }
                    }}
                    placeholder={currenciesLoading ? "Loading…" : "Select Currency"}
                    searchPlaceholder="Search currency…"
                    emptyText="No currency found."
                    icon={<BadgeDollarSign size={14} />}
                    options={currencyOptions}
                    onOpen={() => {
                      dispatch(fetchCurrencies());
                      return true;
                    }}
                  />
                </div>
                <div>
                  <FieldLabel icon={Globe} label="Ex. Rate" />
                  <div className="relative">
                    <InputField
                      adornment={currencyExRateLoading ? <Loader2 size={14} className="animate-spin" /> : undefined}
                      placeholder="1"
                      value={exRate}
                      onChange={setExRate}
                      type="number"
                      readOnly={currencyExRateLoading}
                    />
                  </div>
                </div>
              </div>
        </SectionCard>

        <SectionCard title="Shipping & Billing Details" icon={MapPin}>
              {/* Row 1 — GST No. + Phone No. (Shipping left, Billing right) */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <FieldLabel icon={Hash} label="Shipping GST No." />
                  <InputField
                    icon={<Hash size={14} />}
                    placeholder="Enter Shipping GST No"
                    value={shippingGstNo}
                    onChange={setShippingGstNo}
                  />
                </div>
                <div>
                  <FieldLabel icon={CreditCard} label="Shipping Phone No." />
                  <InputField
                    icon={<CreditCard size={14} />}
                    placeholder="Enter Shipping Phone No."
                    value={shippingPhoneNo}
                    onChange={setShippingPhoneNo}
                    type="tel"
                  />
                </div>
                <div>
                  <FieldLabel icon={Hash} label="Billing GST No." />
                  <InputField
                    icon={<Hash size={14} />}
                    placeholder="Enter Billing GST No."
                    value={billingGstNo}
                    onChange={setBillingGstNo}
                  />
                </div>
                <div>
                  <FieldLabel icon={CreditCard} label="Billing Phone No." />
                  <InputField
                    icon={<CreditCard size={14} />}
                    placeholder="Enter Billing Phone No."
                    value={billingPhoneNo}
                    onChange={setBillingPhoneNo}
                    type="tel"
                  />
                </div>
              </div>

              {/* Row 2 — Address textareas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <FieldLabel icon={MapPin} label="Shipping Address" />
                  <div className="relative">
                    <textarea
                      rows={3}
                      placeholder="Enter Shipping Address"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className={textareaCls}
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel icon={MapPin} label="Billing Address" />
                  <div className="relative">
                    <textarea
                      rows={3}
                      placeholder="Enter Billing Address"
                      value={billingAddress}
                      onChange={(e) => setBillingAddress(e.target.value)}
                      className={textareaCls}
                    />
                  </div>
                </div>
              </div>
        </SectionCard>

        {/* ═══════════════ INVOICE ITEMS TABLE ═══════════════ */}
        <InvoiceItemsTable
          items={lineItems}
          onAdd={handleAddRow}
          onRemove={handleRemoveRow}
          onUpdate={handleUpdateRow}
          productOptions={productOptions}
          productDetailsLoading={productDetailsLoading}
          onItemOpen={handleItemOpen}
          onItemSelect={handleItemSelect}
          loadingRowId={loadingRowId}
        />

        {/* ── Remarks + Options ── */}
        <div className={sectionCls}>
          <SectionHeader icon={MessageSquare} title="Remarks & Options" />
          <div className={cn(sectionBodyCls, "flex items-start gap-6")}>
            <div className="flex-1">
              <textarea
                rows={3}
                placeholder="Enter Remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className={textareaCls}
              />
            </div>
            <div className="flex items-center gap-6 pt-2 shrink-0">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={registered}
                  onChange={(e) => setRegistered(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#004687] dark:accent-blue-500 dark:[color-scheme:dark] cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Registered</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={directPurchase}
                  onChange={(e) => setDirectPurchase(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#004687] dark:accent-blue-500 dark:[color-scheme:dark] cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Direct Purchase</span>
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
            disabled={saveRetailInvoiceLoading || updateRetailInvoiceLoading}
            className={cn("h-9 px-5 text-[13px] font-medium rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed", amberBtnCls)}
          >
            <RefreshCw size={13} />
            Clear
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saveRetailInvoiceLoading || updateRetailInvoiceLoading}
            className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {saveRetailInvoiceLoading || updateRetailInvoiceLoading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Save size={13} />
                {isEdit ? "Update" : "Submit"}
              </>
            )}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
};

export default CreateRetailInvoice;
