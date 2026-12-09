"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookMarked,
  CalendarDays,
  Check,
  ChevronsUpDown,
  FileText,
  Hash,
  Landmark,
  Loader2,
  Printer,
  Search,
  X,
} from "lucide-react";
import type { Column } from "react-data-grid";

import type { AppDispatch, RootState } from "@/store";
import {
  fetchAccHeadStartWith,
  fetchAccLedger,
  fetchAccTransactionDetailByID,
  clearAccTransactionDetails,
} from "../../../store/features/Accounts/reports/accountledgerSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { PageHeader } from "@/common/PageHeader";
import { DataTable, FilterHeader } from "@/common/DataTable";

const PAGE_SIZE = 100;

// ─── Types ────────────────────────────────────────────────────────────────────
// One real ledger transaction. Fill `entries` from the ledger API when it is available.
export interface LedgerEntry {
  Document: string;
  SupplierInvoiceNo: string;
  SupplierInvoiceDate: string;
  VoucherDate: string;
  VoucherNo: string;
  Particulars: string;
  Debit: number;
  Credit: number;
  Narration: string;
  DocumentID?: number;
  VoucherID?: number;
}

type RowKind = "opening" | "entry" | "total" | "closing";

interface LedgerRow {
  id: string;
  kind: RowKind;
  Document: string;
  SupplierInvoiceNo: string;
  SupplierInvoiceDate: string;
  VoucherDate: string;
  VoucherNo: string;
  Particulars: string;
  Debit: number | null;
  Credit: number | null;
  Narration: string;
  DocumentID?: number;
  VoucherID?: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const today = () => new Date().toISOString().split("T")[0];

// Financial year starts on 1 April
function fyStart(): string {
  const d = new Date();
  const year = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${year}-04-01`;
}

const blankRow = (id: string, kind: RowKind, label: string): LedgerRow => ({
  id,
  kind,
  Document: "",
  SupplierInvoiceNo: "",
  SupplierInvoiceDate: "",
  VoucherDate: "",
  VoucherNo: "",
  Particulars: label,
  Debit: null,
  Credit: null,
  Narration: label,
});

const money = (n: number | null) =>
  n === null
    ? ""
    : n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Opening / closing rows are tinted amber, the totals row emerald
const summaryTint = (row: LedgerRow) =>
  row.kind === "opening" || row.kind === "closing"
    ? "!bg-amber-100 dark:!bg-amber-900/30 font-semibold text-slate-700 dark:text-slate-200"
    : row.kind === "total"
      ? "!bg-emerald-100 dark:!bg-emerald-900/30 font-semibold text-slate-700 dark:text-slate-200"
      : "";

// ─── Voucher detail popup ─────────────────────────────────────────────────────
function VoucherDetailDialog({
  target,
  onClose,
}: {
  target: LedgerRow | null;
  onClose: () => void;
}) {
  const { transactionDetails, transactionDetailsLoading, transactionDetailsError } = useSelector(
    (state: RootState) => state.accountLedger
  );

  const totalDebit = transactionDetails.reduce((sum: number, d: any) => sum + (d.DebitAmount ?? 0), 0);
  const totalCredit = transactionDetails.reduce((sum: number, d: any) => sum + (d.CreditAmount ?? 0), 0);
  const remark = transactionDetails.find((d: any) => d.Remark)?.Remark ?? "";

  const meta = [
    { icon: FileText, label: "Document", value: target?.Document || transactionDetails[0]?.DocumentName },
    { icon: Hash, label: "Voucher No.", value: target?.VoucherNo || transactionDetails[0]?.VoucherNo },
    { icon: CalendarDays, label: "Date", value: target?.VoucherDate || transactionDetails[0]?.TransDate },
  ];

  const amount = (n: number) =>
    n ? (
      <span className="text-slate-800 dark:text-slate-100">{money(n)}</span>
    ) : (
      <span className="text-slate-300 dark:text-slate-600">—</span>
    );

  return (
    <Dialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[calc(100vh-6rem)] flex flex-col p-0 gap-0 overflow-hidden rounded-2xl border-[#ccdff2] bg-white dark:bg-slate-900 dark:border-slate-800">
        {/* Header */}
        <DialogHeader className="shrink-0 px-6 pt-5 pb-4 border-b border-[#ccdff2] dark:border-slate-800 space-y-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-[#e8f0f9] dark:bg-blue-900/30">
              <BookMarked size={16} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
            </div>
            <div className="min-w-0 text-left">
              <DialogTitle className="text-sm font-bold tracking-widest uppercase text-[#004687] dark:text-blue-400">
                Voucher Detail
              </DialogTitle>
              <DialogDescription className="sr-only">
                Account lines posted under the selected voucher.
              </DialogDescription>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
            {meta.map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="rounded-xl border border-[#ccdff2] dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-3 py-2"
              >
                <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  <Icon size={10} /> {label}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {value || "—"}
                </p>
              </div>
            ))}
          </div>
        </DialogHeader>

        {/* Body */}
        <div className="flex flex-col gap-4 min-h-0 px-6 py-4">
          <div className="flex flex-col min-h-0 rounded-xl border border-[#ccdff2] dark:border-slate-800 overflow-hidden">
            <div className="min-h-0 overflow-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[#e8f0f9] dark:bg-slate-800 text-[#004687] dark:text-blue-400">
                    <th className="w-10 px-3 py-2.5 text-left font-semibold">#</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Account</th>
                    <th className="w-28 px-3 py-2.5 text-right font-semibold">Debit</th>
                    <th className="w-28 px-3 py-2.5 text-right font-semibold">Credit</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Narration</th>
                  </tr>
                </thead>
                <tbody>
                  {transactionDetailsLoading ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 dark:text-slate-500">
                        <Loader2 size={18} className="mx-auto mb-2 animate-spin" />
                        Loading voucher…
                      </td>
                    </tr>
                  ) : transactionDetailsError ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-red-500 dark:text-red-400">
                        {transactionDetailsError}
                      </td>
                    </tr>
                  ) : transactionDetails.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400 dark:text-slate-500">
                        No transaction lines found.
                      </td>
                    </tr>
                  ) : (
                    transactionDetails.map((d: any, i: number) => (
                      <tr
                        key={d.TransID}
                        className="border-t border-slate-100 dark:border-slate-800 odd:bg-white even:bg-slate-50/60 dark:odd:bg-slate-900 dark:even:bg-slate-900/60 align-top"
                      >
                        <td className="px-3 py-2.5 text-slate-400 dark:text-slate-500">{i + 1}</td>
                        <td className="px-3 py-2.5 font-medium text-slate-700 dark:text-slate-200">{d.HeadName}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{amount(d.DebitAmount)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{amount(d.CreditAmount)}</td>
                        <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 leading-relaxed">
                          {d.Narration}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {!transactionDetailsLoading && !transactionDetailsError && transactionDetails.length > 0 && (
                  <tfoot>
                    <tr className="border-t border-[#ccdff2] dark:border-slate-700 bg-emerald-50 dark:bg-emerald-900/20 font-semibold">
                      <td colSpan={2} className="px-3 py-2.5 text-right text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[10px]">
                        Total
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-800 dark:text-slate-100">
                        {money(totalDebit)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-800 dark:text-slate-100">
                        {money(totalCredit)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Remarks */}
          <div className="shrink-0">
            <p className="mb-1.5 text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Remarks
            </p>
            <div className="min-h-[2.75rem] rounded-xl border border-[#d1dff0] dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 px-3 py-2.5 text-sm text-slate-600 dark:text-slate-300">
              {remark || <span className="text-slate-300 dark:text-slate-600">No remarks</span>}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex justify-end border-t border-[#ccdff2] dark:border-slate-800 px-6 py-3">
          <Button
            onClick={onClose}
            className="h-8 px-5 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg shadow-none cursor-pointer"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AccountLedger() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const {
    accHeadStartWithList,
    accHeadStartWithLoading: accountHeadLoading,
    accHeadStartWithError: accountHeadError,
    ledgerList,
    ledgerLoading,
    ledgerError,
  } = useSelector((state: RootState) => state.accountLedger);

  // The API returns one blank-named head; drop it from the dropdown
  const accountHeadList = useMemo(
    () => accHeadStartWithList.filter((h: any) => h.HeadName?.trim()),
    [accHeadStartWithList]
  );

  const [selectedHead, setSelectedHead] = useState(""); // HeadID as string
  const [headOpen, setHeadOpen] = useState(false);
  const [fromDate, setFromDate] = useState(fyStart());
  const [toDate, setToDate] = useState(today());
  const [detailed, setDetailed] = useState(false);
  const [detailTarget, setDetailTarget] = useState<LedgerRow | null>(null);

  const fetchedRef = useRef(false);
  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    dispatch(fetchAccHeadStartWith());
  }, [dispatch]);

  useEffect(() => {
    if (accountHeadError) toast.error(accountHeadError);
  }, [accountHeadError]);

  useEffect(() => {
    if (ledgerError) toast.error(ledgerError);
  }, [ledgerError]);

  const selectedHeadName = accountHeadList.find(
    (h: any) => String(h.HeadID) === selectedHead
  )?.HeadName;

  // Opening, transactions, totals and closing, in the order the ledger shows them.
  // The API sends the opening (DocumentID 0) and closing (DocumentID 10000000) rows itself.
  const rows: LedgerRow[] = useMemo(() => {
    const openingApi = ledgerList.find((r: any) => r.DocumentID === 0);
    const closingApi = ledgerList.find((r: any) => r.DocumentID === 10000000);
    const txns = ledgerList.filter((r: any) => r.DocumentID !== 0 && r.DocumentID !== 10000000);

    const opening = blankRow("opening", "opening", "OPENING BALANCE");
    opening.Debit = openingApi?.DebitAmount ?? 0;
    opening.Credit = openingApi?.CreditAmount ?? 0;

    const items: LedgerRow[] = txns.map((r: any, i: number) => ({
      id: `entry-${r.AcTransId}-${i}`,
      kind: "entry",
      Document: r.DocumentName ?? "",
      SupplierInvoiceNo: r.SupInvoiceNo ?? "",
      SupplierInvoiceDate: r.SupInvoiceDate ?? "",
      VoucherDate: r.Vchrdate ?? "",
      VoucherNo: r.VchrNo ?? "",
      Particulars: r.Description || r.Party || "",
      Debit: r.DebitAmount ?? 0,
      Credit: r.CreditAmount ?? 0,
      Narration: r.Narration ?? "",
      DocumentID: r.DocumentID,
      VoucherID: r.VoucherID,
    }));

    const total = blankRow("total", "total", "TRANSACTIONS TOTAL");
    if (items.length) {
      total.Debit = items.reduce((sum: number, e: LedgerRow) => sum + (e.Debit ?? 0), 0);
      total.Credit = items.reduce((sum, e) => sum + (e.Credit ?? 0), 0);
    }

    const closing = blankRow("closing", "closing", "CLOSING BALANCE");
    closing.Debit = closingApi?.DebitAmount ?? 0;
    closing.Credit = closingApi?.CreditAmount ?? 0;

    return [opening, ...items, total, closing];
  }, [ledgerList]);

  const handleShow = () => {
    if (!selectedHead) return void toast.error("Select an account head.");
    if (!fromDate || !toDate) return void toast.error("Select the from and to dates.");
    if (fromDate > toDate) return void toast.error("From date cannot be after to date.");
    dispatch(fetchAccLedger({ accHeadId: selectedHead, fromDate, toDate }));
  };

  // Clicking a transaction row opens its voucher detail popup
  const openDetail = (row: LedgerRow) => {
    if (row.kind !== "entry") return;
    if (!row.DocumentID || !row.VoucherID) {
      toast.error("This row has no voucher reference (DocumentID / VoucherID).");
      return;
    }
    setDetailTarget(row);
    dispatch(
      fetchAccTransactionDetailByID({ documentId: row.DocumentID, voucherId: row.VoucherID })
    );
  };

  const closeDetail = () => {
    setDetailTarget(null);
    dispatch(clearAccTransactionDetails());
  };

  const textCell =
    (key: keyof LedgerRow) =>
    ({ row }: { row: LedgerRow }) => (
      <span
        onClick={() => openDetail(row)}
        className={`block w-full truncate ${row.kind === "entry" ? "cursor-pointer" : ""}`}
      >
        {row[key]}
      </span>
    );

  const filterHeader = (props: any) => (
    <FilterHeader
      column={props.column}
      filterValue={props.filterValue ?? ""}
      onFilterChange={props.onFilterChange ?? (() => {})}
    />
  );

  const amountColumn = (key: "Debit" | "Credit", name: string): Column<LedgerRow> => ({
    key,
    name,
    width: 130,
    renderHeaderCell: filterHeader,
    cellClass: (row) => summaryTint(row),
    renderCell: ({ row }) => (
      <span
        onClick={() => openDetail(row)}
        className={`block text-right text-xs tabular-nums dark:text-slate-200 ${row.kind === "entry" ? "cursor-pointer" : ""}`}
      >{money(row[key])}</span>
    ),
  });

  const columns: Column<any>[] = useMemo(
    () => [
      { key: "Document", name: "Document", width: 130, renderHeaderCell: filterHeader, renderCell: textCell("Document") },
      { key: "SupplierInvoiceNo", name: "Supplier Invoice No.", width: 150, renderHeaderCell: filterHeader, renderCell: textCell("SupplierInvoiceNo") },
      { key: "SupplierInvoiceDate", name: "Supplier Invoice Date", width: 150, renderHeaderCell: filterHeader, renderCell: textCell("SupplierInvoiceDate") },
      { key: "VoucherDate", name: "Voucher Date", width: 120, renderHeaderCell: filterHeader, renderCell: textCell("VoucherDate") },
      { key: "VoucherNo", name: "Voucher No", width: 120, renderHeaderCell: filterHeader, renderCell: textCell("VoucherNo") },
      {
        key: "Particulars",
        name: "Particulars",
        width: 200,
        renderHeaderCell: filterHeader,
        cellClass: (row: LedgerRow) => summaryTint(row),
        renderCell: ({ row }: { row: LedgerRow }) => (
          <span
            onClick={() => openDetail(row)}
            className={`block w-full truncate text-xs dark:text-slate-200 ${row.kind === "entry" ? "cursor-pointer" : ""}`}
          >
            {row.Particulars}
          </span>
        ),
      },
      amountColumn("Debit", "Debit Amount"),
      amountColumn("Credit", "Credit Amount"),
      { key: "Narration", name: "Narration", width: 220, renderHeaderCell: filterHeader, renderCell: textCell("Narration") },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const notReady = () => toast.info("Not available until the ledger is loaded.");

  return (
    <div className="bg-slate-50 dark:bg-[#0d1117] font-sans">
      <PageHeader
        title="Account Ledger"
        subtitle="Bizcare ERP · Accounts"
        icon={<BookMarked size={16} className="text-white" />}
        showCreateButton={false}
      />

      <div className="p-4 space-y-3 min-w-0">
        {/* Filters */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm px-4 py-3 space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            {/* Account head */}
            <div className="flex flex-col gap-1 w-full sm:w-72">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <Landmark size={10} /> Account Head
              </label>
              <div className="relative">
                <Popover open={headOpen} onOpenChange={setHeadOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={headOpen}
                      className="flex h-8 w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none dark:border-slate-700 dark:bg-slate-900 focus-visible:ring-2 focus-visible:ring-[#004687]/30"
                    >
                      <span className={`truncate ${selectedHeadName ? "text-slate-900 dark:text-slate-200" : "text-slate-500 dark:text-slate-400"}`}>
                        {selectedHeadName ?? (accountHeadLoading ? "Loading..." : "Select Account Head")}
                      </span>
                      <ChevronsUpDown size={14} className="shrink-0 text-slate-400 dark:text-slate-500" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-[220px] p-0 dark:bg-slate-900 dark:border-slate-700">
                    <Command className="dark:bg-slate-900">
                      <CommandInput placeholder="Search account head..." className="h-8 text-sm dark:text-slate-200 dark:placeholder:text-slate-500" />
                      <CommandList>
                        <CommandEmpty className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                          No account heads found.
                        </CommandEmpty>
                        <CommandGroup>
                          {accountHeadList.map((h: any) => (
                            <CommandItem
                              key={h.HeadID}
                              value={`${h.HeadName} ${h.HeadID}`}
                              onSelect={() => {
                                setSelectedHead(String(h.HeadID));
                                setHeadOpen(false);
                              }}
                              className="text-sm text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                            >
                              <Check
                                size={14}
                                className={`mr-2 ${selectedHead === String(h.HeadID) ? "opacity-100 text-[#004687] dark:text-blue-400" : "opacity-0"}`}
                              />
                              {h.HeadName}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {selectedHead && (
                  <button
                    type="button"
                    aria-label="Clear account head"
                    onClick={() => setSelectedHead("")}
                    className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Dates */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> From Date
              </label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-40 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CalendarDays size={10} /> To Date
              </label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 text-sm border-slate-200 rounded-lg w-40 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>

            {/* Detailed ledger */}
            <label className="flex h-8 items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={detailed}
                onChange={(e) => setDetailed(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#004687] dark:border-slate-600 dark:accent-[#3091ff] cursor-pointer"
              />
              Detailed Ledger
            </label>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <Button
                variant="outline"
                onClick={() => navigate(-1)}
                className="h-8 px-3 text-xs font-semibold rounded-lg gap-1.5 border-slate-200 text-slate-600 cursor-pointer dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ArrowLeft size={12} /> Back
              </Button>
              <Button
                onClick={handleShow}
                disabled={ledgerLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer"
              >
                {ledgerLoading ? <Loader2 size={12} className="animate-spin" /> : <Search size={12} />} Show
              </Button>
            </div>
          </div>

          {/* Print actions */}
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
            <Button
              onClick={notReady}
              className="h-8 px-3 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
            >
              <Printer size={12} /> Print SOA
            </Button>
            <Button
              onClick={notReady}
              className="h-8 px-3 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
            >
              <Printer size={12} /> Print Voucher
            </Button>
            <Button
              onClick={notReady}
              className="h-8 px-3 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
            >
              <Printer size={12} /> Print With Narration
            </Button>
            <Button
              onClick={() => window.print()}
              className="h-8 px-3 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
            >
              <Printer size={12} /> Print
            </Button>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loadingLabel="Loading ledger…"
          pageSize={PAGE_SIZE}
        />
      </div>

      <VoucherDetailDialog target={detailTarget} onClose={closeDetail} />
    </div>
  );
}
