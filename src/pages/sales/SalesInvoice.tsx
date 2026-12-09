"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { type Column } from "react-data-grid";
import { DataTable, ActionsCell, FilterHeader, StatusBadge } from "../../common/DataTable";
import { PageFilters } from "../../common/PageFilters";
import { PageHeader } from "../../common/PageHeader";
import { ReceiptText, User, FileDown, Loader2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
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
import { CreateSalesInvoice } from "../../components/CreateSalesInvoice";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchRetailInvoiceOnlymats,
  fetchCustomers,
  deleteSalesInvoice,
  type RetailInvoiceOnlymat,
} from "../../store/features/inventory/sales/salesInvoiceSlice";

// ─── Types ────────────────────────────────────────────────────────────────────

type SalesInvoiceRow = {
  id: number;
  slNo: number;
  invoiceNo: string;
  invoiceDate: string;
  customer: string;
  amount: number;
  createdBy: string;
  status: string;
  approvedBy: string;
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

function mapToRow(item: RetailInvoiceOnlymat, index: number): SalesInvoiceRow {
  return {
    id: item.SalesID,
    slNo: index + 1,
    invoiceNo: item.SalesNo,
    invoiceDate: item.SalesDate,
    customer: item.CustomerName,
    amount: item.NetAmount,
    createdBy: item.CreatedBy,
    status: item.Approve,
    approvedBy: item.ApprovedBY,
  };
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

const SalesInvoice = () => {
  const dispatch = useDispatch<any>();
  const {
    retailInvoiceOnlymats,
    retailInvoiceOnlymatsLoading: loading,
    retailInvoiceOnlymatsError: error,
    customers,
    customersLoading,
    deleteSalesInvoiceLoading: deleting,
  } = useSelector((state: any) => state.salesInvoice);

  // ── View state ───────────────────────────────────────────────────────────
  const [showCreate, setShowCreate] = useState(false);
  // SalesID of the invoice being edited; null = create mode
  const [editId, setEditId] = useState<number | null>(null);
  // Row awaiting delete confirmation; null = dialog closed
  const [deleteTarget, setDeleteTarget] = useState<SalesInvoiceRow | null>(null);
  const [optimisticRows, setOptimisticRows] = useState<SalesInvoiceRow[]>([]);

  // ── Filter state ────────────────────────────────────────────────────────
  const [fromDate, setFromDate] = useState<string>(getOneMonthAgo());
  const [toDate, setToDate] = useState<string>(getToday());
  // Holds CustomerID as a string; "" means all customers
  const [selectedCustomer, setSelectedCustomer] = useState<string>("");

  const customerId = selectedCustomer ? Number(selectedCustomer) : 0;

  // ── Fetch on mount ───────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchRetailInvoiceOnlymats({ fromDate, toDate }));
    dispatch(fetchCustomers());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleSearch = useCallback(() => {
    dispatch(fetchRetailInvoiceOnlymats({ fromDate, toDate, customerId }));
  }, [dispatch, fromDate, toDate, customerId]);

  const handleEdit = useCallback((row: SalesInvoiceRow) => {
    // Optimistic rows carry a temporary Date.now() id until the re-fetch resolves
    if (row.id > 1e11) {
      toast.info("This invoice is still syncing. Please search again and retry.");
      return;
    }
    setEditId(row.id);
    setShowCreate(true);
  }, []);

  const handleDelete = useCallback((row: SalesInvoiceRow) => {
    // Optimistic rows only exist locally (temporary Date.now() id), so just drop them
    if (row.id > 1e11) {
      setOptimisticRows((prev) => prev.filter((r) => r.id !== row.id));
      return;
    }
    setDeleteTarget(row);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteSalesInvoice({ id: deleteTarget.id })).unwrap();
      toast.success(`Invoice ${deleteTarget.invoiceNo} deleted successfully!`, {
        style: { background: "#097969", color: "white", border: "1px solid #d97706" },
      });
      setDeleteTarget(null);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete sales invoice.", {
        style: { background: "#FF4433", color: "white", border: "1px solid #d97706" },
      });
    }
  }, [dispatch, deleteTarget]);

  const handlePdf = useCallback((row: SalesInvoiceRow) => {
    console.log("PDF", row);
  }, []);

  const handleView = useCallback((row: SalesInvoiceRow) => {
    console.log("View", row);
  }, []);

  // ── Derive rows from API data ─────────────────────────────────────────────
  const rows: SalesInvoiceRow[] = useMemo(() => {
    const serverRows = (retailInvoiceOnlymats ?? []).map(mapToRow);
    // Drop any optimistic row whose invoiceNo already appears in the server data
    const serverNos = new Set(serverRows.map((r: SalesInvoiceRow) => r.invoiceNo));
    const pending = optimisticRows.filter((r) => !serverNos.has(r.invoiceNo));
    // Re-number slNo after merging
    return [...pending, ...serverRows].map((r, i) => ({ ...r, slNo: i + 1 }));
  }, [retailInvoiceOnlymats, optimisticRows]);

  // ── Columns ──────────────────────────────────────────────────────────────
  const columns: Column<SalesInvoiceRow>[] = useMemo(
    () => [
      {
        key: "slNo",
        name: "#",
        width: 100,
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
        key: "invoiceNo",
        name: "Invoice No.",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-white">
            {row.invoiceNo}
          </span>
        ),
      },
      {
        key: "invoiceDate",
        name: "Invoice Date",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-500 dark:text-white">{row.invoiceDate}</span>
        ),
      },
      {
        key: "customer",
        name: "Customer",
        width: 210,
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
              <User size={11} className="text-[#004687] dark:text-white" />
            </div>
            <span className="text-[12px] font-medium text-slate-700 dark:text-white">
              {row.customer}
            </span>
          </div>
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
        key: "createdBy",
        name: "Created By",
        width: 120,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] font-medium text-slate-700 dark:text-white">
            {row.createdBy}
          </span>
        ),
      },
      {
        key: "status",
        name: "Status",
        width: 150,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }) => <StatusBadge label={row.status} />,
      },
      {
        key: "approvedBy",
        name: "Approved By",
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
            {row.approvedBy || <span className="text-slate-300">—</span>}
          </span>
        ),
      },
      {
        key: "actions",
        name: "Actions",
        width: 150,
        renderCell: ({ row }) => (
          <div className="flex items-center">
            <ActionsCell
              row={row}
              onView={handleView}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
            <PdfCell row={row} onPdf={handlePdf} />
          </div>
        ),
      },
    ],
    [handleView, handleEdit, handleDelete, handlePdf]
  );

  // ─── Render ───────────────────────────────────────────────────────────────
  if (showCreate) {
    return (
      <CreateSalesInvoice
        key={editId ?? "new"}
        editId={editId}
        onClose={() => {
          setShowCreate(false);
          setEditId(null);
        }}
        onUpdated={() => {
          setShowCreate(false);
          setEditId(null);
          dispatch(fetchRetailInvoiceOnlymats({ fromDate, toDate, customerId }));
        }}
        onSuccess={(saved) => {
          // Prepend a synthetic row immediately so the table feels instant
          setOptimisticRows((prev) => [
            {
              id: Date.now(),          // temp id until re-fetch resolves
              slNo: 1,
              invoiceNo: saved.invoiceNo,
              invoiceDate: saved.invoiceDate,
              customer: saved.customerName,
              amount: saved.netAmount,
              createdBy: saved.createdBy ?? "",
              status: "Pending",
              approvedBy: "",
            },
            ...prev,
          ]);
          setShowCreate(false);
          // Re-fetch in background so real server IDs / status replace optimistic row
          dispatch(fetchRetailInvoiceOnlymats({ fromDate, toDate, customerId }));
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        title="SALES INVOICE"
        subtitle="Details"
        icon={<ReceiptText size={16} className="text-white" />}
        createButtonLabel="CREATE SALES INVOICE"
        onCreateClick={() => {
          setEditId(null);
          setShowCreate(true);
        }}
      />

      <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:dark:bg-[#0d1117]">
        <PageFilters
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          selectedItem={selectedCustomer}
          setSelectedItem={setSelectedCustomer}
          items={customers ?? []}
          itemsLoading={customersLoading}
          label="Customer"
          icon={<User size={10} />}
          idKey="CustomerID"
          nameKey="CustomerName"
          loading={loading}
          onSearch={handleSearch}
        />

        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={loading}
          error={error}
          rowHeight={40}
          headerRowHeight={60}
        />
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete sales invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              Invoice{" "}
              <span className="font-mono font-semibold text-slate-700 dark:text-white">
                {deleteTarget?.invoiceNo}
              </span>{" "}
              for {deleteTarget?.customer} will be permanently deleted. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                // Keep the dialog open until the request finishes
                e.preventDefault();
                confirmDelete();
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Deleting…
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default SalesInvoice;
