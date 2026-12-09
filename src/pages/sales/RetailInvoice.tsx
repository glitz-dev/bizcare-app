"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { type Column } from "react-data-grid";
import { DataTable, ActionsCell, FilterHeader, StatusBadge } from "../../common/DataTable";
import { PageFilters } from "../../common/PageFilters";
import { PageHeader } from "../../common/PageHeader";
import { FileText, User, FileDown } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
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
import { toast } from "sonner";
import CreateRetailInvoice from "../../components/CreateRetailInvoice";
import {
    fetchRetailInvoices,
    fetchCustomers,
    clearRetailInvoiceList,
    deleteRetailInvoice,
    clearDeleteRetailInvoice,
} from "../../store/features/inventory/sales/retailInvoiceSlice";
import type { RetailInvoiceListItem } from "../../store/features/inventory/sales/retailInvoiceSlice";
import type { AppDispatch, RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────
type RetailInvoiceRow = {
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
const RetailInvoice = () => {
    const dispatch = useDispatch<AppDispatch>();

    // ── Redux State ─────────────────────────────────────────────────────────────
    const {
        retailInvoiceList,
        retailInvoiceListLoading,
        retailInvoiceListError,
        customers,
        customersLoading,
        deleteRetailInvoiceLoading,
    } = useSelector((state: RootState) => state.retailInvoice);

    // ── View Toggle ─────────────────────────────────────────────────────────────
    const [showCreate, setShowCreate] = useState(false);
    // null → create mode, number (SalesID) → edit mode
    const [editInvoiceId, setEditInvoiceId] = useState<number | null>(null);

    // ── Delete confirmation ─────────────────────────────────────────────────────
    const [deleteTarget, setDeleteTarget] = useState<RetailInvoiceRow | null>(null);

    // ── Optimistic prepend for newly saved invoice ──────────────────────────────
    const [pendingInvoice, setPendingInvoice] = useState<RetailInvoiceListItem | null>(null);


    // ── Filter State ────────────────────────────────────────────────────────────
    const [fromDate, setFromDate] = useState<string>(getOneMonthAgo());
    const [toDate, setToDate] = useState<string>(getToday());
    const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

    const handleSaveSuccess = useCallback((newInvoice: RetailInvoiceListItem) => {
        setPendingInvoice(newInvoice);
        setShowCreate(false);
        dispatch(fetchRetailInvoices({ fromDate, toDate }));
    }, [dispatch, fromDate, toDate]);

    const handleUpdateSuccess = useCallback(() => {
        // Drop any optimistic copy of this invoice so the refreshed row isn't shadowed
        setPendingInvoice(null);
        setEditInvoiceId(null);
        setShowCreate(false);
        dispatch(
            fetchRetailInvoices({
                fromDate,
                toDate,
                ...(selectedCustomerId !== null && { customerId: selectedCustomerId }),
            })
        );
    }, [dispatch, fromDate, toDate, selectedCustomerId]);

    // ── Fetch on mount ──────────────────────────────────────────────────────────
    useEffect(() => {
        dispatch(fetchRetailInvoices({ fromDate, toDate }));
        dispatch(fetchCustomers());

        return () => {
            dispatch(clearRetailInvoiceList());
        };
    // fromDate and toDate are only read once on mount (stable initial values)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dispatch]);


    // ── Map API response → table rows ───────────────────────────────────────────
    const rows: RetailInvoiceRow[] = useMemo(() => {
        const baseList = pendingInvoice
            ? [pendingInvoice, ...retailInvoiceList.filter((i) => i.SalesID !== pendingInvoice.SalesID)]
            : retailInvoiceList;
        return baseList.map((item, index) => ({
            id: item.SalesID,
            slNo: index + 1,
            invoiceNo: item.SalesNo,
            invoiceDate: item.SalesDate,
            customer: item.CustomerName,
            amount: item.NetAmount,
            createdBy: item.CreatedBy,
            status: item.Approve,
            approvedBy: item.ApprovedBY,
        }));
    }, [retailInvoiceList, pendingInvoice]);

    // ── Handlers ────────────────────────────────────────────────────────────────
    const handleSearch = useCallback(() => {
        dispatch(
            fetchRetailInvoices({
                fromDate,
                toDate,
                ...(selectedCustomerId !== null && { customerId: selectedCustomerId }),
            })
        );
    }, [dispatch, fromDate, toDate, selectedCustomerId]);

    const handleEdit = useCallback((row: RetailInvoiceRow) => {
        setEditInvoiceId(row.id); // row.id = SalesID
        setShowCreate(true);
    }, []);

    // Row action just opens the confirmation dialog
    const handleDelete = useCallback((row: RetailInvoiceRow) => {
        setDeleteTarget(row);
    }, []);

    const handleConfirmDelete = useCallback(async () => {
        if (!deleteTarget) return;
        try {
            await dispatch(deleteRetailInvoice({ invoiceId: deleteTarget.id })).unwrap();
            dispatch(clearDeleteRetailInvoice());
            toast.success(`Invoice ${deleteTarget.invoiceNo} deleted successfully!`, {
                style: {
                    background: "#097969",
                    color: "white",
                    border: "1px solid #d97706",
                },
            });
            // Drop the optimistic copy if it's the one just deleted
            setPendingInvoice((p) => (p?.SalesID === deleteTarget.id ? null : p));
            setDeleteTarget(null);
            dispatch(
                fetchRetailInvoices({
                    fromDate,
                    toDate,
                    ...(selectedCustomerId !== null && { customerId: selectedCustomerId }),
                })
            );
        } catch (err: unknown) {
            toast.error(typeof err === "string" ? err : "Failed to delete invoice. Please try again.");
        }
    }, [dispatch, deleteTarget, fromDate, toDate, selectedCustomerId]);

    const handlePdf = useCallback((row: RetailInvoiceRow) => {
        console.log("Download PDF for invoice", row);
    }, []);

    const handleView = useCallback((row: RetailInvoiceRow) => {
        console.log("View invoice items", row);
    }, []);

    // ── Columns ─────────────────────────────────────────────────────────────────
    const columns: Column<RetailInvoiceRow>[] = useMemo(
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

    if (showCreate) {
        return (
            <CreateRetailInvoice
                key={editInvoiceId ?? "new"}
                invoiceId={editInvoiceId ?? undefined}
                onBack={() => {
                    setShowCreate(false);
                    setEditInvoiceId(null);
                }}
                onSaveSuccess={handleSaveSuccess}
                onUpdateSuccess={handleUpdateSuccess}
            />
        );
    }

    return (
        <>
            <PageHeader
                title="RETAIL INVOICE"
                subtitle="Details"
                icon={<FileText size={16} className="text-white" />}
                createButtonLabel="CREATE RETAIL INVOICE"
                onCreateClick={() => {
                    setEditInvoiceId(null);
                    setShowCreate(true);
                }}
            />

            <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#0d1117]">
                <PageFilters
                    fromDate={fromDate}
                    setFromDate={setFromDate}
                    toDate={toDate}
                    setToDate={setToDate}
                    selectedItem={selectedCustomerId !== null ? String(selectedCustomerId) : ""}
                    setSelectedItem={(v: string) => setSelectedCustomerId(v ? Number(v) : null)}
                    items={customers ?? []}
                    itemsLoading={customersLoading}
                    label="Customer"
                    icon={<User size={10} />}
                    idKey="CustomerID"
                    nameKey="CustomerName"
                    loading={retailInvoiceListLoading}
                    onSearch={handleSearch}
                />

                <DataTable
                    columns={columns}
                    rows={rows}
                    rowKey="id"
                    loading={retailInvoiceListLoading}
                    error={retailInvoiceListError}
                    rowHeight={40}
                    headerRowHeight={60}
                />
            </div>

            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !deleteRetailInvoiceLoading) setDeleteTarget(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete retail invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Invoice{" "}
                            <span className="font-semibold text-[#004687] dark:text-blue-400">
                                {deleteTarget?.invoiceNo}
                            </span>{" "}
                            will be permanently deleted. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleteRetailInvoiceLoading} className="cursor-pointer">
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={deleteRetailInvoiceLoading}
                            onClick={(e) => {
                                e.preventDefault(); // keep the dialog open until the API call finishes
                                handleConfirmDelete();
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                        >
                            {deleteRetailInvoiceLoading ? "Deleting…" : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

export default RetailInvoice;
