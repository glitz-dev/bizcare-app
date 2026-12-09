"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { Column } from "react-data-grid";
import { Receipt as ReceiptIcon, CalendarDays, Search, CheckCircle2, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { PageHeader } from "../../../../common/PageHeader";
import {
  DataTable,
  StatusBadge,
  ActionsCell,
  FilterHeader,
} from "../../../../common/DataTable";
import ReceiptVoucher from "../../../../components/ReceiptVoucher";
import {
  fetchVoucherListByDate,
  deleteVoucher,
  type VoucherListItem,
} from "../../../../store/features/Accounts/accounts/receiptVoucherSlice";

// PaymentOrReceipt: 1 = Receipt, 2 = Payment (matches incoming receipt vouchers shown on this page)
const PAYMENT_OR_RECEIPT = 1;

// ─── Column definition (order matches the reference UI) ──────────────────────
function buildColumns(
  onEdit: (row: VoucherListItem) => void,
  onDelete: (row: VoucherListItem) => void
): Column<any>[] {
  const cols: Column<any>[] = [
    {
      key: "VoucherType",
      name: "Voucher Type",
      width: 110,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-700 dark:text-slate-200">{row.VoucherType ?? "—"}</span>
      ),
    },
    {
      key: "VoucherMode",
      name: "Voucher Mode",
      width: 120,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{row.VoucherMode ?? "—"}</span>
      ),
    },
    {
      key: "VoucherNo",
      name: "Voucher No",
      width: 110,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="font-semibold text-[#004687] dark:text-sky-400 text-xs">{row.VoucherNo}</span>
      ),
    },
    {
      key: "Date",
      name: "Date",
      width: 110,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{row.Date ?? "—"}</span>
      ),
    },
    {
      key: "HeadNames",
      name: "Head",
      width: 130,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{row.HeadNames ?? "—"}</span>
      ),
    },
    {
      key: "VoucherAmount",
      name: "Amount",
      width: 130,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
          {row.VoucherAmount != null
            ? Number(row.VoucherAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })
            : "—"}
        </span>
      ),
    },
    {
      key: "ChequeNo",
      name: "Cheque No",
      width: 120,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.ChequeNo ?? "—"}</span>
      ),
    },
    {
      key: "ChequeDate",
      name: "Cheque Date",
      width: 120,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.ChequeDate ?? "—"}</span>
      ),
    },
    {
      key: "OrderNos",
      name: "Order No.",
      width: 110,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.OrderNos ?? "—"}</span>
      ),
    },
    {
      key: "Remarks",
      name: "Remarks",
      minWidth: 140,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{row.Remarks ?? "—"}</span>
      ),
    },
    {
      key: "Approve",
      name: "Status",
      width: 130,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => <StatusBadge label={row.Approve ?? "Not Approved"} />,
    },
    {
      key: "ApprovedBY",
      name: "Approved By",
      width: 130,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.ApprovedBY || "—"}</span>
      ),
    },
    {
      key: "UserName",
      name: "Created By",
      width: 130,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.UserName ?? "—"}</span>
      ),
    },
    {
      key: "CreatedOn",
      name: "Created On",
      width: 120,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.CreatedOn ?? "—"}</span>
      ),
    },
    {
      key: "ApprovedDate",
      name: "Approved On",
      width: 120,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.ApprovedDate ?? "—"}</span>
      ),
    },
    {
      key: "actions",
      name: "Actions",
      width: 100,
      resizable: false,
      renderHeaderCell: () => (
        <div className="px-2 py-1 text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
          Actions
        </div>
      ),
      renderCell: ({ row }) => (
        <ActionsCell row={row} onView={() => {}} onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} />
      ),
    },
  ];

  return cols;
}

// ─── ReceiptEntry ──────────────────────────────────────────────────────────────
export default function ReceiptEntry() {
  const dispatch = useDispatch<any>();

  // PayOrRecID of the voucher being edited (null = creating a new one)
  const [editId, setEditId] = useState<number | null>(null);

  // Voucher pending delete confirmation (null = dialog closed)
  const [deleteTarget, setDeleteTarget] = useState<VoucherListItem | null>(null);

  const columns = buildColumns(
    (row) => {
      setEditId(row.PayOrRecID);
      setView("create");
    },
    (row) => setDeleteTarget(row)
  );

  const { voucherList, voucherListLoading, deleteVoucherLoading } = useSelector(
    (state: any) => state.receiptVoucher
  );

  // ── View state: "list" | "create" ─────────────────────────────────────────
  const [view, setView] = useState<"list" | "create">("list");

  // ── Filters ──────────────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState("2024-04-01");
  const [toDate, setToDate] = useState("2026-07-03");
  const [status, setStatus] = useState("all");

  const STATUS_OPTIONS = [
    { value: "Approved", label: "Approved" },
    { value: "Not Approved", label: "Not Approved" },
    { value: "all", label: "All" },
  ];

  const loadVouchers = (statusOverride?: string) => {
    const currentStatus = statusOverride ?? status;
    dispatch(
      fetchVoucherListByDate({
        fromDate,
        toDate,
        paymentOrReceipt: PAYMENT_OR_RECEIPT,
        searchStr: currentStatus === "all" ? "" : currentStatus,
      })
    )
      .unwrap?.()
      .catch((err: string) => {
        toast.error(err || "Failed to load receipt vouchers.");
      });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await dispatch(
        deleteVoucher({ payOrRecId: deleteTarget.PayOrRecID })
      ).unwrap();
      toast.success(
        res?.Message && res.Message !== "Success"
          ? res.Message
          : `Receipt voucher ${deleteTarget.VoucherNo} deleted successfully.`
      );
      setDeleteTarget(null);
      loadVouchers(); // refresh the list
    } catch (err: any) {
      toast.error(typeof err === "string" ? err : "Failed to delete receipt voucher.");
    }
  };

  // Load on mount, and re-fetch whenever the date range or status filter changes
  useEffect(() => {
    loadVouchers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate, status]);

  if (view === "create") {
    return (
      <ReceiptVoucher
        payOrRecId={editId}
        onBack={() => {
          setEditId(null);
          setView("list");
          loadVouchers();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Receipt Entry"
        subtitle="Accounts · Incoming Receipts"
        icon={<ReceiptIcon size={16} className="text-white" />}
        createButtonLabel="Create New Receipt"
        showCreateButton
        onCreateClick={() => {
          setEditId(null);
          setView("create");
        }}
      />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

        {/* ── Filters Card ── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
          <div className="flex items-end gap-3 flex-wrap">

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

            {/* Search */}
            <div className="pb-0.5">
              <Button
                onClick={() => loadVouchers()}
                disabled={voucherListLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
              >
                <Search size={12} />
                {voucherListLoading ? "Searching…" : "Search"}
              </Button>
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Status Filter */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CheckCircle2 size={10} /> Status
              </label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700">
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="dark:text-slate-200 dark:focus:bg-slate-800"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

          </div>
        </div>

        {/* ── Table ── */}
        <div className="space-y-3">
          {/* Results summary */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Receipt Vouchers
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {voucherList.length} {voucherList.length === 1 ? "record" : "records"}
            </span>
          </div>

          <DataTable
            columns={columns}
            rows={voucherList as VoucherListItem[]}
            rowKey="VoucherNo"
            loading={voucherListLoading}
            loadingLabel="Fetching receipt vouchers…"
            rowHeight={36}
            headerRowHeight={58}
          />
        </div>
      </div>

      {/* ── Delete confirmation ── */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteVoucherLoading) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md dark:bg-slate-900 dark:border-slate-700">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                <Trash2 size={18} className="text-red-600 dark:text-red-400" />
              </div>
              <DialogTitle className="dark:text-slate-100">Delete Receipt Voucher</DialogTitle>
            </div>
            <DialogDescription className="pt-2 dark:text-slate-400">
              Are you sure you want to delete voucher{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {deleteTarget?.VoucherNo}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={deleteVoucherLoading}
              onClick={() => setDeleteTarget(null)}
              className="cursor-pointer dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={deleteVoucherLoading}
              onClick={handleConfirmDelete}
              className="gap-1.5 bg-red-600 text-white hover:bg-red-700 cursor-pointer"
            >
              {deleteVoucherLoading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Trash2 size={14} />
              )}
              {deleteVoucherLoading ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
