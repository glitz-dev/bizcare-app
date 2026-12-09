"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import type { Column } from "react-data-grid";

import { DataTable, FilterHeader, StatusBadge, ActionsCell } from "./../../common/DataTable";
import { PageFilters } from "./../../common/PageFilters";
import { PageHeader } from "./../../common/PageHeader";
import CreatePurchaseOrderForm from "@/components/Createpurchaseorderform";

import {
    fetchPurchaseOrders,
    fetchItems,
    fetchSelectedPO,
    clearSelectedPO,
    deletePurchaseOrder,
    type SelectedPO,
} from "@/store/features/inventory/procurement/purchaseOrderSlice";

import { ClipboardList, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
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

export default function PurchaseOrder() {
    // ─── View State ───────────────────────────────────────────────────────
    const [showCreateForm, setShowCreateForm] = useState(false);

    // ─── Filter State ─────────────────────────────────────────────────────
    const [fromDate, setFromDate] = useState(getOneMonthAgo());
    const [toDate, setToDate] = useState(getToday());
    const [selectedItem, setSelectedItem] = useState("");
    const [localRows, setLocalRows] = useState<any[]>([]);
    const [editingPO, setEditingPO] = useState<SelectedPO | null>(null);

    // ─── Delete State ─────────────────────────────────────────────────────
    const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

    const dispatch = useDispatch<AppDispatch>();
    const { selectedPO, selectedPOLoading, deletePurchaseOrderLoading } = useSelector(
        (state: RootState) => state.purchaseOrder
    );

    useEffect(() => {
        if (selectedPO) {
            setEditingPO(selectedPO);
            setShowCreateForm(true);
        }
    }, [selectedPO]);

    const handleEdit = useCallback((row: any) => {
        if (!row.OrderID) {
            console.warn("No OrderID on row", row);
            return;
        }
        dispatch(fetchSelectedPO({ orderID: row.OrderID }));
    }, [dispatch]);

    // ─── Delete Handlers ──────────────────────────────────────────────────
    const handleDeleteClick = useCallback((row: any) => {
        if (!row.OrderID) {
            console.warn("No OrderID on row", row);
            return;
        }
        setDeleteTarget(row);
    }, []);

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await dispatch(
                deletePurchaseOrder({ orderID: deleteTarget.OrderID })
            ).unwrap();
            // the slice already removes the row from purchaseOrders; do the same for locally added rows
            setLocalRows((prev) => prev.filter((r) => r.OrderID !== deleteTarget.OrderID));
            toast.success(`Purchase order ${deleteTarget.orderNo} deleted`, {
                style: {
                    background: "#16a34a", // green-600
                    color: "#ffffff",
                    border: "1px solid #15803d", // green-700
                },
            });
        } catch (message) {
            // message comes straight from the API, e.g. "Approved Bill. Cant Delete..."
            toast.error(
                typeof message === "string" ? message : "Failed to delete purchase order",
                {
                    style: {
                        background: "#dc2626", // red-600
                        color: "#ffffff",
                        border: "1px solid #b91c1c", // red-700
                    },
                }
            );
        } finally {
            setDeleteTarget(null);
        }
    };

    const handleFormClose = () => {
        setShowCreateForm(false);
        setEditingPO(null);
        dispatch(clearSelectedPO());
    };

    // ─── Redux State ──────────────────────────────────────────────────────
    const {
        purchaseOrders,
        loading,
        error,
        items,
        itemsLoading,
    } = useSelector((state: RootState) => state.purchaseOrder);

    // ─── Helpers ──────────────────────────────────────────────────────────────────
    function getOneMonthAgo(): string {
        const date = new Date();
        date.setMonth(date.getMonth() - 1);
        return date.toISOString().split("T")[0];
    }

    function getToday(): string {
        return new Date().toISOString().split("T")[0];
    }

    // ─── Handlers ─────────────────────────────────────────────────────────
    const handleSearch = useCallback(() => {
        setLocalRows([]);
        dispatch(
            fetchPurchaseOrders({
                fromDate,
                toDate,
                rowsPerPage: 25,
                currentPage: 1,
                searchStr: "",
                itemid: selectedItem || undefined,
            })
        );
    }, [dispatch, fromDate, toDate, selectedItem]);

    const handleCreateNew = () => {
        setShowCreateForm(true);
        setEditingPO(null);
    };

    const handleFormSubmit = (data: any) => {
        setLocalRows((prev) => {
            if (data.OrderID && editingPO) {
                return prev.map((r) => r.OrderID === data.OrderID ? data : r);
            }
            return [data, ...prev];
        });
        setEditingPO(null);
        dispatch(clearSelectedPO());
        setShowCreateForm(false);
        handleSearch();
    };

    const handleView = (row: any) => {
        console.log("👁️ View Items for:", row.orderNo);
    };

    // ─── Columns ──────────────────────────────────────────────────────────
    const columns: Column<any>[] = useMemo(
        () => [
            {
                key: "actions",
                name: "Actions",
                width: 120,
                renderCell: ({ row }) => (
                    <div className="flex items-center gap-1">
                        <ActionsCell row={row} onView={handleView} onEdit={handleEdit} />
                        <button
                            type="button"
                            title="Delete"
                            onClick={() => handleDeleteClick(row)}
                            className="p-1.5 rounded-md text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                        >
                            <Trash2 size={15} />
                        </button>
                    </div>
                ),
            },
            { key: "orderNo", name: "Order No.", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 110 },
            { key: "orderDate", name: "Order Date", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 110 },
            { key: "document", name: "Document", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 130 },
            { key: "party", name: "Party", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 140 },
            { key: "store", name: "Store", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 90 },
            { key: "amount", name: "Amount", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 100 },
            { key: "indentNos", name: "Indent Nos.", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 130 },
            { key: "salesOrder", name: "SalesOrder", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 130 },
            {
                key: "status",
                name: "Status",
                renderHeaderCell: (props: any) => <FilterHeader {...props} />,
                renderCell: ({ row }) => <StatusBadge label={row.status} />,
                width: 110,
            },
            { key: "custCod", name: "Cust. Cod.", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 100 },
            { key: "createdD", name: "Created D.", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 110 },
            { key: "approved", name: "Approved", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 110 },
            { key: "complete", name: "Complete", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 100 },
            { key: "prepared", name: "Prepared", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 100 },
            { key: "approved2", name: "Approved", renderHeaderCell: (props: any) => <FilterHeader {...props} />, width: 100 },
        ],
        [handleEdit, handleView, handleDeleteClick]
    );

    // ─── Load Items for dropdown (once) ─────────────────────────────────────
    useEffect(() => {
        if (items.length === 0) {
            dispatch(fetchItems());
        }
    }, [dispatch, items.length]);

    // ─── Initial load of Purchase Orders ────────────────────────────────────
    useEffect(() => {
        dispatch(
            fetchPurchaseOrders({
                fromDate,
                toDate,
                rowsPerPage: 25,
                currentPage: 1,
                searchStr: "",
                itemid: selectedItem || undefined,
            })
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ─── Conditional Render ───────────────────────────────────────────────
    if (selectedPOLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-7 h-7 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                    <p className="text-[13px] text-slate-400 font-medium">Loading purchase order…</p>
                </div>
            </div>
        );
    }

    if (showCreateForm) {
        return (
            <CreatePurchaseOrderForm
                onClose={handleFormClose}
                onSubmit={handleFormSubmit}
                editData={editingPO}
            />
        );
    }

    return (
        <>
            <PageHeader
                title="PURCHASE ORDER"
                subtitle="List"
                icon={<ClipboardList size={16} className="text-white" />}
                createButtonLabel="CREATE NEW PURCHASE ORDER"
                onCreateClick={handleCreateNew}
            />

            <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#161b22]">
                <PageFilters
                    fromDate={fromDate}
                    setFromDate={setFromDate}
                    toDate={toDate}
                    setToDate={setToDate}
                    selectedItem={selectedItem}
                    setSelectedItem={setSelectedItem}
                    items={items}
                    itemsLoading={itemsLoading}
                    loading={loading}
                    onSearch={handleSearch}
                />

                <DataTable
                    columns={columns}
                    rows={[...localRows, ...purchaseOrders]}
                    rowKey="orderNo"
                    loading={loading}
                    error={error}
                    rowHeight={42}
                    headerRowHeight={58}
                />
            </div>

            {/* ─── Delete confirmation ─── */}
            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open && !deletePurchaseOrderLoading) setDeleteTarget(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete purchase order?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Purchase order <b>{deleteTarget?.orderNo}</b> will be permanently
                            deleted. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deletePurchaseOrderLoading}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={deletePurchaseOrderLoading}
                            onClick={(e) => {
                                e.preventDefault(); // keep the dialog open until the API responds
                                handleConfirmDelete();
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                        >
                            {deletePurchaseOrderLoading ? "Deleting…" : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
