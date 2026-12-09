"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import type { Column } from "react-data-grid";
import { ArrowLeftRight, CalendarDays, Search, X, CheckCircle2, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { AppDispatch, RootState } from "@/store";
import { fetchContraDetailsByDate, clearSelectedContraVoucher, deleteContraVoucher } from "../../../../store/features/Accounts/accounts/contraEntrySlice";

import CreateContraEntry from "../../../../components/Createcontraentry";
import { PageHeader } from "../../../../common/PageHeader";
import {
  DataTable,
  StatusBadge,
  ActionsCell,
  FilterHeader,
} from "../../../../common/DataTable";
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

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "Pending", label: "Not Approved" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function today(): string {
  return new Date().toISOString().slice(0, 10);
}
function fiscalStart(): string {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${year}-04-01`;
}

// ─── Column definition ────────────────────────────────────────────────────────
function buildColumns(
  filters: Record<string, string>,
  handleFilterChange: (key: string, value: string) => void,
  onView: (row: any) => void,
  onEdit: (row: any) => void,
  onDelete: (row: any) => void
): Column<any>[] {
  const fh = (col: Column<any>) => () => (
    <FilterHeader
      column={col}
      filterValue={filters[col.key as string] ?? ""}
      onFilterChange={handleFilterChange}
    />
  );

  const cols: Column<any>[] = [
    {
      key: "VoucherNo",
      name: "Voucher No",
      width: 130,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="font-semibold text-[#004687] dark:text-sky-400 text-xs">{row.VoucherNo}</span>
      ),
    },
    {
      key: "VoucherDate",
      name: "Voucher Date",
      width: 120,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{row.VoucherDate ?? "—"}</span>
      ),
    },
    {
      key: "Type",
      name: "Type",
      width: 110,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-700 dark:text-slate-200">{row.Type ?? "—"}</span>
      ),
    },
    {
      key: "VoucherAmount",
      name: "Amount",
      width: 130,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
          {row.VoucherAmount != null
            ? Number(row.VoucherAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })
            : "—"}
        </span>
      ),
    },
    {
      key: "Narration",
      name: "Narration",
      minWidth: 160,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{row.Narration ?? "—"}</span>
      ),
    },
    {
      key: "ChequeNo",
      name: "Cheque No",
      width: 120,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.ChequeNo ?? "—"}</span>
      ),
    },
    {
      key: "ChequeDate",
      name: "Cheque Date",
      width: 120,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.ChequeDate ?? "—"}</span>
      ),
    },
    {
      key: "CreatedOn",
      name: "Created On",
      width: 120,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.CreatedOn ?? "—"}</span>
      ),
    },
    {
      key: "UserName",
      name: "Created By",
      width: 130,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.UserName ?? "—"}</span>
      ),
    },
    {
      key: "Approve",
      name: "Status",
      width: 130,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => <StatusBadge label={row.Approve ?? "Pending"} />,
    },
    {
      key: "ApprovedBy",
      name: "Approved By",
      width: 130,
      renderHeaderCell: undefined as any,
      renderCell: ({ row }) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.ApprovedBy ?? "—"}</span>
      ),
    },
    {
      key: "ApprovedDate",
      name: "Approved Date",
      width: 120,
      renderHeaderCell: undefined as any,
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
        <ActionsCell row={row} onView={onView} onEdit={onEdit} onDelete={onDelete} />
      ),
    },
  ];

  // Attach filter headers to all filterable columns (all except actions)
  return cols.map((col) => {
    if (col.key === "actions") return col;
    return { ...col, renderHeaderCell: fh(col) };
  });
}

// ─── ContraEntry ──────────────────────────────────────────────────────────────
export default function ContraEntry() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const hasMounted = useRef(false);

  // ── View state: "list" | "create" ─────────────────────────────────────────
  const [view, setView] = useState<"list" | "create" | "edit">("list");
  const [editVoucherId, setEditVoucherId] = useState<number | null>(null);

  // ── Redux state ────────────────────────────────────────────────────────────
  const { contraList, contraListLoading, contraListError, deleteLoading } = useSelector(
    (state: RootState) => state.contraEntry
  );

  // ── Filter bar state ───────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState(fiscalStart());
  const [toDate, setToDate] = useState(today());
  const [statusFilter, setStatusFilter] = useState("all");

  // ── Column-level filter state ──────────────────────────────────────────────
  const [colFilters, setColFilters] = useState<Record<string, string>>({});
  const handleFilterChange = useCallback((key: string, value: string) => {
    setColFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  // ── Mount: initial fetch ───────────────────────────────────────────────────
  useEffect(() => {
    if (hasMounted.current) return;
    hasMounted.current = true;
    dispatch(fetchContraDetailsByDate({ fromDate, toDate }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Search button ──────────────────────────────────────────────────────────
  const handleSearch = () => {
    dispatch(fetchContraDetailsByDate({ fromDate, toDate }));
  };

  // ── Called by CreateContraEntry after a successful save ───────────────────
  const handleEntrySaved = () => {
    setView("list");
    setEditVoucherId(null);
    dispatch(fetchContraDetailsByDate({ fromDate, toDate }));
  };

  // ── Row actions ────────────────────────────────────────────────────────────
  const handleView = (row: any) => navigate(`/accounts/contra-entry/${row.VoucherNo}`);
  const handleEdit = (row: any) => {
    dispatch(clearSelectedContraVoucher()); // drop any stale voucher/error before the edit form mounts
    setEditVoucherId(row.VoucherID);
    setView("edit");
  };
  // Delete: the row action only opens the confirmation dialog
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const handleDelete = (row: any) => setDeleteTarget(row);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteContraVoucher({ voucherId: deleteTarget.VoucherID })).unwrap();
      toast.success(`Contra voucher ${deleteTarget.VoucherNo} deleted successfully.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete contra voucher.");
    }
  };

  // Status filter is applied client-side on the fetched list.
  const rows = useMemo(() => {
    if (!statusFilter || statusFilter === "all") return contraList;
    return contraList.filter((row: any) => (row.Approve ?? "Pending") === statusFilter);
  }, [contraList, statusFilter]);

  const columns = buildColumns(
    colFilters,
    handleFilterChange,
    handleView,
    handleEdit,
    handleDelete
  );

  // ── Render CreateContraEntry in edit mode ──────────────────────────────────
  if (view === "edit" && editVoucherId !== null) {
    return (
      <CreateContraEntry
        key={editVoucherId}
        voucherId={editVoucherId}
        onBack={() => {
          setView("list");
          setEditVoucherId(null);
        }}
        onSaved={handleEntrySaved}
      />
    );
  }

  // ── Render CreateContraEntry inline when view === "create" ─────────────────
  if (view === "create") {
    return <CreateContraEntry onBack={() => setView("list")} onSaved={handleEntrySaved} />;
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
      {/* Header */}
      <PageHeader
        title="Contra Entry"
        subtitle="Accounts · Cash & Bank Transfers"
        icon={<ArrowLeftRight size={16} className="text-white" />}
        createButtonLabel="Create Contra Voucher"
        showCreateButton
        onCreateClick={() => setView("create")}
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
                disabled={contraListLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
              >
                <Search size={12} />
                {contraListLoading ? "Searching…" : "Search"}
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
              Contra Vouchers
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {rows.length} {rows.length === 1 ? "record" : "records"}
            </span>
          </div>

          <DataTable
            columns={columns}
            rows={rows}
            rowKey="VoucherID"
            loading={contraListLoading}
            error={contraListError}
            loadingLabel="Fetching contra entries…"
            rowHeight={36}
            headerRowHeight={58}
          />
        </div>

      </div>

      {/* ── Delete confirmation ── */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleteLoading) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md dark:bg-slate-900 dark:border-slate-700">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center shrink-0">
                <Trash2 size={16} className="text-red-500" />
              </div>
              <DialogTitle className="dark:text-slate-100">Delete Contra Voucher</DialogTitle>
            </div>
            <DialogDescription className="pt-2 dark:text-slate-400">
              Are you sure you want to delete voucher{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {deleteTarget?.VoucherNo}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteLoading}
              className="cursor-pointer dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDelete}
              disabled={deleteLoading}
              className="bg-red-600 hover:bg-red-700 text-white gap-1.5 cursor-pointer"
            >
              {deleteLoading && <Loader2 size={14} className="animate-spin" />}
              {deleteLoading ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
