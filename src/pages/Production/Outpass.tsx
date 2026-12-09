"use client";
import { useState, useMemo, useCallback, useEffect } from "react";
import { type Column } from "react-data-grid";
import { DataTable, ActionsCell, FilterHeader, StatusBadge } from "../../common/DataTable";
import { PageFilters } from "../../common/PageFilters";
import { PageHeader } from "../../common/PageHeader";
import { LogOut, User, CheckCircle2, X, Trash2, Loader2 } from "lucide-react";
import CreateOutpass from "../../components/Createoutpass";

// ─── Success Toast ────────────────────────────────────────────────────────────

function SuccessToast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className="fixed bottom-6 right-6 z-[9999] flex items-start gap-3 px-5 py-4 rounded-2xl shadow-2xl min-w-[280px] max-w-sm bg-green-50 border-[1.5px] border-green-200 dark:bg-green-950/60 dark:border-green-800"
    >
      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-green-100 dark:bg-green-900/50">
        <CheckCircle2 size={16} strokeWidth={2.5} className="text-green-600 dark:text-green-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-green-700 dark:text-green-300">Outpass Saved</p>
        <p className="text-xs mt-0.5 break-words text-green-800 dark:text-green-200">{message}</p>
      </div>
      <button onClick={onClose} className="shrink-0 mt-0.5 hover:opacity-60 transition-opacity">
        <X size={14} className="text-green-600 dark:text-green-400" />
      </button>
    </div>
  );
}

// ─── Confirm Delete Dialog ────────────────────────────────────────────────────

function ConfirmDialog({
  outNo,
  loading,
  onConfirm,
  onCancel,
}: {
  outNo: string;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={!loading ? onCancel : undefined}
      />
      <div
        className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 flex flex-col gap-4 border-[1.5px] border-red-200 dark:border-red-900/60"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-red-100 dark:bg-red-900/30">
            <Trash2 size={18} className="text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Delete Outpass</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">This action cannot be undone</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300">
          Are you sure you want to delete outpass{" "}
          <span className="font-bold text-slate-800 dark:text-slate-100">{outNo}</span>?
        </p>

        <div className="flex gap-3 justify-end mt-1">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all hover:bg-slate-50 disabled:opacity-50 border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed bg-red-600"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            {loading ? "Deleting…" : "Yes, Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

type OutpassRow = {
  id: number;
  outNo: string;
  date: string;
  document: string;
  supplyFrom: string;
  againstDocument: string;
  poNo: string;
  jobWorker: string;
  status: string;
  pfNo: string;
  custCode: string;
  approvedBy: string;
  createdBy: string;
  createdDate: string;
  approvedDate: string;
  original: string;
  transporter: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function getOneMonthAgo(): string {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().split("T")[0];
}

// The "All" dropdown reuses PageFilters' picker (items shape: ItemID / ItemName)
const APPROVAL_OPTIONS = [
  { ItemID: "all", ItemName: "All" },
  { ItemID: "approved", ItemName: "Approved" },
  { ItemID: "notApproved", ItemName: "Not Approved" },
];

const filterHeader = (props: any) => (
  <FilterHeader
    column={props.column}
    filterValue={props.filterValue ?? ""}
    onFilterChange={props.onFilterChange ?? (() => {})}
  />
);

const textCell = (cls = "text-slate-600 dark:text-slate-300") => ({ row, column }: any) => (
  <span className={`text-[12px] ${cls}`}>{row[column.key] || <span className="text-slate-300 dark:text-slate-600">—</span>}</span>
);

// ─── Main Component ───────────────────────────────────────────────────────────

const Outpass = () => {
  // ── View state: "list" | "create" ──────────────────────────────────────
  const [view, setView] = useState<"list" | "create">("list");

  const [successToast, setSuccessToast] = useState<string | null>(null);

  // ── Delete confirm dialog state ─────────────────────────────────────────
  const [confirmDelete, setConfirmDelete] = useState<OutpassRow | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Filter state ────────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState(getOneMonthAgo());
  const [toDate, setToDate] = useState(getToday());
  const [approval, setApproval] = useState("all");

  // ── List data ───────────────────────────────────────────────────────────
  // TODO: replace local state with the outpass slice / API call
  const [rows, setRows] = useState<OutpassRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doFetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // TODO: fetch outpasses for { fromDate, toDate } and map into OutpassRow[]
      setRows([]);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load outpasses");
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    doFetch();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Approval filter (dropdown beside Search) ────────────────────────────
  const visibleRows = useMemo(() => {
    if (approval === "approved") return rows.filter((r) => !!r.approvedBy);
    if (approval === "notApproved") return rows.filter((r) => !r.approvedBy);
    return rows;
  }, [rows, approval]);

  // ── Handlers ────────────────────────────────────────────────────────────
  const handleSearch = useCallback(() => {
    doFetch();
  }, [doFetch]);

  const handleSaveSuccess = useCallback((outpass: { outNo: string; message: string }) => {
    setSuccessToast(outpass.message);
    setView("list");
    doFetch();
  }, [doFetch]);

  const handleView = useCallback((row: OutpassRow) => {
    console.log("View", row);
  }, []);

  const handleEdit = useCallback((row: OutpassRow) => {
    console.log("Edit", row);
  }, []);

  const handleDelete = useCallback((row: OutpassRow) => {
    setConfirmDelete(row);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!confirmDelete) return;
    setDeleteLoading(true);
    // TODO: call delete API for confirmDelete.id
    setRows((prev) => prev.filter((r) => r.id !== confirmDelete.id));
    setDeleteLoading(false);
    setConfirmDelete(null);
  }, [confirmDelete]);

  // ── Columns ─────────────────────────────────────────────────────────────
  const columns: Column<OutpassRow>[] = useMemo(
    () => [
      {
        key: "outNo",
        name: "Out. No.",
        width: 110,
        frozen: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => (
          <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-sky-400">{row.outNo}</span>
        ),
      },
      { key: "date", name: "Date", width: 110, renderHeaderCell: filterHeader, renderCell: textCell() },
      { key: "document", name: "Document", width: 150, renderHeaderCell: filterHeader, renderCell: textCell("text-slate-600 dark:text-slate-300") },
      { key: "supplyFrom", name: "Supply From", width: 140, renderHeaderCell: filterHeader, renderCell: textCell() },
      { key: "againstDocument", name: "Against Document", width: 160, renderHeaderCell: filterHeader, renderCell: textCell() },
      { key: "poNo", name: "PO No.", width: 110, renderHeaderCell: filterHeader, renderCell: textCell("font-mono text-slate-600 dark:text-slate-300") },
      {
        key: "jobWorker",
        name: "Jobworker",
        width: 170,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-sky-400/15 flex items-center justify-center shrink-0">
              <User size={11} className="text-[#004687] dark:text-sky-400" />
            </div>
            <span className="text-[12px] font-medium text-slate-700 dark:text-slate-200">{row.jobWorker || "—"}</span>
          </div>
        ),
      },
      {
        key: "status",
        name: "Status",
        width: 120,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => (row.status ? <StatusBadge label={row.status} /> : <span className="text-slate-300 dark:text-slate-600">—</span>),
      },
      { key: "pfNo", name: "PF No.", width: 110, renderHeaderCell: filterHeader, renderCell: textCell("font-mono text-slate-600 dark:text-slate-300") },
      { key: "custCode", name: "Cust. Code", width: 120, renderHeaderCell: filterHeader, renderCell: textCell("font-mono text-slate-600 dark:text-slate-300") },
      { key: "approvedBy", name: "App. By", width: 120, renderHeaderCell: filterHeader, renderCell: textCell() },
      { key: "createdBy", name: "Created By", width: 130, renderHeaderCell: filterHeader, renderCell: textCell() },
      { key: "createdDate", name: "Created Date", width: 130, renderHeaderCell: filterHeader, renderCell: textCell() },
      { key: "approvedDate", name: "Approved Date", width: 140, renderHeaderCell: filterHeader, renderCell: textCell() },
      { key: "original", name: "Original", width: 110, renderHeaderCell: filterHeader, renderCell: textCell() },
      { key: "transporter", name: "Transporter", width: 140, renderHeaderCell: filterHeader, renderCell: textCell() },
      {
        key: "actions",
        name: "Actions",
        width: 122,
        resizable: false,
        renderHeaderCell: () => (
          <div className="flex items-center h-full px-2">
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
              Actions
            </span>
          </div>
        ),
        renderCell: ({ row }) => (
          <ActionsCell row={row} onView={handleView} onEdit={handleEdit} onDelete={handleDelete} />
        ),
      },
    ],
    [handleView, handleEdit, handleDelete]
  );

  // ─── Conditional render ──────────────────────────────────────────────────
  if (view === "create") {
    return <CreateOutpass onBack={() => setView("list")} onSaveSuccess={handleSaveSuccess} />;
  }

  // ─── List view ───────────────────────────────────────────────────────────
  return (
    <>
      {successToast && <SuccessToast message={successToast} onClose={() => setSuccessToast(null)} />}
      {confirmDelete && (
        <ConfirmDialog
          outNo={confirmDelete.outNo}
          loading={deleteLoading}
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      <PageHeader
        title="OUTPASS DETAIL"
        subtitle="Production"
        icon={<LogOut size={16} className="text-white" />}
        createButtonLabel="CREATE OUTPASS"
        showCreateButton
        onCreateClick={() => setView("create")}
      />

      <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#0d1117]">
        <PageFilters
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          selectedItem={approval}
          setSelectedItem={setApproval}
          items={APPROVAL_OPTIONS}
          itemsLoading={false}
          loading={loading}
          onSearch={handleSearch}
        />

        <div className="space-y-3">
          {/* ── Results summary ──────────────────────────────────────── */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Outpasses
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {visibleRows.length} {visibleRows.length === 1 ? "record" : "records"}
            </span>
          </div>

          {/* ── Data Table ───────────────────────────────────────────── */}
          <DataTable
            columns={columns}
            rows={visibleRows}
            rowKey="id"
            loading={loading}
            loadingLabel="Fetching outpasses…"
            error={error}
            rowHeight={40}
            headerRowHeight={60}
            pageSize={25}
          />
        </div>
      </div>
    </>
  );
};

export default Outpass;
