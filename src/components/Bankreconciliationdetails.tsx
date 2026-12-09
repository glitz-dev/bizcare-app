"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import {
  Landmark,
  FileText,
  Hash,
  Calendar,
  Scale,
  Wallet,
  ChevronsUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Building2,
  ReceiptText,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

// ─── Types ────────────────────────────────────────────────────────────────────
type DrCr = "Dr" | "Cr";
type VoucherType = "Payment" | "Receipt";

type ReconLine = {
  id: number;
  slNo: number;
  voucherNo: string;
  voucherDate: string;
  head: string;
  narration: string;
  chequeNo: string;
  chequeDate: string;
  debit: number;
  credit: number;
  clearanceDate: string;
  selected: boolean;
};

// ─── Mock lookups (swap for live API data when wiring up) ──────────────────
const DOCUMENT_OPTIONS = ["Payment Voucher", "Receipt Voucher", "Journal Voucher", "Contra Voucher"];
const BANK_OPTIONS = ["HDFC Bank - Current A/C", "SBI - Current A/C", "ICICI Bank - OD A/C", "Federal Bank - Current A/C"];

const MOCK_ROWS: ReconLine[] = [
  { id: 1, slNo: 1, voucherNo: "PV-1042", voucherDate: "02-07-2026", head: "Office Rent", narration: "Rent for July 2026", chequeNo: "004521", chequeDate: "02-07-2026", debit: 45000, credit: 0, clearanceDate: "", selected: false },
  { id: 2, slNo: 2, voucherNo: "PV-1045", voucherDate: "05-07-2026", head: "Staff Salary", narration: "Salary advance - Sales team", chequeNo: "004522", chequeDate: "05-07-2026", debit: 128000, credit: 0, clearanceDate: "", selected: false },
  { id: 3, slNo: 3, voucherNo: "RV-2210", voucherDate: "07-07-2026", head: "Sundry Debtors", narration: "Payment received - Glitzit Traders", chequeNo: "NEFT8891", chequeDate: "07-07-2026", debit: 0, credit: 96500, clearanceDate: "09-07-2026", selected: false },
  { id: 4, slNo: 4, voucherNo: "PV-1051", voucherDate: "10-07-2026", head: "Electricity Charges", narration: "KSEB bill - July", chequeNo: "004530", chequeDate: "10-07-2026", debit: 18250, credit: 0, clearanceDate: "", selected: false },
  { id: 5, slNo: 5, voucherNo: "RV-2214", voucherDate: "12-07-2026", head: "Sundry Debtors", narration: "Advance received - Booking #A102", chequeNo: "NEFT8907", chequeDate: "12-07-2026", debit: 0, credit: 54000, clearanceDate: "", selected: false },
];

const round2 = (v: number) => Math.round(v * 100) / 100;
const fmt = (v: number) =>
  v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Shared style tokens (light + dark) ──────────────────────────────────────
const CARD_CLS =
  "bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm";
const FIELD_CLS =
  "h-8 text-sm border-slate-200 rounded-lg w-full bg-white text-slate-700 placeholder:text-slate-300 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:placeholder:text-slate-600 dark:[color-scheme:dark]";
const READONLY_CLS =
  "bg-slate-100 text-slate-500 cursor-not-allowed shadow-none dark:bg-slate-800 dark:text-slate-400";
const SEGMENT_WRAP_CLS =
  "flex items-center rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden h-8";
const SEGMENT_ACTIVE_CLS = "bg-[#004687] text-white dark:bg-[#3091ff]";
const SEGMENT_IDLE_CLS =
  "bg-white text-slate-400 hover:text-slate-600 dark:bg-slate-900 dark:text-slate-500 dark:hover:text-slate-300";

// ─── FieldLabel ───────────────────────────────────────────────────────────────
function FieldLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <label
      title={label}
      className="flex items-center gap-1 mb-1 text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap truncate"
    >
      <Icon size={10} className="shrink-0" />
      <span className="truncate">{label}</span>
    </label>
  );
}

// ─── InputField ───────────────────────────────────────────────────────────────
function InputField({
  placeholder,
  value,
  onChange,
  type = "text",
  readOnly,
}: {
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  type?: string;
  readOnly?: boolean;
}) {
  return (
    <Input
      type={type}
      value={value}
      readOnly={readOnly}
      tabIndex={readOnly ? -1 : undefined}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      className={cn(FIELD_CLS, readOnly && READONLY_CLS)}
    />
  );
}

// ─── AmountWithDrCr : amount input + Dr/Cr toggle pill, side by side ─────────
function AmountWithDrCr({
  amountLabel,
  amount,
  onAmountChange,
  drCr,
  onDrCrChange,
  readOnlyAmount,
}: {
  amountLabel: string;
  amount: string;
  onAmountChange?: (v: string) => void;
  drCr: DrCr;
  onDrCrChange?: (v: DrCr) => void;
  readOnlyAmount?: boolean;
}) {
  return (
    <div className="grid grid-cols-[1fr_84px] gap-2">
      <div className="min-w-0">
        <FieldLabel icon={Scale} label={amountLabel} />
        <InputField placeholder="0" value={amount} onChange={onAmountChange} readOnly={readOnlyAmount} />
      </div>
      <div>
        <FieldLabel icon={Scale} label="Dr. / Cr." />
        <div className={SEGMENT_WRAP_CLS}>
          {(["Dr", "Cr"] as DrCr[]).map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={!onDrCrChange}
              onClick={() => onDrCrChange?.(opt)}
              className={cn(
                "flex-1 h-full text-xs font-bold transition-colors",
                onDrCrChange ? "cursor-pointer" : "cursor-default",
                drCr === opt ? SEGMENT_ACTIVE_CLS : SEGMENT_IDLE_CLS
              )}
            >
              {opt}.
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── SimpleSelect : generic searchable dropdown over a static string list ───
function SimpleSelect({
  value,
  placeholder,
  items,
  onSelect,
  onClear,
}: {
  value: string;
  placeholder: string;
  items: string[];
  onSelect: (v: string) => void;
  onClear?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = items.filter((i) => i.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "relative w-full flex items-center h-8 pl-3 pr-8 text-sm rounded-lg border bg-white text-left transition-colors outline-none cursor-pointer",
          "dark:bg-slate-900",
          open
            ? "border-[#004687] ring-2 ring-[#004687]/15 dark:border-[#3091ff] dark:ring-[#3091ff]/20"
            : "border-slate-200 dark:border-slate-700",
          value ? "text-slate-700 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
        )}
      >
        <span className="flex-1 truncate">{value || placeholder}</span>
        {value && onClear ? (
          <span
            role="button"
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-200"
          >
            ×
          </span>
        ) : (
          <ChevronsUpDown
            size={14}
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-slate-500"
          />
        )}
      </button>

      {open && (
        <div className="absolute z-20 mt-1.5 w-full rounded-xl border border-[#ccdff2] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden">
          <div className="p-2 border-b border-[#ccdff2] dark:border-slate-800">
            <input
              autoFocus
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 outline-none placeholder:text-slate-300 focus:border-[#004687] dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:placeholder:text-slate-600 dark:focus:border-[#3091ff]"
            />
          </div>
          <div className="max-h-56 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-3 py-2.5 text-xs text-slate-400 dark:text-slate-500">No results found</div>
            ) : (
              filtered.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={cn(
                    "w-full flex items-center text-left px-3 py-2 text-xs font-medium transition-colors cursor-pointer hover:bg-sky-50 dark:hover:bg-slate-800",
                    value === item
                      ? "text-[#004687] dark:text-sky-300"
                      : "text-slate-700 dark:text-slate-200"
                  )}
                >
                  <Check
                    size={12}
                    className={cn(
                      "mr-2 shrink-0 text-[#004687] dark:text-sky-300",
                      value === item ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {item}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TypeToggle : Payment / Receipt segmented control ────────────────────────
function TypeToggle({ value, onChange }: { value: VoucherType; onChange: (v: VoucherType) => void }) {
  return (
    <div className={SEGMENT_WRAP_CLS}>
      {(["Payment", "Receipt"] as VoucherType[]).map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={cn(
            "flex-1 h-full text-xs font-bold transition-colors cursor-pointer",
            value === opt ? SEGMENT_ACTIVE_CLS : SEGMENT_IDLE_CLS
          )}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

// ─── Checkbox (table header / row) ───────────────────────────────────────────
function Checkbox({ checked, onChange, indeterminate }: { checked: boolean; onChange: () => void; indeterminate?: boolean }) {
  const on = checked || indeterminate;
  return (
    <button
      type="button"
      onClick={onChange}
      className={cn(
        "w-4 h-4 rounded-md border flex items-center justify-center transition-colors shrink-0 cursor-pointer",
        on
          ? "bg-[#004687] border-[#004687] dark:bg-[#3091ff] dark:border-[#3091ff]"
          : "bg-white border-slate-300 dark:bg-slate-900 dark:border-slate-600"
      )}
    >
      {checked && <Check size={11} strokeWidth={3} color="white" />}
      {!checked && indeterminate && <div className="w-2 h-[2px] bg-white rounded" />}
    </button>
  );
}

// ─── CellInput (inline date editor for Clearance Date) ──────────────────────
function CellDateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="dd-mm-yyyy"
      className="h-7 text-xs border rounded-lg px-2 w-full outline-none transition-all bg-white text-slate-700 border-slate-200 placeholder:text-slate-300 focus:border-[#004687] focus:ring-2 focus:ring-[#004687]/15 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:placeholder:text-slate-600 dark:focus:border-[#3091ff] dark:focus:ring-[#3091ff]/20"
    />
  );
}

// ─── Main component ──────────────────────────────────────────────────────────
const BankReconciliationDetails = ({ onBack }: { onBack?: () => void }) => {
  // Filter card state
  const [document, setDocument] = useState("");
  const [documentNo, setDocumentNo] = useState("");
  const [bank, setBank] = useState("");
  const [bankStatementDate, setBankStatementDate] = useState("2026-07-15");

  const [ledgerBalance, setLedgerBalance] = useState("");
  const [ledgerBalanceDrCr, setLedgerBalanceDrCr] = useState<DrCr>("Dr");
  const [bankStatementAmount, setBankStatementAmount] = useState("0");
  const [bankStatementAmountDrCr, setBankStatementAmountDrCr] = useState<DrCr>("Dr");

  const [fromDate, setFromDate] = useState("2020-04-01");
  const [toDate, setToDate] = useState("2026-07-15");
  const [type, setType] = useState<VoucherType>("Payment");

  // Table state
  const [rows, setRows] = useState<ReconLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  const handleShowVouchers = () => {
    setLoading(true);
    // TODO: replace with live thunk call, e.g. dispatch(fetchBankReconVouchers({...}))
    setTimeout(() => {
      setRows(MOCK_ROWS.filter((r) => (type === "Payment" ? r.debit > 0 : r.credit > 0)));
      setPage(1);
      setLoading(false);
    }, 300);
  };

  const toggleRow = (id: number) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r)));
  };

  const allSelected = rows.length > 0 && rows.every((r) => r.selected);
  const someSelected = rows.some((r) => r.selected);

  const toggleAll = () => {
    setRows((prev) => prev.map((r) => ({ ...r, selected: !allSelected })));
  };

  const updateClearanceDate = (id: number, v: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, clearanceDate: v } : r)));
  };

  // Computed summary figures
  const selectedAmount = useMemo(
    () => round2(rows.filter((r) => r.selected).reduce((sum, r) => sum + r.debit + r.credit, 0)),
    [rows]
  );
  const totalVoucherAmount = useMemo(
    () => round2(rows.reduce((sum, r) => sum + r.debit + r.credit, 0)),
    [rows]
  );
  const difference = useMemo(
    () => round2(Number(bankStatementAmount || 0) - Number(ledgerBalance || 0)),
    [bankStatementAmount, ledgerBalance]
  );
  const differenceDrCr: DrCr = difference < 0 ? "Cr" : "Dr";
  const unreconciledAmount = round2(totalVoucherAmount - selectedAmount);
  const amountAfterReconciliation = round2(Number(ledgerBalance || 0) + selectedAmount);

  const totalPages = Math.max(1, Math.ceil(rows.length / itemsPerPage));
  const pagedRows = rows.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  const selectedCount = rows.filter((r) => r.selected).length;

  const handleSubmit = () => {
    // TODO: wire up save/reconcile thunk with selected row ids + clearance dates
  };

  const handleClear = () => {
    setDocument("");
    setDocumentNo("");
    setBank("");
    setLedgerBalance("");
    setBankStatementAmount("0");
    setRows([]);
    setPage(1);
  };

  const pagerBtnCls =
    "w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#004687] dark:text-sky-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors cursor-pointer";

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <div className="px-5 py-3.5 flex items-center justify-between gap-4 shrink-0 bg-[#004687] dark:bg-[#0b2d52]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            <Building2 size={15} color="white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-white font-bold text-sm tracking-wide truncate">Bank Reconciliation</h1>
            <p className="text-blue-200 text-[10px] tracking-widest uppercase">Accounts · Bank Reconciliation</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="bg-white text-[#004687] hover:bg-blue-50 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800 font-semibold text-xs h-8 px-3 rounded-lg shadow-none flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer transition-colors"
        >
          <ArrowLeft size={13} />
          Back to List
        </button>
      </div>

      {/* ── Form Body ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">
        {/* ── Filter Card ───────────────────────────────────────────────────── */}
        <div className={cn(CARD_CLS, "px-5 py-4")}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-[#e8f0f9] dark:bg-sky-400/15">
              <Wallet size={14} strokeWidth={2.2} className="text-[#004687] dark:text-sky-300" />
            </div>
            <span className="text-xs font-bold tracking-widest uppercase text-[#004687] dark:text-sky-300">
              Reconciliation Filters
            </span>
            <div className="flex-1 h-px mx-2 bg-[#ccdff2] dark:bg-slate-800" />
          </div>

          {/* Row 1 : Document | Document No. | Bank | Bank Statement Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <FieldLabel icon={FileText} label="Document" />
              <SimpleSelect
                value={document}
                placeholder="Select Document"
                items={DOCUMENT_OPTIONS}
                onSelect={setDocument}
                onClear={() => setDocument("")}
              />
            </div>
            <div>
              <FieldLabel icon={Hash} label="Document No." />
              <InputField placeholder="Enter Document No." value={documentNo} onChange={setDocumentNo} />
            </div>
            <div>
              <FieldLabel icon={Landmark} label="Bank" />
              <SimpleSelect
                value={bank}
                placeholder="Select Bank"
                items={BANK_OPTIONS}
                onSelect={setBank}
                onClear={() => setBank("")}
              />
            </div>
            <div>
              <FieldLabel icon={Calendar} label="Bank Statement Date" />
              <InputField placeholder="Bank Statement Date" value={bankStatementDate} onChange={setBankStatementDate} type="date" />
            </div>
          </div>

          {/* Row 2 : Ledger Balance (Dr/Cr) | Bank Statement Amount (Dr/Cr) | Difference (Dr/Cr) | Selected Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
            <AmountWithDrCr
              amountLabel="Ledger Balance"
              amount={ledgerBalance}
              onAmountChange={setLedgerBalance}
              drCr={ledgerBalanceDrCr}
              onDrCrChange={setLedgerBalanceDrCr}
            />
            <AmountWithDrCr
              amountLabel="Bank Statement Amount"
              amount={bankStatementAmount}
              onAmountChange={setBankStatementAmount}
              drCr={bankStatementAmountDrCr}
              onDrCrChange={setBankStatementAmountDrCr}
            />
            <AmountWithDrCr
              amountLabel="Difference"
              amount={fmt(Math.abs(difference))}
              drCr={differenceDrCr}
              readOnlyAmount
            />
            <div>
              <FieldLabel icon={Scale} label="Selected Amount" />
              <InputField placeholder="Selected Amount" value={fmt(selectedAmount)} readOnly />
            </div>
          </div>

          {/* Row 3 : From Date | To Date | Type | Show Vouchers | Unreconciled Amount | Amount After Reconciliation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 mt-4 items-end">
            <div>
              <FieldLabel icon={Calendar} label="From Date" />
              <InputField placeholder="From Date" value={fromDate} onChange={setFromDate} type="date" />
            </div>
            <div>
              <FieldLabel icon={Calendar} label="To Date" />
              <InputField placeholder="To Date" value={toDate} onChange={setToDate} type="date" />
            </div>
            <div>
              <FieldLabel icon={ReceiptText} label="Type" />
              <TypeToggle value={type} onChange={setType} />
            </div>
            <div>
              <button
                type="button"
                onClick={handleShowVouchers}
                disabled={loading}
                className="w-full flex items-center justify-center gap-1.5 h-8 rounded-lg text-xs font-semibold text-white bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Search size={12} />
                {loading ? "Loading..." : "Show Vouchers"}
              </button>
            </div>
            <div>
              <FieldLabel icon={Scale} label="Unreconciled Amount" />
              <InputField placeholder="Unreconciled Amount" value={fmt(unreconciledAmount)} readOnly />
            </div>
            <div>
              <FieldLabel icon={Scale} label="Amount After Reconciliation" />
              <InputField placeholder="Amount After Reconciliation" value={fmt(amountAfterReconciliation)} readOnly />
            </div>
          </div>
        </div>

        {/* ── Vouchers Table ────────────────────────────────────────────────── */}
        <div className="space-y-3">
          {/* Results summary */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400 flex items-center gap-1.5">
              <ReceiptText size={13} /> Vouchers
            </p>
            <div className="flex items-center gap-2">
              {someSelected && (
                <span className="bg-emerald-500/10 text-emerald-700 text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-emerald-400/15 dark:text-emerald-300">
                  {selectedCount} selected
                </span>
              )}
              <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
                {rows.length} {rows.length === 1 ? "record" : "records"}
              </span>
            </div>
          </div>

          <div className={cn(CARD_CLS, "overflow-hidden")}>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#e8f0f9] dark:bg-slate-800 border-b border-[#ccdff2] dark:border-slate-700">
                    <th className="w-10 px-3 py-2.5 text-center">
                      <Checkbox checked={allSelected} indeterminate={someSelected && !allSelected} onChange={toggleAll} />
                    </th>
                    {[
                      { label: "Sl.No.", cls: "w-14 text-left" },
                      { label: "Voucher No.", cls: "min-w-[110px] text-left" },
                      { label: "Voucher Date", cls: "min-w-[110px] text-left" },
                      { label: "Head", cls: "min-w-[160px] text-left" },
                      { label: "Narration", cls: "min-w-[220px] text-left" },
                      { label: "Cheque No.", cls: "min-w-[110px] text-left" },
                      { label: "Cheque Date", cls: "min-w-[110px] text-left" },
                      { label: "Debit", cls: "min-w-[110px] text-right" },
                      { label: "Credit", cls: "min-w-[110px] text-right" },
                      { label: "Clearance Date", cls: "min-w-[130px] text-left" },
                    ].map(({ label, cls }) => (
                      <th
                        key={label}
                        className={cn(
                          "px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap text-[#004687] dark:text-sky-300",
                          cls
                        )}
                      >
                        {label}
                      </th>
                    ))}
                    <th className="w-10 px-3 py-2.5 text-center">
                      <SlidersHorizontal size={13} className="inline-block text-[#004687] dark:text-sky-300" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="px-3 py-10 text-center text-slate-400 dark:text-slate-500 text-xs">
                        {loading ? "Fetching vouchers..." : "No vouchers to display. Set your filters and click \"Show Vouchers\"."}
                      </td>
                    </tr>
                  ) : (
                    pagedRows.map((row, idx) => (
                      <tr
                        key={row.id}
                        className={cn(
                          "border-b border-[#ccdff2] dark:border-slate-800 transition-colors",
                          row.selected
                            ? "bg-[#e8f0f9] dark:bg-sky-400/10"
                            : idx % 2 === 1
                            ? "bg-[#f5f9fd] dark:bg-slate-800/40"
                            : "bg-white dark:bg-slate-900",
                          "hover:bg-sky-50/60 dark:hover:bg-slate-800/70"
                        )}
                      >
                        <td className="px-3 py-2 text-center">
                          <Checkbox checked={row.selected} onChange={() => toggleRow(row.id)} />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">{row.slNo}</span>
                        </td>
                        <td className="px-3 py-2 font-semibold text-[#004687] dark:text-sky-400 whitespace-nowrap">{row.voucherNo}</td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.voucherDate}</td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{row.head}</td>
                        <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{row.narration}</td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.chequeNo}</td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.chequeDate}</td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                          {row.debit ? fmt(row.debit) : ""}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                          {row.credit ? fmt(row.credit) : ""}
                        </td>
                        <td className="px-2 py-2 min-w-[130px]">
                          <CellDateInput value={row.clearanceDate} onChange={(v) => updateClearanceDate(row.id, v)} />
                        </td>
                        <td />
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* ── Pagination bar ──────────────────────────────────────────── */}
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-[#ccdff2] dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setPage(1)} disabled={page === 1} className={pagerBtnCls}>
                  <ChevronsLeft size={14} />
                </button>
                <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className={pagerBtnCls}>
                  <ChevronLeft size={14} />
                </button>
                <div className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {page}
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500">/ {totalPages}</span>
                <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className={pagerBtnCls}>
                  <ChevronRight size={14} />
                </button>
                <button type="button" onClick={() => setPage(totalPages)} disabled={page === totalPages} className={pagerBtnCls}>
                  <ChevronsRight size={14} />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                  className="h-7 px-2 rounded-lg border border-slate-200 text-xs font-semibold outline-none bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark] cursor-pointer"
                >
                  {[15, 25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span>items per page</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Action Buttons ────────────────────────────────────────────────── */}
        <div className="flex justify-end gap-3 pb-4">
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all hover:shadow-md cursor-pointer border-amber-500 text-amber-600 bg-white hover:bg-amber-50 dark:border-amber-500/60 dark:text-amber-400 dark:bg-transparent dark:hover:bg-amber-900/20"
          >
            <RefreshCw size={15} />
            Clear
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!someSelected}
            className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all hover:shadow-xl cursor-pointer bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Save size={15} />
            Submit
          </button>
        </div>
      </div>
    </div>
  );
};

export default BankReconciliationDetails;
