"use client";

import { useState } from "react";
import type { Column } from "react-data-grid";
import { ReceiptText, CalendarDays, Search, SlidersHorizontal, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { PageHeader } from "../../../../common/PageHeader"; 
import { DataTable, FilterHeader, StatusBadge, ActionsCell } from "../../../../common/DataTable"; 
import CreateCustomerReceipt from "../../../../components/Createcustomerreceipt"; 

// ─── Row shape ────────────────────────────────────────────────────────────────
interface CustomerReceiptRow {
  Id: number;
  Type: string;
  SettlementNo: string;
  Date: string;
  Party: string;
  InvoiceNo: string;
  BankRefNo: string;
  InvoiceAmount: string;
  SettledAmount: string;
  VoucherNo: string;
  ShortFall: string;
  ReceivableAmount: string;
  Status: string;
  ApprovedBy: string;
  CreatedOn: string;
  CreatedBy: string;
  ApprovedOn: string;
}

// ─── Static display rows ───────────────────────────────────────────────────────
const ROWS: CustomerReceiptRow[] = [
  {
    Id: 1,
    Type: "Customer Receipt-INR",
    SettlementNo: "CR/26-27/0001",
    Date: "05-07-2026",
    Party: "Glitzit Traders",
    InvoiceNo: "INV/26-27/0021",
    BankRefNo: "REF884521",
    InvoiceAmount: "45,000.00",
    SettledAmount: "45,000.00",
    VoucherNo: "V/26-27/0102",
    ShortFall: "0.00",
    ReceivableAmount: "0.00",
    Status: "Approved",
    ApprovedBy: "Anoop K",
    CreatedOn: "05-07-2026",
    CreatedBy: "Mone",
    ApprovedOn: "05-07-2026",
  },
  {
    Id: 2,
    Type: "Customer Receipt-INR",
    SettlementNo: "CR/26-27/0002",
    Date: "08-07-2026",
    Party: "Kairali Suppliers",
    InvoiceNo: "INV/26-27/0034",
    BankRefNo: "REF884777",
    InvoiceAmount: "1,20,000.00",
    SettledAmount: "1,10,000.00",
    VoucherNo: "V/26-27/0110",
    ShortFall: "10,000.00",
    ReceivableAmount: "10,000.00",
    Status: "Pending",
    ApprovedBy: "-",
    CreatedOn: "08-07-2026",
    CreatedBy: "Mone",
    ApprovedOn: "-",
  },
  {
    Id: 3,
    Type: "Customer Receipt-INR",
    SettlementNo: "CR/26-27/0003",
    Date: "12-07-2026",
    Party: "Coastal Hardware",
    InvoiceNo: "INV/26-27/0041",
    BankRefNo: "REF885003",
    InvoiceAmount: "62,500.00",
    SettledAmount: "0.00",
    VoucherNo: "V/26-27/0118",
    ShortFall: "62,500.00",
    ReceivableAmount: "62,500.00",
    Status: "Rejected",
    ApprovedBy: "Anoop K",
    CreatedOn: "12-07-2026",
    CreatedBy: "Mone",
    ApprovedOn: "13-07-2026",
  },
];

const STATUS_OPTIONS = ["Not Approved", "Approved", "Pending", "Rejected"];

// ─── Local filter bar (page-specific — PageFilters.tsx is shared and is not
// modified here; this mirrors the Receipt Entry filter card, adding the
// Status filter this page needs) ─────────────────────────────────────────────
function CustomerReceiptFilters() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
      <div className="flex items-end gap-3 flex-wrap">
        {/* From Date */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <CalendarDays size={10} /> From Date
          </label>
          <Input
            type="date"
            defaultValue="2024-04-01"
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
            defaultValue="2026-07-15"
            className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
          />
        </div>

        {/* Search & Advanced */}
        <div className="pb-0.5 flex items-center gap-2">
          <Button className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer">
            <Search size={12} /> Search
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-lg border-slate-200 text-slate-500 hover:text-[#004687] dark:bg-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-400"
              >
                <SlidersHorizontal size={13} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">
              Advanced filters
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Status */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <CheckCircle2 size={10} /> Status
          </label>
          <Select defaultValue="Not Approved">
            <SelectTrigger className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700">
              <SelectValue placeholder="Select Status" />
            </SelectTrigger>
            <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
              {STATUS_OPTIONS.map((s) => (
                <SelectItem
                  key={s}
                  value={s}
                  className="dark:text-slate-200 dark:focus:bg-slate-800"
                >
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

// ─── Columns ──────────────────────────────────────────────────────────────────
const columns: Column<any>[] = [
  {
    key: "Type",
    name: "Type",
    width: 170,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-700 dark:text-slate-200">{row.Type}</span>,
  },
  {
    key: "SettlementNo",
    name: "Settlement No",
    width: 150,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="font-semibold text-[#004687] dark:text-sky-400 text-xs">{row.SettlementNo}</span>,
  },
  {
    key: "Date",
    name: "Date",
    width: 110,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-600 dark:text-slate-300">{row.Date}</span>,
  },
  {
    key: "Party",
    name: "Party",
    width: 170,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-600 dark:text-slate-300">{row.Party}</span>,
  },
  {
    key: "InvoiceNo",
    name: "Invoice No",
    width: 150,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-600 dark:text-slate-300">{row.InvoiceNo}</span>,
  },
  {
    key: "BankRefNo",
    name: "Bank Ref No",
    width: 140,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-500 dark:text-slate-400">{row.BankRefNo}</span>,
  },
  {
    key: "InvoiceAmount",
    name: "Invoice Amount",
    width: 140,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <div className="text-right w-full text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{row.InvoiceAmount}</div>,
  },
  {
    key: "SettledAmount",
    name: "Settled Amount",
    width: 140,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <div className="text-right w-full text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{row.SettledAmount}</div>,
  },
  {
    key: "VoucherNo",
    name: "Voucher No",
    width: 140,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-600 dark:text-slate-300">{row.VoucherNo}</span>,
  },
  {
    key: "ShortFall",
    name: "Short Fall",
    width: 120,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <div className="text-right w-full text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{row.ShortFall}</div>,
  },
  {
    key: "ReceivableAmount",
    name: "Receivable Amount",
    width: 150,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <div className="text-right w-full text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{row.ReceivableAmount}</div>,
  },
  {
    key: "Status",
    name: "Status",
    width: 120,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <StatusBadge label={row.Status} />,
  },
  {
    key: "ApprovedBy",
    name: "Approved By",
    width: 130,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-500 dark:text-slate-400">{row.ApprovedBy}</span>,
  },
  {
    key: "CreatedOn",
    name: "Created On",
    width: 120,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-500 dark:text-slate-400">{row.CreatedOn}</span>,
  },
  {
    key: "CreatedBy",
    name: "Created By",
    width: 120,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-500 dark:text-slate-400">{row.CreatedBy}</span>,
  },
  {
    key: "ApprovedOn",
    name: "Approved On",
    width: 130,
    renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
    renderCell: ({ row }) => <span className="text-xs text-slate-500 dark:text-slate-400">{row.ApprovedOn}</span>,
  },
  {
    key: "Actions",
    name: "Actions",
    width: 110,
    frozen: true,
    resizable: false,
    renderHeaderCell: () => (
      <div className="px-2 py-1 text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
        Actions
      </div>
    ),
    renderCell: ({ row }) => <ActionsCell row={row} onView={() => {}} onEdit={() => {}} onDelete={() => {}} />,
  },
];

// ─── Main component ─────────────────────────────────────────────────────────
const CustomerReceiptEntry = () => {
  const [view, setView] = useState<"list" | "create">("list");

  if (view === "create") {
    return <CreateCustomerReceipt onBack={() => setView("list")} />;
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      <PageHeader
        title="Customer Receipt Entry"
        subtitle="Accounts · Customer Receipt"
        icon={<ReceiptText size={16} className="text-white" />}
        createButtonLabel="Create New Customer Receipt"
        showCreateButton
        onCreateClick={() => setView("create")}
      />

      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">
        <CustomerReceiptFilters />

        <div className="space-y-3">
          {/* Results summary */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Customer Receipts
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {ROWS.length} {ROWS.length === 1 ? "record" : "records"}
            </span>
          </div>

          <DataTable
            columns={columns}
            rows={ROWS}
            rowKey="Id"
            rowHeight={36}
            headerRowHeight={58}
          />
        </div>
      </div>
    </div>
  );
};

export default CustomerReceiptEntry;