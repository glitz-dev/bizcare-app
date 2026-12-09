"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { Column } from "react-data-grid";
import { Wallet, CalendarDays, Search, CheckCircle2, Hash } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { PageHeader } from "../../../../common/PageHeader";
import {
  DataTable,
  StatusBadge,
  ActionsCell,
  FilterHeader,
} from "../../../../common/DataTable";
import PaymentVoucher from "../../../../components/Paymentvoucher";
import {
  fetchVoucherList,
  deleteVoucher,
  fetchUTRDetails,
  updateUTRDetails,
  type VoucherListItem,
} from "../../../../store/features/Accounts/accounts/paymentVoucherSlice";

// PaymentOrReceipt: 1 = Receipt, 2 = Payment (matches outgoing payment vouchers shown on this page)
const PAYMENT_OR_RECEIPT = 2;

// ─── Column definition ────────────────────────────────────────────────────────
function buildColumns(
  onEdit: (row: any) => void,
  onDelete: (row: any) => void,
  onView: (row: any) => void
): Column<any>[] {
  const cols: Column<any>[] = [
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
      key: "VoucherType",
      name: "Voucher Type",
      width: 120,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-700 dark:text-slate-200">{row.VoucherType ?? "—"}</span>
      ),
    },
    {
      key: "VoucherMode",
      name: "Voucher",
      width: 120,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{row.VoucherMode ?? "—"}</span>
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
      key: "Date",
      name: "Date",
      width: 110,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{row.Date ?? "—"}</span>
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
      key: "UserName",
      name: "Created By",
      width: 130,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.UserName ?? "—"}</span>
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
      key: "ApprovedDate",
      name: "Approved On",
      width: 120,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.ApprovedDate ?? "—"}</span>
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
      name: "Order No",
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
        <ActionsCell row={row} onView={() => onView(row)} onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} />
      ),
    },
    {
      key: "UTRDate",
      name: "UTR Date",
      width: 110,
      renderHeaderCell: (p: any) => <FilterHeader {...p} />,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.UTRDate ?? "—"}</span>
      ),
    },
  ];

  return cols;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function today(): string {
  return new Date().toISOString().slice(0, 10);
}
function fiscalStart(): string {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${year}-04-01`;
}

// ─── PaymentEntry ────────────────────────────────────────────────────────────
export default function PaymentEntry() {
  const dispatch = useDispatch<any>();

  const {
    voucherList,
    voucherListLoading,
    deleteVoucherLoading,
    utrDetailsLoading,
    updateUTRDetailsLoading,
  } = useSelector(
    (state: any) => state.paymentVoucher
  );

  // ── View state: "list" | "create" ─────────────────────────────────────────
  const [view, setView] = useState<"list" | "create">("list");
  // PayOrRecID of the voucher being edited; null = creating a new one
  const [editId, setEditId] = useState<number | null>(null);

  // Voucher awaiting delete confirmation; null = dialog closed
  const [deleteTarget, setDeleteTarget] = useState<VoucherListItem | null>(null);

  // ── UTR Details popup ─────────────────────────────────────────────────────
  const [utrTarget, setUtrTarget] = useState<VoucherListItem | null>(null);
  const [utrNo, setUtrNo] = useState("");
  const [utrDate, setUtrDate] = useState(""); // yyyy-mm-dd (date input value)

  const openUtrDialog = (row: VoucherListItem) => {
    setUtrTarget(row);
    setUtrNo("");
    setUtrDate("");
    dispatch(fetchUTRDetails({ payOrRecId: row.PayOrRecID }))
      .unwrap()
      .then((details: { UTRNo: string | null; UTRDate: string | null }) => {
        setUtrNo(details.UTRNo ?? "");
        setUtrDate(details.UTRDate ? details.UTRDate.slice(0, 10) : "");
      })
      .catch((err: string) => {
        toast.error(err || "Failed to load UTR details.");
      });
  };

  const closeUtrDialog = () => {
    if (updateUTRDetailsLoading) return;
    setUtrTarget(null);
  };

  const handleAddUtr = () => {
    if (!utrTarget) return;
    if (!utrNo.trim()) {
      toast.error("Please enter the UTR No.");
      return;
    }
    if (!utrDate) {
      toast.error("Please select the UTR Date.");
      return;
    }

    const [yyyy, mm, dd] = utrDate.split("-");
    dispatch(
      updateUTRDetails({
        payload: {
          PayOrRecID: utrTarget.PayOrRecID,
          UTRNo: utrNo.trim(),
          UTRDateStr: `${dd}-${mm}-${yyyy}`,
          // Noon UTC keeps the calendar day stable in any timezone
          UTRDate: `${utrDate}T12:00:00.000Z`,
        },
      })
    )
      .unwrap()
      .then(() => {
        toast.success("UTR details saved successfully.");
        setUtrTarget(null);
        loadVouchers(); // refresh so the UTR Date column updates
      })
      .catch((err: string) => {
        toast.error(err || "Failed to save UTR details.");
      });
  };

  const columns = buildColumns(
    (row) => {
      setEditId(row.PayOrRecID);
      setView("create");
    },
    (row) => setDeleteTarget(row),
    (row) => openUtrDialog(row)
  );

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    dispatch(deleteVoucher({ payOrRecId: target.PayOrRecID }))
      .unwrap()
      .then(() => {
        toast.success(`Voucher ${target.VoucherNo} deleted successfully.`);
        setDeleteTarget(null);
      })
      .catch((err: string) => {
        toast.error(err || "Failed to delete voucher.");
      });
  };

  // ── Filters ──────────────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState(fiscalStart());
  const [toDate, setToDate] = useState(today());
  const [status, setStatus] = useState("Not Approved");

  const STATUS_OPTIONS = [
    { value: "Approved", label: "Approved" },
    { value: "Not Approved", label: "Not Approved" },
    { value: "all", label: "All" },
  ];

  const loadVouchers = (statusOverride?: string) => {
    const currentStatus = statusOverride ?? status;
    dispatch(
      fetchVoucherList({
        fromDate,
        toDate,
        paymentOrReceipt: PAYMENT_OR_RECEIPT,
        searchStr: currentStatus === "all" ? "" : currentStatus,
      })
    )
      .unwrap?.()
      .catch((err: string) => {
        toast.error(err || "Failed to load payment vouchers.");
      });
  };

  // Load on mount
  useEffect(() => {
    loadVouchers();
  }, []);

  // ── Render PaymentVoucher inline when view === "create" ────────────────────
  if (view === "create") {
    return (
      <PaymentVoucher
        editId={editId ?? undefined}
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
        title="Payment Entry"
        subtitle="Accounts · Outgoing Payments"
        icon={<Wallet size={16} className="text-white" />}
        createButtonLabel="Create New Payment"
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

            {/* Status Filter (applied on Search — the API filters by status) */}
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
              Payment Vouchers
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
            loadingLabel="Fetching payment vouchers…"
            rowHeight={36}
            headerRowHeight={58}
          />
        </div>
      </div>

      {/* ── UTR Details popup ── */}
      <Dialog open={!!utrTarget} onOpenChange={(open) => !open && closeUtrDialog()}>
        <DialogContent className="sm:max-w-xl dark:bg-slate-900 dark:border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold tracking-widest uppercase text-[#004687] dark:text-blue-400">
              UTR Details
              {utrTarget?.VoucherNo ? ` · ${utrTarget.VoucherNo}` : ""}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Hash size={11} /> UTR No.
              </label>
              <Input
                value={utrDetailsLoading ? "" : utrNo}
                placeholder={utrDetailsLoading ? "Loading…" : "Enter UTR No."}
                disabled={utrDetailsLoading}
                onChange={(e) => setUtrNo(e.target.value)}
                className="h-9 text-sm border-slate-200 rounded-lg dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <CalendarDays size={11} /> UTR Date
              </label>
              <Input
                type="date"
                value={utrDetailsLoading ? "" : utrDate}
                disabled={utrDetailsLoading}
                onChange={(e) => setUtrDate(e.target.value)}
                className="h-9 text-sm border-slate-200 rounded-lg dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              onClick={handleAddUtr}
              disabled={utrDetailsLoading || updateUTRDetailsLoading}
              className="bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold cursor-pointer"
            >
              {updateUTRDetailsLoading ? "Saving…" : "Add"}
            </Button>
            <Button
              variant="outline"
              onClick={closeUtrDialog}
              disabled={updateUTRDetailsLoading}
              className="text-xs font-semibold cursor-pointer dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete confirmation ── */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteVoucherLoading) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="dark:bg-slate-900 dark:border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="dark:text-slate-100">Delete payment voucher?</AlertDialogTitle>
            <AlertDialogDescription className="dark:text-slate-400">
              Voucher{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {deleteTarget?.VoucherNo}
              </span>{" "}
              will be permanently deleted. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deleteVoucherLoading}
              className="dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
            >
              Cancel
            </AlertDialogCancel>
            <Button
              onClick={handleConfirmDelete}
              disabled={deleteVoucherLoading}
              className="bg-red-600 hover:bg-red-700 text-white cursor-pointer"
            >
              {deleteVoucherLoading ? "Deleting…" : "Delete"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
