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
  Factory, ChevronsUpDown, Check, ListChecks, Send, RefreshCw,
  FileText, Hash, Calendar, Cog, HardHat, User, Award, MapPin, StickyNote,
  Ruler, Boxes, IndianRupee,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Option = { value: string; label: string };

export interface CreateProcessOrderProps {
  onBack: () => void;
  onSaveSuccess: (order: { orderNo: string; message: string }) => void;
}

// ─── Placeholder option lists ─────────────────────────────────────────────────
// TODO: replace with data from the store / API

const DOCUMENT_OPTIONS: Option[] = [{ value: "local", label: "Local Process Order" }];
const PRODUCTION_ORDER_OPTIONS: Option[] = [];
const PROCESS_OPTIONS: Option[] = [];
const JOB_WORKER_OPTIONS: Option[] = [];
const ITEM_LOCATION_OPTIONS: Option[] = [];

// TODO: fetch the next process order number from the API
const NEXT_ORDER_NO = "LPR-3";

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
  readOnly,
  invalid,
}: {
  icon: React.ReactNode;
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  type?: string;
  readOnly?: boolean;
  invalid?: boolean;
}) {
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
            : "bg-white text-gray-700 shadow-[0_1px_3px_rgba(0,70,135,0.05)] focus:border-[#004687] focus:shadow-[0_0_0_3px_rgba(0,70,135,0.13)] dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_3px_rgba(14,165,233,0.2)] dark:[color-scheme:dark]",
          !readOnly && (invalid ? "border-red-300 dark:border-red-500/60" : "border-[#d1dff0] dark:border-slate-700")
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

const CreateProcessOrder = ({ onBack, onSaveSuccess }: CreateProcessOrderProps) => {
  const [documentType, setDocumentType] = useState("local");
  const [date, setDate] = useState(getToday());
  const [productionOrderNo, setProductionOrderNo] = useState("");
  const [pfNo, setPfNo] = useState("");
  const [process, setProcess] = useState("");
  const [jobWorker, setJobWorker] = useState("");
  const [customerCode, setCustomerCode] = useState("");
  const [customerGrade, setCustomerGrade] = useState("");
  const [itemLocation, setItemLocation] = useState("");
  const [remarks, setRemarks] = useState("");
  const [entryCompleted, setEntryCompleted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // TODO: derive from the active orders once that flow is wired up
  const totals = { area: 0, qty: 0, gross: 0, total: 0 };

  const handleClear = () => {
    setDocumentType("local");
    setDate(getToday());
    setProductionOrderNo("");
    setPfNo("");
    setProcess("");
    setJobWorker("");
    setCustomerCode("");
    setCustomerGrade("");
    setItemLocation("");
    setRemarks("");
    setEntryCompleted(false);
    setErrors({});
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!documentType) e.documentType = "Select a document";
    if (!date) e.date = "Select a date";
    if (!process) e.process = "Select a process";
    if (!jobWorker) e.jobWorker = "Select a job worker";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      // TODO: call the create process order API with the form values
      onSaveSuccess({
        orderNo: NEXT_ORDER_NO,
        message: `Process order ${NEXT_ORDER_NO} was created successfully.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleActiveOrders = () => {
    // TODO: open the active orders picker
    console.log("Active orders");
  };

  return (
    <div className="flex flex-col min-h-full bg-slate-50 dark:bg-slate-950">
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <PageHeader
        title="PROCESS ORDER"
        subtitle="Create"
        icon={<Factory size={16} className="text-white" />}
        createButtonLabel="PROCESS ORDER DETAIL"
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
              Process Order Details
            </span>
            <div className="flex-1 h-px mx-2 bg-[#ccdff2] dark:bg-slate-800" />
          </div>

          {/* Row 1 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5">
            <Field label="Document" icon={FileText} required error={errors.documentType} className="lg:col-span-3">
              <Combobox
                value={documentType}
                onChange={setDocumentType}
                options={DOCUMENT_OPTIONS}
                placeholder="Select Document"
                searchPlaceholder="Search document…"
                icon={<FileText size={14} />}
                invalid={!!errors.documentType}
              />
            </Field>

            <Field label="Process Order No." icon={Hash} className="lg:col-span-2">
              <InputField
                icon={<Hash size={14} />}
                placeholder="Process Order No."
                value={NEXT_ORDER_NO}
                readOnly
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

            <Field label="Production Order No." icon={Factory} className="lg:col-span-3">
              <Combobox
                value={productionOrderNo}
                onChange={setProductionOrderNo}
                options={PRODUCTION_ORDER_OPTIONS}
                placeholder="Select Prod. Order No"
                searchPlaceholder="Search production order…"
                icon={<Factory size={14} />}
              />
            </Field>

            <Field label="PF No." icon={Hash} className="lg:col-span-2">
              <InputField
                icon={<Hash size={14} />}
                placeholder="SalesOrder No."
                value={pfNo}
                onChange={setPfNo}
              />
            </Field>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5 mt-5">
            <Field label="Process" icon={Cog} required error={errors.process} className="lg:col-span-3">
              <Combobox
                value={process}
                onChange={setProcess}
                options={PROCESS_OPTIONS}
                placeholder="Select Process"
                searchPlaceholder="Search process…"
                icon={<Cog size={14} />}
                invalid={!!errors.process}
              />
            </Field>

            <Field label="Job Worker" icon={HardHat} required error={errors.jobWorker} className="lg:col-span-5">
              <Combobox
                value={jobWorker}
                onChange={setJobWorker}
                options={JOB_WORKER_OPTIONS}
                placeholder="Select Job Worker"
                searchPlaceholder="Search job worker…"
                icon={<HardHat size={14} />}
                invalid={!!errors.jobWorker}
              />
            </Field>

            <Field label="Customer Code" icon={User} className="lg:col-span-2">
              <InputField
                icon={<User size={14} />}
                placeholder="Customer Code"
                value={customerCode}
                onChange={setCustomerCode}
              />
            </Field>

            <Field label="Customer Grade" icon={Award} className="lg:col-span-2">
              <InputField
                icon={<Award size={14} />}
                placeholder="Customer Grade"
                value={customerGrade}
                onChange={setCustomerGrade}
              />
            </Field>
          </div>

          {/* Row 3 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5 mt-5 items-end">
            <Field label="Item Location" icon={MapPin} className="lg:col-span-3">
              <Combobox
                value={itemLocation}
                onChange={setItemLocation}
                options={ITEM_LOCATION_OPTIONS}
                placeholder="Select Item Location"
                searchPlaceholder="Search location…"
                icon={<MapPin size={14} />}
              />
            </Field>

            <Field label="Remarks" icon={StickyNote} className="lg:col-span-6">
              <div className="relative">
                <textarea
                  rows={3}
                  placeholder="Enter Remarks, If Any"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full pl-9 pr-4 pt-3 pb-3 text-sm rounded-xl border bg-white transition-all outline-none resize-none placeholder:text-gray-300 text-gray-700 border-[#d1dff0] shadow-[0_1px_3px_rgba(0,70,135,0.05)] focus:border-[#004687] focus:shadow-[0_0_0_3px_rgba(0,70,135,0.13)] dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:shadow-none dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_3px_rgba(14,165,233,0.2)]"
                />
                <StickyNote
                  size={14}
                  className="absolute left-3 top-3.5 pointer-events-none text-[#93b8d8] dark:text-slate-500"
                />
              </div>
            </Field>

            <div className="lg:col-span-3 flex">
              <button
                type="button"
                onClick={handleActiveOrders}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all hover:shadow-xl hover:opacity-90 whitespace-nowrap cursor-pointer bg-[#004687] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
              >
                <ListChecks size={15} />
                ACTIVE ORDERS
              </button>
            </div>
          </div>
        </div>

        {/* ── Summary + Footer Card ──────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-[#ccdff2] dark:border-slate-800 p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat icon={Ruler} label="Area" value={totals.area} />
            <Stat icon={Boxes} label="Total Qty." value={totals.qty} />
            <Stat
              icon={IndianRupee}
              label="Gross Amount"
              value={`₹${totals.gross.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
            />
            <Stat
              icon={IndianRupee}
              label="Total Amount"
              value={`₹${totals.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
            />
          </div>

          <div className="border-t border-[#ccdff2] dark:border-slate-800 pt-4">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none w-fit">
              <input
                type="checkbox"
                checked={entryCompleted}
                onChange={(e) => setEntryCompleted(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#004687] dark:border-slate-600 dark:accent-sky-400"
              />
              Entry Completed
            </label>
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

export default CreateProcessOrder;
