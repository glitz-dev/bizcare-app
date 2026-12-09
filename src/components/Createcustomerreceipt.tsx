"use client";

import React, { useState } from "react";
import {
  ReceiptText,
  FileText,
  Hash,
  Calendar,
  Coins,
  Building2,
  CreditCard,
  IndianRupee,
  BookOpen,
  ChevronsUpDown,
  Check,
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

// ─── Static option lists (display only) ────────────────────────────────────────
const documentOptions = [
  { label: "Customer Receipt-INR", value: "1" },
  { label: "Advance Receipt", value: "2" },
  { label: "Other Receipt", value: "3" },
];
const customerOptions = [
  { label: "Glitzit Traders", value: "1" },
  { label: "Kairali Suppliers", value: "2" },
  { label: "Coastal Hardware", value: "3" },
  { label: "Malabar Agencies", value: "4" },
];
const debitAccountOptions = [
  { label: "HDFC Bank - Current A/C", value: "1" },
  { label: "SBI - Current A/C", value: "2" },
  { label: "ICICI Bank - OD A/C", value: "3" },
  { label: "Cash A/C", value: "4" },
];

// ─── Shared classes ────────────────────────────────────────────────────────────
const popoverCls = "p-0 dark:bg-slate-900 dark:border-slate-700";

const triggerBase =
  "relative w-full flex items-center pl-9 pr-8 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-900 transition-all outline-none text-left font-medium";

const triggerState = (open: boolean, hasValue: boolean) =>
  cn(
    open
      ? "border-[#004687] shadow-[0_0_0_3px_rgba(0,70,135,0.13)] dark:border-sky-400 dark:shadow-[0_0_0_3px_rgba(14,165,233,0.2)]"
      : "border-[#d1dff0] shadow-[0_1px_3px_rgba(0,70,135,0.05)] dark:border-slate-700 dark:shadow-none",
    hasValue ? "text-gray-700 dark:text-slate-200" : "text-gray-400 dark:text-slate-500"
  );

// ─── FieldLabel ───────────────────────────────────────────────────────────────
function FieldLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <label className="flex items-center gap-1.5 text-xs font-semibold tracking-wide mb-1.5 text-[#004687] dark:text-blue-400">
      <Icon size={13} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
      {label}
    </label>
  );
}

// ─── InputField ───────────────────────────────────────────────────────────────
function InputField({
  icon,
  placeholder,
  defaultValue,
  type = "text",
  readOnly,
  align = "left",
}: {
  icon: React.ReactNode;
  placeholder: string;
  defaultValue?: string;
  type?: string;
  readOnly?: boolean;
  align?: "left" | "right";
}) {
  return (
    <div className="relative">
      <input
        type={type}
        defaultValue={defaultValue}
        readOnly={readOnly}
        placeholder={placeholder}
        disabled={readOnly}
        className={cn(
          "w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border transition-all outline-none placeholder:text-gray-300 dark:placeholder:text-slate-500 font-medium",
          align === "right" && "text-right",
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

// ─── SearchableCombobox (display only — static option lists, no data wiring) ──
function SearchableCombobox({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  icon,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  icon: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(triggerBase, "cursor-pointer", triggerState(open, !!value))}
        >
          <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#93b8d8] dark:text-slate-500">
            {icon}
          </span>
          <span className="flex-1 truncate">{selectedLabel || placeholder}</span>
          {value ? (
            <span
              role="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#93b8d8] hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
                setOpen(false);
              }}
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
      <PopoverContent
        className={cn(popoverCls, "w-[var(--radix-popover-trigger-width)]")}
        style={{ zIndex: 50 }}
        align="start"
      >
        <Command className="dark:bg-slate-900">
          <CommandInput
            placeholder={searchPlaceholder}
            className="h-9 text-sm dark:text-slate-200 dark:placeholder:text-slate-500"
          />
          <CommandList>
            <CommandEmpty className="py-4 text-center text-sm text-gray-400 dark:text-slate-500">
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
                  className="flex items-center gap-2 text-sm cursor-pointer text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                >
                  <Check
                    size={13}
                    className={cn(
                      "shrink-0 transition-opacity text-[#004687] dark:text-blue-400",
                      value === opt.value ? "opacity-100" : "opacity-0"
                    )}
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

// ─── CreateCustomerReceipt ─────────────────────────────────────────────────────
const CreateCustomerReceipt: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  // Display-only state (no fetches, no save/submit logic)
  const [documentVal, setDocumentVal] = useState("1");
  const [customer, setCustomer] = useState("");
  const [debitAccount, setDebitAccount] = useState("");
  const [throughCurrentAccount, setThroughCurrentAccount] = useState(false);

  return (
    <div className="flex flex-col min-h-full bg-slate-50 dark:bg-slate-950">
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <PageHeader
        title="Customer Receipt-INR"
        subtitle="Accounts · Customer Receipt"
        icon={<ReceiptText size={15} className="text-white" />}
        createButtonLabel="Customer Receipt Details"
        onCreateClick={() => onBack?.()}
      />

      {/* ── Form Body ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-5 p-5 flex-1">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-[#ccdff2] dark:border-slate-800 p-6">
          {/* Section label */}
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#e8f0f9] dark:bg-blue-900/30">
              <FileText size={15} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
            </div>
            <span className="text-sm font-bold tracking-widest uppercase text-[#004687] dark:text-blue-400">
              General
            </span>
            <div className="flex-1 h-px mx-2 bg-[#ccdff2] dark:bg-slate-800" />
          </div>

          {/* Row 1 : Type | Document | Document No. | Settled Date | Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            <div>
              <FieldLabel icon={ReceiptText} label="Type" />
              <InputField
                icon={<ReceiptText size={14} />}
                placeholder="Type"
                defaultValue="Customer Receipt-INR"
                readOnly
              />
            </div>
            <div>
              <FieldLabel icon={FileText} label="Document" />
              <SearchableCombobox
                value={documentVal}
                onChange={setDocumentVal}
                options={documentOptions}
                placeholder="Select Document"
                searchPlaceholder="Search document…"
                emptyText="No documents found."
                icon={<FileText size={14} />}
              />
            </div>
            <div>
              <FieldLabel icon={Hash} label="Document No." />
              <InputField icon={<Hash size={14} />} placeholder="Settlement No." readOnly />
            </div>
            <div>
              <FieldLabel icon={Calendar} label="Settled Date" />
              <InputField
                icon={<Calendar size={14} />}
                placeholder="Settled Date"
                defaultValue="2026-07-15"
                type="date"
              />
            </div>
            <div>
              <FieldLabel icon={Coins} label="Currency" />
              <InputField icon={<Coins size={14} />} placeholder="Currency" defaultValue="Rupees" />
            </div>
          </div>

          {/* Row 2 : Customer | Debit A/C | Receivable Amount | Settled Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-5">
            <div>
              <FieldLabel icon={Building2} label="Customer" />
              <SearchableCombobox
                value={customer}
                onChange={setCustomer}
                options={customerOptions}
                placeholder="Select Party"
                searchPlaceholder="Search customer…"
                emptyText="No customers found."
                icon={<Building2 size={14} />}
              />
            </div>
            <div>
              <FieldLabel icon={CreditCard} label="Debit A/C" />
              <SearchableCombobox
                value={debitAccount}
                onChange={setDebitAccount}
                options={debitAccountOptions}
                placeholder="Select Account"
                searchPlaceholder="Search account…"
                emptyText="No accounts found."
                icon={<CreditCard size={14} />}
              />
            </div>
            <div>
              <FieldLabel icon={IndianRupee} label="Receivable Amount" />
              <InputField icon={<IndianRupee size={14} />} placeholder="Enter Amount" align="right" />
            </div>
            <div>
              <FieldLabel icon={IndianRupee} label="Settled Amount" />
              <InputField
                icon={<IndianRupee size={14} />}
                placeholder="0.00"
                defaultValue="0.00"
                align="right"
                readOnly
              />
            </div>
          </div>

          {/* Row 3 : Bank Ref No | Through Current Account | Bills */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 mt-5">
            <div className="flex items-end gap-5">
              <div className="w-full sm:w-64">
                <FieldLabel icon={Hash} label="Bank Ref No" />
                <InputField icon={<Hash size={14} />} placeholder="Bank Ref No" />
              </div>
              <label className="flex items-center gap-2 cursor-pointer select-none pb-2.5">
                <button
                  type="button"
                  onClick={() => setThroughCurrentAccount((v) => !v)}
                  className={cn(
                    "w-4 h-4 rounded-md border flex items-center justify-center transition-colors shrink-0 cursor-pointer",
                    throughCurrentAccount
                      ? "bg-[#004687] border-[#004687] dark:bg-[#3091ff] dark:border-[#3091ff]"
                      : "bg-white border-[#d1dff0] dark:bg-slate-900 dark:border-slate-600"
                  )}
                >
                  {throughCurrentAccount && <Check size={11} strokeWidth={3} color="white" />}
                </button>
                <span className="text-sm font-medium text-gray-600 dark:text-slate-300">
                  Through Current Account
                </span>
              </label>
            </div>

            <button
              type="button"
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white shadow-md transition-all hover:shadow-lg hover:opacity-90 shrink-0 bg-[#004687] dark:bg-[#3091ff]"
            >
              <BookOpen size={15} />
              Bills
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateCustomerReceipt;
