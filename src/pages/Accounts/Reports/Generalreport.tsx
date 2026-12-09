"use client";

import { useState } from "react";
import { FileBarChart, CalendarDays, Search, Eraser, ChevronsUpDown, X, Check } from "lucide-react";

import { PageHeader } from "../../../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";

// ─── Placeholder data (UI only — replace with the real report list when wiring the API) ──
const REPORT_OPTIONS = [
  "Realisation Overdue Summary",
  "Supplier Aging Report",
  "Supplier Purchase Registry",
  "Payment Details",
  "Cheque Issue Statement",
  "Bills To be Accounted",
  "Bank Reconciliation Details",
  "Receipt Details",
  "Consolidated Invoice GST Report",
  "Consolidated Purchase GST Report",
];

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Generalreport() {
  const today = new Date().toISOString().split("T")[0];
  const defaultFrom = "2024-04-01";

  const [report, setReport] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [fromDate, setFromDate] = useState(defaultFrom);
  const [toDate, setToDate] = useState(today);

  // UI only for now — Show is wired later.
  const handleShow = () => {};

  const handleClear = () => {
    setReport("");
    setFromDate(defaultFrom);
    setToDate(today);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Accounts General Report"
        subtitle="Accounts · Reports"
        icon={<FileBarChart size={16} className="text-white" />}
        showCreateButton={false}
      />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

        {/* ── Filters Card ── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
          <div className="flex items-end gap-3 flex-wrap">

            {/* Select Report */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                Select Report
              </label>
              <Popover open={reportOpen} onOpenChange={setReportOpen}>
                <PopoverTrigger asChild>
                  <div
                    role="combobox"
                    aria-expanded={reportOpen}
                    className="flex h-8 w-72 cursor-pointer items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent dark:bg-slate-900 px-3 text-sm"
                  >
                    <span
                      className={
                        report
                          ? "truncate text-slate-800 dark:text-slate-200"
                          : "truncate text-slate-400 dark:text-slate-500"
                      }
                    >
                      {report || "Select Report"}
                    </span>
                    <span className="flex items-center gap-1 text-slate-400">
                      {report && (
                        <button
                          type="button"
                          aria-label="Clear report"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReport("");
                          }}
                          className="rounded p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      )}
                      <ChevronsUpDown size={12} />
                    </span>
                  </div>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-72 p-0">
                  <Command>
                    <CommandInput placeholder="Search report…" className="h-8 text-sm" />
                    <CommandList>
                      <CommandEmpty>No report found.</CommandEmpty>
                      <CommandGroup>
                        {REPORT_OPTIONS.map((name) => (
                          <CommandItem
                            key={name}
                            value={name}
                            onSelect={() => {
                              setReport(name);
                              setReportOpen(false);
                            }}
                            className="text-sm cursor-pointer"
                          >
                            <Check
                              size={14}
                              className={report === name ? "mr-2 opacity-100" : "mr-2 opacity-0"}
                            />
                            {name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* From Date */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> From Date
              </label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            {/* To Date */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> To Date
              </label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Show */}
            <div className="pb-0.5">
              <Button
                onClick={handleShow}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
              >
                <Search size={12} />
                Show
              </Button>
            </div>

            {/* Clear */}
            <div className="pb-0.5">
              <Button
                variant="outline"
                onClick={handleClear}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer border-slate-200 dark:border-slate-700 dark:text-slate-200"
              >
                <Eraser size={12} />
                Clear
              </Button>
            </div>

          </div>
        </div>

        {/* ── Report Area ── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              {report || "Report"}
            </p>
          </div>

          <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#ccdff2] bg-white dark:border-slate-800 dark:bg-slate-900">
            <FileBarChart size={28} className="text-slate-300 dark:text-slate-600" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select a report and click Show to view its results.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
