import { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { AppDispatch, RootState } from "@/store";
import {
    X,
    Plus,
    Trash2,
    ClipboardList,
    Save,
    RotateCcw,
    ChevronDown,
    FileText,
    ShoppingCart,
    CalendarDays,
    Star,
    BarChart2,
    AtSign,
    MapPin,
    Receipt,
    MessageSquare,
    ScrollText,
    Hash,
    Building2,
    ReceiptText,
    Warehouse,
    Landmark,
    ShieldCheck,
    Percent,
    Tag,
    RefreshCw,
    PackageX,
    SlidersHorizontal,
    Eye,
} from "lucide-react";
import { PageHeader } from "@/common/PageHeader";

import { DataTable } from "../common/DataTable";
import type { Column } from "react-data-grid";
import {
    fetchAllInvoiceTaxTypes,
    fetchAllSuppliers,
    fetchBaseCurrency,
    fetchDefaultStore,
    fetchImportInvoiceTaxTypeDetails,
    fetchInvoiceTaxTypeDetails,
    fetchPurchaseOrderDocuments,
    fetchRemainingIndentsForPO,
    fetchSelectedIndentItems,
    fetchSelectedIndentForPR,
    fetchStores,
    RemainingIndent,
    SelectedIndentItem,
    SelectedIndentForPR,
    fetchItemDetailsForOpeningStock,
    savePurchaseOrder,
    updatePurchaseOrder,
    clearSelectedPO,
    fetchItemUnits,
    type ItemUnit,
    SelectedPO,
    fetchPreviousPurchaseDetails,
    clearPreviousPurchaseDetails,
    type PreviousPurchaseDetail,
} from "@/store/features/inventory/procurement/purchaseOrderSlice";
import { useDispatch, useSelector } from "react-redux";
import {
    fetchItemCategories,
    fetchItemSubCategories,
} from "@/store/features/inventory/procurement/procurementSlice";
import { toast } from "sonner";
import POIndentTable from "./POIndentTable";

// ─── Types ────────────────────────────────────────────────────────────────────

interface IndentItem {
    id: number;
    itemCode: string;
    item: string;
    spec: string;
    indQty: number;
    pendingQty: number;
    unit: string;
    reqDate: string;
    indentNo: string;
}

// ─── Mock indent data keyed by indent number ──────────────────────────────────
const INDENT_DATA: Record<string, IndentItem[]> = {
    "IND-001": [
        { id: 1, itemCode: "ITM-101", item: "Hex Bolt M10", spec: "SS 304", indQty: 200, pendingQty: 200, unit: "PCS", reqDate: "2025-05-01", indentNo: "IND-001" },
        { id: 2, itemCode: "ITM-102", item: "Flat Washer M10", spec: "GI", indQty: 400, pendingQty: 300, unit: "PCS", reqDate: "2025-05-01", indentNo: "IND-001" },
        { id: 3, itemCode: "ITM-103", item: "Hex Nut M10", spec: "SS 304", indQty: 200, pendingQty: 150, unit: "PCS", reqDate: "2025-05-02", indentNo: "IND-001" },
    ],
    "IND-002": [
        { id: 4, itemCode: "ITM-201", item: "PVC Pipe 1\"", spec: "IS 4985", indQty: 50, pendingQty: 50, unit: "MTR", reqDate: "2025-05-10", indentNo: "IND-002" },
        { id: 5, itemCode: "ITM-202", item: "Ball Valve 1\"", spec: "PN16", indQty: 10, pendingQty: 10, unit: "NOS", reqDate: "2025-05-10", indentNo: "IND-002" },
    ],
};


// ─── Complete POItem interface matching all 36 table columns ─────────────────

interface POItem {
    id: number;
    // Column 2–5
    barcode: string;
    ItemCode: string;
    Hsn: string;
    ItemName: string;
    spec: string;
    // Column 6–9
    IndentQty: number;
    Quantity: number;
    billQty: number;
    PurchaseRate: number;
    // Column 10–13
    RequiredDate: string;
    Unit: string;
    BillUnit: string;
    um: string;
    // Column 14–15
    sales: string;
    mrp: number;
    // Column 16–19 (some are computed)
    netPriceRate: number;
    discountPercent: number;
    discountAmount: number;
    grossAmount: number;
    // Column 20–23
    gstCategory: string;
    taxPercent: number;
    taxRate: number;
    netAmount: number;
    // Column 24–27 (tax split percentages)
    cgstPercent: number;
    sgstPercent: number;
    igstPercent: number;
    utgstPercent: number;
    // Column 28–30 (other taxes)
    vat: number;
    cessPercent: number;
    // Column 31–36 (computed amounts)
    sgstAmount: number;
    cgstAmount: number;
    igstAmount: number;
    utgstAmount: number;
    vatAmount: number;
    cessAmount: number;
    // Column 36
    previousPurchases: string;
    ItemID: number;
    // ── Indent linkage fields (stored per-item so multi-indent works) ──
    IndentDetailID: number | null;
    IndentMasterID: number | null;
    IndentNo: string;
    BatchID: number;
}

// ─── Helper: round to 2 decimals (removes floating-point noise) ──────────────

const r2 = (n: number): number => Math.round(((n || 0) + Number.EPSILON) * 100) / 100;

// ─── Helper: derive computed fields ──────────────────────────────────────────

function computeItem(item: POItem): POItem {
    const baseAmount = (item.Quantity || 0) * (item.netPriceRate || 0);
    const discountAmount = r2(baseAmount * ((item.discountPercent || 0) / 100));
    const grossAmount = r2(baseAmount - discountAmount);
    const taxRate = r2(grossAmount * ((item.taxPercent || 0) / 100));
    const netAmount = r2(grossAmount + taxRate);
    const sgstAmount = r2(grossAmount * ((item.sgstPercent || 0) / 100));
    const cgstAmount = r2(grossAmount * ((item.cgstPercent || 0) / 100));
    const igstAmount = r2(grossAmount * ((item.igstPercent || 0) / 100));
    const utgstAmount = r2(grossAmount * ((item.utgstPercent || 0) / 100));
    const vatAmount = r2(grossAmount * ((item.vat || 0) / 100));
    const cessAmount = r2(grossAmount * ((item.cessPercent || 0) / 100));

    return {
        ...item,
        discountAmount,
        grossAmount,
        taxRate,
        netAmount,
        sgstAmount,
        cgstAmount,
        igstAmount,
        utgstAmount,
        vatAmount,
        cessAmount,
    };
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const fieldCls =
    "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg " +
    "focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 " +
    "placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark]";

const textareaCls =
    "w-full px-3 py-2 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg resize-none " +
    "focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 " +
    "placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all";

const cellInputCls =
    "h-7 w-full px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 " +
    "focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500";

// ─── Section card (gradient header, same look as Purchase Return) ─────────────

function SectionCard({
    icon,
    title,
    action,
    children,
}: {
    icon: React.ReactNode;
    title: string;
    action?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                        {icon}
                    </div>
                    <span className="text-[13px] font-semibold text-white uppercase tracking-wide">
                        {title}
                    </span>
                </div>
                {action}
            </div>
            {children}
        </div>
    );
}

// ─── Field Components ─────────────────────────────────────────────────────────

function Label({
    children,
    icon,
}: {
    children: React.ReactNode;
    icon?: React.ReactNode;
}) {
    return (
        <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
            {icon && <span className="text-[#004687] dark:text-blue-400">{icon}</span>}
            {children}
        </label>
    );
}

function Input({
    placeholder,
    value,
    onChange,
    readOnly,
    type = "text",
    className = "",
}: {
    placeholder?: string;
    value?: string;
    onChange?: (v: string) => void;
    readOnly?: boolean;
    type?: string;
    className?: string;
}) {
    return (
        <input
            type={type}
            placeholder={placeholder}
            value={value}
            readOnly={readOnly}
            onChange={(e) => onChange?.(e.target.value)}
            className={`${fieldCls} read-only:bg-slate-50 dark:read-only:bg-slate-800/50 read-only:text-slate-400 dark:read-only:text-slate-500 ${className}`}
        />
    );
}

function SelectField({
    placeholder,
    options,
    value,
    onChange,
}: {
    placeholder: string;
    options?: string[];
    value?: string;
    onChange?: (v: string) => void;
}) {
    return (
        <div className="relative">
            <select
                value={value ?? ""}
                onChange={(e) => onChange?.(e.target.value)}
                className={`${fieldCls} pr-8 appearance-none`}
            >
                <option value="" disabled>
                    {placeholder}
                </option>
                {options?.map((o) => (
                    <option key={o} value={o}>
                        {o}
                    </option>
                ))}
            </select>
            <ChevronDown
                size={13}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
            />
        </div>
    );
}

// ─── Reusable cell components ─────────────────────────────────────────────────

function TextCell({
    value,
    placeholder,
    onChange,
    minWidth = "min-w-[90px]",
}: {
    value: string;
    placeholder?: string;
    onChange: (v: string) => void;
    minWidth?: string;
}) {
    return (
        <td className={`px-1 py-1.5 ${minWidth}`}>
            <input
                className={cellInputCls}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        </td>
    );
}

function NumberCell({
    value,
    onChange,
    readOnly = false,
    minWidth = "min-w-[70px]",
}: {
    value: number;
    onChange?: (v: number) => void;
    readOnly?: boolean;
    minWidth?: string;
}) {
    return (
        <td className={`px-1 py-1.5 ${minWidth}`}>
            <input
                type="number"
                readOnly={readOnly}
                className={`${cellInputCls} text-right ${readOnly ? "bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 cursor-default" : ""}`}
                placeholder="0"
                value={value || ""}
                onChange={(e) => onChange?.(parseFloat(e.target.value) || 0)}
            />
        </td>
    );
}

function ReadonlyCell({
    value,
    minWidth = "min-w-[80px]",
    highlight = false,
}: {
    value: string | number;
    minWidth?: string;
    highlight?: boolean;
}) {
    const display =
        typeof value === "number"
            ? value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : value;
    return (
        <td className={`px-2 py-1.5 text-right text-[12px] tabular-nums ${minWidth} ${highlight
            ? "font-semibold text-[#004687] dark:text-blue-400"
            : "font-medium text-slate-500 dark:text-slate-400"
            }`}>
            {display}
        </td>
    );
}

function BillUnitCell({
    value,
    itemUnits,
    onChange,
}: {
    value: string;
    itemUnits: ItemUnit[];
    onChange: (v: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState(value);
    const inputRef = useRef<HTMLInputElement>(null);
    const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

    useEffect(() => {
        setSearch(value);
    }, [value]);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const handleFocus = () => {
        if (inputRef.current) {
            const rect = inputRef.current.getBoundingClientRect();
            setDropdownStyle({
                position: "fixed",
                top: rect.bottom + 2,
                left: rect.left,
                width: rect.width < 140 ? 140 : rect.width,
                zIndex: 9999,
            });
        }
        setOpen(true);
    };

    const filtered = itemUnits.filter((u) =>
        u.ItemUnitName.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <td className="px-1 py-1.5 min-w-[90px]">
            <input
                ref={inputRef}
                className={cellInputCls}
                placeholder="Bill Unit"
                value={search}
                onChange={(e) => {
                    setSearch(e.target.value);
                    setOpen(true);
                }}
                onFocus={handleFocus}
            />
            {open && filtered.length > 0 && createPortal(
                <div
                    style={dropdownStyle}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg max-h-48 overflow-y-auto"
                >
                    {filtered.map((u) => (
                        <div
                            key={u.UnitID}
                            className="px-3 py-1.5 text-[12px] text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-blue-900/30 cursor-pointer"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                onChange(u.ItemUnitName);
                                setSearch(u.ItemUnitName);
                                setOpen(false);
                            }}
                        >
                            {u.ItemUnitName}
                        </div>
                    ))}
                </div>,
                document.body
            )}
        </td>
    );
}

// ─── Table header definitions ─────────────────────────────────────────────────

const PO_COLUMNS: { label: string; required?: boolean }[] = [
    { label: "SI No." },
    { label: "Barcode" },
    { label: "Item Code" },
    { label: "Hsn" },
    { label: "Item", required: true },
    { label: "Spec" },
    { label: "IND. Qty" },
    { label: "Quantity", required: true },
    { label: "Bill Qty" },
    { label: "P.Rate", required: true },
    { label: "Req Date" },
    { label: "P.Unit" },
    { label: "Bill Unit" },
    { label: "UM" },
    { label: "Sales" },
    { label: "MRP" },
    { label: "Net P.Rate" },
    { label: "Discount %" },
    { label: "Discount Amt" },   // computed
    { label: "Gross Amount" },   // computed
    { label: "GST Category" },
    { label: "Tax %" },
    { label: "Tax Rate" },       // computed
    { label: "Net Amount" },     // computed
    { label: "CGST %" },
    { label: "SGST %" },
    { label: "IGST %" },
    { label: "UTGST %" },
    { label: "VAT %" },
    { label: "CESS %" },
    { label: "SGST Amt" },       // computed
    { label: "CGST Amt" },       // computed
    { label: "IGST Amt" },       // computed
    { label: "UTGST Amt" },      // computed
    { label: "VAT Amt" },        // computed
    { label: "CESS Amt" },       // computed
    { label: "Previous Purchases" },
    { label: "" },               // delete action
];

// ─── Purchase History Modal ───────────────────────────────────────────────────

interface PurchaseHistoryModalProps {
    open: boolean;
    onClose: () => void;
    itemName: string;
    rows: PreviousPurchaseDetail[];
    loading: boolean;
    error: string | null;
}

function PurchaseHistoryModal({
    open,
    onClose,
    itemName,
    rows,
    loading,
    error,
}: PurchaseHistoryModalProps) {
    if (!open) return null;

    const headers = [
        { label: "Sl No.", align: "text-center" },
        { label: "Date", align: "text-left" },
        { label: "Inv No.", align: "text-left" },
        { label: "Supplier", align: "text-left" },
        { label: "Item", align: "text-left" },
        { label: "Rate", align: "text-right" },
        { label: "Unit", align: "text-left" },
        { label: "Qty.", align: "text-right" },
    ];

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
            onClick={onClose}
        >
            <div
                className="bg-white dark:bg-slate-900 dark:border dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden flex flex-col"
                style={{ minWidth: 560, maxWidth: 900, width: "90%", maxHeight: "85vh" }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff]">
                    <div className="flex items-center gap-3">
                        <div
                            className="flex items-center justify-center rounded-lg flex-shrink-0"
                            style={{ width: 32, height: 32, background: "rgba(255,255,255,0.15)" }}
                        >
                            <Eye size={16} color="#fff" />
                        </div>
                        <div>
                            <p className="text-white font-medium text-[13px] tracking-widest uppercase">
                                Purchase History
                            </p>
                            {itemName && (
                                <p className="text-white/60 text-[11px] mt-0.5">{itemName}</p>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex items-center justify-center rounded-lg transition-colors"
                        style={{ width: 28, height: 28, background: "rgba(255,255,255,0.12)" }}
                    >
                        <X size={13} color="#fff" />
                    </button>
                </div>

                {/* Body */}
                <div className="overflow-auto flex-1">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-14 gap-2.5">
                            <div className="w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                            <p className="text-[13px] text-slate-400 font-medium">
                                Loading purchase history…
                            </p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center py-14 gap-1.5">
                            <div className="w-9 h-9 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mb-1">
                                <X size={16} color="#E24B4A" />
                            </div>
                            <p className="text-[13px] font-medium text-red-500">Something went wrong</p>
                            <p className="text-[12px] text-slate-400">{error}</p>
                        </div>
                    ) : (
                        <table className="w-full border-collapse text-[12px]">
                            <thead>
                                <tr className="bg-[#004687]/5 dark:bg-blue-900/20">
                                    {headers.map((h) => (
                                        <th
                                            key={h.label}
                                            className={`px-4 py-2.5 ${h.align} font-medium whitespace-nowrap text-[#004687]/70 dark:text-blue-300/80 border-b-[0.5px] border-[#004687]/10 dark:border-blue-800/30`}
                                            style={{ fontSize: 10, letterSpacing: "0.06em", textTransform: "uppercase" }}
                                        >
                                            {h.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={headers.length} className="text-center py-10 text-slate-400 text-[12px]">
                                            No previous purchases found for this item.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((r, idx) => (
                                        <tr
                                            key={`${r.InvoiceNo}-${idx}`}
                                            className="border-b border-slate-100 dark:border-slate-700 hover:bg-sky-50/50 dark:hover:bg-blue-900/30 transition-colors"
                                        >
                                            <td className="px-4 py-2.5 text-center text-slate-400 text-[11px]">{idx + 1}</td>
                                            <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200 whitespace-nowrap">{r.InvoiceDate}</td>
                                            <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200 whitespace-nowrap">{r.InvoiceNo}</td>
                                            <td className="px-4 py-2.5 text-slate-800 dark:text-slate-100 font-medium">{r.Supplier}</td>
                                            <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">{r.ItemName}</td>
                                            <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-200">{r.PurchaseRate}</td>
                                            <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">{r.Unit}</td>
                                            <td className="px-4 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-200">{r.Quantity}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface CreatePurchaseOrderFormProps {
    onClose: () => void;
    onSubmit?: (data: any) => void;
    editData?: SelectedPO | null;
}

export default function CreatePurchaseOrderForm({
    onClose,
    onSubmit,
    editData,
}: CreatePurchaseOrderFormProps) {
    const {
        purchaseOrderDocuments,
        invoiceTaxTypes,
        allInvoiceTaxTypes,
        defaultStore,
        stores,
        baseCurrency,
        suppliers,
        remainingIndents,
        selectedIndentItems,
        remainingIndentsId,
        remainingIndentsTotalCount,
        remainingIndentsLoading,
        remainingIndentsError,
        selectedIndentItemsLoading,
        selectedIndentItemsError,
        itemUnits,
        previousPurchaseDetails,
        previousPurchaseDetailsLoading,
        previousPurchaseDetailsError,
    } = useSelector((state: RootState) => state.purchaseOrder);

    const { itemCategories, itemSubCategories } = useSelector(
        (state: RootState) => state.procurement
    );

    const isEditMode = !!editData;

    // General fields
    const [orderNo, _setOrderNo] = useState(editData?.OrderNo ?? "LPO-64");

    const [orderDate] = useState(() =>
        editData?.OrderDate
            ? editData.OrderDate.split("T")[0]
            : new Date().toISOString().split("T")[0]
    );

    const [invoiceTaxType, setInvoiceTaxType] = useState(
        editData?.InvoiceTaxType ?? invoiceTaxTypes[0]?.InvoiceTaxType ?? ""
    );

    const [store, setStore] = useState(editData?.StoreName ?? defaultStore[0]?.StoreName ?? "");
    const [supplier, setSupplier] = useState(editData?.SupplierName ?? "");
    const [currency, setCurrency] = useState(editData?.Currency ?? baseCurrency[0]?.Currency ?? "Currency not specified");
    const [exchangeRate, setExchangeRate] = useState(editData?.ExRate ?? purchaseOrderDocuments[0]?.ExchRate ?? 0);
    const [category, setCategory] = useState(editData?.CategoryName ?? "");
    const [subCategory, setSubCategory] = useState(editData?.SubCategoryName ?? "");
    const [indentNo, setIndentNo] = useState("");
    const [roundOff, setRoundOff] = useState(false);
    const dispatch = useDispatch<AppDispatch>();

    // Forwarding Details state
    const [expectedDate, setExpectedDate] = useState(
        editData?.ExpectedDate ? editData.ExpectedDate.split("T")[0] : ""
    );
    const [supplierQualityIndexCE, setSupplierQualityIndexCE] = useState(0);
    const [supplierQualityIndexPC, setSupplierQualityIndexPC] = useState(10);
    const [attention, setAttention] = useState(editData?.Attention ?? "");
    const [shippingAddress, setShippingAddress] = useState(editData?.ShippingAddress ?? "");
    const [billingAddress, setBillingAddress] = useState(editData?.BillingAddress ?? "");
    const [remarks, setRemarks] = useState(editData?.Remarks ?? "");
    const [conditions, setConditions] = useState(editData?.Conditions ?? "");
    const [completed, setCompleted] = useState(editData?.Completed ?? false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        dispatch(fetchPurchaseOrderDocuments());
        dispatch(
            fetchImportInvoiceTaxTypeDetails({
                documentID: purchaseOrderDocuments[0]?.DocumentID,
            })
        );
        dispatch(
            fetchInvoiceTaxTypeDetails({
                documentID: purchaseOrderDocuments[0]?.DocumentID,
                startWith: "",
            })
        );
        dispatch(
            fetchAllInvoiceTaxTypes({
                taxMasterId: invoiceTaxTypes[0]?.InvoiceTaxTypeID,
            })
        );
        dispatch(fetchDefaultStore());
        dispatch(fetchStores());
        dispatch(fetchBaseCurrency());
        dispatch(fetchAllSuppliers());
        dispatch(fetchItemCategories({ companyId: 1, finYearId: 2 }));
        dispatch(fetchRemainingIndentsForPO());
        dispatch(fetchItemDetailsForOpeningStock());
        dispatch(fetchItemUnits());
    }, [dispatch]);

    useEffect(() => {
        if (!category) return;
        const selectedCategory = itemCategories.find(
            (c) => c.CategoryName === category
        );
        if (selectedCategory?.CategoryID) {
            setSubCategory("");
            dispatch(
                fetchItemSubCategories({
                    categoryId: Number(selectedCategory.CategoryID),
                    companyId: 1,
                    finYearId: 2024,
                })
            );
        }
    }, [category, dispatch, itemCategories]);

    useEffect(() => {
        if (itemCategories.length > 0 && !category) {
            const firstCategoryName = itemCategories[0].CategoryName;
            setCategory(firstCategoryName);
        }
    }, [itemCategories, category]);


    // Build POItems from the saved PO when opening in edit mode
    const buildItemsFromEditData = (po: SelectedPO): POItem[] =>
        po.LstPurchaseOrderDetails.map((d, idx) =>
            computeItem({
                id: Date.now() + idx,
                barcode: d.BarCode ?? "",
                ItemCode: d.ItemCode ?? "",
                Hsn: d.Hsn ?? "",
                ItemName: d.ItemName ?? "",
                spec: d.Spec ?? "",
                IndentQty: d.IndentQty ?? 0,
                Quantity: d.Quantity ?? 0,
                // FIX: fall back to Quantity if BillQty is null/0
                billQty: d.BillQty || d.Quantity || 0,
                PurchaseRate: d.PurchaseRate ?? 0,
                RequiredDate: d.RequiredDate ? d.RequiredDate.split("T")[0] : "",
                Unit: d.Unit ?? "",
                // FIX: fall back to purchase unit if BillUnit is null/empty
                BillUnit: d.BillUnit || d.Unit || "",
                um: d.Unit ?? "",
                sales: String(d.SalesRate ?? ""),
                mrp: d.Mrp ?? 0,
                netPriceRate: d.NetPRate ?? 0,
                discountPercent: d.DiscountPercentage ?? 0,
                discountAmount: d.DiscountAmount ?? 0,
                grossAmount: d.Amount ?? 0,
                gstCategory: d.GstCategoryDesc ?? "",
                taxPercent: d.TaxPercentage ?? 0,
                taxRate: d.TaxRate ?? 0,
                netAmount: d.Amount ?? 0,
                cgstPercent: d.CGSTPer ?? 0,
                sgstPercent: d.SGSTPer ?? 0,
                igstPercent: d.IGSTPer ?? 0,
                utgstPercent: d.UTGSTPer ?? 0,
                vat: d.VATPer ?? 0,
                cessPercent: d.CESSPer ?? 0,
                sgstAmount: d.SGSTAmt ?? 0,
                cgstAmount: d.CGSTAmt ?? 0,
                igstAmount: d.IGSTAmt ?? 0,
                utgstAmount: d.UTGSTAmt ?? 0,
                vatAmount: d.VATAmt ?? 0,
                cessAmount: d.CESSAmt ?? 0,
                previousPurchases: "",
                ItemID: d.ItemID ?? 0,
                IndentDetailID: d.IndentDetailID ?? null,
                // FIX: fall back to the header-level IndentID if the detail row has none
                IndentMasterID: d.IndentMasterID ?? po.IndentID ?? null,
                IndentNo: "",
                BatchID: d.BatchID ?? 0,
            })
        );

    const [checkedIndentIds, setCheckedIndentIds] = useState<Set<number>>(
        new Set()
    );
    const toggleIndentChecked = (id: number) => {
        setCheckedIndentIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const [indentModalOpen, setIndentModalOpen] = useState(false);
    const [selectedIndentRow, setSelectedIndentRow] =
        useState<RemainingIndent | null>(null);

    const showSelectedIndentDetails = (row: RemainingIndent) => {
        setSelectedIndentRow(row);
        setIndentModalOpen(true);
        dispatch(
            fetchSelectedIndentItems({
                indentID: row.IndentMasterID,
                purchaseOrderID: remainingIndentsId,
            })
        );
    };

    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [historyItemName, setHistoryItemName] = useState("");

    const showPreviousPurchases = (itemID: number, itemName: string) => {
        setHistoryItemName(itemName);
        setHistoryModalOpen(true);
        dispatch(fetchPreviousPurchaseDetails({ itemID }));
    };

    const closeHistoryModal = () => {
        setHistoryModalOpen(false);
        dispatch(clearPreviousPurchaseDetails());
    };

    // ─── Indent Details Modal ─────────────────────────────────────────────────

    interface IndentDetailsModalProps {
        open: boolean;
        onClose: () => void;
        indentNo: string;
        items: SelectedIndentItem[];
        loading: boolean;
        error: string | null;
    }

    function IndentDetailsModal({
        open,
        onClose,
        indentNo,
        items,
        loading,
        error,
    }: IndentDetailsModalProps) {
        if (!open) return null;

        return (
            <div
                className="fixed inset-0 z-50 flex items-center justify-center"
                style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
                onClick={onClose}
            >
                <div
                    className="bg-white dark:bg-slate-900 dark:border dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden flex flex-col"
                    style={{
                        minWidth: 560,
                        maxWidth: 780,
                        width: "90%",
                        maxHeight: "85vh",
                    }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div
                        className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff]"
                    >
                        <div className="flex items-center gap-3">
                            <div
                                className="flex items-center justify-center rounded-lg flex-shrink-0"
                                style={{
                                    width: 32,
                                    height: 32,
                                    background: "rgba(255,255,255,0.15)",
                                }}
                            >
                                <ClipboardList size={16} color="#fff" />
                            </div>
                            <div>
                                <p className="text-white font-medium text-[13px] tracking-widest uppercase">
                                    Selected Indent Details
                                </p>
                                {indentNo && (
                                    <p className="text-white/60 text-[11px] mt-0.5">
                                        {indentNo} · {items.length} item
                                        {items.length !== 1 ? "s" : ""}
                                    </p>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="flex items-center justify-center rounded-lg transition-colors"
                            style={{
                                width: 28,
                                height: 28,
                                background: "rgba(255,255,255,0.12)",
                            }}
                        >
                            <X size={13} color="#fff" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="overflow-auto flex-1">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-14 gap-2.5">
                                <div className="w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                                <p className="text-[13px] text-slate-400 font-medium">
                                    Loading item details…
                                </p>
                            </div>
                        ) : error ? (
                            <div className="flex flex-col items-center justify-center py-14 gap-1.5">
                                <div className="w-9 h-9 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mb-1">
                                    <X size={16} color="#E24B4A" />
                                </div>
                                <p className="text-[13px] font-medium text-red-500">
                                    Something went wrong
                                </p>
                                <p className="text-[12px] text-slate-400">{error}</p>
                            </div>
                        ) : (
                            <table className="w-full border-collapse text-[12px]">
                                <thead>
                                    <tr className="bg-[#004687]/5 dark:bg-blue-900/20">
                                        {[
                                            { label: "#", icon: null },
                                            {
                                                label: "Particulars",
                                                icon: <FileText size={11} className="text-[#004687]/70 dark:text-blue-300/80" />,
                                            },
                                            {
                                                label: "Specifications",
                                                icon: <ClipboardList size={11} className="text-[#004687]/70 dark:text-blue-300/80" />,
                                            },
                                            {
                                                label: "Quantity",
                                                icon: <Plus size={11} className="text-[#004687]/70 dark:text-blue-300/80" />,
                                            },
                                            {
                                                label: "Stock",
                                                icon: <ShoppingCart size={11} className="text-[#004687]/70 dark:text-blue-300/80" />,
                                            },
                                            { label: "Add", icon: null },
                                        ].map(({ label, icon }, i) => (
                                            <th
                                                key={i}
                                                className="px-4 py-2.5 text-left font-medium whitespace-nowrap text-[#004687]/70 dark:text-blue-300/80 border-b-[0.5px] border-[#004687]/10 dark:border-blue-800/30"
                                                style={{
                                                    fontSize: 10,
                                                    letterSpacing: "0.06em",
                                                    textTransform: "uppercase",
                                                }}
                                            >
                                                <span className="flex items-center gap-1.5">
                                                    {icon}
                                                    {label}
                                                </span>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="text-center py-10 text-slate-400 text-[12px]"
                                            >
                                                No items found for this indent.
                                            </td>
                                        </tr>
                                    ) : (
                                        items.map((row, idx) => (
                                            <tr
                                                key={idx}
                                                className="border-b border-slate-100 dark:border-slate-700 hover:bg-sky-50/50 dark:hover:bg-blue-900/30 transition-colors"
                                            >
                                                <td className="px-4 py-2.5 text-slate-400 text-[11px]">
                                                    {idx + 1}
                                                </td>
                                                <td className="px-4 py-2.5 text-slate-800 dark:text-slate-100 font-medium">
                                                    {row.ItemName}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    {row.Spec ? (
                                                        <span className="inline-block text-[11px] text-slate-500 dark:text-slate-400 rounded px-2 py-0.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                                                            {row.Spec}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-300 dark:text-slate-600 text-[11px]">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 tabular-nums">
                                                        <ShoppingCart size={12} className="text-[#004687]/70 dark:text-blue-300/80" />
                                                        {row.Quantity ?? 0}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5 text-slate-400 text-[11px]">
                                                    —
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <input
                                                        type="checkbox"
                                                        className="w-4 h-4 cursor-pointer rounded"
                                                        style={{ accentColor: "#1565C0" }}
                                                        onChange={async () => {
                                                            const result = await dispatch(
                                                                fetchSelectedIndentForPR({
                                                                    indentID: row.IndentMasterID,
                                                                    invoiceTaxTypeID:
                                                                        invoiceTaxTypes[0]?.InvoiceTaxTypeID ?? 0,
                                                                    indentTID: 0,
                                                                    orderID: 0,
                                                                })
                                                            );

                                                            if (fetchSelectedIndentForPR.fulfilled.match(result)) {
                                                                const data = result.payload as SelectedIndentForPR[];
                                                                if (data && data.length > 0) {
                                                                    const newItems: POItem[] = data.map((pr, idx) =>
                                                                        computeItem({
                                                                            id: Date.now() + idx,
                                                                            barcode: pr.BarCode ?? "",
                                                                            ItemCode: pr.ItemCode ?? "",
                                                                            Hsn: pr.Hsn ?? "",
                                                                            ItemName: pr.ItemName ?? "",
                                                                            spec: pr.Spec ?? "",
                                                                            IndentQty: pr.IndentQty ?? 0,
                                                                            Quantity: pr.Quantity ?? 0,
                                                                            billQty: pr.Quantity ?? 0,
                                                                            PurchaseRate: pr.PurchaseRate ?? 0,
                                                                            RequiredDate: pr.RequiredDate ?? "",
                                                                            Unit: pr.Unit ?? "",
                                                                            BillUnit: pr.BillUnit ?? "",
                                                                            um: pr.Unit ?? "",
                                                                            sales: String(pr.SalesRate ?? ""),
                                                                            mrp: pr.Mrp ?? 0,
                                                                            netPriceRate: pr.NetPurchaseRate ?? 0,
                                                                            discountPercent: 0,
                                                                            discountAmount: 0,
                                                                            grossAmount: 0,
                                                                            gstCategory: pr.GstCategoryDesc ?? "",
                                                                            taxPercent: pr.TaxValue ?? 0,
                                                                            taxRate: 0,
                                                                            netAmount: 0,
                                                                            cgstPercent: pr.CGST ?? 0,
                                                                            sgstPercent: pr.SGST ?? 0,
                                                                            igstPercent: pr.IGST ?? 0,
                                                                            utgstPercent: pr.UTGST ?? 0,
                                                                            vat: pr.VAT ?? 0,
                                                                            cessPercent: pr.CESS ?? 0,
                                                                            sgstAmount: 0,
                                                                            cgstAmount: 0,
                                                                            igstAmount: 0,
                                                                            utgstAmount: 0,
                                                                            vatAmount: 0,
                                                                            cessAmount: 0,
                                                                            previousPurchases: "",
                                                                            ItemID: pr.ItemID ?? 0,
                                                                            IndentDetailID: pr.IndentDetailID ?? null,
                                                                            IndentMasterID: pr.IndentMasterID ?? null,
                                                                            IndentNo: pr.IndentNo ?? "",
                                                                            BatchID: pr.BatchID ?? 0,
                                                                        })
                                                                    );
                                                                    setItems((prev) => {
                                                                        const hasOnlyEmptyRow =
                                                                            prev.length === 1 && !prev[0].ItemName && !prev[0].ItemCode;
                                                                        return hasOnlyEmptyRow ? newItems : [...prev, ...newItems];
                                                                    });
                                                                    toast.success(`${data.length} item(s) added to PO`);
                                                                } else {
                                                                    toast.warning("No items available for this indent item.");
                                                                }
                                                            } else {
                                                                toast.error("Failed to fetch item details. Please try again.");
                                                            }
                                                        }}
                                                    />
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                        <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                            <FileText size={12} />
                            Select items to add to the purchase order
                        </p>
                        <button
                            onClick={onClose}
                            className="px-4 py-1.5 text-[12px] font-medium text-white rounded-lg transition-all cursor-pointer bg-[#004687] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ─── Remaining Indents DataTable columns ──────────────────────────────────

    const indentColumns: Column<RemainingIndent>[] = useMemo(
        () => [
            {
                key: "slNo",
                name: "SI.No.",
                minWidth: 70,
                width: 70,
                renderHeaderCell: () => (
                    <div className="flex items-center justify-center font-semibold">
                        SI.No.
                    </div>
                ),
                renderCell: ({ rowIdx }) => (
                    <div className="flex items-center justify-center text-slate-600 dark:text-slate-300 font-medium">
                        {rowIdx + 1}
                    </div>
                ),
            },
            {
                key: "IndentNo",
                name: "Indent No",
                minWidth: 130,
                renderHeaderCell: (props) => (
                    <div className="flex items-center font-semibold">
                        {props.column.name}
                    </div>
                ),
            },
            {
                key: "IndentDate",
                name: "Indent Date",
                minWidth: 120,
                renderHeaderCell: (props) => (
                    <div className="flex items-center font-semibold">
                        {props.column.name}
                    </div>
                ),
            },
            {
                key: "DepartmentName",
                name: "Department",
                minWidth: 140,
                renderHeaderCell: (props) => (
                    <div className="flex items-center font-semibold">
                        {props.column.name}
                    </div>
                ),
            },
            {
                key: "EmpName",
                name: "Employee",
                minWidth: 140,
                renderHeaderCell: (props) => (
                    <div className="flex items-center font-semibold">
                        {props.column.name}
                    </div>
                ),
            },
            {
                key: "TotalQuantity",
                name: "Total Qty",
                minWidth: 100,
                renderHeaderCell: (props) => (
                    <div className="flex items-center justify-center font-semibold">
                        {props.column.name}
                    </div>
                ),
                renderCell: ({ row }) => (
                    <div className="flex items-center justify-center tabular-nums">
                        {row.TotalQuantity}
                    </div>
                ),
            },
            {
                key: "addAll",
                name: "Add All",
                minWidth: 90,
                renderHeaderCell: () => (
                    <div className="flex items-center justify-center gap-1.5 font-semibold">
                        Add All
                    </div>
                ),
                renderCell: ({ row }) => (
                    <div className="flex items-center justify-center">
                        <input
                            type="checkbox"
                            checked={checkedIndentIds.has(row.IndentMasterID)}
                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-sky-500 cursor-pointer"
                            onChange={async () => {
                                toggleIndentChecked(row.IndentMasterID);
                                if (!checkedIndentIds.has(row.IndentMasterID)) {
                                    const result = await dispatch(
                                        fetchSelectedIndentForPR({
                                            indentID: row.IndentMasterID,
                                            invoiceTaxTypeID: invoiceTaxTypes[0]?.InvoiceTaxTypeID ?? 0,
                                            indentTID: 0,
                                            orderID: 0,
                                        })
                                    );

                                    if (fetchSelectedIndentForPR.fulfilled.match(result)) {
                                        const data = result.payload as SelectedIndentForPR[];
                                        if (data && data.length > 0) {
                                            // Store IndentDetailID, IndentMasterID, IndentNo, BatchID
                                            // on each POItem so multi-indent payload is built correctly
                                            const newItems: POItem[] = data.map((pr, idx) =>
                                                computeItem({
                                                    id: Date.now() + idx,
                                                    barcode: pr.BarCode ?? "",
                                                    ItemCode: pr.ItemCode ?? "",
                                                    Hsn: pr.Hsn ?? "",
                                                    ItemName: pr.ItemName ?? "",
                                                    spec: pr.Spec ?? "",
                                                    IndentQty: pr.IndentQty ?? 0,
                                                    Quantity: pr.Quantity ?? 0,
                                                    billQty: pr.Quantity ?? 0,
                                                    PurchaseRate: pr.PurchaseRate ?? 0,
                                                    RequiredDate: pr.RequiredDate ?? "",
                                                    Unit: pr.Unit ?? "",
                                                    BillUnit: pr.BillUnit ?? "",
                                                    um: pr.Unit ?? "",
                                                    sales: String(pr.SalesRate ?? ""),
                                                    mrp: pr.Mrp ?? 0,
                                                    netPriceRate: pr.NetPurchaseRate ?? 0,
                                                    discountPercent: 0,
                                                    discountAmount: 0,
                                                    grossAmount: 0,
                                                    gstCategory: pr.GstCategoryDesc ?? "",
                                                    taxPercent: pr.TaxValue ?? 0,
                                                    taxRate: 0,
                                                    netAmount: 0,
                                                    cgstPercent: pr.CGST ?? 0,
                                                    sgstPercent: pr.SGST ?? 0,
                                                    igstPercent: pr.IGST ?? 0,
                                                    utgstPercent: pr.UTGST ?? 0,
                                                    vat: pr.VAT ?? 0,
                                                    cessPercent: pr.CESS ?? 0,
                                                    sgstAmount: 0,
                                                    cgstAmount: 0,
                                                    igstAmount: 0,
                                                    utgstAmount: 0,
                                                    vatAmount: 0,
                                                    cessAmount: 0,
                                                    previousPurchases: "",
                                                    ItemID: pr.ItemID ?? 0,
                                                    IndentDetailID: pr.IndentDetailID ?? null,
                                                    IndentMasterID: pr.IndentMasterID ?? null,
                                                    IndentNo: pr.IndentNo ?? "",
                                                    BatchID: pr.BatchID ?? 0,
                                                })
                                            );
                                            setItems((prev) => {
                                                const hasOnlyEmptyRow =
                                                    prev.length === 1 && !prev[0].ItemName && !prev[0].ItemCode;
                                                return hasOnlyEmptyRow ? newItems : [...prev, ...newItems];
                                            });
                                            toast.success(`${data.length} item(s) from ${row.IndentNo} added to PO`);
                                        } else {
                                            toast.warning(`No items available for indent ${row.IndentNo}`);
                                            toggleIndentChecked(row.IndentMasterID);
                                        }
                                    } else {
                                        toast.error("Failed to fetch indent items. Please try again.");
                                        toggleIndentChecked(row.IndentMasterID);
                                    }
                                } else {
                                    // User unchecked — optionally remove those rows from PO table
                                }
                            }}
                        />
                    </div>
                ),
            },
            {
                key: "selectItems",
                name: "Select Items",
                minWidth: 110,
                renderHeaderCell: () => (
                    <div className="flex items-center justify-center font-semibold">
                        Select Items
                    </div>
                ),
                renderCell: ({ row }) => (
                    <div className="flex items-center justify-center">
                        <button
                            className="p-1.5 text-sky-600 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 hover:bg-sky-50 dark:hover:bg-blue-900/30 rounded-md transition-colors cursor-pointer"
                            title="Select Items"
                            onClick={() => showSelectedIndentDetails(row)}
                        >
                            <ShoppingCart size={16} />
                        </button>
                    </div>
                ),
            },
        ],
        [checkedIndentIds, invoiceTaxTypes]
    );

    // ─── Pagination ───────────────────────────────────────────────────────────

    const INDENT_ROWS_PER_PAGE = 10;
    const [indentCurrentPage, setIndentCurrentPage] = useState(1);
    const indentTotalPages = Math.ceil(
        remainingIndentsTotalCount / INDENT_ROWS_PER_PAGE
    );

    const handleIndentPageChange = (page: number) => {
        setIndentCurrentPage(page);
        dispatch(
            fetchRemainingIndentsForPO({
                CategoryID: 0,
                SubCategoryID: 0,
                rowsPerPage: INDENT_ROWS_PER_PAGE,
                currentPage: page,
                searchStr: "",
                documentID:
                    purchaseOrderDocuments[0]?.DocumentID ?? "undefined",
                purchaseOrderID: 0,
                itemid: 0,
                companyId: 1,
                finYearId: 2024,
            })
        );
    };

    // ─── PO Items state ───────────────────────────────────────────────────────

    const emptyItem = (): POItem =>
        computeItem({
            id: Date.now(),
            barcode: "",
            ItemCode: "",
            Hsn: "",
            ItemName: "",
            spec: "",
            IndentQty: 0,
            Quantity: 0,
            billQty: 0,
            PurchaseRate: 0,
            RequiredDate: "",
            Unit: "",
            BillUnit: "",
            um: "",
            sales: "",
            mrp: 0,
            netPriceRate: 0,
            discountPercent: 0,
            discountAmount: 0,
            grossAmount: 0,
            gstCategory: "",
            taxPercent: 0,
            taxRate: 0,
            netAmount: 0,
            cgstPercent: 0,
            sgstPercent: 0,
            igstPercent: 0,
            utgstPercent: 0,
            vat: 0,
            cessPercent: 0,
            sgstAmount: 0,
            cgstAmount: 0,
            igstAmount: 0,
            utgstAmount: 0,
            vatAmount: 0,
            cessAmount: 0,
            previousPurchases: "",
            ItemID: 0,
            // empty item has no indent linkage
            IndentDetailID: null,
            IndentMasterID: null,
            IndentNo: "",
            BatchID: 0,
        });

    const [items, setItems] = useState<POItem[]>(() =>
        editData ? buildItemsFromEditData(editData) : [{ ...emptyItem(), id: 1 }]
    );

    const addItem = () => setItems((prev) => [...prev, emptyItem()]);

    const removeItem = (id: number) =>
        setItems((prev) => prev.filter((i) => i.id !== id));

    /** Update a field and recompute derived fields */
    const updateItem = (
        id: number,
        field: keyof POItem,
        value: string | number
    ) => {
        setItems((prev) =>
            prev.map((i) =>
                i.id === id ? computeItem({ ...i, [field]: value }) : i
            )
        );
    };

    // ─── Footer totals ────────────────────────────────────────────────────────

    const totalNetQty = items.reduce((s, i) => s + (i.Quantity || 0), 0);
    const totalGrossAmount = r2(items.reduce((s, i) => s + (i.grossAmount || 0), 0));
    const totalTaxAmount = r2(items.reduce((s, i) => s + (i.taxRate || 0), 0));
    const totalNetAmount = r2(items.reduce((s, i) => s + (i.netAmount || 0), 0));

    // Edit mode: show the saved NetAmount until the user changes the items,
    // then fall back to the live recomputed total.
    const [initialItems] = useState(items);
    const displayNetAmount =
        isEditMode && items === initialItems
            ? editData?.NetAmount ?? totalNetAmount
            : totalNetAmount;

    const handleClear = () => {
        setSupplier("");
        setCurrency(baseCurrency[0]?.Currency || "Currency not specified");
        setCategory("");
        setSubCategory("");
        setIndentNo("");
        setItems([{ ...emptyItem(), id: 1 }]);
        setExpectedDate("");
        setSupplierQualityIndexCE(0);
        setSupplierQualityIndexPC(10);
        setAttention("");
        setShippingAddress("");
        setBillingAddress("");
        setRemarks("");
        setConditions("");
        setCompleted(false);
    };


    // ─── Submit purchase order ────────────────────────────────────────────────

    const handleSubmit = async () => {
        if (!supplier) {
            toast.error("Please select a supplier");
            return;
        }

        // ─── Resolve IDs from Redux data (fall back to editData in edit mode) ─
        const selectedSupplier = suppliers.find((s) => s.SupplierName === supplier);
        const selectedStore =
            stores.find((s) => s.StoreName === store) ||
            defaultStore.find((s) => s.StoreName === store);
        const selectedCategory = itemCategories.find((c) => c.CategoryName === category);
        const selectedSubCategory = itemSubCategories.find(
            (sc) => sc.SubCategoryName === subCategory
        );

        // FIX: no silent fallback to allInvoiceTaxTypes[0]. Look up by name;
        // in edit mode, if the type is unchanged, reuse the order's own ID.
        const selectedTaxType = allInvoiceTaxTypes.find(
            (t) => t.InvoiceTaxType === invoiceTaxType
        );
        const invoiceTaxTypeID =
            isEditMode && invoiceTaxType === editData!.InvoiceTaxType
                ? editData!.InvoiceTaxTypeID
                : selectedTaxType?.InvoiceTaxTypeID ?? 0;

        const document = purchaseOrderDocuments[0];

        // ─── Calculate totals (rounded to 2 decimals) ────────────────────────
        const totalQty = items.reduce((sum, i) => sum + (i.Quantity || 0), 0);
        const grossAmt = r2(items.reduce((sum, i) => sum + (i.grossAmount || 0), 0));
        const taxAmt = r2(items.reduce((sum, i) => sum + (i.taxRate || 0), 0));
        const netAmt = r2(items.reduce((sum, i) => sum + (i.netAmount || 0), 0));

        const totalCGST = r2(items.reduce((sum, i) => sum + (i.cgstAmount || 0), 0));
        const totalSGST = r2(items.reduce((sum, i) => sum + (i.sgstAmount || 0), 0));
        const totalIGST = r2(items.reduce((sum, i) => sum + (i.igstAmount || 0), 0));
        const totalUTGST = r2(items.reduce((sum, i) => sum + (i.utgstAmount || 0), 0));
        const totalVAT = r2(items.reduce((sum, i) => sum + (i.vatAmount || 0), 0));
        const totalCESS = r2(items.reduce((sum, i) => sum + (i.cessAmount || 0), 0));
        const totalDiscount = r2(items.reduce((sum, i) => sum + (i.discountAmount || 0), 0));

        // ─── Derive all indent-related fields from items array ───────────────
        const indentItems = items.filter(
            (i) => i.IndentMasterID !== null && (i.IndentMasterID ?? 0) > 0
        );
        // Unique IndentNos in insertion order → "PI-80, PI-78, PI-75, "
        const uniqueIndentNos = [
            ...new Set(indentItems.map((i) => i.IndentNo).filter(Boolean)),
        ];
        const indentNoStr =
            uniqueIndentNos.length > 0 ? uniqueIndentNos.join(", ") + ", " : "";

        // Unique IndentMasterIDs → for InpassDocumentID
        const uniqueIndentMasterIDs = [
            ...new Set(indentItems.map((i) => i.IndentMasterID as number)),
        ];

        // First IndentMasterID used as the header-level IndentID / IndentMasterID.
        // FIX: fall back to the order's own IndentID in edit mode.
        const firstIndentMasterID =
            uniqueIndentMasterIDs[0] ?? editData?.IndentID ?? null;

        const inpassDocumentID =
            uniqueIndentMasterIDs.length > 0
                ? uniqueIndentMasterIDs.join(", ") + ", "
                : firstIndentMasterID
                    ? `${firstIndentMasterID}, `
                    : "";

        // ─── OrderDate as ISO string, OrderDateStr as "dd-mm-yyyy" ───────────
        const orderDateISO = new Date(orderDate).toISOString();
        const orderDateStr = orderDate.split("-").reverse().join("-"); // "21-04-2026"

        // ─── ExpectedDate as ISO string, ExpectedDateStr as "dd-mm-yyyy" ─────
        const expectedDateISO = expectedDate ? new Date(expectedDate).toISOString() : "";
        const expectedDateStr = expectedDate
            ? expectedDate.split("-").reverse().join("-")
            : "";

        // ─── Build detail rows for API ───────────────────────────────────────
        const LstPurchaseOrderDetails = items.map((item) => ({
            ItemID: item.ItemID || 0,
            ItemCode: item.ItemCode || "",
            ItemName: item.ItemName || "",
            Hsn: item.Hsn || "",
            Spec: item.spec || "",
            IndentQty: item.IndentQty || 0,
            Quantity: item.Quantity || 0,
            // FIX: never send an empty BillUnit / zero BillQty — fall back to
            // the purchase unit and quantity so the server can resolve them.
            BillQty: item.billQty || item.Quantity || 0,
            PurchaseRate: item.PurchaseRate || 0,
            RequiredDate: item.RequiredDate || "",
            Unit: item.Unit || "",
            BillUnit: item.BillUnit || item.Unit || "",
            SalesRate: parseFloat(item.sales) || 0,
            Mrp: item.mrp || 0,
            NetPurchaseRate: item.netPriceRate || 0,
            DiscountPercent: item.discountPercent || 0,
            DiscountAmount: r2(item.discountAmount),
            GrossAmount: r2(item.grossAmount),
            TaxPercent: item.taxPercent || 0,
            TaxAmount: r2(item.taxRate),
            NetAmount: r2(item.netAmount),
            CGSTPercent: item.cgstPercent || 0,
            SGSTPercent: item.sgstPercent || 0,
            IGSTPercent: item.igstPercent || 0,
            UTGSTPercent: item.utgstPercent || 0,
            VATPercent: item.vat || 0,
            CESSPercent: item.cessPercent || 0,
            CGSTAmount: r2(item.cgstAmount),
            SGSTAmount: r2(item.sgstAmount),
            IGSTAmount: r2(item.igstAmount),
            UTGSTAmount: r2(item.utgstAmount),
            VATAmount: r2(item.vatAmount),
            CESSAmount: r2(item.cessAmount),
            GstCategoryDesc: item.gstCategory || "",
            IndentDetailID: item.IndentDetailID ?? null,
            IndentMasterID: item.IndentMasterID ?? editData?.IndentID ?? null,
            BatchID: item.BatchID ?? 0,
        }));

        const payload: any = {
            OrderDate: orderDateISO,
            OrderDateStr: orderDateStr,
            ExpectedDate: expectedDateISO,
            ExpectedDateStr: expectedDateStr,
            TaxPercHead: "0",
            TaxAmountHead: "0",
            SupQtyIndexCE: supplierQualityIndexCE.toString(),
            SupQtyIndexPC: supplierQualityIndexPC,
            Attention: attention,
            BillingAddress: billingAddress,
            BillwiseDiscountAmt: "0",
            BillwiseDiscountPer: 0,
            CategoryID: selectedCategory?.CategoryID ?? editData?.CategoryID ?? null,
            CategoryName: category || null,
            Conditions: conditions,
            Currency: currency,
            CurrencyID:
                selectedSupplier?.CurrencyID ??
                editData?.CurrencyID ??
                baseCurrency[0]?.CurrencyID ??
                0,
            DocumentID: document?.DocumentID ?? editData?.DocumentID ?? 0,
            DocumentName: document?.DocumentName ?? editData?.DocumentName ?? "",
            ExRate: exchangeRate,
            ExchRate: exchangeRate,
            GrossAmount: grossAmt.toFixed(2),
            GrossAmountBase: grossAmt,
            IndentID: firstIndentMasterID,
            IndentMasterID: firstIndentMasterID,
            IndentNo: indentNoStr,
            IndentTID: null,
            InpassDocumentID: inpassDocumentID,
            InvoiceTaxType: invoiceTaxType,
            InvoiceTaxTypeID: invoiceTaxTypeID,
            IsGST: document?.IsGST ?? editData?.IsGST ?? false,
            IsLocal: selectedSupplier?.IsLocal ?? editData?.IsLocal ?? false,
            IsVAT: document?.IsVAT ?? editData?.IsVAT ?? false,
            LstPurchaseOrderDetails,
            LstporderDetails: [],
            NetAmount: netAmt.toFixed(2),
            NetAmountBase: netAmt.toFixed(2),
            NetTotal: netAmt.toFixed(2),
            NetTotalBase: netAmt.toFixed(2),
            OrderID: 0,
            OrderNo: orderNo,
            OtherAdditionalAmount: "0",
            OtherAdditionalAmountBase: "0",
            OtherDeductionAmount: "0",
            OtherDeductionAmountBase: "0",
            PackingIndent: false,
            PreNetAmount: netAmt.toFixed(2),
            PreNetAmountBase: netAmt.toFixed(2),
            Quantity: totalQty.toString(),
            SearchItemID: 0,
            ShippingAddress: shippingAddress,
            StoreID: selectedStore?.StoreID ?? editData?.StoreID ?? 0,
            StoreName: store || "",
            SubCategoryID: selectedSubCategory?.SubCategoryID ?? editData?.SubCategoryID ?? null,
            SubCategoryName: subCategory || null,
            SupplierID: selectedSupplier?.SupplierID ?? editData?.SupplierID ?? 0,
            SupplierName: supplier || "",
            TaxMasterID: document?.TaxMasterID ?? editData?.TaxMasterID ?? 0,
            TaxMasterName: "",
            TaxPayerType: selectedSupplier?.TaxPayerType ?? editData?.TaxPayerType ?? "",
            TotalCESSAmt: totalCESS,
            TotalCGSTAmt: totalCGST,
            TotalDiscount: totalDiscount.toFixed(2),
            TotalDiscountBase: totalDiscount,
            TotalIGSTAmt: totalIGST,
            TotalQuantity: totalQty.toString(),
            TotalSGSTAmt: totalSGST,
            TotalTax: taxAmt.toFixed(2),
            TotalTaxBase: taxAmt.toFixed(2),
            TotalUTGSTAmt: totalUTGST,
            TotalVATAmount: totalVAT,
            ValidDate: null,
            ValidDays: 0,
        };

        setIsSaving(true);
        try {
            const result = isEditMode
                ? await dispatch(updatePurchaseOrder({ ...payload, OrderID: editData!.OrderID })).unwrap()
                : await dispatch(savePurchaseOrder(payload)).unwrap();

            if (result.Success) {
                toast.success(
                    isEditMode
                        ? "Purchase Order updated successfully!"
                        : "Purchase Order saved successfully!"
                );
                dispatch(clearSelectedPO());
                onSubmit?.({
                    OrderID: isEditMode ? editData!.OrderID : result.Id,
                    orderNo: payload.OrderNo,
                    orderDate: payload.OrderDateStr,
                    document: payload.DocumentName,
                    party: payload.SupplierName,
                    store: payload.StoreName,
                    amount: payload.NetAmount,
                    indentNos: payload.IndentNo,
                    salesOrder: "",
                    status: "Pending",
                    custCod: "",
                    createdD: new Date().toLocaleDateString("en-GB"),
                    approved: "",
                    complete: "",
                    prepared: "",
                    approved2: "",
                });
                handleClear();
                onClose();
            } else {
                toast.error(result.Message || "Failed to save purchase order");
            }
        } catch (err: any) {
            // rejectWithValue(...).unwrap() throws the message string itself
            toast.error(typeof err === "string" ? err : err?.message || "Failed to save purchase order");
        } finally {
            setIsSaving(false);
        }
    };

    // ─── Render ───────────────────────────────────────────────────────────────

    const fmtIN = (n: number) =>
        n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    return (
        <div className="font-[system-ui,sans-serif]">
            <PageHeader
                title="Purchase Order"
                subtitle={isEditMode ? "Edit Purchase Order" : "Create New Purchase Order"}
                icon={<ClipboardList size={16} className="text-white" />}
                createButtonLabel="Purchase Order List"
                onCreateClick={onClose}
            />

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
                <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">

                    {/* ── General Card ── */}
                    <SectionCard icon={<FileText size={13} className="text-white" />} title="General">
                        <div className="p-4 pt-4 pb-2">
                            {/* Row 1: Document | Order No. | Order Date | Invoice Tax Type */}
                            <div className="grid grid-cols-4 gap-4 mb-4">
                                <div>
                                    <Label icon={<FileText size={11} />}>Document</Label>
                                    <Input
                                        placeholder="Select Document"
                                        value={purchaseOrderDocuments[0]?.DocumentName ?? editData?.DocumentName ?? ""}
                                        readOnly
                                    />
                                </div>
                                <div>
                                    <Label icon={<Hash size={11} />}>Order No.</Label>
                                    <Input value={orderNo} readOnly />
                                </div>
                                <div>
                                    <Label icon={<CalendarDays size={11} />}>Order Date</Label>
                                    <Input value={orderDate.split("-").reverse().join("-")} readOnly />
                                </div>
                                <div>
                                    <Label icon={<ShieldCheck size={11} />}>Invoice Tax Type</Label>
                                    <SelectField
                                        placeholder="Select Invoice Tax Type"
                                        options={allInvoiceTaxTypes.map((t) => t.InvoiceTaxType)}
                                        value={invoiceTaxType}
                                        onChange={setInvoiceTaxType}
                                    />
                                </div>
                            </div>

                            {/* Row 2: Store | Supplier | Currency | Exchange Rate */}
                            <div className="grid grid-cols-4 gap-4 mb-4">
                                <div>
                                    <Label icon={<Warehouse size={11} />}>Store</Label>
                                    <SelectField
                                        placeholder="Select Store"
                                        options={stores?.map((s) => s.StoreName) || []}
                                        value={store}
                                        onChange={setStore}
                                    />
                                </div>
                                <div>
                                    <Label icon={<Building2 size={11} />}>Supplier</Label>
                                    <SelectField
                                        placeholder="Select Supplier"
                                        options={suppliers?.map((s) => s.SupplierName) || []}
                                        value={supplier}
                                        onChange={(v) => {
                                            setSupplier(v);
                                            const sup = suppliers.find((s) => s.SupplierName === v);
                                            if (sup) {
                                                setCurrency(sup.Currency);
                                            }
                                        }}
                                    />
                                </div>
                                <div>
                                    <Label icon={<Landmark size={11} />}>Currency</Label>
                                    <Input placeholder="Currency" value={currency} readOnly />
                                </div>
                                <div>
                                    <Label icon={<Percent size={11} />}>Exchange Rate</Label>
                                    <Input
                                        value={exchangeRate.toString()}
                                        type="number"
                                        onChange={(v) => setExchangeRate(parseFloat(v) || 0)}
                                        readOnly
                                    />
                                </div>
                            </div>

                            {/* Row 3: Category | Sub Category | Indent No. | Round Off */}
                            <div className="grid grid-cols-4 gap-4 items-end">
                                <div>
                                    <Label icon={<Tag size={11} />}>Category</Label>
                                    <SelectField
                                        placeholder="Select Category"
                                        options={itemCategories.map((c) => c.CategoryName)}
                                        value={category}
                                        onChange={setCategory}
                                    />
                                </div>
                                <div>
                                    <Label icon={<Tag size={11} />}>Sub Category</Label>
                                    <SelectField
                                        placeholder="Select SubCategory"
                                        options={itemSubCategories.map((sc) => sc.SubCategoryName || "")}
                                        value={subCategory}
                                        onChange={setSubCategory}
                                    />
                                </div>
                                <div>
                                    <Label icon={<ReceiptText size={11} />}>Indent No.</Label>
                                    <SelectField
                                        placeholder="Select Indent No."
                                        options={Object.keys(INDENT_DATA)}
                                        value={indentNo}
                                        onChange={setIndentNo}
                                    />
                                </div>
                                <div className="flex items-center gap-2 pb-1.5">
                                    <div
                                        onClick={() => setRoundOff((p) => !p)}
                                        className={`w-5 h-5 rounded flex items-center justify-center border-2 cursor-pointer transition-all
                                            ${roundOff
                                                ? "bg-[#004687] border-[#004687] dark:bg-blue-600 dark:border-blue-600"
                                                : "bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-600 hover:border-sky-400 dark:hover:border-sky-400"
                                            }`}
                                    >
                                        {roundOff && (
                                            <svg viewBox="0 0 12 12" className="w-3 h-3 text-white fill-none stroke-white stroke-[2]">
                                                <polyline points="2,6 5,9 10,3" />
                                            </svg>
                                        )}
                                    </div>
                                    <label
                                        onClick={() => setRoundOff((p) => !p)}
                                        className="text-[13px] text-slate-600 dark:text-slate-300 cursor-pointer select-none font-medium"
                                    >
                                        Round Off
                                    </label>
                                </div>
                            </div>
                        </div>
                    </SectionCard>

                    {/* ── PO From Indent Card ── */}
                    <SectionCard icon={<ClipboardList size={13} className="text-white" />} title="PO From Indent">
                        <div className="p-4">
                            <div className="w-full overflow-x-auto">
                                <DataTable
                                    columns={indentColumns}
                                    rows={remainingIndents}
                                    rowKey="IndentMasterID"
                                    loading={remainingIndentsLoading}
                                    error={remainingIndentsError}
                                    loadingLabel="Loading remaining indents..."
                                    rowHeight={42}
                                    headerRowHeight={58}
                                />
                            </div>
                            {remainingIndents.length === 0 &&
                                !remainingIndentsLoading &&
                                !remainingIndentsError && (
                                    <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 text-center">
                                        <p className="text-slate-400 dark:text-slate-500 text-[12px] font-medium">
                                            No remaining indents found
                                        </p>
                                    </div>
                                )}

                            {indentTotalPages > 1 && (
                                <div className="flex items-center justify-between mt-4 px-1">
                                    <p className="text-[12px] text-slate-500 dark:text-slate-400">
                                        Showing page{" "}
                                        <span className="font-semibold text-slate-700 dark:text-slate-200">{indentCurrentPage}</span>{" "}
                                        of{" "}
                                        <span className="font-semibold text-slate-700 dark:text-slate-200">{indentTotalPages}</span>{" "}
                                        ·{" "}
                                        <span className="font-semibold text-slate-700 dark:text-slate-200">{remainingIndentsTotalCount}</span>{" "}
                                        total records
                                    </p>
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => handleIndentPageChange(indentCurrentPage - 1)}
                                            disabled={indentCurrentPage === 1 || remainingIndentsLoading}
                                            className="h-8 px-3 text-[12px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                                        >
                                            ‹ Prev
                                        </button>
                                        {Array.from({ length: indentTotalPages }, (_, i) => i + 1)
                                            .filter(
                                                (p) =>
                                                    p === 1 ||
                                                    p === indentTotalPages ||
                                                    Math.abs(p - indentCurrentPage) <= 1
                                            )
                                            .reduce<(number | "…")[]>((acc, p, idx, arr) => {
                                                if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push("…");
                                                acc.push(p);
                                                return acc;
                                            }, [])
                                            .map((p, idx) =>
                                                p === "…" ? (
                                                    <span
                                                        key={`ellipsis-${idx}`}
                                                        className="px-1.5 text-slate-400 text-[12px] select-none"
                                                    >
                                                        …
                                                    </span>
                                                ) : (
                                                    <button
                                                        key={p}
                                                        onClick={() => handleIndentPageChange(p as number)}
                                                        disabled={remainingIndentsLoading}
                                                        className={`h-8 min-w-[32px] px-2 text-[12px] font-medium rounded-lg border transition-all ${indentCurrentPage === p
                                                            ? "bg-[#004687] text-white border-[#004687] dark:bg-blue-600 dark:border-blue-600 shadow-sm"
                                                            : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                                                            } disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
                                                    >
                                                        {p}
                                                    </button>
                                                )
                                            )}
                                        <button
                                            onClick={() => handleIndentPageChange(indentCurrentPage + 1)}
                                            disabled={indentCurrentPage === indentTotalPages || remainingIndentsLoading}
                                            className="h-8 px-3 text-[12px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                                        >
                                            Next ›
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </SectionCard>

                    {/* ── PO Items Card ── */}
                    <SectionCard
                        icon={<ShoppingCart size={13} className="text-white" />}
                        title="PO Items"
                        action={
                            <button
                                onClick={addItem}
                                className="h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer"
                            >
                                <Plus size={11} /> Add Line
                            </button>
                        }
                    >
                        <div className="px-4 pt-4">
                            <POIndentTable
                                onItemsSelected={(data: any[]) => {
                                    const newItems = data.map((pr: any, idx: number) =>
                                        computeItem({
                                            id: Date.now() + idx,
                                            barcode: pr.BarCode ?? "",
                                            ItemCode: pr.ItemCode ?? "",
                                            Hsn: pr.Hsn ?? "",
                                            ItemName: pr.ItemName ?? "",
                                            spec: pr.Spec ?? "",
                                            IndentQty: pr.IndentQty ?? 0,
                                            Quantity: pr.Quantity ?? 0,
                                            billQty: pr.Quantity ?? 0,
                                            PurchaseRate: pr.PurchaseRate ?? 0,
                                            RequiredDate: pr.RequiredDate ?? "",
                                            Unit: pr.Unit ?? "",
                                            BillUnit: pr.BillUnit ?? "",
                                            um: pr.Unit ?? "",
                                            sales: String(pr.SalesRate ?? ""),
                                            mrp: pr.Mrp ?? 0,
                                            netPriceRate: pr.NetPurchaseRate ?? pr.NetPRate ?? 0,
                                            discountPercent: 0,
                                            discountAmount: 0,
                                            grossAmount: 0,
                                            gstCategory: pr.GstCategoryDesc ?? pr.GstCategoryDesc1 ?? "",
                                            taxPercent: pr.TaxValue ?? pr.TaxPercentage ?? 0,
                                            taxRate: 0,
                                            netAmount: 0,
                                            cgstPercent: pr.CGST ?? pr.CGSTPer ?? 0,
                                            sgstPercent: pr.SGST ?? pr.SGSTPer ?? 0,
                                            igstPercent: pr.IGST ?? pr.IGSTPer ?? 0,
                                            utgstPercent: pr.UTGST ?? pr.UTGSTPer ?? 0,
                                            vat: pr.VAT ?? pr.VATPer ?? 0,
                                            cessPercent: pr.CESS ?? pr.CESSPer ?? 0,
                                            sgstAmount: 0,
                                            cgstAmount: 0,
                                            igstAmount: 0,
                                            utgstAmount: 0,
                                            vatAmount: 0,
                                            cessAmount: 0,
                                            previousPurchases: "",
                                            ItemID: pr.ItemID ?? 0,
                                            IndentDetailID: pr.IndentDetailID ?? null,
                                            IndentMasterID: pr.IndentMasterID ?? null,
                                            IndentNo: pr.IndentNo ?? "",
                                            BatchID: pr.BatchID ?? 0,
                                        })
                                    );
                                    setItems((prev) => {
                                        const hasOnlyEmptyRow =
                                            prev.length === 1 && !prev[0].ItemName && !prev[0].ItemCode;
                                        return hasOnlyEmptyRow ? newItems : [...prev, ...newItems];
                                    });
                                    toast.success(`${data.length} item(s) added to PO`);
                                }}
                            />
                        </div>

                        <div className="overflow-x-auto mt-4 border-t border-slate-100 dark:border-slate-800">
                            <table className="w-full text-[11px]">
                                <thead>
                                    <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                                        {PO_COLUMNS.map((col, i) => (
                                            <th
                                                key={i}
                                                className="px-2 py-2.5 text-left font-bold tracking-wider text-[#004687]/70 dark:text-blue-300/80 whitespace-nowrap"
                                            >
                                                {col.label}
                                                {col.required && <span className="text-red-400 ml-0.5">*</span>}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((row, idx) => (
                                        <tr
                                            key={row.id}
                                            className={`border-b border-slate-100 dark:border-slate-800 transition-colors group ${idx % 2 === 0
                                                ? "bg-white dark:bg-slate-900"
                                                : "bg-slate-50/40 dark:bg-slate-800/50"
                                                } hover:bg-sky-50/30 dark:hover:bg-blue-900/30`}
                                        >
                                            {/* 1. SI No */}
                                            <td className="px-2 py-1.5 text-center">
                                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-900/30 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                                                    {idx + 1}
                                                </span>
                                            </td>

                                            <TextCell value={row.barcode} placeholder="Barcode" onChange={(v) => updateItem(row.id, "barcode", v)} minWidth="min-w-[100px]" />
                                            <TextCell value={row.ItemCode} placeholder="Item Code" onChange={(v) => updateItem(row.id, "ItemCode", v)} minWidth="min-w-[100px]" />
                                            <TextCell value={row.Hsn} placeholder="Hsn" onChange={(v) => updateItem(row.id, "Hsn", v)} minWidth="min-w-[100px]" />
                                            <TextCell value={row.ItemName} placeholder="Select Item" onChange={(v) => updateItem(row.id, "ItemName", v)} minWidth="min-w-[160px]" />
                                            <TextCell value={row.spec} placeholder="Spec" onChange={(v) => updateItem(row.id, "spec", v)} minWidth="min-w-[80px]" />

                                            <NumberCell value={row.IndentQty} onChange={(v) => updateItem(row.id, "IndentQty", v)} />
                                            <NumberCell value={row.Quantity} onChange={(v) => updateItem(row.id, "Quantity", v)} />
                                            <NumberCell value={row.billQty} onChange={(v) => updateItem(row.id, "billQty", v)} />
                                            <NumberCell value={row.PurchaseRate} onChange={(v) => updateItem(row.id, "PurchaseRate", v)} />

                                            {/* Req Date */}
                                            <td className="px-1 py-1.5 min-w-[110px]">
                                                <input
                                                    type="text"
                                                    placeholder="required date"
                                                    className="h-7 w-full px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500"
                                                    value={row.RequiredDate}
                                                    readOnly
                                                />
                                            </td>

                                            <TextCell value={row.Unit} placeholder="Unit" onChange={(v) => updateItem(row.id, "Unit", v)} minWidth="min-w-[70px]" />
                                            <BillUnitCell value={row.BillUnit} itemUnits={itemUnits} onChange={(v) => updateItem(row.id, "BillUnit", v)} />
                                            <TextCell value={row.um} placeholder="UM" onChange={(v) => updateItem(row.id, "um", v)} minWidth="min-w-[60px]" />
                                            <TextCell value={row.sales} placeholder="Sales" onChange={(v) => updateItem(row.id, "sales", v)} minWidth="min-w-[70px]" />

                                            <NumberCell value={row.mrp} onChange={(v) => updateItem(row.id, "mrp", v)} />
                                            <NumberCell value={row.netPriceRate} onChange={(v) => updateItem(row.id, "netPriceRate", v)} />
                                            <NumberCell value={row.discountPercent} onChange={(v) => updateItem(row.id, "discountPercent", v)} />

                                            {/* computed */}
                                            <ReadonlyCell value={row.discountAmount} />
                                            <ReadonlyCell value={row.grossAmount} />

                                            <TextCell value={row.gstCategory} placeholder="GST Cat." onChange={(v) => updateItem(row.id, "gstCategory", v)} minWidth="min-w-[90px]" />
                                            <NumberCell value={row.taxPercent} onChange={(v) => updateItem(row.id, "taxPercent", v)} />

                                            {/* computed */}
                                            <ReadonlyCell value={row.taxRate} />
                                            <ReadonlyCell value={row.netAmount} highlight />

                                            <NumberCell value={row.cgstPercent} onChange={(v) => updateItem(row.id, "cgstPercent", v)} />
                                            <NumberCell value={row.sgstPercent} onChange={(v) => updateItem(row.id, "sgstPercent", v)} />
                                            <NumberCell value={row.igstPercent} onChange={(v) => updateItem(row.id, "igstPercent", v)} />
                                            <NumberCell value={row.utgstPercent} onChange={(v) => updateItem(row.id, "utgstPercent", v)} />
                                            <NumberCell value={row.vat} onChange={(v) => updateItem(row.id, "vat", v)} />
                                            <NumberCell value={row.cessPercent} onChange={(v) => updateItem(row.id, "cessPercent", v)} />

                                            {/* computed tax amounts */}
                                            <ReadonlyCell value={row.sgstAmount} />
                                            <ReadonlyCell value={row.cgstAmount} />
                                            <ReadonlyCell value={row.igstAmount} />
                                            <ReadonlyCell value={row.utgstAmount} />
                                            <ReadonlyCell value={row.vatAmount} />
                                            <ReadonlyCell value={row.cessAmount} />

                                            {/* Previous Purchases */}
                                            <td className="px-1 py-1.5 text-center min-w-[120px]">
                                                <button
                                                    type="button"
                                                    onClick={() => showPreviousPurchases(row.ItemID, row.ItemName)}
                                                    disabled={!row.ItemID}
                                                    className="w-7 h-7 mx-auto rounded-md flex items-center justify-center text-[#004687] dark:text-blue-400 hover:bg-[#004687]/10 dark:hover:bg-blue-900/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
                                                    title="View previous purchases"
                                                >
                                                    <Eye size={14} />
                                                </button>
                                            </td>

                                            {/* Delete */}
                                            <td className="px-1 py-1.5 text-center sticky right-0 bg-inherit border-l border-slate-100 dark:border-slate-800">
                                                <button
                                                    onClick={() => removeItem(row.id)}
                                                    disabled={items.length === 1}
                                                    className="w-6 h-6 rounded-md flex items-center justify-center text-slate-300 dark:text-slate-500 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 opacity-0 group-hover:opacity-100 disabled:!opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
                                                    title="Remove row"
                                                >
                                                    <Trash2 size={11} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}

                                    {items.length === 0 && (
                                        <tr>
                                            <td colSpan={PO_COLUMNS.length} className="px-4 py-10 text-center">
                                                <div className="flex flex-col items-center gap-2 text-slate-300 dark:text-slate-600">
                                                    <PackageX size={28} />
                                                    <span className="text-[12px] font-medium text-slate-400 dark:text-slate-500">No items added yet</span>
                                                    <button
                                                        onClick={addItem}
                                                        className="mt-1 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#004687]/10 dark:bg-blue-900/30 text-[#004687] dark:text-blue-400 text-[11px] font-semibold hover:bg-[#004687]/15 dark:hover:bg-blue-900/50 transition-all"
                                                    >
                                                        <Plus size={11} />
                                                        Add first item
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>

                                {/* Summary footer row */}
                                <tfoot>
                                    <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-t-2 border-[#004687]/10 dark:border-blue-800/30 font-semibold text-[12px]">
                                        <td colSpan={6} className="px-3 py-2 text-slate-500 dark:text-slate-400 text-right">
                                            Totals
                                        </td>
                                        <td className="px-1 py-2 text-right pr-3 tabular-nums text-slate-700 dark:text-slate-200">
                                            {totalNetQty}
                                        </td>
                                        <td />
                                        <td />
                                        <td />
                                        <td colSpan={7} />
                                        <td />
                                        <td className="px-1 py-2 text-right pr-2 tabular-nums text-slate-700 dark:text-slate-200">
                                            {fmtIN(totalGrossAmount)}
                                        </td>
                                        <td colSpan={2} />
                                        <td className="px-1 py-2 text-right pr-2 tabular-nums text-slate-700 dark:text-slate-200">
                                            {fmtIN(totalTaxAmount)}
                                        </td>
                                        <td className="px-1 py-2 text-right pr-2 tabular-nums text-[#004687] dark:text-blue-400">
                                            {fmtIN(displayNetAmount)}
                                        </td>
                                        <td colSpan={13} />
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </SectionCard>

                    {/* ── Forwarding Details Card ── */}
                    <SectionCard icon={<MapPin size={13} className="text-white" />} title="Forwarding Details">
                        <div className="p-4 pt-4 pb-4">
                            {/* Row 1 — Expected Date | SQI CE | SQI PC | Attention */}
                            <div className="grid grid-cols-4 gap-4 mb-4">
                                <div>
                                    <Label icon={<CalendarDays size={11} />}>Expected Date</Label>
                                    <input
                                        type="date"
                                        value={expectedDate}
                                        onChange={(e) => setExpectedDate(e.target.value)}
                                        className={fieldCls}
                                    />
                                </div>
                                <div>
                                    <Label icon={<Star size={11} />}>Supplier Quality Index (CE)</Label>
                                    <input
                                        type="number"
                                        value={supplierQualityIndexCE}
                                        onChange={(e) => setSupplierQualityIndexCE(Number(e.target.value))}
                                        className={fieldCls}
                                    />
                                </div>
                                <div>
                                    <Label icon={<BarChart2 size={11} />}>Supplier Quality Index (PC)</Label>
                                    <input
                                        type="number"
                                        value={supplierQualityIndexPC}
                                        onChange={(e) => setSupplierQualityIndexPC(Number(e.target.value))}
                                        className={fieldCls}
                                    />
                                </div>
                                <div>
                                    <Label icon={<AtSign size={11} />}>Attention</Label>
                                    <input
                                        type="text"
                                        value={attention}
                                        onChange={(e) => setAttention(e.target.value)}
                                        placeholder="Enter Attention"
                                        className={fieldCls}
                                    />
                                </div>
                            </div>

                            {/* Row 2 — Shipping | Billing */}
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div>
                                    <Label icon={<MapPin size={11} />}>Shipping Address</Label>
                                    <textarea
                                        rows={3}
                                        value={shippingAddress}
                                        onChange={(e) => setShippingAddress(e.target.value)}
                                        placeholder="Enter Shipping Address"
                                        className={textareaCls}
                                    />
                                </div>
                                <div>
                                    <Label icon={<Receipt size={11} />}>Billing Address</Label>
                                    <textarea
                                        rows={3}
                                        value={billingAddress}
                                        onChange={(e) => setBillingAddress(e.target.value)}
                                        placeholder="Enter Billing Address"
                                        className={textareaCls}
                                    />
                                </div>
                            </div>

                            {/* Row 3 — Conditions | Completed */}
                            <div className="grid grid-cols-2 gap-4 items-end">
                                <div>
                                    <Label icon={<ScrollText size={11} />}>Conditions</Label>
                                    <textarea
                                        rows={3}
                                        value={conditions}
                                        onChange={(e) => setConditions(e.target.value)}
                                        placeholder="Enter Conditions, If Any"
                                        className={textareaCls}
                                    />
                                </div>
                                <div className="flex items-center gap-2 pb-1.5">
                                    <div
                                        onClick={() => setCompleted((v) => !v)}
                                        className={`w-5 h-5 rounded flex items-center justify-center border-2 cursor-pointer transition-all
                                            ${completed
                                                ? "bg-[#004687] border-[#004687] dark:bg-blue-600 dark:border-blue-600"
                                                : "bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-600 hover:border-sky-400 dark:hover:border-sky-400"
                                            }`}
                                    >
                                        {completed && (
                                            <svg viewBox="0 0 12 12" className="w-3 h-3 text-white fill-none stroke-white stroke-[2]">
                                                <polyline points="2,6 5,9 10,3" />
                                            </svg>
                                        )}
                                    </div>
                                    <label
                                        onClick={() => setCompleted((v) => !v)}
                                        className="text-[13px] text-slate-600 dark:text-slate-300 cursor-pointer select-none font-medium"
                                    >
                                        Completed
                                    </label>
                                </div>
                            </div>
                        </div>
                    </SectionCard>

                    {/* ── Bottom Section: Remarks + Totals ── */}
                    <div className="grid grid-cols-2 gap-4">
                        {/* Remarks */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-900">
                                <div className="w-6 h-6 rounded-md bg-[#004687]/10 dark:bg-blue-900/30 flex items-center justify-center">
                                    <MessageSquare size={13} className="text-[#004687] dark:text-blue-400" />
                                </div>
                                <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                                    Remarks
                                </span>
                            </div>
                            <div className="p-4">
                                <textarea
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    placeholder="Enter Remarks, If Any"
                                    rows={4}
                                    className="w-full px-3 py-2.5 text-[13px] text-slate-700 dark:text-slate-200 bg-transparent border border-slate-200 dark:border-slate-700 rounded-lg resize-none
                                        focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400
                                        placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all"
                                />
                            </div>
                        </div>

                        {/* Totals */}
                        <div className="rounded-xl border border-[#004687]/20 dark:border-blue-800/30 bg-gradient-to-br from-[#004687]/5 to-sky-50/40 dark:from-blue-900/20 dark:to-blue-900/10 shadow-sm p-4 flex flex-col gap-2">
                            {[
                                { label: "Net Quantity", value: String(totalNetQty), icon: <Hash size={12} /> },
                                { label: "Gross Amount", value: fmtIN(totalGrossAmount), icon: <ReceiptText size={12} /> },
                                { label: "Total Tax", value: fmtIN(totalTaxAmount), icon: <Percent size={12} /> },
                            ].map((row) => (
                                <div
                                    key={row.label}
                                    className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-700/50"
                                >
                                    <span className="flex items-center gap-2 text-[12px] font-semibold text-slate-500 dark:text-slate-400">
                                        <span className="text-[#004687]/60 dark:text-blue-400/60">{row.icon}</span>
                                        {row.label}
                                    </span>
                                    <span className="text-[13px] font-semibold tabular-nums text-slate-700 dark:text-slate-200 w-28 text-right">
                                        {row.value}
                                    </span>
                                </div>
                            ))}

                            {/* Net Amount — highlighted */}
                            <div className="flex items-center justify-between mt-1">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-[#004687]/10 dark:bg-blue-900/30 flex items-center justify-center">
                                        <Landmark size={18} className="text-[#004687] dark:text-blue-400" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                                            Net Amount
                                        </p>
                                        <p className="text-2xl font-bold text-[#004687] dark:text-blue-400 tabular-nums">
                                            ₹{fmtIN(displayNetAmount)}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Footer ── */}
                <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
                        <SlidersHorizontal size={10} /> Purchase Order Management
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleClear}
                            className="h-9 px-5 text-[13px] font-medium border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer"
                        >
                            <RefreshCw size={13} /> Clear
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={isSaving}
                            className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white rounded-lg shadow-none gap-1.5 flex items-center transition-colors disabled:opacity-70 cursor-pointer"
                        >
                            {isSaving ? (
                                <>
                                    <RotateCcw size={13} className="animate-spin" /> Saving…
                                </>
                            ) : (
                                <>
                                    <Save size={13} /> Submit
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Indent Details Modal */}
            <IndentDetailsModal
                open={indentModalOpen}
                onClose={() => setIndentModalOpen(false)}
                indentNo={selectedIndentRow?.IndentNo ?? ""}
                items={selectedIndentItems}
                loading={selectedIndentItemsLoading}
                error={selectedIndentItemsError}
            />

            {/* Purchase History Modal */}
            <PurchaseHistoryModal
                open={historyModalOpen}
                onClose={closeHistoryModal}
                itemName={historyItemName}
                rows={previousPurchaseDetails}
                loading={previousPurchaseDetailsLoading}
                error={previousPurchaseDetailsError}
            />
        </div>
    );
}
