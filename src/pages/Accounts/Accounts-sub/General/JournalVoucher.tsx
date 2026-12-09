"use client";

import { useState, useMemo, useEffect } from "react";
import { BookOpen, CalendarDays, Search, X, CheckCircle2, Trash2, Loader2 } from "lucide-react";
import { type Column } from "react-data-grid";

import {
  fetchVoucherDetails,
  deleteJournalVoucher,
  clearDeleteStatus,
  type VoucherDetail,
} from "../../../../store/features/Accounts/accounts/journalVoucherSlice";

import { PageHeader } from "../../../../common/PageHeader";
import { DataTable, FilterHeader, ActionsCell, StatusBadge } from "../../../../common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import JournalEntry from "../../../../components/Journalentry";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────
interface JournalVoucherRow {
  id: number;
  voucherNo: string;
  date: string;
  amount: number;
  narration: string;
  status: string;
  approvedBy: string;
  createdOn: string;
  createdBy: string;
  approvedDate: string;
}

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "Pending", label: "Not Approved" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Maps the API's VoucherDetail shape onto the row shape the table renders.
const mapVoucherDetailToRow = (v: VoucherDetail): JournalVoucherRow => ({
  id: v.VoucherID,
  voucherNo: v.VoucherNo,
  date: v.VoucherDate,
  amount: v.VoucherAmount,
  narration: v.Remarks ?? "",
  status: v.Approve,
  approvedBy: v.ApprovedBy ?? "",
  createdOn: v.CreatedOn,
  createdBy: v.UserName ?? "",
  approvedDate: v.ApprovedDate ?? "",
});

// ─── Main Component ───────────────────────────────────────────────────────────
export default function JournalVoucher() {
  const dispatch = useDispatch<any>();

  const today = new Date().toISOString().split("T")[0];
  const fyStart = "2024-04-01";

  const [showCreate, setShowCreate] = useState(false);
  const [editVoucherId, setEditVoucherId] = useState<number | null>(null);
  const [fromDate, setFromDate] = useState(fyStart);
  const [toDate, setToDate] = useState(today);
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<JournalVoucherRow | null>(null);

  const { voucherDetails, voucherDetailsLoading, deleteLoading, deleteError } = useSelector(
    (state: RootState) => state.journalVoucher
  );

  const loadVoucherDetails = () => {
    dispatch(
      fetchVoucherDetails({
        fromDate,
        toDate,
      })
    );
  };

  // Fetch voucher details on mount using the default date range.
  useEffect(() => {
    loadVoucherDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = () => {
    loadVoucherDetails();
  };

  const handleEdit = (row: JournalVoucherRow) => {
    setEditVoucherId(row.id);
    setShowCreate(true);
  };

  // Back from create/edit: close the form and refresh the list so changes show up.
  const handleBack = () => {
    setShowCreate(false);
    setEditVoucherId(null);
    loadVoucherDetails();
  };

  // Row delete icon: just open the confirmation dialog.
  const handleDelete = (row: JournalVoucherRow) => {
    dispatch(clearDeleteStatus());
    setDeleteTarget(row);
  };

  const closeDeleteDialog = () => {
    if (deleteLoading) return; // don't allow dismissing mid-request
    setDeleteTarget(null);
    dispatch(clearDeleteStatus());
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteJournalVoucher({ voucherId: deleteTarget.id })).unwrap();
      setDeleteTarget(null);
      // Re-sync with the server (pagination/counts); the slice already removed the row locally.
      loadVoucherDetails();
    } catch {
      // Error message is stored in `deleteError` and shown inside the dialog.
    }
  };

  // Map API data to table rows, then apply the status filter client-side.
  const rows: JournalVoucherRow[] = useMemo(() => {
    const mapped = voucherDetails.map(mapVoucherDetailToRow);
    if (!statusFilter || statusFilter === "all") return mapped;
    return mapped.filter((row) => row.status === statusFilter);
  }, [voucherDetails, statusFilter]);

  const columns: Column<JournalVoucherRow>[] = useMemo(
    () => [
      {
        key: "voucherNo",
        name: "Voucher No",
        width: 120,
        frozen: true,
        resizable: true,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={""}
            onFilterChange={() => { }}
            {...(props as any)}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-xs font-semibold text-[#004687] dark:text-sky-400">
            {row.voucherNo}
          </span>
        ),
      },
      {
        key: "date",
        name: "Date",
        width: 110,
        resizable: true,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={""}
            onFilterChange={() => { }}
            {...(props as any)}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.date}</span>
        ),
      },
      {
        key: "amount",
        name: "Amount",
        width: 110,
        resizable: true,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={""}
            onFilterChange={() => { }}
            {...(props as any)}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums">
            {row.amount > 0 ? row.amount.toFixed(2) : ""}
          </span>
        ),
      },
      {
        key: "narration",
        name: "Narration",
        minWidth: 160,
        resizable: true,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={""}
            onFilterChange={() => { }}
            {...(props as any)}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.narration}</span>
        ),
      },
      {
        key: "status",
        name: "Status",
        width: 120,
        resizable: true,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={""}
            onFilterChange={() => { }}
            {...(props as any)}
          />
        ),
        renderCell: ({ row }) => <StatusBadge label={row.status} />,
      },
      {
        key: "approvedBy",
        name: "Approved By",
        width: 120,
        resizable: true,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={""}
            onFilterChange={() => { }}
            {...(props as any)}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.approvedBy}</span>
        ),
      },
      {
        key: "createdOn",
        name: "Created On",
        width: 110,
        resizable: true,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={""}
            onFilterChange={() => { }}
            {...(props as any)}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.createdOn}</span>
        ),
      },
      {
        key: "createdBy",
        name: "Created By",
        width: 120,
        resizable: true,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={""}
            onFilterChange={() => { }}
            {...(props as any)}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.createdBy}</span>
        ),
      },
      {
        key: "approvedDate",
        name: "Approved Date",
        width: 120,
        resizable: true,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={""}
            onFilterChange={() => { }}
            {...(props as any)}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-300">{row.approvedDate}</span>
        ),
      },
      {
        key: "actions",
        name: "Actions",
        width: 90,
        resizable: false,
        renderHeaderCell: () => (
          <div className="flex flex-col gap-1 py-1 px-2">
            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
              Actions
            </div>
          </div>
        ),
        renderCell: ({ row }) => (
          <ActionsCell
            row={row}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ),
      },
    ],
    []
  );

  if (showCreate) {
    return (
      <JournalEntry
        key={editVoucherId ?? "new"}
        voucherId={editVoucherId}
        onBack={handleBack}
      />
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Journal Entry"
        subtitle="Accounts · Journal"
        icon={<BookOpen size={16} className="text-white" />}
        createButtonLabel="Create Journal Voucher"
        showCreateButton
        onCreateClick={() => {
          setEditVoucherId(null);
          setShowCreate(true);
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
                onClick={handleSearch}
                disabled={voucherDetailsLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
              >
                <Search size={12} />
                {voucherDetailsLoading ? "Searching…" : "Search"}
              </Button>
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Status Filter */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <CheckCircle2 size={10} /> Status
              </label>
              <div className="relative">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
                    {STATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} className="dark:text-slate-200 dark:focus:bg-slate-800">
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {statusFilter && statusFilter !== "all" && (
                  <button
                    onClick={() => setStatusFilter("all")}
                    className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* ── Table ── */}
        <div className="space-y-3">
          {/* ── Results summary ── */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Journal Vouchers
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {rows.length} {rows.length === 1 ? "record" : "records"}
            </span>
          </div>

          <DataTable
            columns={columns}
            rows={rows}
            rowKey="id"
            loading={voucherDetailsLoading}
            loadingLabel="Fetching journal vouchers…"
          />
        </div>

      </div>

      {/* ── Delete Confirmation Dialog ── */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) closeDeleteDialog(); }}>
        <DialogContent className="sm:max-w-md dark:bg-slate-900 dark:border-slate-700">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-100 dark:bg-red-500/15">
                <Trash2 size={16} className="text-red-600 dark:text-red-400" />
              </div>
              <DialogTitle className="dark:text-slate-100">Delete Journal Voucher</DialogTitle>
            </div>
            <DialogDescription className="pt-2 dark:text-slate-400">
              Are you sure you want to delete voucher{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {deleteTarget?.voucherNo}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {deleteError}
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={closeDeleteDialog}
              disabled={deleteLoading}
              className="h-8 px-4 text-xs rounded-lg cursor-pointer dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDelete}
              disabled={deleteLoading}
              className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 bg-red-600 hover:bg-red-700 text-white shadow-none cursor-pointer"
            >
              {deleteLoading ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
              {deleteLoading ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
