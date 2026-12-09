"use client";

import { useState, useMemo, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
    fetchAllServiceBillSales,
    ServiceBillSale,
} from "../../store/features/inventory/sales/salesServiceBillSlice";
import { type Column } from "react-data-grid";
import { DataTable, ActionsCell, FilterHeader, StatusBadge } from "../../common/DataTable";
import { PageFilters } from "../../common/PageFilters";
import { PageHeader } from "../../common/PageHeader";
import {
    FileText,
    User,
    FileDown,
    CreditCard,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Toaster } from "sonner";
import CreateSalesServiceBill from "../../components/CreateSalesServiceBill";

// ─── Types ────────────────────────────────────────────────────────────────────
type ServiceBillRow = {
    id: number;
    docNo: string;
    docDate: string;
    customer: string;
    custRefDate: string;
    custRefNo: string;
    paymentType: string;
    amount: number;
    status: string;
    approvedBy: string;
    createdDate: string;
    createdBy: string;
    approvedDate: string;
};

// ─── PDF Action Button ────────────────────────────────────────────────────────
function PdfCell({ row }: { row: any }) {
    // mark row as used to avoid unused variable warning
    void row;
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-lg hover:bg-[#004687]/10 text-[#004687] cursor-pointer"
                >
                    <FileDown size={13} />
                </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">Download PDF</TooltipContent>
        </Tooltip>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
const SalesServiceBill = () => {
    const today = new Date().toISOString().split("T")[0];
    const oneMonthAgo = (() => { const d = new Date(); d.setMonth(d.getMonth() - 1); return d.toISOString().split("T")[0]; })();

    const [showCreate, setShowCreate] = useState(false);
    // null → create mode, number → edit the service bill with that ID
    const [editingBillId, setEditingBillId] = useState<number | null>(null);
    const [fromDate, setFromDate] = useState(oneMonthAgo);
    const [toDate, setToDate] = useState(today);
    const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

    const dispatch = useDispatch<AppDispatch>();
    const { serviceBillSales, serviceBillSalesLoading } = useSelector(
        (state: RootState) => state.salesServiceBill
    );

    // Format yyyy-mm-dd → dd-mm-yyyy for the API
    const formatForApi = (iso: string) => {
        const [y, m, d] = iso.split("-");
        return `${d}-${m}-${y}`;
    };

    useEffect(() => {
        dispatch(
            fetchAllServiceBillSales({
                fromDate: formatForApi(fromDate),
                toDate: formatForApi(toDate),
            })
        );
    }, [fromDate, toDate]);

    const rows: ServiceBillRow[] = useMemo(() =>
        serviceBillSales.map((b: ServiceBillSale) => ({
            id: b.ServiceBillID,
            docNo: b.InvoiceNo,
            docDate: b.InvoiceDate,
            customer: b.Customer,
            custRefDate: b.CustRefDate ?? "",
            custRefNo: b.CustRefNo,
            paymentType: b.PaymentType,
            amount: b.TotalAmt,
            status: b.Cancelled ? "Cancelled" : b.Approve,
            approvedBy: b.ApprovedBy,
            createdDate: b.CreatedDate,
            createdBy: b.Username,
            approvedDate: b.ApprovedDate,
        })),
        [serviceBillSales]
    );

    // Derive unique customers from loaded data for the filter combobox
    const customerOptions = useMemo(() => {
        const seen = new Set<string>();
        return serviceBillSales
            .filter((b) => { if (seen.has(b.Customer)) return false; seen.add(b.Customer); return true; })
            .map((b) => ({ label: b.Customer, value: b.ServiceBillID }));
    }, [serviceBillSales]);

    const filteredRows = useMemo(() =>
        selectedCustomerId === null
            ? rows
            : rows.filter((r) => r.id === selectedCustomerId || customerOptions.find(c => c.value === selectedCustomerId)?.label === r.customer),
        [rows, selectedCustomerId, customerOptions]
    );
    // ── Columns ─────────────────────────────────────────────────────────────────
    const columns: Column<ServiceBillRow>[] = useMemo(() => [
        {
            key: "docNo",
            name: "Doc No",
            width: 160,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-white">{row.docNo}</span>
            ),
        },
        {
            key: "docDate",
            name: "Date",
            width: 120,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <span className="text-[12px] text-slate-500 dark:text-white">{row.docDate}</span>
            ),
        },
        {
            key: "customer",
            name: "Customer",
            width: 200,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#004687]/10 flex items-center justify-center shrink-0">
                        <User size={11} className="text-[#004687] dark:text-white" />
                    </div>
                    <span className="text-[12px] font-medium text-slate-700 dark:text-white truncate">{row.customer}</span>
                </div>
            ),
        },
        {
            key: "custRefDate",
            name: "Cust Ref Date",
            width: 140,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <span className="text-[12px] text-slate-500 dark:text-white">
                    {row.custRefDate || <span className="text-slate-300">—</span>}
                </span>
            ),
        },
        {
            key: "custRefNo",
            name: "Cust Ref No",
            width: 120,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <span className="text-[12px] font-mono text-slate-600 dark:text-white">
                    {row.custRefNo || <span className="text-slate-300">—</span>}
                </span>
            ),
        },
        {
            key: "paymentType",
            name: "Payment Type",
            width: 130,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <div className="flex items-center gap-1.5">
                    <CreditCard size={11} className="text-slate-400 dark:text-slate-300 shrink-0" />
                    <span className="text-[12px] text-slate-600 dark:text-white">{row.paymentType}</span>
                </div>
            ),
        },
        {
            key: "amount",
            name: "Amount",
            width: 130,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <span className="text-[12px] font-semibold text-slate-800 dark:text-white tabular-nums">
                    ₹{row.amount.toLocaleString("en-IN", { minimumFractionDigits: 4 })}
                </span>
            ),
        },
        {
            key: "status",
            name: "Status",
            width: 120,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => <StatusBadge label={row.status} />,
        },
        {
            key: "approvedBy",
            name: "Approved By",
            width: 120,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <span className="text-[12px] font-medium text-slate-700 dark:text-white">
                    {row.approvedBy || <span className="text-slate-300">—</span>}
                </span>
            ),
        },
        {
            key: "createdDate",
            name: "Created Date",
            width: 130,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <span className="text-[12px] text-slate-500 dark:text-white">{row.createdDate}</span>
            ),
        },
        {
            key: "createdBy",
            name: "Created By",
            width: 120,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <span className="text-[12px] text-slate-600 dark:text-white font-medium">{row.createdBy}</span>
            ),
        },
        {
            key: "approvedDate",
            name: "Approved Date",
            width: 130,
            renderHeaderCell: (props: any) => (
                <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
            ),
            renderCell: ({ row }) => (
                <span className="text-[12px] text-slate-500 dark:text-white">
                    {row.approvedDate || <span className="text-slate-300">—</span>}
                </span>
            ),
        },
        {
            key: "actions",
            name: "Actions",
            width: 130,
            renderCell: ({ row }) => (
                <div className="flex items-center">
                    <ActionsCell
                        row={row}
                        onView={() => {}}
                        onEdit={() => { setEditingBillId(row.id); setShowCreate(true); }}
                        onDelete={() => {}}
                    />
                    <PdfCell row={row} />
                </div>
            ),
        },
    ], []);

    if (showCreate) {
        const isEditing = editingBillId !== null;
        return <CreateSalesServiceBill
            // key forces a clean remount when switching between create / different bills
            key={isEditing ? `edit-${editingBillId}` : "create"}
            serviceBillId={editingBillId ?? undefined}
            onBack={() => { setShowCreate(false); setEditingBillId(null); }}
            onSaved={() => {
                if (isEditing) {
                    // Keep the user's current filters; just reload the list.
                    dispatch(fetchAllServiceBillSales({
                        fromDate: formatForApi(fromDate),
                        toDate: formatForApi(toDate),
                    }));
                } else {
                    const todayStr = new Date().toISOString().split("T")[0];
                    dispatch(fetchAllServiceBillSales({
                        fromDate: formatForApi(fromDate),
                        toDate: formatForApi(todayStr),
                    }));
                    setToDate(todayStr);
                }
                setShowCreate(false);
                setEditingBillId(null);
            }}
        />;
    }

    return (
        <>
            <Toaster richColors position="top-right" />
            <PageHeader
                title="SERVICE BILL"
                subtitle="Overview"
                icon={<FileText size={16} className="text-white" />}
                createButtonLabel="CREATE NEW SERVICE BILL"
                onCreateClick={() => { setEditingBillId(null); setShowCreate(true); }}
            />

            <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#0d1117]">
                <PageFilters
                    fromDate={fromDate}
                    setFromDate={setFromDate}
                    toDate={toDate}
                    setToDate={setToDate}
                    selectedItem={selectedCustomerId !== null ? String(selectedCustomerId) : ""}
                    setSelectedItem={(v: string) => setSelectedCustomerId(v ? Number(v) : null)}
                    items={customerOptions}
                    itemsLoading={serviceBillSalesLoading}
                    label="Customer"
                    icon={<User size={10} />}
                    idKey="value"
                    nameKey="label"
                    loading={serviceBillSalesLoading}
                    onSearch={() => {}}
                />

                <DataTable
                    columns={columns}
                    rows={filteredRows}
                    rowKey="id"
                    rowHeight={40}
                    headerRowHeight={60}
                    loading={serviceBillSalesLoading}
                />
            </div>
        </>
    );
};

export default SalesServiceBill;
