"use client";
import { useState, useMemo, useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { type Column } from "react-data-grid";
import { DataTable, ActionsCell, FilterHeader } from "../../common/DataTable";
import { PageFilters } from "../../common/PageFilters";
import { PageHeader } from "../../common/PageHeader";
import { AppDispatch, RootState } from "@/store";
import { ClipboardList, User, FileDown, CheckCircle2, X, AlertTriangle, Loader2, Trash2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import CreateDeliveryNote from "../../components/Createdeliverynote";
import {
  fetchDeliveryNotes,
  clearDeliveryNotes,
  deleteDeliveryNote,
  clearDeleteDeliveryNote,
} from "../../store/features/inventory/sales/deliveryNoteSlice";
import type { DeliveryNoteListItem } from "../../store/features/inventory/sales/deliveryNoteSlice";

// ─── Success Toast ────────────────────────────────────────────────────────────

function SuccessToast({ title, message, onClose }: { title: string; message: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className="fixed bottom-6 right-6 z-[9999] flex items-start gap-3 px-5 py-4 rounded-2xl shadow-2xl min-w-[280px] max-w-sm"
      style={{ background: "#f0fdf4", border: "1.5px solid #bbf7d0" }}
    >
      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#dcfce7" }}>
        <CheckCircle2 size={16} strokeWidth={2.5} style={{ color: "#16a34a" }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold" style={{ color: "#15803d" }}>{title}</p>
        <p className="text-xs mt-0.5 break-words" style={{ color: "#166534" }}>{message}</p>
      </div>
      <button onClick={onClose} className="shrink-0 mt-0.5 hover:opacity-60 transition-opacity">
        <X size={14} style={{ color: "#16a34a" }} />
      </button>
    </div>
  );
}

// ─── Confirm Delete Dialog (shadcn AlertDialog) ───────────────────────────────

function ConfirmDialog({
  open,
  dnNo,
  loading,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  dnNo: string;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!o && !loading) onCancel(); }}>
      <AlertDialogContent className="max-w-sm">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-red-100 dark:bg-red-950/40">
              <Trash2 size={18} className="text-red-600" />
            </div>
            <div className="text-left">
              <AlertDialogTitle>Delete Delivery Note</AlertDialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">This action cannot be undone</p>
            </div>
          </div>
          <AlertDialogDescription className="pt-2">
            Are you sure you want to delete delivery note{" "}
            <span className="font-bold text-foreground">{dnNo}</span>?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={(e) => {
              e.preventDefault(); // keep the dialog open until the API call finishes
              onConfirm();
            }}
            className="bg-red-600 hover:bg-red-700 text-white gap-2"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            {loading ? "Deleting…" : "Yes, Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Error Toast ──────────────────────────────────────────────────────────────

function ErrorToast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className="fixed bottom-6 right-6 z-[9999] flex items-start gap-3 px-5 py-4 rounded-2xl shadow-2xl min-w-[280px] max-w-sm"
      style={{ background: "#fef2f2", border: "1.5px solid #fecaca" }}
    >
      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#fee2e2" }}>
        <AlertTriangle size={16} strokeWidth={2.5} style={{ color: "#dc2626" }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold" style={{ color: "#b91c1c" }}>Delete Failed</p>
        <p className="text-xs mt-0.5 break-words" style={{ color: "#991b1b" }}>{message}</p>
      </div>
      <button onClick={onClose} className="shrink-0 mt-0.5 hover:opacity-60 transition-opacity">
        <X size={14} style={{ color: "#dc2626" }} />
      </button>
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

type DeliveryNoteRow = {
  id: number;
  slNo: number;
  dnNo: string;
  dnDate: string;
  customer: string;
  challanNo: string;
  store: string;
  salesman: string;
  amount: number;
  stockStatus: string;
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

// ─── Stock Status Badge ───────────────────────────────────────────────────────

const stockStatusStyles: Record<string, string> = {
  Available:      "bg-emerald-50 text-emerald-700 border border-emerald-200",
  "Out of Stock": "bg-red-50 text-red-700 border border-red-200",
  Partial:        "bg-amber-50 text-amber-700 border border-amber-200",
  Reserved:       "bg-blue-50 text-blue-700 border border-blue-200",
};

function StockStatusBadge({ status }: { status: string }) {
  const cls =
    stockStatusStyles[status] ??
    "bg-slate-100 text-slate-600 border border-slate-200";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${cls}`}
    >
      {status || <span className="text-slate-300">—</span>}
    </span>
  );
}

// ─── PDF Action Button ────────────────────────────────────────────────────────

function PdfCell({ row, onPdf }: { row: any; onPdf?: (row: any) => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 rounded-lg hover:bg-[#004687]/10 text-[#004687] cursor-pointer"
          onClick={() => onPdf?.(row)}
        >
          <FileDown size={13} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-xs">
        Download PDF
      </TooltipContent>
    </Tooltip>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const DeliveryNote = () => {
  const dispatch = useDispatch<AppDispatch>();

  // ── View state: "list" | "create" ──────────────────────────────────────
  const [view, setView] = useState<"list" | "create">("list");
  // Delivery note being edited (null = creating a new one)
  const [editId, setEditId] = useState<number | null>(null);

  // ── Success toast state ─────────────────────────────────────────────────
  const [successToast, setSuccessToast] = useState<{ title: string; message: string } | null>(null);

  // ── Delete confirm dialog state ─────────────────────────────────────────
  const [confirmDelete, setConfirmDelete] = useState<DeliveryNoteRow | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  // ── Local deleted IDs (for instant removal before re-fetch) ─────────────
  const [deletedIds, setDeletedIds] = useState<Set<number>>(new Set());

  // ── Filter state ────────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState(getOneMonthAgo());
  const [toDate, setToDate] = useState(getToday());
  const [selectedItem, setSelectedItem] = useState("");

  // ── Redux: delivery notes list ───────────────────────────────────────────
  const rawDeliveryNotes = useSelector(
    (s: RootState) => s.deliveryNote?.deliveryNotes ?? []
  );
  const deliveryNotesLoading = useSelector(
    (s: RootState) => s.deliveryNote?.deliveryNotesLoading ?? false
  );
  const deliveryNotesError = useSelector(
    (s: RootState) => s.deliveryNote?.deliveryNotesError ?? null
  );

  // ── Map API response → table rows ────────────────────────────────────────
  const deliveryNotes: DeliveryNoteRow[] = useMemo(
    () =>
      rawDeliveryNotes.map((item: DeliveryNoteListItem) => ({
        id:          item.DeliveryNoteID,
        slNo:        item.rowAscNum,
        dnNo:        item.DeliveryNoteNo,
        dnDate:      item.DeliveryNoteDate,
        customer:    item.Customer,
        challanNo:   item.DeliveryChallanNo ?? "—",
        store:       item.StoreName ?? "—",
        salesman:    item.Salesman ?? "—",
        amount:      item.NetAmount,
        stockStatus: "",           // not returned by list API — left blank
      })),
    [rawDeliveryNotes]
  );

  // ── Rows shown: fetched list minus locally deleted ids (instant removal) ──
  const allDeliveryNotes = useMemo(
    () =>
      deliveryNotes
        .filter((r) => !deletedIds.has(r.id))
        .map((r, i) => ({ ...r, slNo: i + 1 })),
    [deliveryNotes, deletedIds]
  );

  // ── Fetch helper (reused by mount + search button) ───────────────────────
  const doFetch = useCallback(() => {
    dispatch(fetchDeliveryNotes({ fromDate, toDate }));
  }, [dispatch, fromDate, toDate]);

  // ── Fetch on mount; clear on unmount ────────────────────────────────────
  useEffect(() => {
    doFetch();
    return () => { dispatch(clearDeliveryNotes()); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ────────────────────────────────────────────────────────────
  const handleSearch = useCallback(() => {
    doFetch();
  }, [doFetch]);

  const handleSaveSuccess = useCallback((note: {
    dnNo: string; dnDate: string; customer: string; challanNo: string;
    store: string; salesman: string; amount: number; message: string; isUpdate?: boolean;
  }) => {
    // Re-fetch so the list always has real DeliveryNoteIDs (needed for edit / delete)
    doFetch();
    setSuccessToast({
      title: note.isUpdate ? "Note Updated" : "Note Saved",
      message: note.message,
    });
    setEditId(null);
    setView("list");
  }, [doFetch]);

  const handleEdit = useCallback((row: DeliveryNoteRow) => {
    setEditId(row.id);
    setView("create");
  }, []);

  const handleDelete = useCallback((row: DeliveryNoteRow) => {
    setConfirmDelete(row);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setDeleteLoading(true);
    const result = await dispatch(deleteDeliveryNote({ id: target.id }));
    setDeleteLoading(false);
    if (deleteDeliveryNote.fulfilled.match(result)) {
      setDeletedIds((prev) => new Set(prev).add(target.id));
      dispatch(clearDeleteDeliveryNote());
      setConfirmDelete(null);
      setSuccessToast({
        title: "Note Deleted",
        message: `Delivery note ${target.dnNo} deleted successfully.`,
      });
    } else {
      const errMsg = typeof result.payload === "string"
        ? result.payload
        : "Failed to delete delivery note. Please try again.";
      setErrorToast(errMsg);
      setConfirmDelete(null);
    }
  }, [confirmDelete, dispatch]);

  const handlePdf = useCallback((row: DeliveryNoteRow) => {
    console.log("PDF", row);
  }, []);

  // ── Columns ─────────────────────────────────────────────────────────────
  const columns: Column<DeliveryNoteRow>[] = useMemo(
    () => [
      {
        key: "slNo",
        name: "#",
        width: 56,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-400 dark:text-white tabular-nums">
            {row.slNo}
          </span>
        ),
      },
      {
        key: "dnNo",
        name: "DN No.",
        width: 120,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-green-200">
            {row.dnNo}
          </span>
        ),
      },
      {
        key: "dnDate",
        name: "DN Date",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-500 dark:text-white">{row.dnDate}</span>
        ),
      },
      {
        key: "customer",
        name: "Customer",
        width: 200,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-[#004687]/10 flex items-center justify-center shrink-0">
              <User size={11} className="text-[#004687] dark:text-green-200" />
            </div>
            <span className="text-[12px] font-medium text-slate-700 dark:text-white">
              {row.customer}
            </span>
          </div>
        ),
      },
      {
        key: "challanNo",
        name: "Challan No.",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] font-mono text-slate-600 dark:text-white">
            {row.challanNo}
          </span>
        ),
      },
      {
        key: "store",
        name: "Store",
        width: 110,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-500 dark:text-white">{row.store}</span>
        ),
      },
      {
        key: "salesman",
        name: "Salesman",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] font-medium text-slate-700 dark:text-white">
            {row.salesman}
          </span>
        ),
      },
      {
        key: "amount",
        name: "Amount",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] font-semibold text-slate-800 dark:text-white tabular-nums">
            ₹{row.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </span>
        ),
      },
      {
        key: "stockStatus",
        name: "Stock Status",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => <StockStatusBadge status={row.stockStatus} />,
      },
      {
        key: "actions",
        name: "Actions",
        width: 120,
        renderCell: ({ row }) => (
          <div className="flex items-center">
            <ActionsCell
              row={row}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
            <PdfCell row={row} onPdf={handlePdf} />
          </div>
        ),
      },
    ],
    [handleEdit, handleDelete, handlePdf]
  );

  // ─── Conditional render ──────────────────────────────────────────────────
  if (view === "create") {
    return (
      <CreateDeliveryNote
        key={editId ?? "new"}
        editId={editId ?? undefined}
        onBack={() => { setView("list"); setEditId(null); }}
        onSaveSuccess={handleSaveSuccess}
      />
    );
  }

  // ─── List view ───────────────────────────────────────────────────────────
  return (
    <>
      {successToast && (
        <SuccessToast title={successToast.title} message={successToast.message} onClose={() => setSuccessToast(null)} />
      )}
      {errorToast && (
        <ErrorToast message={errorToast} onClose={() => setErrorToast(null)} />
      )}
      <ConfirmDialog
        open={!!confirmDelete}
        dnNo={confirmDelete?.dnNo ?? ""}
        loading={deleteLoading}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />
      <PageHeader
        title="DELIVERY NOTE"
        subtitle="Details"
        icon={<ClipboardList size={16} className="text-white" />}
        createButtonLabel="CREATE DELIVERY NOTE"
        onCreateClick={() => { setEditId(null); setView("create"); }} // ← switch to create view
      />

      <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#0d1117]">
        <PageFilters
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          selectedItem={selectedItem}
          setSelectedItem={setSelectedItem}
          items={[]}
          itemsLoading={false}
          loading={deliveryNotesLoading}
          onSearch={handleSearch}
        />

        <DataTable
          columns={columns}
          rows={allDeliveryNotes}
          rowKey="id"
          loading={deliveryNotesLoading}
          error={deliveryNotesError}
          rowHeight={40}
          headerRowHeight={60}
        />
      </div>
    </>
  );
};

export default DeliveryNote;
