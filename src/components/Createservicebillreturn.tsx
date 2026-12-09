import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
  FileText,
  Hash,
  CalendarDays,
  Building2,
  ReceiptText,
  ShieldCheck,
  CreditCard,
  Landmark,
  Percent,
  Plus,
  Trash2,
  MessageSquare,
  SlidersHorizontal,
  RefreshCw,
  Save,
  ChevronDown,
  ChevronsUpDown,
  Check,
  PackageX,
  TrendingDown,
  ArrowLeftRight,
  IndianRupee,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { PageHeader } from "@/common/PageHeader";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  fetchPaymentTypeStartWith,
  fetchDefaultStore,
  fetchAllSuppliers,
  fetchServiceBillsForReturn,
  fetchSelectedPurchase,
  type ServiceBillForReturnItem,
  setSelectedSupplier,
  setSelectedServiceBillForReturn,
  setSelectedPaymentType,
  clearServiceBillForReturnList,
  clearSelectedPurchase,
} from "../store/features/inventory/procurement/servicebillreturnSlice";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface Option {
  value: string;
  label: string;
  sub?: string;
}

interface ReturnLineItem {
  id: number;
  item: string;
  crDr: string;
  pRate: string;
  discPercent: string;
  taxPercent: string;
  qty: string;
  igst: boolean;
}

// ─── Field Components ──────────────────────────────────────────────────────────

const labelCls =
  "flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const iconCls = "text-[#004687] dark:text-blue-400";
const fieldCls =
  "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all";
const lineInputCls =
  "h-7 w-full px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500";
const cardCls =
  "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden";
const cardHeaderCls =
  "bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50";

interface SelectFieldProps {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder?: string;
}

function SelectField({ label, icon, value, onChange, options, placeholder }: SelectFieldProps) {
  return (
    <div>
      <label className={labelCls}>
        <span className={iconCls}>{icon}</span>
        {label}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldCls} pr-8 appearance-none`}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={13}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
        />
      </div>
    </div>
  );
}

interface InputFieldProps {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange?: (v: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  type?: string;
}

function InputField({ label, icon, value, onChange, placeholder, readOnly, type = "text" }: InputFieldProps) {
  return (
    <div>
      <label className={labelCls}>
        <span className={iconCls}>{icon}</span>
        {label}
      </label>
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className={`${fieldCls} placeholder:text-slate-300 dark:placeholder:text-slate-500 read-only:bg-slate-50 dark:read-only:bg-slate-800/50 read-only:text-slate-400 dark:read-only:text-slate-500`}
      />
    </div>
  );
}

interface SearchableSelectProps {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  loading?: boolean;
  disabled?: boolean;
}

function SearchableSelect({
  label,
  icon,
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder = "Search…",
  emptyText = "No results found.",
  loading = false,
  disabled = false,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <div>
      <label className={labelCls}>
        <span className={iconCls}>{icon}</span>
        {label}
      </label>
      <Popover open={open && !disabled} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={`${fieldCls} text-left flex items-center justify-between disabled:opacity-60 disabled:cursor-not-allowed`}
          >
            <span
              className={
                selected
                  ? "text-slate-700 dark:text-slate-200 truncate"
                  : "text-slate-300 dark:text-slate-500"
              }
            >
              {selected?.label ?? placeholder}
            </span>
            {loading ? (
              <Loader2 size={13} className="animate-spin text-slate-400 dark:text-slate-500 shrink-0 ml-1" />
            ) : (
              <ChevronsUpDown size={13} className="text-slate-400 dark:text-slate-500 shrink-0 ml-1" />
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="p-0 w-[--radix-popover-trigger-width] bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
          align="start"
        >
          <Command>
            <CommandInput
              placeholder={searchPlaceholder}
              className="h-9 text-[13px] text-slate-700 dark:text-slate-200"
            />
            <CommandList className="max-h-52">
              <CommandEmpty className="py-3 text-center text-[12px] text-slate-400 dark:text-slate-500">
                {loading ? "Loading…" : emptyText}
              </CommandEmpty>
              <CommandGroup>
                {options.map((o) => (
                  <CommandItem
                    key={o.value}
                    value={`${o.label} ${o.sub ?? ""} ${o.value}`}
                    onSelect={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    className="text-[13px] cursor-pointer text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 focus:bg-slate-50 dark:focus:bg-slate-700 aria-selected:bg-slate-50 dark:aria-selected:bg-slate-700"
                  >
                    <Check
                      size={13}
                      className={`mr-2 shrink-0 ${
                        value === o.value
                          ? "opacity-100 text-[#004687] dark:text-blue-400"
                          : "opacity-0"
                      }`}
                    />
                    <span className="font-medium">{o.label}</span>
                    {o.sub && (
                      <span className="ml-2 text-[11px] text-slate-400 dark:text-slate-500 truncate">
                        {o.sub}
                      </span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

const num = (v: string) => parseFloat(v) || 0;
const fmt = (n: number, d = 2) => n.toFixed(d);

const emptyLine = (id: number): ReturnLineItem => ({
  id,
  item: "",
  crDr: "Debit",
  pRate: "",
  discPercent: "",
  taxPercent: "",
  qty: "1",
  igst: false,
});

const calcLine = (l: ReturnLineItem) => {
  const gross = num(l.pRate) * (num(l.qty) || 1);
  const discount = gross * (num(l.discPercent) / 100);
  const taxable = gross - discount;
  const taxAmt = taxable * (num(l.taxPercent) / 100);
  return { gross, discount, taxable, taxAmt, net: taxable + taxAmt };
};

// Intra-state tax splits equally into SGST/CGST; inter-state is all IGST
const splitTax = (l: ReturnLineItem) => {
  const tax = num(l.taxPercent);
  return l.igst
    ? { sgst: 0, cgst: 0, igst: tax, utgst: 0 }
    : { sgst: tax / 2, cgst: tax / 2, igst: 0, utgst: 0 };
};

const formatInvoiceDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB").replace(/\//g, "-");
};

// ─── Static option lists (no API yet) ──────────────────────────────────────────

const documentOptions: Option[] = [];

const tableColumns = [
  { label: "Sl.No.", w: "w-10" },
  { label: "Item", w: "min-w-[180px]" },
  { label: "Cr/Dr", w: "w-20" },
  { label: "P.Rate", w: "w-24" },
  { label: "Discount %", w: "w-20" },
  { label: "Discount", w: "w-20" },
  { label: "Tax %", w: "w-16" },
  { label: "Tax Amount", w: "w-24" },
  { label: "Net Amount", w: "w-24" },
  { label: "SGST %", w: "w-16" },
  { label: "CGST %", w: "w-16" },
  { label: "IGST %", w: "w-16" },
  { label: "UTGST %", w: "w-16" },
  { label: "SGST Amt", w: "w-20" },
  { label: "CGST Amt", w: "w-20" },
  { label: "IGST Amt", w: "w-20" },
  { label: "", w: "w-8" },
];

// ─── Main Component ────────────────────────────────────────────────────────────

export default function CreateServiceBillReturn({ onBack }: { onBack?: () => void }) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    paymentTypeList,
    paymentTypeLoading,
    paymentTypeError,
    defaultStoreError,
    supplierList,
    supplierLoading,
    supplierError,
    serviceBillForReturnList,
    serviceBillForReturnLoading,
    serviceBillForReturnError,
    selectedPurchase,
    selectedPurchaseLoading,
    selectedPurchaseError,
  } = useSelector((state: RootState) => state.serviceBillReturn);

  // Header fields
  const [documentId, setDocumentId] = useState("");
  const [receiptNo, setReceiptNo] = useState("");
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().split("T")[0]);
  const [supplierId, setSupplierId] = useState("");
  const [serviceBillId, setServiceBillId] = useState("");
  const [paymentTypeId, setPaymentTypeId] = useState("");
  const [invoiceTaxType, setInvoiceTaxType] = useState("");
  const [tdsHeadLabel, setTdsHeadLabel] = useState("");
  const [roundOff, setRoundOff] = useState(false);

  // TDS
  const [tdsHeadId, setTdsHeadId] = useState("");
  const [tdsPercent, setTdsPercent] = useState("");
  const [tdsAmount, setTdsAmount] = useState("");

  const [remarks, setRemarks] = useState("");

  // Lines
  const [lines, setLines] = useState<ReturnLineItem[]>([emptyLine(1)]);
  const nextId = React.useRef(2);

  const addLine = () => setLines((p) => [...p, emptyLine(nextId.current++)]);
  const removeLine = (id: number) => setLines((p) => p.filter((l) => l.id !== id));
  const updateLine = (id: number, key: keyof ReturnLineItem, val: string) =>
    setLines((p) => p.map((l) => (l.id === id ? { ...l, [key]: val } : l)));

  // ─── Initial lookups ──────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchPaymentTypeStartWith());
    dispatch(fetchDefaultStore());
    dispatch(fetchAllSuppliers());
  }, [dispatch]);

  // ─── Dropdown options from the store ──────────────────────────────────────
  const supplierOptions: Option[] = useMemo(
    () =>
      supplierList.map((s: any) => ({
        value: String(s.SupplierID),
        label: s.SupplierName,
        sub: s.SupplierCode ?? undefined,
      })),
    [supplierList]
  );

  const serviceBillOptions: Option[] = useMemo(
    () =>
      serviceBillForReturnList.map((b: any) => ({
        value: String(b.PurchaseID),
        label: b.InvoiceNo,
        sub: formatInvoiceDate(b.InvoiceDate),
      })),
    [serviceBillForReturnList]
  );

  const paymentTypeOptions: Option[] = useMemo(
    () =>
      paymentTypeList.map((p: any) => ({
        value: String(p.PaymentTypeID),
        label: p.PaymentTypeName,
      })),
    [paymentTypeList]
  );

  const tdsHeadOptions: Option[] = useMemo(
    () => (tdsHeadId ? [{ value: tdsHeadId, label: tdsHeadLabel }] : []),
    [tdsHeadId, tdsHeadLabel]
  );

  // ─── Selection handlers ───────────────────────────────────────────────────
  const resetBillDependents = () => {
    setServiceBillId("");
    setInvoiceTaxType("");
    setPaymentTypeId("");
    setTdsHeadId("");
    setTdsHeadLabel("");
    setTdsPercent("");
    setTdsAmount("");
    setLines([emptyLine(nextId.current++)]);
    dispatch(setSelectedServiceBillForReturn(null));
    dispatch(clearSelectedPurchase());
  };

  // Selecting a Service Bill No. loads its details (prefill happens in the effect below)
  const selectServiceBill = (bill: ServiceBillForReturnItem | null) => {
    setServiceBillId(bill ? String(bill.PurchaseID) : "");
    dispatch(setSelectedServiceBillForReturn(bill));
    dispatch(clearSelectedPurchase());
    if (bill) dispatch(fetchSelectedPurchase({ purchaseID: bill.PurchaseID }));
  };

  const handleSupplierChange = (id: string) => {
    setSupplierId(id);
    resetBillDependents();
    dispatch(clearServiceBillForReturnList());
    const supplier = supplierList.find((s: any) => String(s.SupplierID) === id) ?? null;
    dispatch(setSelectedSupplier(supplier));
    if (supplier) dispatch(fetchServiceBillsForReturn({ supplierID: supplier.SupplierID }));
  };

  const handleServiceBillChange = (id: string) => {
    selectServiceBill(serviceBillForReturnList.find((b: any) => String(b.PurchaseID) === id) ?? null);
  };

  const handlePaymentTypeChange = (id: string) => {
    setPaymentTypeId(id);
    dispatch(setSelectedPaymentType(paymentTypeList.find((p: any) => String(p.PaymentTypeID) === id) ?? null));
  };

  // ─── Prefill from the selected service bill ───────────────────────────────
  useEffect(() => {
    if (!selectedPurchase || String(selectedPurchase.PurchaseID) !== serviceBillId) return;

    setInvoiceTaxType(selectedPurchase.InvoiceTaxType ?? "");
    setPaymentTypeId(selectedPurchase.PaymentTypeID ? String(selectedPurchase.PaymentTypeID) : "");

    setTdsHeadId(selectedPurchase.TDSHeadID ? String(selectedPurchase.TDSHeadID) : "");
    setTdsHeadLabel(selectedPurchase.TDSHeadName ?? "");
    setTdsPercent(selectedPurchase.TDSPer != null ? String(selectedPurchase.TDSPer) : "");
    setTdsAmount(selectedPurchase.TotalTDSAmt ? String(selectedPurchase.TotalTDSAmt) : "");

    const prefilled: ReturnLineItem[] = (selectedPurchase.LstPurchaseDetails ?? []).map((d: any) => {
      const splitSum =
        (d.SGSTPer ?? 0) + (d.CGSTPer ?? 0) + (d.IGSTPer ?? 0) + (d.UTGSTPer ?? 0);
      return {
        id: nextId.current++,
        item: d.ItemName ?? "",
        crDr: d.CreditOrDebitName || "Debit",
        pRate: String(d.PurchaseRate ?? 0),
        discPercent: String(d.DiscountPercentage ?? 0),
        taxPercent: String(splitSum || d.TaxPercentage || d.VATPer || 0),
        qty: String(d.Quantity ?? 1),
        igst: (d.IGSTPer ?? 0) > 0,
      };
    });
    setLines(prefilled.length > 0 ? prefilled : [emptyLine(nextId.current++)]);
  }, [selectedPurchase, serviceBillId]);

  const apiError =
    supplierError ||
    paymentTypeError ||
    defaultStoreError ||
    serviceBillForReturnError ||
    selectedPurchaseError;

  // Totals
  const grossAmount = lines.reduce((s, l) => s + calcLine(l).gross, 0);
  const totalDiscount = lines.reduce((s, l) => s + calcLine(l).discount, 0);
  const totalTax = lines.reduce((s, l) => s + calcLine(l).taxAmt, 0);
  const preNet = grossAmount - totalDiscount + totalTax - num(tdsAmount);
  const netAmount = roundOff ? Math.round(preNet) : preNet;

  const handleClear = () => {
    setDocumentId("");
    setReceiptNo("");
    setReceiptDate(new Date().toISOString().split("T")[0]);
    setSupplierId("");
    setRoundOff(false);
    setRemarks("");
    resetBillDependents();
    dispatch(setSelectedSupplier(null));
    dispatch(clearServiceBillForReturnList());
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="font-[system-ui,sans-serif]">
      <PageHeader
        title="Service Bill Return"
        subtitle="Service Bill Return Management"
        icon={<ArrowLeftRight size={16} className="text-white" />}
        createButtonLabel="Service Bill Return Details"
        onCreateClick={() => onBack?.()}
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">
          {/* ── API error ── */}
          {apiError && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-[12px] font-medium text-red-600 dark:text-red-400">
              <AlertCircle size={14} className="shrink-0" />
              {apiError}
            </div>
          )}

          {/* ── General Card ── */}
          <div className={cardCls}>
            <div className={`flex items-center gap-2 px-4 py-3 ${cardHeaderCls}`}>
              <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                <FileText size={13} className="text-white" />
              </div>
              <span className="text-[13px] font-semibold text-white uppercase tracking-wide">
                General
              </span>
            </div>

            <div className="p-4 pt-4 pb-2">
              {/* Row 1: Document | Receipt No | Receipt Date | Supplier */}
              <div className="grid grid-cols-4 gap-4 mb-4">
                <SelectField
                  label="Document"
                  icon={<FileText size={11} />}
                  value={documentId}
                  onChange={setDocumentId}
                  options={documentOptions}
                  placeholder="Select Document"
                />
                <InputField
                  label="Receipt No."
                  icon={<Hash size={11} />}
                  value={receiptNo}
                  onChange={setReceiptNo}
                  placeholder="Enter Receipt No."
                />
                <InputField
                  label="Receipt Date"
                  icon={<CalendarDays size={11} />}
                  value={receiptDate}
                  onChange={setReceiptDate}
                  type="date"
                />
                <SearchableSelect
                  label="Supplier"
                  icon={<Building2 size={11} />}
                  value={supplierId}
                  onChange={handleSupplierChange}
                  options={supplierOptions}
                  loading={supplierLoading}
                  placeholder="Select Supplier"
                  searchPlaceholder="Search supplier…"
                  emptyText="No suppliers found."
                />
              </div>

              {/* Row 2: Service Bill No | Invoice Tax Type | Payment Type | RoundOff */}
              <div className="grid grid-cols-4 gap-4 mb-4 items-end">
                <SearchableSelect
                  label="Service Bill No."
                  icon={<ReceiptText size={11} />}
                  value={serviceBillId}
                  onChange={handleServiceBillChange}
                  options={serviceBillOptions}
                  loading={serviceBillForReturnLoading}
                  disabled={!supplierId}
                  placeholder="Select Purchase Invoice No."
                  searchPlaceholder="Search invoice no…"
                  emptyText="No service bills found."
                />
                <div>
                  <label className={labelCls}>
                    <span className={iconCls}><ShieldCheck size={11} /></span>
                    Invoice Tax Type
                  </label>
                  <input
                    readOnly
                    value={invoiceTaxType}
                    placeholder="Invoice Tax Type"
                    className="w-full h-9 px-3 text-[13px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none cursor-default placeholder:text-slate-300 dark:placeholder:text-slate-500"
                  />
                </div>
                <SearchableSelect
                  label="Payment Type"
                  icon={<CreditCard size={11} />}
                  value={paymentTypeId}
                  onChange={handlePaymentTypeChange}
                  options={paymentTypeOptions}
                  loading={paymentTypeLoading}
                  placeholder="Select Payment Type"
                  searchPlaceholder="Search payment type…"
                  emptyText="No payment types found."
                />
                <div className="flex items-center gap-2 pb-1.5">
                  <div
                    onClick={() => setRoundOff((p) => !p)}
                    className={`w-5 h-5 rounded flex items-center justify-center border-2 cursor-pointer transition-all
                      ${
                        roundOff
                          ? "bg-[#004687] border-[#004687] dark:bg-blue-600 dark:border-blue-600"
                          : "bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-600 hover:border-sky-400 dark:hover:border-sky-400"
                      }`}
                  >
                    {roundOff && (
                      <svg viewBox="0 0 12 12" className="w-3 h-3 text-white fill-none stroke-white stroke-[2]">
                        <polyline points="2,6 5,9 10,3" />
                      </svg>
                    )}
                  </div>
                  <label
                    onClick={() => setRoundOff((p) => !p)}
                    className="text-[13px] text-slate-600 dark:text-slate-300 cursor-pointer select-none font-medium"
                  >
                    Round Off
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* ── Items Card ── */}
          <div className={cardCls}>
            <div className={`flex items-center justify-between px-4 py-2.5 ${cardHeaderCls}`}>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                  <ReceiptText size={13} className="text-white" />
                </div>
                <span className="text-[13px] font-semibold text-white uppercase tracking-wide">
                  Return Items
                </span>
                {selectedPurchaseLoading && (
                  <span className="flex items-center gap-1 text-[11px] text-white/80">
                    <Loader2 size={12} className="animate-spin" /> Loading bill details…
                  </span>
                )}
              </div>
              <button
                onClick={addLine}
                className="h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer"
              >
                <Plus size={11} /> Add Row
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                    {tableColumns.map((col, i) => (
                      <th
                        key={i}
                        className={`${col.w} px-2 py-2.5 text-left font-bold tracking-wider text-[#004687]/70 dark:text-blue-300/80 whitespace-nowrap`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l, idx) => {
                    const c = calcLine(l);
                    const sp = splitTax(l);
                    return (
                      <tr
                        key={l.id}
                        className={`border-b border-slate-100 dark:border-slate-800 transition-colors group ${
                          idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/40 dark:bg-slate-800/50"
                        } hover:bg-sky-50/30 dark:hover:bg-blue-900/30`}
                      >
                        <td className="px-2 py-1.5 text-center">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-900/30 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                            {idx + 1}
                          </span>
                        </td>
                        <td className="px-1 py-1.5">
                          <input
                            value={l.item}
                            onChange={(e) => updateLine(l.id, "item", e.target.value)}
                            placeholder="Select Item"
                            className={lineInputCls}
                          />
                        </td>
                        <td className="px-1 py-1.5">
                          <select
                            value={l.crDr}
                            onChange={(e) => updateLine(l.id, "crDr", e.target.value)}
                            className={lineInputCls}
                          >
                            <option>Debit</option>
                            <option>Credit</option>
                          </select>
                        </td>
                        <td className="px-1 py-1.5">
                          <input
                            type="number"
                            value={l.pRate}
                            onChange={(e) => updateLine(l.id, "pRate", e.target.value)}
                            placeholder="0.00"
                            className={`${lineInputCls} text-right`}
                          />
                        </td>
                        <td className="px-1 py-1.5">
                          <input
                            type="number"
                            value={l.discPercent}
                            onChange={(e) => updateLine(l.id, "discPercent", e.target.value)}
                            placeholder="0"
                            className={`${lineInputCls} text-right`}
                          />
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                          {fmt(c.discount)}
                        </td>
                        <td className="px-1 py-1.5">
                          <input
                            type="number"
                            value={l.taxPercent}
                            onChange={(e) => updateLine(l.id, "taxPercent", e.target.value)}
                            placeholder="0"
                            className={`${lineInputCls} text-right`}
                          />
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                          {fmt(c.taxAmt)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] font-semibold text-[#004687] dark:text-blue-400 tabular-nums">
                          {fmt(c.net)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {fmt(sp.sgst)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {fmt(sp.cgst)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {fmt(sp.igst)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {fmt(sp.utgst)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {fmt((c.taxable * sp.sgst) / 100)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {fmt((c.taxable * sp.cgst) / 100)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[12px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {fmt((c.taxable * sp.igst) / 100)}
                        </td>
                        <td className="px-1 py-1.5 text-center">
                          <button
                            onClick={() => removeLine(l.id)}
                            className="w-6 h-6 rounded-md flex items-center justify-center text-slate-300 dark:text-slate-500 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <Trash2 size={11} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {lines.length === 0 && (
                    <tr>
                      <td colSpan={tableColumns.length} className="px-4 py-10 text-center">
                        <div className="flex flex-col items-center gap-2 text-slate-300 dark:text-slate-600">
                          <PackageX size={28} />
                          <span className="text-[12px] font-medium text-slate-400 dark:text-slate-500">
                            No items added yet
                          </span>
                          <button
                            onClick={addLine}
                            className="mt-1 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#004687]/8 dark:bg-blue-900/30 text-[#004687] dark:text-blue-400 text-[11px] font-semibold hover:bg-[#004687]/15 dark:hover:bg-blue-900/50 transition-all cursor-pointer"
                          >
                            <Plus size={11} /> Add first item
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── TDS Card ── */}
          <div className={cardCls}>
            <div className={`flex items-center gap-2 px-4 py-2.5 ${cardHeaderCls}`}>
              <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                <Percent size={13} className="text-white" />
              </div>
              <span className="text-[13px] font-semibold text-white uppercase tracking-wide">
                TDS Details
              </span>
            </div>
            <div className="p-4">
              <div className="grid grid-cols-4 gap-4">
                <SearchableSelect
                  label="TDS Account Head"
                  icon={<Landmark size={11} />}
                  value={tdsHeadId}
                  onChange={setTdsHeadId}
                  options={tdsHeadOptions}
                  placeholder="Select TDS HeadName"
                  searchPlaceholder="Search account head…"
                  emptyText="No account heads found."
                />
                <InputField
                  label="TDS Percentage"
                  icon={<Percent size={11} />}
                  value={tdsPercent}
                  onChange={setTdsPercent}
                  placeholder="TDS Percentage"
                />
                <InputField
                  label="TDS Amount"
                  icon={<IndianRupee size={11} />}
                  value={tdsAmount}
                  onChange={setTdsAmount}
                  placeholder="Total TDS Amt"
                />
              </div>
            </div>
          </div>

          {/* ── Bottom: Remarks + Totals ── */}
          <div className="grid grid-cols-2 gap-4">
            {/* Remarks */}
            <div className={cardCls}>
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-900">
                <div className="w-6 h-6 rounded-md bg-[#004687]/10 dark:bg-blue-900/30 flex items-center justify-center">
                  <MessageSquare size={13} className="text-[#004687] dark:text-blue-400" />
                </div>
                <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                  Remarks
                </span>
              </div>
              <div className="p-4">
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter Remarks, If Any"
                  rows={4}
                  className="w-full px-3 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 bg-transparent border border-slate-200 dark:border-slate-700 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all"
                />
              </div>
            </div>

            {/* Totals */}
            <div className="rounded-xl border border-[#004687]/20 dark:border-blue-800/30 bg-gradient-to-br from-[#004687]/5 dark:from-blue-900/20 to-sky-50/40 dark:to-blue-900/10 shadow-sm p-4 flex flex-col gap-2">
              {[
                { label: "Gross Amount", value: fmt(grossAmount, 3), icon: <ReceiptText size={12} /> },
                { label: "Total Tax", value: fmt(totalTax, 3), icon: <Percent size={12} /> },
                { label: "Pre Net Amount", value: fmt(preNet, 3), icon: <TrendingDown size={12} /> },
              ].map((r) => (
                <div
                  key={r.label}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-700/50"
                >
                  <span className="flex items-center gap-2 text-[12px] font-semibold text-slate-500 dark:text-slate-400">
                    <span className="text-[#004687]/60 dark:text-blue-400/60">{r.icon}</span>
                    {r.label}
                  </span>
                  <span className="text-[13px] font-semibold tabular-nums text-slate-700 dark:text-slate-200 w-28 text-right">
                    {r.value}
                  </span>
                </div>
              ))}

              <div className="flex items-center justify-between mt-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#004687]/10 dark:bg-blue-900/30 flex items-center justify-center">
                    <Landmark size={18} className="text-[#004687] dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                      Net Amount
                    </p>
                    <p className="text-2xl font-bold text-[#004687] dark:text-blue-400 tabular-nums">
                      ₹{fmt(netAmount, 3)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <SlidersHorizontal size={10} /> Service Bill Return Management
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={handleClear}
              className="h-9 px-5 text-[13px] font-medium border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer"
            >
              <RefreshCw size={13} /> Clear
            </button>
            <button className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] hover:bg-[#003a70] text-white rounded-lg shadow-none gap-1.5 flex items-center transition-colors cursor-pointer">
              <Save size={13} /> Submit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
