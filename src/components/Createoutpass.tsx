"use client";
import React, { useState } from "react";
import { PageHeader } from "../common/PageHeader";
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
import {
  LogOut, ChevronsUpDown, Check, Send, RefreshCw,
  FileText, Hash, Calendar, HardHat, Store, Truck, Receipt, ClipboardCheck, User, Boxes,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Option = { value: string; label: string };

export interface CreateOutpassProps {
  onBack: () => void;
  onSaveSuccess: (outpass: { outNo: string; message: string }) => void;
}

// ─── Placeholder option lists ─────────────────────────────────────────────────
// TODO: replace with data from the store / API

const DOCUMENT_OPTIONS: Option[] = [];
const JOB_WORKER_OPTIONS: Option[] = [];
const STORE_OPTIONS: Option[] = [];

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

// ─── Shared classes ───────────────────────────────────────────────────────────

const popoverCls = "p-0 dark:bg-slate-900 dark:border-slate-700";

// ─── FieldLabel ───────────────────────────────────────────────────────────────

function FieldLabel({
  icon: Icon,
  label,
  required,
}: {
  icon: React.ElementType;
  label: string;
  required?: boolean;
}) {
  return (
    <label className="flex items-center gap-1.5 text-xs font-semibold tracking-wide mb-1.5 text-[#004687] dark:text-blue-400">
      <Icon size={13} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}

// ─── Field wrapper ────────────────────────────────────────────────────────────

function Field({
  label,
  icon,
  required,
  error,
  className = "",
  children,
}: {
  label: string;
  icon: React.ElementType;
  required?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <FieldLabel icon={icon} label={label} required={required} />
      {children}
      {error && <p className="text-[11px] text-red-500 mt-1">{error}</p>}
    </div>
  );
}

// ─── InputField ───────────────────────────────────────────────────────────────

function InputField({
  icon,
  placeholder,
  value,
  onChange,
  type = "text",
  invalid,
}: {
  icon: React.ReactNode;
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  type?: string;
  invalid?: boolean;
}) {
  return (
    <div className="relative">
      <input
        type={type}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border transition-all outline-none placeholder:text-gray-300 dark:placeholder:text-slate-500 font-medium bg-white text-gray-700 shadow-[0_1px_3px_rgba(0,70,135,0.05)] focus:border-[#004687] focus:shadow-[0_0_0_3px_rgba(0,70,135,0.13)] dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_3px_rgba(14,165,233,0.2)] dark:[color-scheme:dark]",
          invalid ? "border-red-300 dark:border-red-500/60" : "border-[#d1dff0] dark:border-slate-700"
        )}
      />
      <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#93b8d8] dark:text-slate-500">
        {icon}
      </span>
    </div>
  );
}

// ─── Searchable select ────────────────────────────────────────────────────────

function Combobox({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  icon,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder: string;
  searchPlaceholder: string;
  icon: React.ReactNode;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "relative w-full flex items-center pl-9 pr-8 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-900 transition-all outline-none text-left font-medium cursor-pointer",
            open
              ? "border-[#004687] shadow-[0_0_0_2px_rgba(0,70,135,0.13)] dark:border-sky-400 dark:shadow-[0_0_0_2px_rgba(14,165,233,0.2)]"
              : invalid
                ? "border-red-300 shadow-[0_1px_3px_rgba(0,70,135,0.05)] dark:border-red-500/60 dark:shadow-none"
                : "border-[#d1dff0] shadow-[0_1px_3px_rgba(0,70,135,0.05)] dark:border-slate-700 dark:shadow-none",
            value ? "text-gray-700 dark:text-slate-200" : "text-gray-400 dark:text-slate-500"
          )}
        >
          <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#93b8d8] dark:text-slate-500">
            {icon}
          </span>
          <span className="flex-1 truncate">{selectedLabel ?? placeholder}</span>
          {value ? (
            <span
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
        align="start"
        className={cn(popoverCls, "w-[var(--radix-popover-trigger-width)]")}
        style={{ zIndex: 50 }}
      >
        <Command className="dark:bg-slate-900">
          <CommandInput
            placeholder={searchPlaceholder}
            className="h-9 text-sm dark:text-slate-200 dark:placeholder:text-slate-500"
          />
          <CommandList>
            <CommandEmpty className="py-4 text-center text-sm text-gray-400 dark:text-slate-500">
              No options found.
            </CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.value}
                  value={`${o.label} ${o.value}`}
                  onSelect={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className="flex items-center gap-2 text-sm cursor-pointer text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                >
                  <Check
                    size={13}
                    className={cn(
                      "shrink-0 transition-opacity text-[#004687] dark:text-blue-400",
                      value === o.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {o.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── Summary stat ─────────────────────────────────────────────────────────────

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-[#f4f8fc] border border-[#ccdff2] px-4 py-3 dark:bg-slate-800/50 dark:border-slate-800">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#e8f0f9] dark:bg-blue-900/30">
        <Icon size={15} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
      </div>
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest dark:text-slate-500">
          {label}
        </span>
        <span className="text-base font-bold text-gray-800 tabular-nums dark:text-slate-100">{value}</span>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const CreateOutpass = ({ onBack, onSaveSuccess }: CreateOutpassProps) => {
  const [documentId, setDocumentId] = useState("");
  const [outpassNo, setOutpassNo] = useState("");
  const [date, setDate] = useState(getToday());
  const [jobWorker, setJobWorker] = useState("");
  const [supplyFrom, setSupplyFrom] = useState("");
  const [through, setThrough] = useState("");
  const [billNo, setBillNo] = useState("");
  const [inspectionDate, setInspectionDate] = useState("");
  const [pfNo, setPfNo] = useState("");
  const [customerCode, setCustomerCode] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // TODO: derive from the outpass items once that flow is wired up
  const netQuantity = 0;

  const handleClear = () => {
    setDocumentId("");
    setOutpassNo("");
    setDate(getToday());
    setJobWorker("");
    setSupplyFrom("");
    setThrough("");
    setBillNo("");
    setInspectionDate("");
    setPfNo("");
    setCustomerCode("");
    setErrors({});
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!documentId) e.document = "Select a document";
    if (!date) e.date = "Select a date";
    if (!jobWorker) e.jobWorker = "Select a jobworker";
    if (!supplyFrom) e.supplyFrom = "Select a store";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      // TODO: call the create outpass API with the form values
      onSaveSuccess({
        outNo: outpassNo,
        message: `Outpass ${outpassNo || ""} was created successfully.`.replace("  ", " "),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-full bg-slate-50 dark:bg-slate-950">
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <PageHeader
        title="OUT PASS"
        subtitle="Create"
        icon={<LogOut size={16} className="text-white" />}
        createButtonLabel="OUT PASS DETAIL"
        onCreateClick={onBack}
      />

      {/* ── Form body ────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-5 p-5 flex-1">
        {/* ── Header Fields Card ─────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-[#ccdff2] dark:border-slate-800 p-6">
          {/* Section label */}
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#e8f0f9] dark:bg-blue-900/30">
              <FileText size={15} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
            </div>
            <span className="text-sm font-bold tracking-widest uppercase text-[#004687] dark:text-blue-400">
              Outpass Details
            </span>
            <div className="flex-1 h-px mx-2 bg-[#ccdff2] dark:bg-slate-800" />
          </div>

          {/* Row 1 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5">
            <Field label="Document" icon={FileText} required error={errors.document} className="lg:col-span-4">
              <Combobox
                value={documentId}
                onChange={setDocumentId}
                options={DOCUMENT_OPTIONS}
                placeholder="Select Document"
                searchPlaceholder="Search document…"
                icon={<FileText size={14} />}
                invalid={!!errors.document}
              />
            </Field>

            <Field label="Outpass No." icon={Hash} className="lg:col-span-2">
              <InputField
                icon={<Hash size={14} />}
                placeholder="Enter Outpass No."
                value={outpassNo}
                onChange={setOutpassNo}
              />
            </Field>

            <Field label="Date" icon={Calendar} required error={errors.date} className="lg:col-span-2">
              <InputField
                icon={<Calendar size={14} />}
                placeholder="Date"
                value={date}
                onChange={setDate}
                type="date"
                invalid={!!errors.date}
              />
            </Field>

            <Field label="Jobworker" icon={HardHat} required error={errors.jobWorker} className="lg:col-span-4">
              <Combobox
                value={jobWorker}
                onChange={setJobWorker}
                options={JOB_WORKER_OPTIONS}
                placeholder="Select Jobworker"
                searchPlaceholder="Search jobworker…"
                icon={<HardHat size={14} />}
                invalid={!!errors.jobWorker}
              />
            </Field>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5 mt-5">
            <Field label="Supply From" icon={Store} required error={errors.supplyFrom} className="lg:col-span-4">
              <Combobox
                value={supplyFrom}
                onChange={setSupplyFrom}
                options={STORE_OPTIONS}
                placeholder="Select Store"
                searchPlaceholder="Search store…"
                icon={<Store size={14} />}
                invalid={!!errors.supplyFrom}
              />
            </Field>

            <Field label="Through" icon={Truck} className="lg:col-span-2">
              <InputField
                icon={<Truck size={14} />}
                placeholder="Enter Details"
                value={through}
                onChange={setThrough}
              />
            </Field>

            <Field label="Bill No." icon={Receipt} className="lg:col-span-2">
              <InputField
                icon={<Receipt size={14} />}
                placeholder="Enter Bill No."
                value={billNo}
                onChange={setBillNo}
              />
            </Field>

            <Field label="Inspection Date" icon={ClipboardCheck} className="lg:col-span-2">
              <InputField
                icon={<ClipboardCheck size={14} />}
                placeholder="Inspection Date"
                value={inspectionDate}
                onChange={setInspectionDate}
                type="date"
              />
            </Field>

            <Field label="PF No." icon={Hash} className="lg:col-span-2">
              <InputField
                icon={<Hash size={14} />}
                placeholder="Enter Proforma No."
                value={pfNo}
                onChange={setPfNo}
              />
            </Field>
          </div>

          {/* Row 3 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5 mt-5 items-end">
            <Field label="Customer Code" icon={User} className="lg:col-span-2">
              <InputField
                icon={<User size={14} />}
                placeholder="Enter Customer Code."
                value={customerCode}
                onChange={setCustomerCode}
              />
            </Field>

            <div className="lg:col-span-3">
              <Stat icon={Boxes} label="Net Quantity" value={netQuantity} />
            </div>
          </div>
        </div>

        {/* ── Action Buttons ─────────────────────────────────────────────── */}
        <div className="flex justify-end gap-3 pb-8">
          <button
            type="button"
            onClick={handleClear}
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all hover:shadow-md cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed border-[#004687] text-[#004687] bg-white hover:bg-[#e8f0f9] dark:border-blue-500/60 dark:text-blue-400 dark:bg-transparent dark:hover:bg-blue-900/30"
          >
            <RefreshCw size={15} />
            Clear
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all hover:shadow-xl hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer bg-[#004687] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
          >
            <Send size={15} />
            {submitting ? "Submitting…" : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateOutpass;
