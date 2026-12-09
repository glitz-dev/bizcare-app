"use client";

import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
  fetchDocumentStartWith,
  fetchCompanyCurrency,
  fetchCurrencyStartWith,
  fetchCurrencyExRate,
  fetchAllInvoiceTaxTypes,
  fetchAcHeadStartWith,
  fetchAccountBalance,
  fetchTaxRates,
  setSelectedDocument,
  saveJournalVoucher,
  clearSaveStatus,
  fetchSelectedVoucher,
  clearSelectedVoucher,
  type AccJournalTItem,
  type SaveJournalVoucherPayload,
  type SelectedVoucher,
} from "../store/features/Accounts/accounts/journalVoucherSlice";
import { toast } from "sonner";
import {
  FileText,
  Hash,
  Calendar,
  Plus,
  Trash2,
  BookOpen,
  Layers,
  Coins,
  Percent,
  ReceiptText,
  StickyNote,
  Save,
  RefreshCw,
  Check,
  ChevronsUpDown,
  Scale,
} from "lucide-react";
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
import { cn } from "@/lib/utils";
import { PageHeader } from "@/common/PageHeader";

// ─── Shared classes ────────────────────────────────────────────────────────────
const cellInputCls =
  "h-7 text-xs border rounded-lg px-2 w-full outline-none transition-all bg-white text-slate-700 border-[#d1dff0] focus:border-[#004687] focus:shadow-[0_0_0_2px_rgba(0,70,135,0.13)] placeholder:text-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_2px_rgba(14,165,233,0.2)] dark:[color-scheme:dark]";

const popoverCls = "p-0 dark:bg-slate-900 dark:border-slate-700";

const shimmerBoxCls =
  "relative h-[42px] rounded-xl border border-gray-200 bg-gray-100 overflow-hidden dark:border-slate-700 dark:bg-slate-800";
const shimmerBarCls =
  "absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-white/10";

// ─── Types (UI-only placeholder shape) ──────────────────────────────────────────
type JournalLineItem = {
  id: number;
  accountHead: string;
  currentBalance: string;
  debitAmount: string;
  creditAmount: string;
  gstPercent: string;
  sgstPercent: string;
  sgstAmount: string;
  cgstPercent: string;
  cgstAmount: string;
  igstPercent: string;
  igstAmount: string;
  utgstPercent: string;
  utgstAmount: string;
  cessPercent: string;
  cessAmount: string;
  taxAmount: string;
  netAmount: string;
  narration: string;
};

const initialRows: JournalLineItem[] = [
  {
    id: 1,
    accountHead: "",
    currentBalance: "",
    debitAmount: "0",
    creditAmount: "0",
    gstPercent: "",
    sgstPercent: "",
    sgstAmount: "",
    cgstPercent: "",
    cgstAmount: "",
    igstPercent: "",
    igstAmount: "",
    utgstPercent: "",
    utgstAmount: "",
    cessPercent: "",
    cessAmount: "",
    taxAmount: "",
    netAmount: "0",
    narration: "",
  },
];

// ─── Sub-components ─────────────────────────────────────────────────────────────
// Adds the saved value to a combobox's options when the fetched list doesn't contain it
// (used in edit mode so the voucher's own values always display).
function withFallback(
  opts: { label: string; value: string }[],
  value: string,
  label?: string | null
) {
  return value && label && !opts.some((o) => o.value === value)
    ? [...opts, { label, value }]
    : opts;
}

function FieldLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <label className="flex items-center gap-1.5 text-xs font-semibold tracking-wide mb-1.5 text-[#004687] dark:text-blue-400">
      <Icon size={13} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
      {label}
    </label>
  );
}

// InputField Component
function InputField({
  icon,
  placeholder,
  value,
  onChange,
  type = "text",
  readOnly,
  loading,
}: {
  icon: React.ReactNode;
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  type?: string;
  readOnly?: boolean;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className={shimmerBoxCls}>
        <div className={shimmerBarCls} />
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        disabled={readOnly}
        className={cn(
          "w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border transition-all outline-none placeholder:text-gray-300 dark:placeholder:text-slate-500 font-medium",
          readOnly
            ? "bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200 shadow-none dark:bg-slate-800/50 dark:text-slate-500 dark:border-slate-700"
            : "bg-white text-gray-700 border-[#d1dff0] shadow-[0_1px_3px_rgba(0,70,135,0.05)] focus:border-[#004687] focus:shadow-[0_0_0_3px_rgba(0,70,135,0.13)] dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:shadow-none dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_3px_rgba(14,165,233,0.2)] dark:[color-scheme:dark]"
        )}
      />
      <span
        className={cn(
          "absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
          readOnly ? "text-slate-300 dark:text-slate-600" : "text-[#93b8d8] dark:text-slate-500"
        )}
      >
        {icon}
      </span>
    </div>
  );
}

// SearchableCombobox Component
function SearchableCombobox({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  icon,
  loading,
  onOpen,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  icon: React.ReactNode;
  loading?: boolean;
  onOpen?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";

  const handleOpenChange = (next: boolean) => {
    if (next && onOpen) onOpen();
    setOpen(next);
  };

  if (loading) {
    return (
      <div className={shimmerBoxCls}>
        <div className={shimmerBarCls} />
      </div>
    );
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "relative w-full flex items-center pl-9 pr-8 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-900 transition-all outline-none text-left font-medium cursor-pointer",
            open
              ? "border-[#004687] shadow-[0_0_0_2px_rgba(0,70,135,0.13)] dark:border-sky-400 dark:shadow-[0_0_0_2px_rgba(14,165,233,0.2)]"
              : "border-[#d1dff0] shadow-[0_1px_3px_rgba(0,70,135,0.05)] dark:border-slate-700 dark:shadow-none",
            value ? "text-gray-700 dark:text-slate-200" : "text-gray-400 dark:text-slate-500"
          )}
        >
          <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#93b8d8] dark:text-slate-500">
            {icon}
          </span>
          <span className="flex-1 truncate">{selectedLabel || placeholder}</span>
          {value ? (
            <span
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#93b8d8] hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors"
              onClick={(e) => { e.stopPropagation(); onChange(""); setOpen(false); }}
            >
              ×
            </span>
          ) : (
            <ChevronsUpDown
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#93b8d8] dark:text-slate-500"
            />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className={cn(popoverCls, "w-[var(--radix-popover-trigger-width)]")} style={{ zIndex: 50 }} align="start">
        <Command className="dark:bg-slate-900">
          <CommandInput placeholder={searchPlaceholder} className="h-9 text-sm dark:text-slate-200 dark:placeholder:text-slate-500" />
          <CommandList>
            <CommandEmpty className="py-4 text-center text-sm text-gray-400 dark:text-slate-500">{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => { onChange(opt.value); setOpen(false); }}
                  className="flex items-center gap-2 text-sm cursor-pointer text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                >
                  <Check
                    size={13}
                    className={cn("shrink-0 transition-opacity text-[#004687] dark:text-blue-400", value === opt.value ? "opacity-100" : "opacity-0")}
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

// ─── Voucher Items Table ─────────────────────────────────────────────────────────
function JournalItemsTable({
  rows,
  onAdd,
  onRemove,
  onUpdate,
  onAccountHeadChange,
  acHeadOptions,
  acHeadLoading,
  onAcHeadOpen,
  loadingBalanceRowId,
  taxRateOptions,
  taxRatesLoading,
  onGstOpen,
}: {
  rows: JournalLineItem[];
  onAdd: () => void;
  onRemove: (id: number) => void;
  onUpdate: (id: number, field: keyof JournalLineItem, value: string) => void;
  onAccountHeadChange: (rowId: number, headId: string) => void;
  acHeadOptions: { label: string; value: string }[];
  acHeadLoading: boolean;
  onAcHeadOpen: () => void;
  loadingBalanceRowId: number | null;
  taxRateOptions: { label: string; value: string }[];
  taxRatesLoading: boolean;
  onGstOpen: () => void;
}) {
  const cellInput = (
    row: JournalLineItem,
    field: keyof JournalLineItem,
    placeholder: string,
    align: "left" | "right" = "left"
  ) => (
    <input
      type="text"
      value={row[field]}
      onChange={(e) => onUpdate(row.id, field, e.target.value)}
      placeholder={placeholder}
      className={cn(cellInputCls, align === "right" && "text-right")}
    />
  );

  return (
    <div className="rounded-2xl overflow-hidden shadow-sm border border-[#ccdff2] dark:border-slate-800">
      <div className="px-6 py-3.5 flex items-center gap-2.5 bg-[#004687] dark:bg-[#0b2a4a]">
        <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
          <BookOpen size={14} strokeWidth={2.2} color="white" />
        </div>
        <span className="text-sm font-bold text-white tracking-wide">Voucher Entries</span>
      </div>

      <div className="overflow-x-auto bg-white dark:bg-slate-900">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[#e8f0f9] border-b-[1.5px] border-[#ccdff2] dark:bg-slate-800 dark:border-slate-700">
              <th className="px-3 py-2.5 text-left font-bold tracking-wide w-12 text-[#004687] dark:text-blue-400">Sl.No.</th>
              <th className="px-3 py-2.5 text-left font-bold tracking-wide min-w-[200px] text-[#004687] dark:text-blue-400">Account Head</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">Current Balance</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">Debit Amount</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">Credit Amount</th>
              <th className="px-3 py-2.5 text-left font-bold tracking-wide min-w-[160px] text-[#004687] dark:text-blue-400">GST %</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">SGST %</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">SGST Amt</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">CGST %</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">CGST Amt</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">IGST %</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">IGST Amt</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">UTGST %</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">UTGST Amt</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">CESS %</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">CESS Amt</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-400">Tax Amt</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide min-w-[110px] text-[#004687] dark:text-blue-400">Net Amount</th>
              <th className="px-3 py-2.5 text-left font-bold tracking-wide min-w-[180px] text-[#004687] dark:text-blue-400">Narration</th>
              <th className="px-3 py-2.5 text-center font-bold tracking-wide w-14 text-[#004687] dark:text-blue-400">Options</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={row.id}
                className={cn(
                  "border-b border-[#ccdff2] dark:border-slate-800 transition-colors hover:bg-blue-50/30 dark:hover:bg-slate-800/40",
                  idx % 2 === 1 ? "bg-[#f5f9fd] dark:bg-slate-900/60" : "bg-white dark:bg-slate-900"
                )}
              >
                <td className="px-3 py-2 text-center">
                  <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">{idx + 1}</span>
                </td>
                <td className="px-2 py-2 min-w-[200px]">
                  <SearchableCombobox
                    value={row.accountHead}
                    onChange={(v) => onAccountHeadChange(row.id, v)}
                    options={acHeadOptions}
                    placeholder="Select Account Head"
                    searchPlaceholder="Search account…"
                    emptyText="No accounts found."
                    icon={<Layers size={12} />}
                    loading={acHeadLoading}
                    onOpen={onAcHeadOpen}
                  />
                </td>
                <td className="px-2 py-2 min-w-[110px] text-right pr-4">
                  {loadingBalanceRowId === row.id ? (
                    <div className="relative h-5 rounded-md border border-gray-200 bg-gray-100 overflow-hidden w-full dark:border-slate-700 dark:bg-slate-800">
                      <div className={shimmerBarCls} />
                    </div>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500 font-medium text-xs">
                      {row.currentBalance || "—"}
                    </span>
                  )}
                </td>
                <td className="px-2 py-2 min-w-[110px]">{cellInput(row, "debitAmount", "0", "right")}</td>
                <td className="px-2 py-2 min-w-[110px]">{cellInput(row, "creditAmount", "0", "right")}</td>
                <td className="px-2 py-2 min-w-[160px]">
                  <SearchableCombobox
                    value={row.gstPercent}
                    onChange={(v) => onUpdate(row.id, "gstPercent", v)}
                    options={taxRateOptions}
                    placeholder="GST %"
                    searchPlaceholder="Search GST…"
                    emptyText="No GST rates found."
                    icon={<Percent size={12} />}
                    loading={taxRatesLoading}
                    onOpen={onGstOpen}
                  />
                </td>
                <td className="px-2 py-2 min-w-[80px]">{cellInput(row, "sgstPercent", "SGST", "right")}</td>
                <td className="px-2 py-2 min-w-[90px]">{cellInput(row, "sgstAmount", "SGST Amt", "right")}</td>
                <td className="px-2 py-2 min-w-[80px]">{cellInput(row, "cgstPercent", "CGST", "right")}</td>
                <td className="px-2 py-2 min-w-[90px]">{cellInput(row, "cgstAmount", "CGST Amt", "right")}</td>
                <td className="px-2 py-2 min-w-[80px]">{cellInput(row, "igstPercent", "IGST", "right")}</td>
                <td className="px-2 py-2 min-w-[90px]">{cellInput(row, "igstAmount", "IGST Amt", "right")}</td>
                <td className="px-2 py-2 min-w-[80px]">{cellInput(row, "utgstPercent", "UTGST", "right")}</td>
                <td className="px-2 py-2 min-w-[90px]">{cellInput(row, "utgstAmount", "UTGST Amt", "right")}</td>
                <td className="px-2 py-2 min-w-[80px]">{cellInput(row, "cessPercent", "CESS", "right")}</td>
                <td className="px-2 py-2 min-w-[90px]">{cellInput(row, "cessAmount", "CESS Amt", "right")}</td>
                <td className="px-2 py-2 min-w-[90px]">{cellInput(row, "taxAmount", "Tax Amt", "right")}</td>
                <td className="px-2 py-2 min-w-[110px] text-right pr-4">
                  <span className="text-slate-700 dark:text-slate-200 font-semibold text-xs tabular-nums">
                    {row.netAmount || "0"}
                  </span>
                </td>
                <td className="px-2 py-2 min-w-[180px]">{cellInput(row, "narration", "Enter Narration")}</td>
                <td className="px-2 py-2 text-center">
                  <button
                    onClick={() => onRemove(row.id)}
                    className="w-6 h-6 rounded-md flex items-center justify-center mx-auto transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <Trash2 size={12} className="text-red-400 hover:text-red-600 transition-colors" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-5 py-3.5 border-t flex items-center border-[#ccdff2] bg-white dark:bg-slate-900 dark:border-slate-800">
        <button
          onClick={onAdd}
          className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all hover:shadow-sm active:scale-95 cursor-pointer bg-[#e8f0f9] text-[#004687] dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50"
        >
          <Plus size={13} strokeWidth={2.5} />
          Add Row
        </button>
      </div>
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────────
interface JournalEntryProps {
  onBack?: () => void;
  /** When provided, the form loads this voucher and saves as an update. */
  voucherId?: number | null;
}

const JournalEntry: React.FC<JournalEntryProps> = ({ onBack, voucherId }) => {
  const dispatch = useDispatch<AppDispatch>();
  const isEdit = voucherId != null;

  // ── Redux selectors ───────────────────────────────────────────────────────────
  const {
    documentList,
    selectedDocument,
    documentLoading,
    companyCurrency,
    currencyLoading,
    currencyList,
    invoiceTaxTypes,
    taxTypesLoading,
    exchangeRateLoading,
    acHeadList,
    acHeadLoading,
    taxRates,
    taxRatesLoading,
    saveLoading,
    selectedVoucherLoading,
  } = useSelector((s: RootState) => s.journalVoucher);

  // ── Header fields ─────────────────────────────────────────────────────────────
  const [document_, setDocument_] = useState("");
  const [voucherNo, setVoucherNo] = useState("");
  const [voucherDate, setVoucherDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const [currency, setCurrency] = useState("");
  const [invoiceTaxType, setInvoiceTaxType] = useState("");
  const [exchangeRate, setExchangeRate] = useState("1");
  const [remarks, setRemarks] = useState("");

  // ── On mount: fetch document master + company currency + invoice tax types ─────
  useEffect(() => {
    dispatch(fetchDocumentStartWith());
    dispatch(fetchCompanyCurrency());
    dispatch(fetchAllInvoiceTaxTypes({ taxMasterId: 1 }));
  }, [dispatch]);

  // ── Prefill Document field from API response ───────────────────────────────────
  useEffect(() => {
    if (!isEdit && selectedDocument) {
      setDocument_(String(selectedDocument.DocumentID));
      const suffix = selectedDocument.Suffix ? `-${selectedDocument.Suffix}` : "";
      setVoucherNo(`${selectedDocument.Prefix}-${selectedDocument.StartingNo}${suffix}`);
    }
  }, [selectedDocument, isEdit]);

  // ── Prefill Currency from company currency ─────────────────────────────────────
  useEffect(() => {
    if (!isEdit && companyCurrency) {
      setCurrency(String(companyCurrency.CurrencyID));
    }
  }, [companyCurrency, isEdit]);

  // ── Voucher rows ───────────────────────────────────────────────────────────────
  const [rows, setRows] = useState<JournalLineItem[]>(initialRows);

  // ── Edit-mode state ────────────────────────────────────────────────────────────
  const [loadedVoucher, setLoadedVoucher] = useState<SelectedVoucher | null>(null);
  const [editHeads, setEditHeads] = useState<{ HeadID: number; HeadName: string }[]>([]);
  // Original API line items by row id: re-sent on update so backend ids/extra columns survive.
  const origItemsRef = React.useRef<Record<number, any>>({});
  // Row id -> tax % to resolve into a TaxCategoryId once tax rates are loaded.
  const pendingTaxValuesRef = React.useRef<Record<number, number>>({});

  // ── Lazy-fetch currency list on first open ─────────────────────────────────────
  const currencyFetchedRef = React.useRef(false);
  const handleCurrencyOpen = () => {
    if (!currencyFetchedRef.current) {
      currencyFetchedRef.current = true;
      dispatch(fetchCurrencyStartWith());
    }
  };

  // ── Fetch exchange rate when currency changes ──────────────────────────────────
  const handleCurrencyChange = (val: string) => {
    setCurrency(val);
    if (val) {
      dispatch(fetchCurrencyExRate({ currencyId: Number(val) }))
        .unwrap()
        .then((data) => setExchangeRate(String(data.ExchRate)))
        .catch(() => {});
    }
  };

  // ── Lazy-fetch account heads on first open ─────────────────────────────────────
  const acHeadFetchedRef = React.useRef(false);
  const handleAcHeadOpen = () => {
    if (!acHeadFetchedRef.current) {
      acHeadFetchedRef.current = true;
      dispatch(fetchAcHeadStartWith());
    }
  };

  // ── Account head selection → fetch balance and prefill row ────────────────────
  const [loadingBalanceRowId, setLoadingBalanceRowId] = useState<number | null>(null);

  const handleAccountHeadChange = (rowId: number, headId: string) => {
    // Always update accountHead; clear balance immediately if deselected
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? { ...r, accountHead: headId, currentBalance: headId ? r.currentBalance : "" }
          : r
      )
    );

    if (!headId) return;

    setLoadingBalanceRowId(rowId);
    dispatch(fetchAccountBalance({ headId: Number(headId) }))
      .unwrap()
      .then((balance) => {
        setRows((prev) =>
          prev.map((r) =>
            r.id === rowId ? { ...r, currentBalance: String(balance) } : r
          )
        );
      })
      .catch(() => {
        setRows((prev) =>
          prev.map((r) =>
            r.id === rowId ? { ...r, currentBalance: "" } : r
          )
        );
      })
      .finally(() => {
        setLoadingBalanceRowId(null);
      });
  };

  const acHeadOptions = [
    ...acHeadList.map((h) => ({ label: h.HeadName, value: String(h.HeadID) })),
    ...editHeads
      .filter((h) => !acHeadList.some((a) => a.HeadID === h.HeadID))
      .map((h) => ({ label: h.HeadName, value: String(h.HeadID) })),
  ];

  // ── Lazy-fetch tax rates on first GST% open ────────────────────────────────────
  const taxRatesFetchedRef = React.useRef(false);
  const handleGstOpen = () => {
    if (!taxRatesFetchedRef.current) {
      taxRatesFetchedRef.current = true;
      // Resolve the tax master name from the selected invoice tax type (e.g. "GST")
      const taxMasterName =
        invoiceTaxTypes.find((t) => String(t.InvoiceTaxTypeID) === invoiceTaxType)
          ?.InvoiceTaxType ?? "VAT";
      dispatch(fetchTaxRates({ taxMasterName }));
    }
  };

  const taxRateOptions = taxRates.map((t) => ({
    label: `${t.TaxCategoryName} (${t.TaxValue}%)`,
    value: String(t.TaxCategoryId),
  }));

  // ── Edit mode: load the selected voucher and prefill the form ─────────────────
  // "123.50 Cr. " -> "-123.5" (negative = Cr), matching how submit re-formats it.
  const parseBalance = (raw: unknown): string => {
    if (raw == null || raw === "") return "";
    const m = String(raw).match(/(-?[\d.,]+)\s*(Dr|Cr)?/i);
    if (!m) return "";
    const n = parseFloat(m[1].replace(/,/g, "")) || 0;
    return String(m[2]?.toLowerCase() === "cr" ? -n : n);
  };

  const numStr = (x: unknown, blankZero = false) => {
    const n = Number(x);
    if (x == null || x === "" || isNaN(n)) return blankZero ? "" : "0";
    if (blankZero && n === 0) return "";
    return String(n);
  };

  const toInputDate = (v: SelectedVoucher) => {
    if (v.VoucherDateStr) {
      const [d, m, y] = String(v.VoucherDateStr).split("-");
      if (d && m && y) return `${y}-${m}-${d}`;
    }
    const iso = String(v.VoucherDate ?? "").match(/^(\d{4}-\d{2}-\d{2})/);
    if (iso) return iso[1];
    const dt = new Date(v.VoucherDate);
    if (isNaN(dt.getTime())) return voucherDate;
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  };

  const applyVoucher = (v: SelectedVoucher) => {
    setLoadedVoucher(v);
    setDocument_(String(v.DocumentID));
    setVoucherNo(v.VoucherNo ?? "");
    setVoucherDate(toInputDate(v));
    setCurrency(String(v.CurrencyID));
    setInvoiceTaxType(String(v.InvoiceTaxTypeID));
    setExchangeRate(String(v.ExchRate ?? 1));
    setRemarks(v.Remarks ?? "");

    const items = v.LstAccJournalT ?? [];
    setEditHeads(
      items
        .filter((it) => it.HeadID != null)
        .map((it) => ({ HeadID: Number(it.HeadID), HeadName: it.HeadName ?? "" }))
    );

    origItemsRef.current = {};
    pendingTaxValuesRef.current = {};
    const mapped: JournalLineItem[] = items.map((it, idx) => {
      const id = idx + 1;
      origItemsRef.current[id] = it;

      let gstPercent = it.TaxCategoryId != null ? String(it.TaxCategoryId) : "";
      const taxPct = Number(it.TaxPercentage ?? it.VATPer ?? 0);
      if (!gstPercent && taxPct > 0) pendingTaxValuesRef.current[id] = taxPct;

      return {
        id,
        accountHead: it.HeadID != null ? String(it.HeadID) : "",
        currentBalance: parseBalance(it.CurrentBal),
        debitAmount: numStr(it.DebitAmount),
        creditAmount: numStr(it.CreditAmount),
        gstPercent,
        sgstPercent: "",
        sgstAmount: numStr(it.SGSTAmt, true),
        cgstPercent: "",
        cgstAmount: numStr(it.CGSTAmt, true),
        igstPercent: "",
        igstAmount: numStr(it.IGSTAmt, true),
        utgstPercent: "",
        utgstAmount: numStr(it.UTGSTAmt, true),
        cessPercent: "",
        cessAmount: numStr(it.CESSAmt, true),
        taxAmount: numStr(it.VATAmt, true),
        netAmount: numStr(it.NetAmt),
        narration: String(it.Narration ?? ""),
      };
    });
    setRows(mapped.length ? mapped : initialRows);
  };

  useEffect(() => {
    if (!isEdit || voucherId == null) return;

    // Preload dropdown lists so the saved ids resolve to labels.
    acHeadFetchedRef.current = true;
    currencyFetchedRef.current = true;
    dispatch(fetchAcHeadStartWith());
    dispatch(fetchCurrencyStartWith());

    dispatch(fetchSelectedVoucher({ voucherId }))
      .unwrap()
      .then((v) => {
        applyVoucher(v);
        (v.LstAccJournalT ?? []).forEach((it, idx) => {
          if (it.HeadID == null) return;
          const rowId = idx + 1;
          dispatch(fetchAccountBalance({ headId: Number(it.HeadID) }))
            .unwrap()
            .then((bal) =>
              setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, currentBalance: String(bal) } : r)))
            )
            .catch(() => {});
        });
        if (v.TaxMasterID && v.TaxMasterID !== 1) {
          dispatch(fetchAllInvoiceTaxTypes({ taxMasterId: v.TaxMasterID }));
        }
        taxRatesFetchedRef.current = true;
        dispatch(fetchTaxRates({ taxMasterName: v.TaxMasterName || "VAT" }));
      })
      .catch((err: string) => {
        toast.error(err || "Failed to load journal voucher.");
        onBack?.();
      });

    return () => {
      dispatch(clearSelectedVoucher());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voucherId]);

  // Resolve saved tax % -> TaxCategoryId once the tax rates (and voucher) are loaded.
  useEffect(() => {
    if (!isEdit || taxRates.length === 0) return;
    const pending = pendingTaxValuesRef.current;
    if (Object.keys(pending).length === 0) return;
    setRows((prev) =>
      prev.map((r) => {
        const tv = pending[r.id];
        if (tv == null || r.gstPercent) return r;
        const match = taxRates.find((t) => t.TaxValue === tv);
        return match ? { ...r, gstPercent: String(match.TaxCategoryId) } : r;
      })
    );
    pendingTaxValuesRef.current = {};
  }, [taxRates, loadedVoucher, isEdit]);

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: prev.length ? Math.max(...prev.map((r) => r.id)) + 1 : 1,
        accountHead: "",
        currentBalance: "",
        debitAmount: "0",
        creditAmount: "0",
        gstPercent: "",
        sgstPercent: "",
        sgstAmount: "",
        cgstPercent: "",
        cgstAmount: "",
        igstPercent: "",
        igstAmount: "",
        utgstPercent: "",
        utgstAmount: "",
        cessPercent: "",
        cessAmount: "",
        taxAmount: "",
        netAmount: "0",
        narration: "",
      },
    ]);
  };

  const handleRemoveRow = (id: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const handleUpdateRow = (id: number, field: keyof JournalLineItem, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleClear = () => {
    if (isEdit && loadedVoucher) {
      applyVoucher(loadedVoucher); // Reset = back to the saved values
      return;
    }
    setRows(initialRows);
    setRemarks("");
  };

  // ── Computed totals from actual row data ────────────────────────────────────────
  const totalDrAmountNum = rows.reduce((sum, r) => sum + (parseFloat(r.debitAmount) || 0), 0);
  const totalCrAmountNum = rows.reduce((sum, r) => sum + (parseFloat(r.creditAmount) || 0), 0);
  const totalDrAmount = totalDrAmountNum.toFixed(2);
  const totalCrAmount = totalCrAmountNum.toFixed(2);
  // Tolerate tiny floating point drift (e.g. 0.1 + 0.2) when checking tally.
  const isTallied = Math.abs(totalDrAmountNum - totalCrAmountNum) < 0.01;

  // ── Submit: validate, build payload, save ───────────────────────────────────────
  const handleSubmit = () => {
    // 1. Must have at least one row with an account head selected.
    const validRows = rows.filter((r) => r.accountHead.trim() !== "");
    if (validRows.length === 0) {
      toast.error("Please select an Account Head for at least one row.");
      return;
    }

    // 2. Debit and Credit totals must tally before saving.
    if (!isTallied) {
      toast.error(
        `Total Dr. Amount (${totalDrAmount}) and Total Cr. Amount (${totalCrAmount}) do not match. Please correct the entries before submitting.`
      );
      return;
    }

    // 3. Totals must not both be zero (nothing entered).
    if (totalDrAmountNum === 0 && totalCrAmountNum === 0) {
      toast.error("Please enter Debit and Credit amounts before submitting.");
      return;
    }

    // 4. Required header fields.
    if (!document_) {
      toast.error("Please select a Document.");
      return;
    }
    if (!voucherNo.trim()) {
      toast.error("Voucher No. is required.");
      return;
    }
    if (!voucherDate) {
      toast.error("Please select a Voucher Date.");
      return;
    }
    if (!currency) {
      toast.error("Please select a Currency.");
      return;
    }
    if (!invoiceTaxType) {
      toast.error("Please select an Invoice Tax Type.");
      return;
    }

    const selectedDocMeta = documentList.find((d) => String(d.DocumentID) === document_) ?? null;
    const selectedCurrencyMeta =
      currencyList.find((c) => String(c.CurrencyID) === currency) ?? null;
    const selectedTaxType =
      invoiceTaxTypes.find((t) => String(t.InvoiceTaxTypeID) === invoiceTaxType) ?? null;

    const currencyName =
      selectedCurrencyMeta?.Currency ?? loadedVoucher?.Currency ?? companyCurrency?.Currency ?? "";

    // The API expects date strings as "DD-MM-YYYY", not the <input type="date"> "YYYY-MM-DD" format.
    const toDDMMYYYY = (isoDate: string) => {
      const [y, m, d] = isoDate.split("-");
      if (!y || !m || !d) return isoDate;
      return `${d}-${m}-${y}`;
    };
    const voucherDateDDMMYYYY = toDDMMYYYY(voucherDate);

    // Formats a balance as "<amount> Dr. " / "<amount> Cr. ", matching the API's expected shape.
    const formatBalance = (balanceStr: string) => {
      const n = parseFloat(balanceStr) || 0;
      return `${Math.abs(n)} ${n < 0 ? "Cr." : "Dr."} `;
    };

    // Tax master name ("VAT" / "GST") comes from the document, not the invoice tax type label.
    const taxMasterName =
      selectedDocMeta?.IsVAT ? "VAT" : selectedDocMeta?.IsGST ? "GST" : loadedVoucher?.TaxMasterName ?? "";

    // gstPercent holds the TaxCategoryId (combobox value); resolve it to the actual % value.
    const taxValueOf = (r: JournalLineItem) =>
      taxRates.find((t) => String(t.TaxCategoryId) === r.gstPercent)?.TaxValue ?? 0;

    // Build the journal line items the API expects from each valid row.
    const lstAccJournalT: AccJournalTItem[] = validRows.map((r) => ({
      ...(origItemsRef.current[r.id] ?? {}),
      HeadName:
        acHeadList.find((h) => String(h.HeadID) === r.accountHead)?.HeadName ?? "",
      HeadID: Number(r.accountHead) || 0,
      CurrentBal: formatBalance(r.currentBalance),
      DebitAmount: parseFloat(r.debitAmount) || 0,
      CreditAmount: parseFloat(r.creditAmount) || 0,
      CESSAmt: parseFloat(r.cessAmount) || 0,
      CGSTAmt: parseFloat(r.cgstAmount) || 0,
      IGSTAmt: parseFloat(r.igstAmount) || 0,
      SGSTAmt: parseFloat(r.sgstAmount) || 0,
      UTGSTAmt: parseFloat(r.utgstAmount) || 0,
      VATAmt: (parseFloat(r.taxAmount) || 0).toFixed(2),
      VATPer: taxValueOf(r),
      TaxPercentage: taxValueOf(r),
      TaxRate: taxValueOf(r).toFixed(2),
      NetAmt: (parseFloat(r.netAmount) || 0).toFixed(2),
    }));

    const payload: SaveJournalVoucherPayload = {
      VoucherDateStr: voucherDateDDMMYYYY,
      StartDateStr: loadedVoucher?.StartDateStr ?? voucherDateDDMMYYYY,
      EndDateStr: loadedVoucher?.EndDateStr ?? voucherDateDDMMYYYY,
      Currency: currencyName,
      CurrencyID: Number(currency) || 0,
      DocumentID: Number(document_) || 0,
      DocumentName: selectedDocMeta?.DocumentName ?? loadedVoucher?.DocumentName ?? "",
      ExchRate: parseFloat(exchangeRate) || 1,
      GSTGroupID: null,
      GSTGroupName: null,
      InvoiceTaxType: selectedTaxType?.InvoiceTaxType ?? loadedVoucher?.InvoiceTaxType ?? "",
      InvoiceTaxTypeID: Number(invoiceTaxType) || 0,
      IsCess: lstAccJournalT.some((i) => i.CESSAmt > 0),
      IsGST: lstAccJournalT.some(
        (i) => i.SGSTAmt > 0 || i.CGSTAmt > 0 || i.IGSTAmt > 0 || i.UTGSTAmt > 0
      ),
      IsJournalOrContra: true,
      IsVAT: taxMasterName.toUpperCase() === "VAT",
      LstAccJournalT: lstAccJournalT,
      LstSalesPurchaseDetail: [],
      Narration: "",
      Remarks: remarks,
      Settled: true,
      SettledAmount: totalDrAmount,
      TaxAmountHead: "Tax Amt",
      TaxMasterID: selectedDocMeta?.TaxMasterID ?? loadedVoucher?.TaxMasterID ?? 0,
      TaxMasterName: taxMasterName,
      TaxPercHead: "Tax %",
      Type: "Normal",
      TypeName: { name: "Normal", id: 1 },
      VoucherAmount: totalDrAmount,
      VoucherDate: new Date(voucherDate).toISOString(),
      VoucherNo: voucherNo,
      totalAmt: 0,
      ...(isEdit && loadedVoucher
        ? {
            VoucherID: loadedVoucher.VoucherID,
            Approve: loadedVoucher.Approve ?? null,
            CustomerID: loadedVoucher.CustomerID ?? null,
            CustomerName: loadedVoucher.CustomerName ?? null,
            PurchaseID: loadedVoucher.PurchaseID ?? 0,
            SalesID: loadedVoucher.SalesID ?? 0,
            RefDocID: loadedVoucher.RefDocID ?? null,
            RefVoucherID: loadedVoucher.RefVoucherID ?? null,
            SalesPurchaseNo: loadedVoucher.SalesPurchaseNo ?? null,
          }
        : {}),
    };

    dispatch(saveJournalVoucher(payload))
      .unwrap()
      .then((messageId) => {
        if (isEdit) {
          toast.success(`Journal Voucher updated successfully${messageId ? ` (${messageId})` : ""}.`);
          dispatch(clearSaveStatus());
          onBack?.();
          return;
        }
        toast.success(`Journal Voucher saved successfully${messageId ? ` (${messageId})` : ""}.`);
        dispatch(clearSaveStatus());
        handleClear();
      })
      .catch((errMessage: string) => {
        toast.error(errMessage || "Failed to save journal voucher. Please try again.");
      });
  };

  // ── Derived combobox options ───────────────────────────────────────────────────
  const documentOptions = withFallback(
    documentList.map((d) => ({ label: d.DocumentName, value: String(d.DocumentID) })),
    document_,
    loadedVoucher?.DocumentName
  );

  // Use full fetched list once available; fall back to the default company currency
  const baseCurrencyOptions = currencyList.length > 0
    ? currencyList.map((c) => ({ label: c.Currency, value: String(c.CurrencyID) }))
    : companyCurrency
    ? [{ label: companyCurrency.Currency, value: String(companyCurrency.CurrencyID) }]
    : [];
  const currencyOptions = withFallback(baseCurrencyOptions, currency, loadedVoucher?.Currency);

  const invoiceTaxTypeOptions = withFallback(
    invoiceTaxTypes.map((t) => ({ label: t.InvoiceTaxType, value: String(t.InvoiceTaxTypeID) })),
    invoiceTaxType,
    loadedVoucher?.InvoiceTaxType
  );

  // Keep selectedDocument in sync when the user manually changes the combobox
  const handleDocumentChange = (val: string) => {
    setDocument_(val);
    const doc = documentList.find((d) => String(d.DocumentID) === val) ?? null;
    dispatch(setSelectedDocument(doc));
    if (doc && !isEdit) {
      const suffix = doc.Suffix ? `-${doc.Suffix}` : "";
      setVoucherNo(`${doc.Prefix}-${doc.StartingNo}${suffix}`);
    }
  };

  return (
    <div className="flex flex-col min-h-full bg-slate-50 dark:bg-slate-950">
      <style>{`
        @keyframes shimmer {
          100% { transform: translateX(200%); }
        }
      `}</style>
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <PageHeader
        title={isEdit ? "Edit Journal Entry" : "Journal Entry"}
        subtitle="Accounts · General Voucher"
        icon={<BookOpen size={16} className="text-white" />}
        createButtonLabel="Journal Details"
        onCreateClick={() => onBack?.()}
      />

      {/* ── Form body ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-5 p-5 flex-1">

        {/* ── Header Fields Card ─────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-[#ccdff2] dark:border-slate-800 p-6">

          {/* Section label */}
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#e8f0f9] dark:bg-blue-900/30">
              <FileText size={15} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
            </div>
            <span className="text-sm font-bold tracking-widest uppercase text-[#004687] dark:text-blue-400">
              Voucher Details
            </span>
            <div className="flex-1 h-px mx-2 bg-[#ccdff2] dark:bg-slate-800" />
          </div>

          {/* Row 1: Document | Voucher No. | Voucher Date | Currency | Invoice Tax Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            <div>
              <FieldLabel icon={FileText} label="Document" />
              <SearchableCombobox
                value={document_}
                onChange={handleDocumentChange}
                options={documentOptions}
                placeholder="Select Document"
                searchPlaceholder="Search document…"
                emptyText="No documents found."
                icon={<FileText size={14} />}
                loading={documentLoading}
              />
            </div>
            <div>
              <FieldLabel icon={Hash} label="Voucher No." />
              <InputField
                icon={<Hash size={14} />}
                placeholder="Enter Voucher No."
                value={voucherNo}
                onChange={setVoucherNo}
                readOnly={isEdit}
                loading={documentLoading || (isEdit && selectedVoucherLoading)}
              />
            </div>
            <div>
              <FieldLabel icon={Calendar} label="Voucher Date" />
              <InputField
                icon={<Calendar size={14} />}
                placeholder="Voucher Date"
                value={voucherDate}
                onChange={setVoucherDate}
                type="date"
                loading={isEdit && selectedVoucherLoading}
              />
            </div>
            <div>
              <FieldLabel icon={Coins} label="Currency" />
              <SearchableCombobox
                value={currency}
                onChange={handleCurrencyChange}
                options={currencyOptions}
                placeholder="Select Currency"
                searchPlaceholder="Search currency…"
                emptyText="No currencies found."
                icon={<Coins size={14} />}
                loading={currencyLoading}
                onOpen={handleCurrencyOpen}
              />
            </div>
            <div>
              <FieldLabel icon={ReceiptText} label="Invoice Tax Type" />
              <SearchableCombobox
                value={invoiceTaxType}
                onChange={setInvoiceTaxType}
                options={invoiceTaxTypeOptions}
                placeholder="Invoice Tax Type"
                searchPlaceholder="Search tax type…"
                emptyText="No tax types found."
                icon={<ReceiptText size={14} />}
                loading={taxTypesLoading}
              />
            </div>
          </div>

          {/* Row 2: Exchange Rate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mt-5">
            <div>
              <FieldLabel icon={Scale} label={`Exchange Rate [${currencyOptions.find((c) => c.value === currency)?.label ?? "Rupees"}]`} />
              <InputField
                icon={<Scale size={14} />}
                placeholder="1"
                value={exchangeRate}
                onChange={setExchangeRate}
                loading={exchangeRateLoading}
              />
            </div>
          </div>
        </div>

        {/* ── Voucher Items Table ────────────────────────────────────────────── */}
        <JournalItemsTable
          rows={rows}
          onAdd={handleAddRow}
          onRemove={handleRemoveRow}
          onUpdate={handleUpdateRow}
          onAccountHeadChange={handleAccountHeadChange}
          acHeadOptions={acHeadOptions}
          acHeadLoading={acHeadLoading}
          onAcHeadOpen={handleAcHeadOpen}
          loadingBalanceRowId={loadingBalanceRowId}
          taxRateOptions={taxRateOptions}
          taxRatesLoading={taxRatesLoading}
          onGstOpen={handleGstOpen}
        />

        {/* ── Footer Card ────────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-[#ccdff2] dark:border-slate-800 p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <FieldLabel icon={StickyNote} label="Remarks" />
              <div className="relative">
                <textarea
                  rows={4}
                  placeholder="Enter Remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full pl-9 pr-4 pt-3 pb-3 text-sm rounded-xl border bg-white transition-all outline-none resize-none placeholder:text-gray-300 text-gray-700 border-[#d1dff0] shadow-[0_1px_3px_rgba(0,70,135,0.05)] focus:border-[#004687] focus:shadow-[0_0_0_3px_rgba(0,70,135,0.13)] dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:shadow-none dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_3px_rgba(14,165,233,0.2)]"
                />
                <StickyNote
                  size={14}
                  className="absolute left-3 top-3.5 pointer-events-none text-[#93b8d8] dark:text-slate-500"
                />
              </div>
            </div>

            <div className="flex flex-col justify-end space-y-3">
              <div className="border-t border-[#ccdff2] dark:border-slate-800 pt-3" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#004687] dark:text-blue-400">
                  <Scale size={15} className="text-[#004687] dark:text-blue-400" />
                  Total Dr. Amount
                </div>
                <span className="text-gray-300 dark:text-slate-600 text-sm">:</span>
                <span className="text-xl font-bold text-gray-800 dark:text-slate-100 tabular-nums">
                  {totalDrAmount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#004687] dark:text-blue-400">
                  <Scale size={15} className="text-[#004687] dark:text-blue-400" />
                  Total Cr. Amount
                </div>
                <span className="text-gray-300 dark:text-slate-600 text-sm">:</span>
                <span className="text-xl font-bold text-gray-800 dark:text-slate-100 tabular-nums">
                  {totalCrAmount}
                </span>
              </div>
              {!isTallied && (
                <p className="text-right text-xs font-semibold text-red-500">
                  Dr. and Cr. amounts do not tally
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ── Action Buttons ─────────────────────────────────────────────────── */}
        <div className="flex justify-end gap-3 pb-8">
          <button
            onClick={handleClear}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all hover:shadow-md cursor-pointer border-[#004687] text-[#004687] bg-white hover:bg-[#e8f0f9] dark:border-blue-500/60 dark:text-blue-400 dark:bg-transparent dark:hover:bg-blue-900/30"
          >
            <RefreshCw size={15} />
            {isEdit ? "Reset" : "Clear"}
          </button>
          <button
            onClick={handleSubmit}
            disabled={saveLoading || (isEdit && selectedVoucherLoading)}
            className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all hover:shadow-xl hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:shadow-lg cursor-pointer bg-[#004687] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
          >
            <Save size={15} />
            {saveLoading ? "Saving…" : isEdit ? "Update" : "Submit"}
          </button>
        </div>

      </div>
    </div>
  );
};

export default JournalEntry;
