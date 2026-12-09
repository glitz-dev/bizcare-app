import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
    fetchDocumentTypes,
    fetchDefaultAccountHead,
    fetchInvoiceTaxTypes,
    fetchDefaultStore,
    fetchAllSuppliers,
    fetchSupplierCurrentTotal,
    fetchCurrencyExRate,
    fetchPaymentTypes,
    fetchAccountHeads,
    fetchItemDetails,
    fetchSelectedItemForPR,
    clearSelectedItemForPR,
    savePurchase,
    fetchSelectedPurchase,
    updatePurchase,
    clearSelectedPurchase,
    clearUpdatePurchase,
    type UpdatePurchasePayload,
    type SelectedPurchase,
    type SavePurchasePayload,
    type SavePurchaseLineDetail,
    type SavePurchaseAdditionalDetail,
    type InPassItemDetail,
} from "@/store/features/inventory/procurement/purchaseSlice";
import {
    FileText,
    Hash,
    Calendar,
    Building2,
    CreditCard,
    Store,
    Receipt,
    ClipboardCheck,
    Package,
    BarChart2,
    DollarSign,
    Calculator,
    Plus,
    Trash2,
    Save,
    RotateCcw,
    ChevronDown,
    X,
    Info,
    ShoppingBag,
    ArrowUpCircle,
    ArrowDownCircle,
    BadgeIndianRupee,
    AlignJustify,
    ClipboardList,
    Check,
    RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { PageHeader } from "@/common/PageHeader";
import GoodsReceiptDialog, { type GoodsReceiptRow } from "./Goodsreceiptdialog";
import AdditionDialog, { type AdditionSaveRow } from "./Additiondialog";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PurchaseLineItem {
    id: number;
    itemId: number;        
    barcode: string;
    itemCode: string;
    hsn: string;
    item: string;
    grNo: string;
    spec: string;
    rateOn: string;
    basedOn: string;
    poQty: number;
    qty: number;
    billUnit: string;
    purchaseRate: number;
    netRate: number;
    discPercent: number;
    discAmount: number;
    grossAmount: number;
    taxPercent: number;
    taxAmount: number;
    netAmount: number;
    // Set only for lines prefilled from a goods receipt
    inPassId?: number;
    inPassMid?: number;
    inPassTid?: number;
    // Set only for lines loaded from an existing purchase (edit mode) so they round-trip on update
    billUnitId?: number;
    purchaseUnitId?: number;
    stockTypeId?: number;
    unitMultiplier?: number;
}

interface AdditionDeductionRow {
    id: number;
    ledger: string;
    amount: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function newLineItem(id: number): PurchaseLineItem {
    return {
        id,
        itemId: 0,
        barcode: "",
        itemCode: "",
        hsn: "",
        item: "",
        grNo: "",
        spec: "",
        rateOn: "",
        basedOn: "",
        poQty: 0,
        qty: 0,
        billUnit: "",
        purchaseRate: 0,
        netRate: 0,
        discPercent: 0,
        discAmount: 0,
        grossAmount: 0,
        taxPercent: 0,
        taxAmount: 0,
        netAmount: 0,
    };
}

function computeLine(item: PurchaseLineItem): PurchaseLineItem {
    const gross = item.qty * item.netRate;
    const discAmount = gross * (item.discPercent / 100);
    const grossAmount = gross - discAmount;
    const taxAmount = grossAmount * (item.taxPercent / 100);
    const netAmount = grossAmount + taxAmount;
    return { ...item, discAmount, grossAmount, taxAmount, netAmount };
}

function getToday() {
    return new Date().toISOString().split("T")[0];
}

// Server date ("2026-04-29T00:00:00", "29-04-2026", …) → "YYYY-MM-DD" for <input type="date">
function toInputDate(value: string | null | undefined): string {
    if (!value) return "";
    const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
    const dmy = value.match(/^(\d{2})-(\d{2})-(\d{4})/);
    if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    const d = new Date(value);
    return isNaN(d.getTime()) ? "" : d.toISOString().split("T")[0];
}

function buildInvoiceNo(prefix: string, startingNo: number): string {
    return `${prefix}-${startingNo}`;
}

// ─── Field Components ─────────────────────────────────────────────────────────

function FieldLabel({ icon: Icon, label, required }: { icon: React.ElementType; label: string; required?: boolean }) {
    return (
        <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
            <Icon size={12} className="text-[#004687] dark:text-blue-400" />
            {label}
            {required && <span className="text-red-400 ml-0.5">*</span>}
        </label>
    );
}

function FormInput({
    value,
    onChange,
    placeholder,
    type = "text",
    readOnly,
}: {
    value: string;
    onChange?: (v: string) => void;
    placeholder?: string;
    type?: string;
    readOnly?: boolean;
    className?: string;
}) {
    return (
        <input
            type={type}
            value={value}
            readOnly={readOnly}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder={placeholder}
            className={cn(
                "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg",
                "focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400",
                "placeholder:text-slate-300 dark:placeholder:text-slate-600 read-only:bg-slate-50 dark:read-only:bg-slate-800 read-only:text-slate-400 dark:[color-scheme:dark] transition-all",
            )}
        />
    );
}

function ClearableSelect({
    value,
    onChange,
    placeholder,
    options,
    disabled,
}: {
    value: string;
    onChange: (v: string) => void;
    placeholder: string;
    options: { value: string; label: string }[];
    disabled?: boolean;
}) {
    return (
        <DocumentCombobox
            value={value}
            onChange={onChange}
            options={options}
            placeholder={placeholder}
            searchPlaceholder="Search…"
            emptyText="No results found."
            disabled={disabled}
        />
    );
}

// ─── Line Item Row ─────────────────────────────────────────────────────────────

const LINE_ITEM_COLUMNS = [
    { label: "SI#", width: 42 },
    { label: "Barcode", width: 110 },
    { label: "Item Code", width: 110 },
    { label: "HSN", width: 90 },
    { label: "Item", width: 180 },
    { label: "GR No", width: 100 },
    { label: "Specification", width: 120 },
    { label: "Rate On", width: 100 },
    { label: "Based On", width: 100 },
    { label: "PO Qty", width: 80 },
    { label: "Qty", width: 80 },
    { label: "Bill Unit", width: 90 },
    { label: "P. Rate", width: 90 },
    { label: "Net Rate", width: 90 },
    { label: "Disc %", width: 75 },
    { label: "Disc Amt", width: 90 },
    { label: "Gross Amt", width: 100 },
    { label: "Tax %", width: 75 },
    { label: "Tax Amt", width: 90 },
    { label: "Net Amt", width: 100 },
    { label: "", width: 42 },
];

function LineItemRow({
    line,
    idx,
    onChange,
    onRemove,
}: {
    line: PurchaseLineItem;
    idx: number;
    onChange: (id: number, field: keyof PurchaseLineItem, value: string | number) => void;
    onRemove: (id: number) => void;
}) {
    const cellCls = "px-1 py-1.5";
    const inputCls =
        "h-7 w-full px-2 text-[12px] border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all";
    const readonlyCls =
        "h-7 w-full px-2 text-[12px] border border-slate-100 dark:border-slate-700 rounded-md bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center tabular-nums";

    return (
        <tr className={cn(
            "border-b border-slate-100 dark:border-slate-700 transition-colors group",
            idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/40 dark:bg-slate-800",
            "hover:bg-sky-50/30 dark:hover:bg-blue-900/30"
        )}>
            <td className="px-2 py-1.5 text-center">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-400/15 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                    {idx + 1}
                </span>
            </td>
            <td className={cellCls}><input className={inputCls} placeholder="Barcode" value={line.barcode} onChange={(e) => onChange(line.id, "barcode", e.target.value)} /></td>
            <td className={cellCls}><input className={inputCls} placeholder="Item Code" value={line.itemCode} onChange={(e) => onChange(line.id, "itemCode", e.target.value)} /></td>
            <td className={cellCls}><input className={inputCls} placeholder="HSN" value={line.hsn} onChange={(e) => onChange(line.id, "hsn", e.target.value)} /></td>
            <td className={cellCls}><input className={inputCls} placeholder="Item name" value={line.item} onChange={(e) => onChange(line.id, "item", e.target.value)} /></td>
            <td className={cellCls}><input className={inputCls} placeholder="GR No" value={line.grNo} onChange={(e) => onChange(line.id, "grNo", e.target.value)} /></td>
            <td className={cellCls}><input className={inputCls} placeholder="Spec" value={line.spec} onChange={(e) => onChange(line.id, "spec", e.target.value)} /></td>
            <td className={cellCls}><input className={inputCls} placeholder="Rate On" value={line.rateOn} onChange={(e) => onChange(line.id, "rateOn", e.target.value)} /></td>
            <td className={cellCls}><input className={inputCls} placeholder="Based On" value={line.basedOn} onChange={(e) => onChange(line.id, "basedOn", e.target.value)} /></td>
            <td className={cellCls}><input type="number" className={cn(inputCls, "text-right")} placeholder="0" value={line.poQty || ""} onChange={(e) => onChange(line.id, "poQty", parseFloat(e.target.value) || 0)} /></td>
            <td className={cellCls}><input type="number" className={cn(inputCls, "text-right")} placeholder="0" value={line.qty || ""} onChange={(e) => onChange(line.id, "qty", parseFloat(e.target.value) || 0)} /></td>
            <td className={cellCls}><input className={inputCls} placeholder="Unit" value={line.billUnit} onChange={(e) => onChange(line.id, "billUnit", e.target.value)} /></td>
            <td className={cellCls}><input type="number" className={cn(inputCls, "text-right")} placeholder="0.00" value={line.purchaseRate || ""} onChange={(e) => onChange(line.id, "purchaseRate", parseFloat(e.target.value) || 0)} /></td>
            <td className={cellCls}><input type="number" className={cn(inputCls, "text-right")} placeholder="0.00" value={line.netRate || ""} onChange={(e) => onChange(line.id, "netRate", parseFloat(e.target.value) || 0)} /></td>
            <td className={cellCls}><input type="number" className={cn(inputCls, "text-right")} placeholder="0" value={line.discPercent || ""} onChange={(e) => onChange(line.id, "discPercent", parseFloat(e.target.value) || 0)} /></td>
            <td className={cellCls}><div className={readonlyCls}>{line.discAmount.toFixed(2)}</div></td>
            <td className={cellCls}><div className={readonlyCls}>{line.grossAmount.toFixed(2)}</div></td>
            <td className={cellCls}><input type="number" className={cn(inputCls, "text-right")} placeholder="0" value={line.taxPercent || ""} onChange={(e) => onChange(line.id, "taxPercent", parseFloat(e.target.value) || 0)} /></td>
            <td className={cellCls}><div className={readonlyCls}>{line.taxAmount.toFixed(2)}</div></td>
            <td className={cellCls}><div className={cn(readonlyCls, "font-semibold text-[#004687] dark:text-blue-400")}>{line.netAmount.toFixed(2)}</div></td>
            <td className="px-1 py-1.5 text-center">
                <button
                    type="button"
                    onClick={() => onRemove(line.id)}
                    className="w-6 h-6 rounded-md flex items-center justify-center text-slate-300 dark:text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                >
                    <Trash2 size={11} />
                </button>
            </td>
        </tr>
    );
}

// ─── Additions / Deductions Row ────────────────────────────────────────────────

function AdjRow({
    row,
    onChange,
    onRemove,
}: {
    row: AdditionDeductionRow;
    onChange: (id: number, field: keyof AdditionDeductionRow, value: string | number) => void;
    onRemove: (id: number) => void;
}) {
    return (
        <div className="flex items-center gap-2 group">
            <input
                className="flex-1 h-8 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg
          focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-600 transition-all"
                placeholder="Ledger / Account head"
                value={row.ledger}
                onChange={(e) => onChange(row.id, "ledger", e.target.value)}
            />
            <input
                type="number"
                className="w-32 h-8 px-3 text-[13px] text-slate-700 dark:text-slate-200 text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg
          focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-600 transition-all tabular-nums"
                placeholder="0.00"
                value={row.amount || ""}
                onChange={(e) => onChange(row.id, "amount", parseFloat(e.target.value) || 0)}
            />
            <button
                type="button"
                onClick={() => onRemove(row.id)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 dark:text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
            >
                <X size={12} />
            </button>
        </div>
    );
}

// ─── Section Header (gradient, same look as Purchase Return) ──────────────────

function SectionHeader({
    icon: Icon,
    title,
    badge,
}: {
    icon: React.ElementType;
    title: string;
    badge?: string | number;
}) {
    return (
        <div className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50">
            <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                <Icon size={13} className="text-white" />
            </div>
            <span className="text-[13px] font-semibold text-white uppercase tracking-wide">{title}</span>
            {badge !== undefined && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/25 text-white text-[10px] font-bold">
                    {badge}
                </span>
            )}
        </div>
    );
}

// ─── Document Searchable Combobox ─────────────────────────────────────────────

function DocumentCombobox({
    value,
    onChange,
    options,
    loading,
    placeholder = "Select Document",
    searchPlaceholder = "Search document…",
    emptyText = "No document found.",
    onOpen,
    disabled,
}: {
    value: string;
    onChange: (v: string) => void;
    options: { value: string; label: string }[];
    loading?: boolean;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    onOpen?: () => void;
    disabled?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const selectedLabel = options.find((o) => o.value === value)?.label ?? value;

    const handleOpenChange = (next: boolean) => {
        if (next) onOpen?.();
        setOpen(next);
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    disabled={disabled}
                    className={cn(
                        "w-full h-9 px-3 pr-8 text-[13px] text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg",
                        "focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all",
                        "flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed",
                        !value && "text-slate-300 dark:text-slate-500"
                    )}
                >
                    <span className={cn("truncate", value ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500")}>
                        {loading ? "Loading…" : value ? selectedLabel : placeholder}
                    </span>
                    <div className="absolute right-2 flex items-center gap-1">
                        {value && (
                            <span
                                role="button"
                                onClick={(e) => { e.stopPropagation(); onChange(""); }}
                                className="text-slate-300 dark:text-slate-500 hover:text-slate-500 dark:hover:text-slate-300 transition-colors"
                            >
                                <X size={11} />
                            </span>
                        )}
                        <ChevronDown size={13} className="text-slate-400 pointer-events-none" />
                    </div>
                </button>
            </PopoverTrigger>
            <PopoverContent className="p-0 w-64 dark:bg-slate-900 dark:border-slate-700" align="start">
                <Command className="dark:bg-slate-900">
                    <CommandInput placeholder={searchPlaceholder} className="h-8 text-[13px] dark:text-slate-200" />
                    <CommandList>
                        <CommandEmpty className="py-3 text-center text-[12px] text-slate-400">
                            {emptyText}
                        </CommandEmpty>
                        <CommandGroup>
                            {options.map((o) => (
                                <CommandItem
                                    key={o.value}
                                    value={o.label}
                                    onSelect={() => {
                                        onChange(o.value);
                                        setOpen(false);
                                    }}
                                    className="text-[13px] cursor-pointer dark:text-slate-200"
                                >
                                    <Check
                                        size={13}
                                        className={cn(
                                            "mr-2 shrink-0",
                                            value === o.value ? "opacity-100 text-[#004687] dark:text-blue-400" : "opacity-0"
                                        )}
                                    />
                                    {o.label}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

// ─── Supplier Searchable Combobox ─────────────────────────────────────────────

function SupplierCombobox({
    value,
    onChange,
    options,
    loading,
    onOpen,
    creditLimitDays,
}: {
    value: string;
    onChange: (v: string) => void;
    options: { value: string; label: string; subLabel?: string }[];
    loading?: boolean;
    onOpen?: () => void;
    creditLimitDays?: number | null;
}) {
    const [open, setOpen] = useState(false);
    const selected = options.find((o) => o.value === value);

    const handleOpenChange = (next: boolean) => {
        if (next) onOpen?.();
        setOpen(next);
    };

    return (
        <div>
            <Popover open={open} onOpenChange={handleOpenChange}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className={cn(
                            "w-full h-9 px-3 pr-8 text-[13px] text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg",
                            "focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all",
                            "flex items-center justify-between relative"
                        )}
                    >
                        <span className={cn("truncate", value ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500")}>
                            {loading ? "Loading…" : value ? selected?.label : "Select Supplier"}
                        </span>
                        <div className="absolute right-2 flex items-center gap-1">
                            {value && (
                                <span
                                    role="button"
                                    onClick={(e) => { e.stopPropagation(); onChange(""); }}
                                    className="text-slate-300 dark:text-slate-500 hover:text-slate-500 dark:hover:text-slate-300 transition-colors"
                                >
                                    <X size={11} />
                                </span>
                            )}
                            <ChevronDown size={13} className="text-slate-400 pointer-events-none" />
                        </div>
                    </button>
                </PopoverTrigger>
                <PopoverContent className="p-0 w-80 dark:bg-slate-900 dark:border-slate-700" align="start">
                    <Command className="dark:bg-slate-900">
                        <CommandInput placeholder="Search supplier…" className="h-8 text-[13px] dark:text-slate-200" />
                        <CommandList className="max-h-56">
                            {loading ? (
                                <div className="py-4 text-center text-[12px] text-slate-400">Loading suppliers…</div>
                            ) : (
                                <>
                                    <CommandEmpty className="py-3 text-center text-[12px] text-slate-400">
                                        No supplier found.
                                    </CommandEmpty>
                                    <CommandGroup>
                                        {options.map((o) => (
                                            <CommandItem
                                                key={o.value}
                                                value={o.label}
                                                onSelect={() => {
                                                    onChange(o.value);
                                                    setOpen(false);
                                                }}
                                                className="text-[13px] cursor-pointer flex items-start gap-2 py-2 dark:text-slate-200"
                                            >
                                                <Check
                                                    size={13}
                                                    className={cn(
                                                        "mt-0.5 shrink-0",
                                                        value === o.value ? "opacity-100 text-[#004687] dark:text-blue-400" : "opacity-0"
                                                    )}
                                                />
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-medium text-slate-700 dark:text-slate-200 truncate">{o.label}</span>
                                                    {o.subLabel && (
                                                        <span className="text-[11px] text-slate-400 truncate">{o.subLabel}</span>
                                                    )}
                                                </div>
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </>
                            )}
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
            {value && creditLimitDays != null && (
                <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-red-500">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                    Credit limit days: {creditLimitDays}
                </p>
            )}
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface CreatePurchaseFormProps {
    onClose: (invoiceNo?: string) => void;
    /** When set, the form loads this purchase and saves via update instead of create */
    purchaseId?: number;
}

export default function CreatePurchaseForm({ onClose, purchaseId }: CreatePurchaseFormProps) {
    // ── Redux ──
    const dispatch = useDispatch<AppDispatch>();
    const {
        documentTypes,
        documentTypesLoading,
        defaultAccountHead,
        defaultAccountHeadLoading,
        invoiceTaxTypes,
        invoiceTaxTypesLoading,
        defaultStores,
        suppliers,
        paymentTypes,
        paymentTypesLoading,
        suppliersLoading,
        supplierCurrentTotal,
        supplierCurrentTotalLoading,
        currencyExRate,
        currencyExRateLoading,
        accountHeads,
        accountHeadsLoading,
        accountHeadDefault,
        itemDetails,
        itemDetailsLoading,
        selectedItemForPR,
        selectedItemForPRLoading,
        selectedPurchase,
        selectedPurchaseLoading,
        selectedPurchaseError,
    } = useSelector((state: RootState) => state.purchase);

    const isEdit = purchaseId != null;
    // Only trust the stored purchase if it is the one being edited (guards against a stale previous edit)
    const editing = isEdit && selectedPurchase?.PurchaseID === purchaseId ? selectedPurchase : null;

    console.log('.....accountHeadDefault', accountHeadDefault)

    // Step 1 — fetch document types on mount
    useEffect(() => {
        dispatch(fetchDocumentTypes({ documentType: "Purchase" }));
    }, [dispatch]);

    useEffect(() => {
        if (isEdit || documentTypes.length === 0) return;
        const defaultDoc =
            documentTypes.find((d) => d.SetDefault) ?? documentTypes[0];
        dispatch(fetchDefaultAccountHead({ documentID: defaultDoc.DocumentID }));
    }, [documentTypes, dispatch, isEdit]);

    // Step 3 — prefill the Document field once the account head resolves
    useEffect(() => {
        if (!isEdit && defaultAccountHead.length > 0) {
            const head = defaultAccountHead[0];
            setDocument_(String(head.DocumentID));
        }
    }, [defaultAccountHead, isEdit]);

    // Fetch default store on mount
    useEffect(() => {
        dispatch(fetchDefaultStore({}));
        dispatch(fetchPaymentTypes({}));
        dispatch(fetchAccountHeads());
        dispatch(fetchItemDetails({}));
    }, [dispatch]);

    // Prefill store when defaultStores loads
    useEffect(() => {
        if (!isEdit && defaultStores.length > 0) {
            setStore(String(defaultStores[0].StoreID));
        }
    }, [defaultStores, isEdit]);

    // Prefill accountHead when default resolves
    useEffect(() => {
        if (!isEdit && accountHeadDefault) {
            setAccountHead(String(accountHeadDefault.HeadID));
        }
    }, [accountHeadDefault, isEdit]);

    // ── Document type options derived from Redux state ──
    const documentTypeOptions = useMemo(
        () => documentTypes.map((d) => ({ value: String(d.DocumentID), label: d.DocumentName })),
        [documentTypes]
    );

    // ── General fields ──
    const [document_, setDocument_] = useState("");
    const [invoiceNo, setInvoiceNo] = useState("");
    const [invoiceDate, setInvoiceDate] = useState(getToday());
    const [invoiceTaxType, setInvoiceTaxType] = useState("");
    const [store, setStore] = useState("");
    const [supplierInvDate, setSupplierInvDate] = useState("");
    const [supplier, setSupplier] = useState("");
    const [supplierInvNo, setSupplierInvNo] = useState("");
    const [currentBalance, setCurrentBalance] = useState("0");
    const [exchRate, setExchRate] = useState("");
    const [paymentType, setPaymentType] = useState("");
    const [accountHead, setAccountHead] = useState("");
    const [goodsReceipt, setGoodsReceipt] = useState("");
    const [roundOff, setRoundOff] = useState(false);
    const [remarks, setRemarks] = useState("");
    const [grDialogOpen, setGrDialogOpen] = useState(false);
    // TDS / TCS section — revealed once goods receipts are selected
    const [showTdsTcs, setShowTdsTcs] = useState(false);
    const [tdsHead, setTdsHead] = useState("");
    const [tdsPercent, setTdsPercent] = useState("");
    const [tdsApplicableOn, setTdsApplicableOn] = useState("0");
    const [tdsIncludeTax, setTdsIncludeTax] = useState(false);
    const [tcsHead, setTcsHead] = useState("");
    const [tcsPercent, setTcsPercent] = useState("");
    const [tcsApplicableOn, setTcsApplicableOn] = useState("0");
    const [quickEntryItem, setQuickEntryItem] = useState("");
    const [quickEntryItemCode, setQuickEntryItemCode] = useState("");
    const [quickEntryHsn, setQuickEntryHsn] = useState("");
    const [quickEntryQty, setQuickEntryQty] = useState<number | "">("");
    const [quickEntryChecked, setQuickEntryChecked] = useState(false);

    // ── Line Items ──
    const [lines, setLines] = useState<PurchaseLineItem[]>([newLineItem(1)]);
    const nextId = useRef(2);

    const updateLine = useCallback((id: number, field: keyof PurchaseLineItem, value: string | number) => {
        setLines((prev) =>
            prev.map((l) => (l.id === id ? computeLine({ ...l, [field]: value }) : l))
        );
    }, []);
    const itemOptions = useMemo(
        () => itemDetails.map((item) => ({
            value: String(item.ItemID),
            label: item.ItemName,
            subLabel: item.ItemCode ?? undefined,
        })),
        [itemDetails]
    );

    // Step 4 — autofill Invoice No. whenever the selected document changes
    useEffect(() => {
        if (isEdit) return; // keep the saved invoice number
        if (!document_) { setInvoiceNo(""); return; }
        const selected = documentTypes.find((d) => String(d.DocumentID) === document_);
        if (selected) {
            setInvoiceNo(buildInvoiceNo(selected.Prefix, selected.StartingNo));
        }
    }, [document_, documentTypes, isEdit]);

    // Step 5 — fetch invoice tax types whenever document changes
    useEffect(() => {
        if (!document_) { setInvoiceTaxType(""); return; }
        dispatch(fetchInvoiceTaxTypes({ documentID: Number(document_) }));
    }, [document_, dispatch]);

    // Step 6 — prefill Invoice Tax Type with the first result
    useEffect(() => {
        if (isEdit) return; // keep the saved tax type
        if (invoiceTaxTypes.length > 0) {
            setInvoiceTaxType(String(invoiceTaxTypes[0].InvoiceTaxTypeID));
        } else {
            setInvoiceTaxType("");
        }
    }, [invoiceTaxTypes, isEdit]);


    const removeLine = useCallback((id: number) => {
        setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
    }, []);

    // ── Additions / Deductions ──
    const [additions, setAdditions] = useState<AdditionDeductionRow[]>([]);
    const [deductions, setDeductions] = useState<AdditionDeductionRow[]>([]);
    const adjNextId = useRef(1);

    // ── Edit mode: fill every field from the loaded purchase ──
    const applySelectedPurchase = useCallback((sp: SelectedPurchase) => {
        setDocument_(String(sp.DocumentID));
        setInvoiceNo(sp.InvoiceNo ?? "");
        setInvoiceDate(toInputDate(sp.InvoiceDate) || getToday());
        setInvoiceTaxType(sp.InvoiceTaxTypeID ? String(sp.InvoiceTaxTypeID) : "");
        setStore(sp.StoreID ? String(sp.StoreID) : "");
        setSupplier(sp.SupplierID ? String(sp.SupplierID) : "");
        setSupplierInvNo(sp.SupInvoiceNo ?? "");
        setSupplierInvDate(toInputDate(sp.SupInvoiceDate));
        setExchRate(sp.CurrencyExchRate != null ? String(sp.CurrencyExchRate) : "");
        setPaymentType(sp.PaymentTypeID ? String(sp.PaymentTypeID) : "");
        setAccountHead(sp.DebitHeadID ? String(sp.DebitHeadID) : "");
        setGoodsReceipt(sp.InpassNo ?? "");
        setRoundOff(!!sp.RoundOffAmount);
        setRemarks(sp.Remarks ?? "");

        setShowTdsTcs(!!sp.InpassNo || !!sp.TDSHeadID || !!sp.TCSHeadID);
        setTdsHead(sp.TDSHeadID ? String(sp.TDSHeadID) : "");
        setTdsPercent(sp.TDSPer != null ? String(sp.TDSPer) : "");
        setTdsApplicableOn(String(sp.TDSApplicableOn ?? 0));
        setTdsIncludeTax(!!sp.TaxInTDS);
        setTcsHead(sp.TCSHeadID ? String(sp.TCSHeadID) : "");
        setTcsPercent(sp.TCSPer != null ? String(sp.TCSPer) : "");
        setTcsApplicableOn(String(sp.TCSApplicableOn ?? 0));

        const details = sp.LstPurchaseDetails ?? [];
        setLines(
            details.length > 0
                ? details.map((d) =>
                    computeLine({
                        id: nextId.current++,
                        itemId: d.ItemID,
                        barcode: d.BarCode ?? "",
                        itemCode: d.ItemCode ?? "",
                        hsn: "",
                        item: d.ItemName,
                        grNo: d.InPassNo ?? "",
                        spec: d.Spec ?? "",
                        rateOn: "",
                        basedOn: "",
                        poQty: d.OrderedQty ?? 0,
                        qty: d.Quantity,
                        billUnit: d.BillUnit ?? "",
                        purchaseRate: d.PurchaseRate,
                        netRate: d.NetPRate || d.PurchaseRate,
                        discPercent: d.DiscountPercentage ?? 0,
                        discAmount: 0,
                        grossAmount: 0,
                        taxPercent:
                            d.TaxPercentage ||
                            (d.SGSTPer ?? 0) + (d.CGSTPer ?? 0) + (d.IGSTPer ?? 0),
                        taxAmount: 0,
                        netAmount: 0,
                        inPassId: d.InpassMID ?? undefined,
                        inPassMid: d.InpassMID ?? undefined,
                        inPassTid: d.InpassTID ?? undefined,
                        billUnitId: d.BillUnitID,
                        purchaseUnitId: d.PurchaseUnitID,
                        stockTypeId: d.StockTypeID,
                        unitMultiplier: d.UnitMultiplier,
                    })
                )
                : [newLineItem(1)]
        );

        const toAdjRows = (list: unknown[] | null, deduction: boolean): AdditionDeductionRow[] =>
            (list ?? [])
                .map((r) => r as Record<string, unknown>)
                .filter((r) => Boolean(r.IsDeduction) === deduction)
                .map((r) => ({
                    id: adjNextId.current++,
                    ledger: String(r.HeadName ?? r.ServiceItem ?? ""),
                    amount: Number(r.Amount ?? 0),
                }));
        setAdditions(toAdjRows(sp.LstPurchaseAdditionalDetails, false));
        setDeductions(toAdjRows(sp.LstPurchaseAdditionalDetails, true));
    }, []);

    useEffect(() => {
        if (editing) applySelectedPurchase(editing);
    }, [editing, applySelectedPurchase]);

    const [additionDialogOpen, setAdditionDialogOpen] = useState(false);

    // "Add" in the Additions section → open the modal (it fetches the addition heads itself)
    const addAddition = () => {
        if (!document_) {
            toast.error("Select a Document first");
            return;
        }
        if (!invoiceTaxType) {
            toast.error("Select an Invoice Tax Type first");
            return;
        }
        if (!supplier) {
            toast.error("Select a supplier first");
            return;
        }
        setAdditionDialogOpen(true);
    };

    const handleAdditionSave = (rows: AdditionSaveRow[]) => {
        setAdditions((prev) => [
            ...prev,
            ...rows.map((r) => ({ id: adjNextId.current++, ledger: r.ledger, amount: r.amount })),
        ]);
    };
    const addDeduction = () => {
        setDeductions((prev) => [...prev, { id: adjNextId.current++, ledger: "", amount: 0 }]);
    };

    const updateAdj = (
        setter: React.Dispatch<React.SetStateAction<AdditionDeductionRow[]>>,
        id: number,
        field: keyof AdditionDeductionRow,
        value: string | number
    ) => {
        setter((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
    };

    const removeAdj = (
        setter: React.Dispatch<React.SetStateAction<AdditionDeductionRow[]>>,
        id: number
    ) => {
        setter((prev) => prev.filter((r) => r.id !== id));
    };

    // ── Totals ──
    const netAmount = useMemo(() => lines.reduce((sum, l) => sum + l.netAmount, 0), [lines]);
    const summaryGross = useMemo(() => lines.reduce((sum, l) => sum + l.grossAmount, 0), [lines]);
    const summaryTotalTax = useMemo(() => lines.reduce((sum, l) => sum + l.taxAmount, 0), [lines]);
    const summaryPreNet = netAmount; // same value sent as PreNetAmount on submit
    const totalAdditions = useMemo(() => additions.reduce((s, r) => s + r.amount, 0), [additions]);
    const totalDeductions = useMemo(() => deductions.reduce((s, r) => s + r.amount, 0), [deductions]);
    const grandTotal =
        netAmount + totalAdditions - totalDeductions +
        (roundOff
            ? Math.round(netAmount + totalAdditions - totalDeductions) - (netAmount + totalAdditions - totalDeductions)
            : 0);

    // ── Submit / Clear ──
    const [saving, setSaving] = useState(false);

    // Helper: convert local "YYYY-MM-DD" date to the two formats the API needs
    const toIsoAndStr = (dateStr: string): { iso: string; str: string } => {
        if (!dateStr) {
            const now = new Date().toISOString();
            const [y, m, d] = now.split("T")[0].split("-");
            return { iso: now, str: `${d}-${m}-${y}` };
        }
        const [y, m, d] = dateStr.split("-");
        // Build a UTC noon timestamp so timezone drift can't shift the date
        const iso = new Date(`${y}-${m}-${d}T12:00:00.000Z`).toISOString();
        return { iso, str: `${d}-${m}-${y}` };
    };

    const handleSubmit = async () => {
        // ── Validation ──
        if (!invoiceNo) { toast.error("Invoice No. is required"); return; }
        if (!supplier) { toast.error("Supplier is required"); return; }
        if (!store) { toast.error("Store is required"); return; }
        if (lines.every((l) => !l.item)) { toast.error("Add at least one line item"); return; }

        // ── Resolve lookup objects ──
        const selectedDoc = documentTypes.find((d) => String(d.DocumentID) === document_);
        const selectedSupplier = suppliers.find((s) => String(s.SupplierID) === supplier);
        const selectedStore = defaultStores.find((s) => String(s.StoreID) === store);
        const selectedPayment = paymentTypes.find((p) => String(p.PaymentTypeID) === paymentType);
        const selectedTaxType = invoiceTaxTypes.find((t) => String(t.InvoiceTaxTypeID) === invoiceTaxType);
        const selectedAccountHead = accountHeads.find((h) => String(h.HeadID) === accountHead);
        const selectedDefaultHead = defaultAccountHead[0] ?? null;

        const { iso: invoiceDateIso, str: invoiceDateStr } = toIsoAndStr(invoiceDate);
        const { iso: supInvDateIso, str: supInvDateStr } = toIsoAndStr(supplierInvDate);

        // ── Build LstPurchaseDetails ──
        const lstPurchaseDetails: SavePurchaseLineDetail[] = lines
            .filter((l) => l.item)
            .map((l) => {
                const taxHalf = l.taxPercent / 2;
                const sgstAmt = l.grossAmount * (taxHalf / 100);
                const cgstAmt = sgstAmt;
                return {
                    TaxPercentage: l.taxPercent,
                    InPassID: l.inPassId ?? null,
                    InPassMID: l.inPassMid ?? null,
                    InPassNo: l.grNo || null,
                    InPassTID: l.inPassTid ?? null,
                    OrderedQty: l.poQty,
                    ItemID: l.itemId || 0,
                    ItemCode: l.itemCode,
                    ItemName: l.item,
                    Hsn: l.hsn,
                    Barcode: l.barcode,
                    Spec: l.spec,
                    RateOn: l.rateOn,
                    BasedOn: l.basedOn,
                    Qty: l.qty,
                    BillUnitID: l.billUnitId ?? 0,
                    BillUnit: l.billUnit,
                    PurchaseRate: l.purchaseRate,
                    NetRate: l.netRate,
                    DiscountPercentage: l.discPercent,
                    DiscountAmount: l.discAmount,
                    GrossAmount: l.grossAmount,
                    TaxAmount: l.taxAmount,
                    NetAmount: l.netAmount,
                    GrossAmountBase: l.grossAmount,
                    TaxAmountBase: l.taxAmount,
                    NetAmountBase: l.netAmount,
                    SGST: taxHalf,
                    CGST: taxHalf,
                    IGST: 0,
                    UTGST: 0,
                    CESS: 0,
                    SGSTAmount: sgstAmt,
                    CGSTAmount: cgstAmt,
                    IGSTAmount: 0,
                    UTGSTAmount: 0,
                    CESSAmount: 0,
                    VATAmount: 0,
                    TaxCategoryCode: "",
                    TaxCategoryId: 0,
                    GSTCategoryMID: 0,
                    GSTCategoryTID: 0,
                    StockTypeID: l.stockTypeId ?? 0,
                    PurchaseUnitID: l.purchaseUnitId ?? 0,
                    UnitMultiplier: l.unitMultiplier ?? 1,
                };
            });

        // ── Build LstPurchaseAdditionalDetails ──
        const lstAdditional: SavePurchaseAdditionalDetail[] = [
            ...additions.map((r) => ({
                HeadID: 0,
                HeadName: r.ledger,
                Amount: r.amount,
                AmountBase: r.amount,
                IsDeduction: false,
            })),
            ...deductions.map((r) => ({
                HeadID: 0,
                HeadName: r.ledger,
                Amount: r.amount,
                AmountBase: r.amount,
                IsDeduction: true,
            })),
        ];

        // ── Compute aggregate totals ──
        const totalQty = lines.reduce((s, l) => s + l.qty, 0);
        const totalDisc = lines.reduce((s, l) => s + l.discAmount, 0);
        const totalGross = lines.reduce((s, l) => s + l.grossAmount, 0);
        const totalTaxAmt = lines.reduce((s, l) => s + l.taxAmount, 0);
        const totalSGSTAmt = lines.reduce((s, l) => s + l.grossAmount * ((l.taxPercent / 2) / 100), 0);
        const totalCGSTAmt = totalSGSTAmt;
        const roundOffAmt = roundOff ? Math.round(grandTotal) - grandTotal : 0;
        const fmt = (n: number, decimals = 3) => n.toFixed(decimals);

        // ── Assemble full payload ──
        const payload: SavePurchasePayload = {
            // Document
            DocumentID: Number(document_),
            DocumentName: selectedDoc?.DocumentName ?? "",
            DocumentTypeName: selectedDoc?.DocumentName ?? "",
            AgainstDocID: selectedDefaultHead?.DocumentID ?? 0,
            AgainstDocumentName: selectedDefaultHead?.DocumentName ?? "",
            InvoiceNo: invoiceNo,
            InvoiceDate: invoiceDateIso,
            InvoiceDateStr: invoiceDateStr,
            InvoiceTypeID: selectedDoc?.DocumentTypeID ?? 3,
            InvoiceTaxTypeID: Number(invoiceTaxType),
            InvoiceTaxType: selectedTaxType?.InvoiceTaxType ?? "",
            TaxMasterID: selectedDoc?.TaxMasterID ?? 1,
            TaxMasterName: "",
            TaxPercHead: "Tax %",
            TaxAmountHead: "Tax Amt",
            IsGST: selectedDoc?.IsGST ?? false,
            // Supplier
            SupplierID: Number(supplier),
            SupplierName: selectedSupplier?.SupplierName ?? editing?.SupplierName ?? "",
            SupInvoiceNo: supplierInvNo,
            SupInvoiceDate: supInvDateIso,
            SupInvoiceDateStr: supInvDateStr,
            PartyCreditLimitAmt: selectedSupplier?.PartyCreditLimitAmt ?? null,
            PartyCreditLimitDays: selectedSupplier?.PartyCreditLimitDays ?? 0,
            // Store / Payment
            StoreID: Number(store),
            StoreName: selectedStore?.StoreName ?? editing?.StoreName ?? "",
            PaymentTypeID: Number(paymentType),
            PaymentTypeName: selectedPayment?.PaymentTypeName ?? "",
            DebitHeadID: selectedAccountHead?.HeadID ?? selectedDefaultHead?.HeadID ?? editing?.DebitHeadID ?? 0,
            DebitHeadName: selectedAccountHead?.HeadName ?? selectedDefaultHead?.HeadName ?? editing?.DebitHeadName ?? "",
            // Currency
            CurrencyID: selectedSupplier?.CurrencyID ?? editing?.CurrencyID ?? 4,
            Currency: selectedSupplier?.Currency ?? editing?.Currency ?? "Rupees",
            CurrencyExchRate: parseFloat(exchRate) || 1,
            // Amounts
            CurrentTotal: parseFloat(currentBalance) || 0,
            GrossAmount: fmt(totalGross),
            GrossAmountBase: totalGross,
            NetAmount: fmt(netAmount, 2),
            NetAmountBase: fmt(netAmount, 2),
            PreNetAmount: fmt(netAmount, 3),
            PreNetAmountBase: fmt(netAmount, 3),
            NetTotal: fmt(grandTotal, 3),
            NetTotalBase: fmt(grandTotal, 3),
            TotalQuantity: fmt(totalQty),
            TotalDiscount: fmt(totalDisc),
            TotalDiscountBase: totalDisc,
            TotalTax: fmt(totalTaxAmt, 3),
            TotalTaxBase: fmt(totalTaxAmt, 3),
            BillwiseDiscountPer: 0,
            BillwiseDiscountAmt: "0.000",
            OtherAdditionalAmount: fmt(totalAdditions),
            OtherAdditionalAmountBase: fmt(totalAdditions),
            OtherDeductionAmount: fmt(totalDeductions),
            OtherDeductionAmountBase: fmt(totalDeductions),
            // Tax breakdown (SGST/CGST split; IGST for inter-state)
            TotalSGSTAmt: totalSGSTAmt,
            TotalCGSTAmt: totalCGSTAmt,
            TotalIGSTAmt: 0,
            TotalUTGSTAmt: 0,
            TotalCESSAmt: 0,
            TotalVATAmount: 0,
            TotalTCS: "0.000",
            TotalTCSAmt: "0.00",
            TotalTDS: "0.000",
            TotalTDSAmt: null,
            TCSApplicableOn: 0,
            TDSApplicableOn: 0,
            // Round-off
            RoundOff: roundOff,
            RoundOffAmount: roundOffAmt,
            RoundOffAmountBase: roundOffAmt,
            // Misc
            InPassNo: goodsReceipt,
            ChequeDate: null,
            // Lists
            LstPurchaseDetails: lstPurchaseDetails,
            LstPurchaseAdditionalDetails: lstAdditional,
        };

        setSaving(true);
        try {
            if (isEdit && editing) {
                // Pass the server record through unchanged, then overlay what the form edits
                const updatePayload: UpdatePurchasePayload = {
                    ...editing,
                    ...payload,
                    PurchaseID: editing.PurchaseID,
                    AgainstDocumentName: editing.AgainstDocumentName,
                };
                // The form doesn't know the original AgainstDocID — don't overwrite it with 0
                delete updatePayload.AgainstDocID;

                const updateResult = await dispatch(updatePurchase({ payload: updatePayload }));
                if (updatePurchase.fulfilled.match(updateResult)) {
                    toast.success(`Purchase updated successfully — ${invoiceNo}`, { duration: 5000 });
                    onClose(invoiceNo);
                } else {
                    toast.error(
                        typeof updateResult.payload === "string"
                            ? updateResult.payload
                            : "Failed to update purchase. Please try again."
                    );
                }
                return;
            }

            const result = await dispatch(savePurchase({ payload }));
            if (savePurchase.fulfilled.match(result)) {
                toast.success(`Purchase saved successfully — ${invoiceNo}`, {
                    duration: 5000,
                });
                onClose(result.payload.InvoiceNo ?? undefined);
            } else {
                const errMsg = typeof result.payload === "string"
                    ? result.payload
                    : "Failed to save purchase. Please try again.";
                toast.error(errMsg);
            }
        } finally {
            setSaving(false);
        }
    };

    const handleClear = () => {
        // Edit mode: "Reset" restores the values as loaded from the server
        if (isEdit && editing) {
            applySelectedPurchase(editing);
            return;
        }
        // Restore the prefilled default document and its invoice number on clear
        const defaultDocId =
            defaultAccountHead.length > 0 ? String(defaultAccountHead[0].DocumentID) : "";
        setDocument_(defaultDocId);
        const defaultDoc = documentTypes.find((d) => String(d.DocumentID) === defaultDocId);
        setInvoiceNo(defaultDoc ? buildInvoiceNo(defaultDoc.Prefix, defaultDoc.StartingNo) : "");
        // Restore the autofilled tax type (Steps 5/6 will also re-run via document_ change)
        setInvoiceTaxType(invoiceTaxTypes.length > 0 ? String(invoiceTaxTypes[0].InvoiceTaxTypeID) : "");
        setSupplier("");
        setSupplierInvNo("");
        setSupplierInvDate("");
        setExchRate("");
        setGoodsReceipt("");
        setShowTdsTcs(false);
        setPaymentType("Credit");
        setAccountHead("");
        setRemarks("");
        setRoundOff(false);
        setLines([newLineItem(1)]);
        setAdditions([]);
        setDeductions([]);
        setStore(defaultStores.length > 0 ? String(defaultStores[0].StoreID) : "");
    };

    const handleQuickEntrySelect = useCallback(() => {
        if (!quickEntryItem || !selectedItemForPR) return;

        const newLine: PurchaseLineItem = computeLine({
            id: nextId.current++,
            itemId: selectedItemForPR.ItemID,
            barcode: "",
            itemCode: selectedItemForPR.ItemCode ?? "",
            hsn: selectedItemForPR.Hsn ?? "",
            item: selectedItemForPR.ItemName ?? "",
            grNo: "",
            spec: selectedItemForPR.Spec ?? "",
            rateOn: "",
            basedOn: "",
            poQty: 0,
            qty: typeof quickEntryQty === "number" ? quickEntryQty : 0,
            billUnit: selectedItemForPR.BillUnit ?? "",
            purchaseRate: selectedItemForPR.PurchaseRate ?? 0,
            netRate: selectedItemForPR.PurchaseRate ?? 0,
            discPercent: 0,
            discAmount: 0,
            grossAmount: 0,
            taxPercent: (selectedItemForPR.SGST ?? 0) + (selectedItemForPR.CGST ?? 0) + (selectedItemForPR.IGST ?? 0),
            taxAmount: 0,
            netAmount: 0,
        });

        setLines((prev) => [...prev, newLine]);

        // Reset quick entry row
        setQuickEntryItem("");
        setQuickEntryItemCode("");
        setQuickEntryHsn("");
        setQuickEntryQty("");
        setQuickEntryChecked(false);
        dispatch(clearSelectedItemForPR());
    }, [quickEntryItem, quickEntryQty, selectedItemForPR, dispatch]);

    // Goods receipt chosen in the dialog → fill the GR field and prefill line items
    const handleGrSelect = useCallback(
        (rows: GoodsReceiptRow[], items: InPassItemDetail[]) => {
            setGoodsReceipt(rows.map((r) => r.grNo).join(", "));
            setShowTdsTcs(true);
            if (items.length === 0) return;
            setLines(
                items.map((it) =>
                    computeLine({
                        id: nextId.current++,
                        itemId: it.ItemID,
                        barcode: "",
                        itemCode: "",
                        hsn: "",
                        item: it.ItemName,
                        grNo: it.InPassNo,
                        spec: it.Spec ?? "",
                        rateOn: "",
                        basedOn: "",
                        poQty: it.OrderedQty,
                        qty: it.Quantity,
                        billUnit: it.BillUnit ?? it.PurchaseUnit ?? "",
                        purchaseRate: it.PurchaseRate,
                        netRate: it.PurchaseRate,
                        discPercent: 0,
                        discAmount: 0,
                        grossAmount: 0,
                        taxPercent: it.TaxRate,
                        taxAmount: 0,
                        netAmount: 0,
                        inPassId: it.InPassID,
                        inPassMid: it.InPassMID,
                        inPassTid: it.InPassTID,
                    })
                )
            );
        },
        []
    );

    // ── Options ──
    const taxTypeOptions = useMemo(
        () => invoiceTaxTypes.map((t) => ({
            value: String(t.InvoiceTaxTypeID),
            label: t.InvoiceTaxType,
        })),
        [invoiceTaxTypes]
    );
    const storeOptions = useMemo(() => {
        const opts = defaultStores.map((s) => ({ value: String(s.StoreID), label: s.StoreName }));
        // Edit mode: make sure the saved store resolves to a label even if it isn't the default store
        if (editing?.StoreID && !opts.some((o) => o.value === String(editing.StoreID))) {
            opts.unshift({ value: String(editing.StoreID), label: editing.StoreName });
        }
        return opts;
    }, [defaultStores, editing]);
    const supplierOptions = useMemo(() => {
        const opts: { value: string; label: string; subLabel?: string }[] = suppliers.map((s) => ({
            value: String(s.SupplierID),
            label: s.SupplierName,
            subLabel: s.GSTIN ? `GSTIN: ${s.GSTIN}` : s.SupplierCode ?? undefined,
        }));
        // Edit mode: make sure the saved supplier resolves to a label before the list arrives
        if (editing?.SupplierID && !opts.some((o) => o.value === String(editing.SupplierID))) {
            opts.unshift({ value: String(editing.SupplierID), label: editing.SupplierName });
        }
        return opts;
    }, [suppliers, editing]);

    // Fetch suppliers lazily on first open — only once
    const suppliersFetched = useRef(false);
    const handleSupplierOpen = useCallback(() => {
        if (!suppliersFetched.current) {
            suppliersFetched.current = true;
            dispatch(fetchAllSuppliers());
        }
    }, [dispatch]);

    // Edit mode: load the purchase (and suppliers, so the saved supplier's currency resolves)
    useEffect(() => {
        if (purchaseId == null) return;
        suppliersFetched.current = true;
        dispatch(fetchAllSuppliers());
        dispatch(fetchSelectedPurchase({ purchaseID: purchaseId }));
        return () => {
            dispatch(clearSelectedPurchase());
            dispatch(clearUpdatePurchase());
        };
    }, [purchaseId, dispatch]);

    // Fetch current total whenever supplier selection changes
    useEffect(() => {
        if (!supplier) {
            setCurrentBalance("0");
            return;
        }
        dispatch(fetchSupplierCurrentTotal({ supplierID: Number(supplier) }));
    }, [supplier, dispatch]);

    // useEffect(() => {
    //     if (!quickEntryItem) {
    //         setQuickEntryItemCode("");
    //         setQuickEntryHsn("");
    //         return;
    //     }
    //     const selected = itemDetails.find((i) => String(i.ItemID) === quickEntryItem);
    //     if (selected) {
    //         setQuickEntryItemCode(selected.ItemCode ?? "");
    //         setQuickEntryHsn(selected.Hsn ?? "");
    //     }
    // }, [quickEntryItem, itemDetails]);

    // Dispatch fetchSelectedItemForPR when item changes
    useEffect(() => {
        if (!quickEntryItem || !invoiceTaxType) {
            setQuickEntryItemCode("");
            setQuickEntryHsn("");
            setQuickEntryChecked(false);
            dispatch(clearSelectedItemForPR());
            return;
        }
        setQuickEntryChecked(false);
        dispatch(fetchSelectedItemForPR({
            ItemID: Number(quickEntryItem),
            InvoiceTaxTypeID: Number(invoiceTaxType),
        }));
    }, [quickEntryItem, invoiceTaxType, dispatch]);

    // Autofill itemCode and hsn from API response
    useEffect(() => {
        if (selectedItemForPR) {
            setQuickEntryItemCode(selectedItemForPR.ItemCode ?? "");
            setQuickEntryHsn(selectedItemForPR.Hsn ?? "");
        }
    }, [selectedItemForPR]);

    // Fetch currency exchange rate whenever supplier or invoiceDate changes
    useEffect(() => {
        if (!supplier) {
            setExchRate("");
            return;
        }
        // Edit mode: keep the saved exchange rate unless the supplier is changed
        if (isEdit && supplier === String(editing?.SupplierID)) return;
        const selectedSupplier = suppliers.find((s) => String(s.SupplierID) === supplier);
        if (!selectedSupplier?.CurrencyID) {
            setExchRate("");
            return;
        }
        dispatch(fetchCurrencyExRate({
            currencyID: selectedSupplier.CurrencyID,
            date: invoiceDate || undefined,
        }));
    }, [supplier, invoiceDate, suppliers, dispatch, isEdit, editing]);

    // Prefill currentBalance once the API responds
    useEffect(() => {
        if (supplierCurrentTotal != null) {
            setCurrentBalance(supplierCurrentTotal.toFixed(2));
        }
    }, [supplierCurrentTotal]);

    // Prefill exchRate once the currency exchange rate API responds
    useEffect(() => {
        if (currencyExRate != null) {
            setExchRate(String(currencyExRate.ExchRate));
        }
    }, [currencyExRate]);

    const selectedSupplierCreditDays = useMemo(() => {
        if (!supplier) return null;
        return suppliers.find((s) => String(s.SupplierID) === supplier)?.PartyCreditLimitDays ?? null;
    }, [supplier, suppliers]);
    const paymentOptions = useMemo(
        () => paymentTypes.map((p) => ({ value: String(p.PaymentTypeID), label: p.PaymentTypeName })),
        [paymentTypes]
    );
    const accountOptions = useMemo(
        () => accountHeads.map((h) => ({ value: String(h.HeadID), label: h.HeadName })),
        [accountHeads]
    );

    function ItemCombobox({
        value,
        onChange,
        options,
        loading,
    }: {
        value: string;
        onChange: (v: string) => void;
        options: { value: string; label: string; subLabel?: string }[];
        loading?: boolean;
    }) {
        const [open, setOpen] = useState(false);
        const selected = options.find((o) => o.value === value);

        return (
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className="h-7 w-full px-2 pr-6 text-[12px] text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md
                        focus:outline-none focus:ring-2 focus:ring-[#004687]/30 dark:focus:ring-blue-400/30 focus:border-[#004687]/50 dark:focus:border-blue-400/60
                        flex items-center justify-between relative transition-all"
                    >
                        <span className={cn("truncate", value ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500")}>
                            {loading ? "Loading…" : value ? selected?.label : "Select Item"}
                        </span>
                        <div className="absolute right-1.5 flex items-center gap-1">
                            {value && (
                                <span
                                    role="button"
                                    onClick={(e) => { e.stopPropagation(); onChange(""); }}
                                    className="text-slate-300 dark:text-slate-500 hover:text-slate-500 dark:hover:text-slate-300 transition-colors"
                                >
                                    <X size={11} />
                                </span>
                            )}
                            <ChevronDown size={11} className="text-slate-400 pointer-events-none" />
                        </div>
                    </button>
                </PopoverTrigger>
                <PopoverContent className="p-0 w-72 dark:bg-slate-900 dark:border-slate-700" align="start">
                    <Command className="dark:bg-slate-900">
                        <CommandInput placeholder="Search item…" className="h-8 text-[13px] dark:text-slate-200" />
                        <CommandList className="max-h-56">
                            {loading ? (
                                <div className="py-4 text-center text-[12px] text-slate-400">Loading items…</div>
                            ) : (
                                <>
                                    <CommandEmpty className="py-3 text-center text-[12px] text-slate-400">
                                        No item found.
                                    </CommandEmpty>
                                    <CommandGroup>
                                        {options.map((o) => (
                                            <CommandItem
                                                key={o.value}
                                                value={o.label}
                                                onSelect={() => { onChange(o.value); setOpen(false); }}
                                                className="text-[13px] cursor-pointer flex items-start gap-2 py-2 dark:text-slate-200"
                                            >
                                                <Check
                                                    size={13}
                                                    className={cn(
                                                        "mt-0.5 shrink-0",
                                                        value === o.value ? "opacity-100 text-[#004687] dark:text-blue-400" : "opacity-0"
                                                    )}
                                                />
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-medium text-slate-700 dark:text-slate-200 truncate">{o.label}</span>
                                                    {o.subLabel && (
                                                        <span className="text-[11px] text-slate-400 truncate">{o.subLabel}</span>
                                                    )}
                                                </div>
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </>
                            )}
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        );
    }

    if (isEdit && !editing) {
        return (
            <div>
                <PageHeader
                    title="Purchase"
                    subtitle="Edit Purchase Invoice"
                    icon={<ShoppingBag size={16} className="text-white" />}
                    createButtonLabel="Purchase Details"
                    onCreateClick={() => onClose()}
                />
                <div className="p-10 text-center text-[13px] text-slate-500 dark:text-slate-400">
                    {selectedPurchaseError && !selectedPurchaseLoading ? (
                        <div className="space-y-3">
                            <p className="text-red-500">{selectedPurchaseError}</p>
                            <Button size="sm" variant="outline" onClick={() => onClose()}>Back</Button>
                        </div>
                    ) : (
                        "Loading purchase…"
                    )}
                </div>
            </div>
        );
    }

    return (
        <div>
            <PageHeader
                title="Purchase"
                subtitle={isEdit ? "Edit Purchase Invoice" : "Purchase Invoice"}
                icon={<ShoppingBag size={16} className="text-white" />}
                createButtonLabel="Purchase Details"
                onCreateClick={() => onClose()}
            />
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">

                {/* ── Body ── */}
                <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">

                    {/* ── Accordion: General + Direct Purchase ── */}
                    <div className="space-y-4">
                        {/* ── Section 1: General ── */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                            <SectionHeader icon={FileText} title="General" />

                            <div className="p-4 pt-4 pb-2">
                                {/* Row 1 */}
                                <div className="grid grid-cols-5 gap-4 mb-4">
                                    <div>
                                        <FieldLabel icon={FileText} label="Document" />
                                        <div className="relative">
                                            <DocumentCombobox
                                                value={document_}
                                                onChange={setDocument_}
                                                options={documentTypeOptions}
                                                loading={documentTypesLoading || defaultAccountHeadLoading}
                                                disabled={isEdit}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <FieldLabel icon={Hash} label="Invoice No." required />
                                        <FormInput value={invoiceNo} onChange={setInvoiceNo} placeholder="Invoice No." readOnly={isEdit} className="font-mono font-semibold text-[#004687] dark:text-blue-400" />
                                    </div>
                                    <div>
                                        <FieldLabel icon={Calendar} label="Invoice Date" required />
                                        <FormInput type="date" value={invoiceDate} onChange={setInvoiceDate} />
                                    </div>
                                    <div>
                                        <FieldLabel icon={Receipt} label="Invoice Tax Type" />
                                        <ClearableSelect
                                            value={invoiceTaxType}
                                            onChange={setInvoiceTaxType}
                                            placeholder={invoiceTaxTypesLoading ? "Loading…" : "Select Tax Type"}
                                            options={taxTypeOptions}
                                            disabled={invoiceTaxTypesLoading}
                                        />
                                    </div>
                                    <div>
                                        <FieldLabel icon={Store} label="Store" />
                                        <ClearableSelect
                                            value={store}
                                            onChange={setStore}
                                            placeholder="Select Store"
                                            options={storeOptions}
                                        />
                                    </div>
                                </div>

                                {/* Row 2 */}
                                <div className="grid grid-cols-5 gap-4 mb-4">
                                    <div>
                                        <FieldLabel icon={Calendar} label="Supplier Inv. Date" />
                                        <FormInput type="date" value={supplierInvDate} onChange={setSupplierInvDate} />
                                    </div>
                                    <div className="col-span-1">
                                        <FieldLabel icon={Building2} label="Supplier" required />
                                        <SupplierCombobox
                                            value={supplier}
                                            onChange={setSupplier}
                                            options={supplierOptions}
                                            loading={suppliersLoading}
                                            onOpen={handleSupplierOpen}
                                            creditLimitDays={selectedSupplierCreditDays}
                                        />
                                    </div>
                                    <div>
                                        <FieldLabel icon={Hash} label="Supplier Inv. No." />
                                        <FormInput value={supplierInvNo} onChange={setSupplierInvNo} placeholder="Supplier Inv. No." />
                                    </div>
                                    <div>
                                        <FieldLabel icon={BadgeIndianRupee} label="Current A/C Balance" />
                                        <FormInput
                                            value={supplierCurrentTotalLoading ? "" : currentBalance}
                                            onChange={setCurrentBalance}
                                            placeholder={supplierCurrentTotalLoading ? "Loading…" : "0"}
                                            readOnly
                                            className="font-mono"
                                        />
                                    </div>
                                    <div>
                                        <FieldLabel icon={DollarSign} label="Exch. Rate" />
                                        <FormInput
                                            value={currencyExRateLoading ? "" : exchRate}
                                            onChange={setExchRate}
                                            placeholder={currencyExRateLoading ? "Loading…" : "Enter Exch. Rate"}
                                            className="font-mono"
                                        />
                                    </div>
                                </div>

                                {/* Row 3 */}
                                <div className="grid grid-cols-5 gap-4 items-end">
                                    <div>
                                        <FieldLabel icon={CreditCard} label="Payment Type" />
                                        <ClearableSelect
                                            value={paymentType}
                                            onChange={setPaymentType}
                                            placeholder={paymentTypesLoading ? "Loading…" : "Select Type"}
                                            options={paymentOptions}
                                            disabled={paymentTypesLoading}
                                        />
                                    </div>
                                    <div>
                                        <FieldLabel icon={AlignJustify} label="Account Head" />
                                        <ClearableSelect
                                            value={accountHead}
                                            onChange={setAccountHead}
                                            placeholder={accountHeadsLoading ? "Loading…" : "Select Account"}
                                            options={accountOptions}
                                            disabled={accountHeadsLoading}
                                        />
                                    </div>
                                    <div className="flex items-end">
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="h-9 px-5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] hover:from-[#003a70] hover:via-[#00519a] hover:to-[#006ecc] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] dark:hover:from-[#3091ff] dark:hover:via-[#3091ff] dark:hover:to-[#3091ff] text-white text-[13px] font-semibold rounded-lg shadow-sm gap-2 transition-all w-full border-0 cursor-pointer"
                                            onClick={() => setGrDialogOpen(true)}
                                        >
                                            <ClipboardCheck size={14} />
                                            Select Goods Receipts
                                        </Button>
                                        <GoodsReceiptDialog
                                            open={grDialogOpen}
                                            onOpenChange={setGrDialogOpen}
                                            invoiceTaxTypeId={Number(invoiceTaxType)}
                                            supplierId={Number(supplier)}                                            onSelect={handleGrSelect}
                                        />
                                    </div>
                                    <div>
                                        <FieldLabel icon={ClipboardList} label="Goods Receipt" />
                                        <FormInput value={goodsReceipt} onChange={setGoodsReceipt} placeholder="Selected Goods Receipt No." />
                                    </div>
                                    <div className="flex items-center gap-2 pb-1.5">
                                        <div
                                            onClick={() => setRoundOff((v) => !v)}
                                            className={cn(
                                                "w-5 h-5 rounded flex items-center justify-center border-2 cursor-pointer transition-all",
                                                roundOff ? "bg-[#004687] border-[#004687] dark:bg-blue-600 dark:border-blue-600" : "bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-600 hover:border-sky-400 dark:hover:border-sky-400"
                                            )}
                                        >
                                            {roundOff && (
                                                <svg viewBox="0 0 12 12" className="w-3 h-3 text-white fill-none stroke-white stroke-[2]">
                                                    <polyline points="2,6 5,9 10,3" />
                                                </svg>
                                            )}
                                        </div>
                                        <label onClick={() => setRoundOff((v) => !v)} className="text-[13px] text-slate-600 dark:text-slate-300 cursor-pointer select-none font-medium">
                                            Round Off
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ── Section 2: Direct Purchase (Line Items) ── */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                            {/* Section header */}
                            <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                                        <Package size={13} className="text-white" />
                                    </div>
                                    <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Direct Purchase</span>
                                    <span className="text-[10px] text-white/70 font-normal tracking-wide">Item entry &amp; line details</span>
                                    <span className="ml-1 px-2 py-0.5 rounded-full bg-white/25 text-white text-[10px] font-bold">
                                        {lines.length} {lines.length === 1 ? "item" : "items"}
                                    </span>
                                </div>
                            </div>

                            <div>
                                {/* ── Quick Entry Table (top row: Barcode, Item Code, Item, Qty, Hsn, Select) ── */}
                                <div className="border-b border-[#004687]/10 dark:border-blue-400/15 bg-gradient-to-r from-[#004687]/3 dark:from-blue-400/5 to-transparent">
                                    <div className="px-3 py-2 flex items-center gap-1.5">
                                        <div className="w-4 h-4 rounded bg-[#004687]/15 dark:bg-blue-400/15 flex items-center justify-center">
                                            <BarChart2 size={10} className="text-[#004687] dark:text-blue-400" />
                                        </div>
                                        <span className="text-[10px] font-bold text-[#004687]/70 dark:text-blue-400/80 uppercase tracking-widest">Quick Entry</span>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", minWidth: 900 }}>
                                            <colgroup>
                                                <col style={{ width: 50 }} />
                                                <col style={{ width: 160 }} />
                                                <col style={{ width: 160 }} />
                                                <col style={{ width: "auto" }} />
                                                <col style={{ width: 110 }} />
                                                <col style={{ width: 110 }} />
                                                <col style={{ width: 60 }} />
                                            </colgroup>
                                            <thead>
                                                <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                                                    {[
                                                        { label: "Sl.No", icon: Hash },
                                                        { label: "Barcode", icon: BarChart2 },
                                                        { label: "Item Code", icon: Hash },
                                                        { label: "Item", icon: Package },
                                                        { label: "Qty", icon: Calculator },
                                                        { label: "Hsn", icon: FileText },
                                                        { label: "Select", icon: Check },
                                                    ].map(({ label, icon: Icon }, i) => (
                                                        <th key={i} className="text-[#004687]/70 dark:text-blue-300/80" style={{
                                                            padding: "7px 8px",
                                                            fontSize: 10,
                                                            fontWeight: 700,
                                                            textTransform: "uppercase",
                                                            letterSpacing: "0.06em",
                                                            textAlign: i === 0 || i === 6 ? "center" : "left",
                                                            whiteSpace: "nowrap",
                                                        }}>
                                                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                                                                <Icon size={9} style={{ opacity: 0.75 }} />
                                                                {label}
                                                            </span>
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                <tr className="bg-white dark:bg-slate-900 hover:bg-sky-50/30 dark:hover:bg-blue-900/30 transition-colors">
                                                    <td className="px-2 py-1.5 text-center">
                                                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-400/15 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                                                            {lines.length + 1}
                                                        </span>
                                                    </td>
                                                    <td className="px-1.5 py-1.5">
                                                        <input
                                                            className="h-7 w-full px-2 text-[12px] border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#004687]/30 dark:focus:ring-blue-400/30 focus:border-[#004687]/50 dark:focus:border-blue-400/60 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600"
                                                            placeholder="Scan barcode…"
                                                        />
                                                    </td>
                                                    <td className="px-1.5 py-1.5">
                                                        <input
                                                            value={quickEntryItemCode}
                                                            readOnly
                                                            className="h-7 w-full px-2 text-[12px] border border-slate-200 dark:border-slate-700 rounded-md bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 focus:outline-none transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600"
                                                            placeholder="Item Code"
                                                        />
                                                    </td>
                                                    <td className="px-1.5 py-1.5">
                                                        <ItemCombobox
                                                            value={quickEntryItem}
                                                            onChange={setQuickEntryItem}
                                                            options={itemOptions}
                                                            loading={itemDetailsLoading}
                                                        />
                                                    </td>
                                                    <td className="px-1.5 py-1.5">
                                                        <input
                                                            type="number"
                                                            value={quickEntryQty}
                                                            onChange={(e) => setQuickEntryQty(parseFloat(e.target.value) || "")}
                                                            className="h-7 w-full px-2 text-right text-[12px] border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#004687]/30 dark:focus:ring-blue-400/30 focus:border-[#004687]/50 dark:focus:border-blue-400/60 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600"
                                                            placeholder="Quantity"
                                                        />
                                                    </td>
                                                    <td className="px-1.5 py-1.5">
                                                        <input
                                                            value={quickEntryHsn}
                                                            readOnly
                                                            className="h-7 w-full px-2 text-[12px] border border-slate-200 dark:border-slate-700 rounded-md bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 focus:outline-none transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600"
                                                            placeholder="Hsn"
                                                        />
                                                    </td>
                                                    <td className="px-1.5 py-1.5 text-center">
                                                        <div
                                                            onClick={() => {
                                                                if (!quickEntryItem || !selectedItemForPR || selectedItemForPRLoading) return;
                                                                if (!quickEntryChecked) {
                                                                    // Check: add item to second table
                                                                    setQuickEntryChecked(true);
                                                                    handleQuickEntrySelect();
                                                                }
                                                            }}
                                                            className={cn(
                                                                "inline-flex items-center justify-center w-6 h-6 rounded border-2 transition-all",
                                                                quickEntryItem && selectedItemForPR && !selectedItemForPRLoading
                                                                    ? "border-[#004687] dark:border-blue-400 bg-white dark:bg-slate-900 cursor-pointer hover:bg-[#004687]/10 dark:hover:bg-blue-400/15"
                                                                    : "border-[#004687]/30 dark:border-blue-400/40 bg-white dark:bg-slate-900 cursor-not-allowed opacity-50"
                                                            )}
                                                        >
                                                            {selectedItemForPRLoading
                                                                ? <RotateCcw size={11} className="text-[#004687] dark:text-blue-400 animate-spin" />
                                                                : <Check size={11} className={quickEntryChecked ? "text-[#004687] dark:text-blue-400" : "text-transparent"} />
                                                            }
                                                        </div>
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* ── Main Line Items Table ── */}
                                <div>
                                    <div className="px-3 py-2 flex items-center justify-between border-b border-[#004687]/8 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800">
                                        <div className="flex items-center gap-1.5">
                                            <div className="w-4 h-4 rounded bg-[#004687]/15 dark:bg-blue-400/15 flex items-center justify-center">
                                                <ClipboardList size={10} className="text-[#004687] dark:text-blue-400" />
                                            </div>
                                            <span className="text-[10px] font-bold text-[#004687]/70 dark:text-blue-400/80 uppercase tracking-widest">Line Items</span>
                                            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-[#004687]/10 dark:bg-blue-400/15 text-[#004687] dark:text-blue-400 text-[9px] font-bold">
                                                {lines.length}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3 text-[10px] text-slate-400 font-medium">
                                            <span className="flex items-center gap-1">
                                                <span className="w-2 h-2 rounded-full bg-[#004687]/30 dark:bg-blue-400/40 inline-block" />
                                                Net Amt: <span className="font-bold text-[#004687] dark:text-blue-400 ml-0.5">₹{netAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                                            </span>
                                        </div>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", minWidth: 1600 }}>
                                            <colgroup>
                                                {LINE_ITEM_COLUMNS.map((col, i) => (
                                                    <col key={i} style={{ width: col.width }} />
                                                ))}
                                            </colgroup>
                                            <thead>
                                                <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                                                    {LINE_ITEM_COLUMNS.map((col, i) => (
                                                        <th key={i} className="text-[#004687]/70 dark:text-blue-300/80" style={{
                                                            padding: "8px 6px",
                                                            fontSize: 10,
                                                            fontWeight: 700,
                                                            textTransform: "uppercase",
                                                            letterSpacing: "0.06em",
                                                            textAlign: i === 0 ? "center" : "left",
                                                            whiteSpace: "nowrap",
                                                            borderRight: i < LINE_ITEM_COLUMNS.length - 1 ? "1px solid rgba(0,70,135,0.08)" : "none",
                                                        }}>
                                                            {col.label}
                                                        </th>
                                                    ))}
                                                </tr>
                                                {/* Column filter row */}
                                                <tr className="bg-[#f0f5fc] border-b border-[#e2ecf7] dark:bg-slate-800 dark:border-slate-700">
                                                    {LINE_ITEM_COLUMNS.map((col, i) => (
                                                        <th key={i} style={{ padding: "3px 4px" }}>
                                                            {col.label && i > 0 && i < LINE_ITEM_COLUMNS.length - 1 ? (
                                                                <div style={{ position: "relative" }}>
                                                                    <input
                                                                        className="border border-[#d0dff0] bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-600"
                                                                        style={{
                                                                            width: "100%",
                                                                            height: 22,
                                                                            padding: "0 6px",
                                                                            fontSize: 10,
                                                                            borderRadius: 4,
                                                                            outline: "none",
                                                                        }}
                                                                        placeholder="⌕"
                                                                    />
                                                                </div>
                                                            ) : null}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {lines.map((line, idx) => (
                                                    <LineItemRow
                                                        key={line.id}
                                                        line={line}
                                                        idx={idx}
                                                        onChange={updateLine}
                                                        onRemove={removeLine}
                                                    />
                                                ))}
                                                {lines.length === 0 && (
                                                    <tr>
                                                        <td colSpan={LINE_ITEM_COLUMNS.length} className="py-10 text-center">
                                                            <div className="flex flex-col items-center gap-2 text-slate-300 dark:text-slate-500">
                                                                <Package size={28} strokeWidth={1} />
                                                                <span className="text-[12px] font-medium">No line items added yet</span>
                                                                <span className="text-[11px]">Use Quick Entry above or click Add Row</span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                            {lines.length > 0 && (
                                                <tfoot>
                                                    <tr className="bg-[#004687]/5 border-t-2 border-[#004687]/10 dark:bg-blue-900/20 dark:border-blue-800/30">
                                                        {LINE_ITEM_COLUMNS.map((_, i) => {
                                                            if (i === 0) return <td key={i} className="text-[#004687] dark:text-blue-400" style={{ padding: "6px 6px", fontSize: 10, fontWeight: 700, textAlign: "center" }}>TOTAL</td>;
                                                            if (i === 16) return <td key={i} className="text-[#004687] dark:text-blue-400" style={{ padding: "6px 6px", fontSize: 11, fontWeight: 700, textAlign: "left", fontVariantNumeric: "tabular-nums" }}>{lines.reduce((s, l) => s + l.grossAmount, 0).toFixed(2)}</td>;
                                                            if (i === 18) return <td key={i} className="text-[#004687] dark:text-blue-400" style={{ padding: "6px 6px", fontSize: 11, fontWeight: 700, textAlign: "left", fontVariantNumeric: "tabular-nums" }}>{lines.reduce((s, l) => s + l.taxAmount, 0).toFixed(2)}</td>;
                                                            if (i === 19) return <td key={i} className="text-[#004687] dark:text-blue-400" style={{ padding: "6px 6px", fontSize: 11, fontWeight: 800, textAlign: "left", fontVariantNumeric: "tabular-nums" }}>₹{netAmount.toFixed(2)}</td>;
                                                            return <td key={i} />;
                                                        })}
                                                    </tr>
                                                </tfoot>
                                            )}
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── TDS / TCS (shown after a goods receipt is selected) ── */}
                    {showTdsTcs && (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm p-4 space-y-4">
                            <div className="grid grid-cols-5 gap-4 items-end">
                                <div>
                                    <FieldLabel icon={AlignJustify} label="TDS Account Head" />
                                    <DocumentCombobox
                                        value={tdsHead}
                                        onChange={setTdsHead}
                                        options={accountOptions}
                                        loading={accountHeadsLoading && accountOptions.length === 0}
                                        placeholder="Select TDS HeadName"
                                        searchPlaceholder="Search TDS head…"
                                        emptyText="No head found."
                                        onOpen={() => dispatch(fetchAccountHeads())}
                                    />
                                </div>
                                <div>
                                    <FieldLabel icon={Calculator} label="TDS %" />
                                    <FormInput type="number" value={tdsPercent} onChange={setTdsPercent} placeholder="TDS %" />
                                </div>
                                <div>
                                    <FieldLabel icon={Calculator} label="TDS Applicable On" />
                                    <FormInput type="number" value={tdsApplicableOn} onChange={setTdsApplicableOn} />
                                </div>
                                <div>
                                    <FieldLabel icon={BadgeIndianRupee} label="TDS Amount" />
                                    <FormInput
                                        value={(((parseFloat(tdsApplicableOn) || 0) * (parseFloat(tdsPercent) || 0)) / 100).toFixed(2)}
                                        readOnly
                                        placeholder="Total TDS Amt"
                                    />
                                </div>
                                <div className="flex items-end gap-4">
                                    <div className="flex items-center gap-2 pb-1.5">
                                        <div
                                            onClick={() => setTdsIncludeTax((v) => !v)}
                                            className={cn(
                                                "w-5 h-5 rounded flex items-center justify-center border-2 cursor-pointer transition-all",
                                                tdsIncludeTax ? "bg-[#004687] border-[#004687] dark:bg-blue-600 dark:border-blue-600" : "bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-600 hover:border-sky-400 dark:hover:border-sky-400"
                                            )}
                                        >
                                            {tdsIncludeTax && (
                                                <svg viewBox="0 0 12 12" className="w-3 h-3 text-white fill-none stroke-white stroke-[2]">
                                                    <polyline points="2,6 5,9 10,3" />
                                                </svg>
                                            )}
                                        </div>
                                        <label onClick={() => setTdsIncludeTax((v) => !v)} className="text-[13px] text-slate-600 dark:text-slate-300 cursor-pointer select-none font-medium whitespace-nowrap">
                                            Include Tax
                                        </label>
                                    </div>
                                    <div className="flex-1">
                                        <FieldLabel icon={Package} label="Total Quantity" />
                                        <FormInput value={String(lines.reduce((s, l) => s + l.qty, 0))} readOnly className="font-mono" />
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-5 gap-4 items-end">
                                <div>
                                    <FieldLabel icon={AlignJustify} label="TCS Account Head" />
                                    <DocumentCombobox
                                        value={tcsHead}
                                        onChange={setTcsHead}
                                        options={accountOptions}
                                        loading={accountHeadsLoading && accountOptions.length === 0}
                                        placeholder="Select TCS HeadName"
                                        searchPlaceholder="Search TCS head…"
                                        emptyText="No head found."
                                        onOpen={() => dispatch(fetchAccountHeads())}
                                    />
                                </div>
                                <div>
                                    <FieldLabel icon={Calculator} label="TCS %" />
                                    <FormInput type="number" value={tcsPercent} onChange={setTcsPercent} placeholder="TCS %" />
                                </div>
                                <div>
                                    <FieldLabel icon={Calculator} label="TCS Applicable On" />
                                    <FormInput type="number" value={tcsApplicableOn} onChange={setTcsApplicableOn} />
                                </div>
                                <div>
                                    <FieldLabel icon={BadgeIndianRupee} label="TCS Amount" />
                                    <FormInput
                                        value={(((parseFloat(tcsApplicableOn) || 0) * (parseFloat(tcsPercent) || 0)) / 100).toFixed(2)}
                                        readOnly
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ── Section 3: Additions / Deductions / Net Amount ── */}
                    <div className="grid grid-cols-2 gap-4">
                        <AdditionDialog
                            open={additionDialogOpen}
                            onOpenChange={setAdditionDialogOpen}
                            documentId={Number(document_)}
                            invoiceTaxTypeId={Number(invoiceTaxType)}
                            currencyId={suppliers.find((s) => String(s.SupplierID) === supplier)?.CurrencyID ?? 4}
                            onSave={handleAdditionSave}
                        />
                        {/* Additions */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                                        <ArrowUpCircle size={13} className="text-white" />
                                    </div>
                                    <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Additions</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={addAddition}
                                    className="h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer"
                                >
                                    <Plus size={11} /> Add
                                </button>
                            </div>
                            <div className="p-3 space-y-2 min-h-[60px]">
                                {additions.length === 0 ? (
                                    <p className="text-[12px] text-slate-300 dark:text-slate-500 text-center py-2">No additions added</p>
                                ) : (
                                    additions.map((r) => (
                                        <AdjRow
                                            key={r.id}
                                            row={r}
                                            onChange={(id, field, val) => updateAdj(setAdditions, id, field, val)}
                                            onRemove={(id) => removeAdj(setAdditions, id)}
                                        />
                                    ))
                                )}
                                {additions.length > 0 && (
                                    <div className="flex justify-end pt-1 border-t border-slate-100 dark:border-slate-700">
                                        <span className="text-[12px] font-bold text-[#004687] dark:text-blue-400 tabular-nums">
                                            + ₹{totalAdditions.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Deductions */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                                        <ArrowDownCircle size={13} className="text-white" />
                                    </div>
                                    <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Deductions</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={addDeduction}
                                    className="h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer"
                                >
                                    <Plus size={11} /> Less
                                </button>
                            </div>
                            <div className="p-3 space-y-2 min-h-[60px]">
                                {deductions.length === 0 ? (
                                    <p className="text-[12px] text-slate-300 dark:text-slate-500 text-center py-2">No deductions added</p>
                                ) : (
                                    deductions.map((r) => (
                                        <AdjRow
                                            key={r.id}
                                            row={r}
                                            onChange={(id, field, val) => updateAdj(setDeductions, id, field, val)}
                                            onRemove={(id) => removeAdj(setDeductions, id)}
                                        />
                                    ))
                                )}
                                {deductions.length > 0 && (
                                    <div className="flex justify-end pt-1 border-t border-slate-100 dark:border-slate-700">
                                        <span className="text-[12px] font-bold text-red-500 tabular-nums">
                                            − ₹{totalDeductions.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>


                    {/* ── Remarks + Net Amount ── */}
                    <div className="grid grid-cols-2 gap-4">
                    {/* ── Remarks ── */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-slate-50 dark:from-slate-800 to-white dark:to-slate-900">
                            <div className="w-6 h-6 rounded-md bg-[#004687]/10 dark:bg-blue-400/15 flex items-center justify-center">
                                <AlignJustify size={13} className="text-[#004687] dark:text-blue-400" />
                            </div>
                            <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Remarks</span>
                        </div>
                        <div className="p-4">
                            <Textarea
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                placeholder="Enter Remarks, If Any"
                                rows={4}
                                className="text-[13px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg resize-none focus-visible:ring-2 focus-visible:ring-sky-500/30 focus-visible:border-sky-400 bg-white dark:bg-slate-900 placeholder:text-slate-300 dark:placeholder:text-slate-600 transition-all"
                            />
                        </div>
                    </div>

                    {/* ── Net Amount Summary ── */}
                    <div className="rounded-xl border border-[#004687]/20 dark:border-blue-800/30 bg-gradient-to-br from-[#004687]/5 to-sky-50/40 dark:from-blue-900/20 dark:to-blue-900/10 shadow-sm p-4 flex items-center justify-between h-full">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#004687]/10 dark:bg-blue-400/15 flex items-center justify-center">
                                <Calculator size={18} className="text-[#004687] dark:text-blue-400" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Net Amount</p>
                                <p className="text-2xl font-bold text-[#004687] dark:text-blue-400 tabular-nums">
                                    ₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                </p>
                            </div>
                        </div>
                        <div className="text-right text-[12px] text-slate-500 dark:text-slate-400 space-y-0.5">
                            {goodsReceipt && (
                                <>
                                    <div className="flex items-center gap-6 justify-end">
                                        <span className="text-slate-400">Gross Amount</span>
                                        <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200 w-28 text-right">
                                            ₹{summaryGross.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-6 justify-end">
                                        <span className="text-slate-400">Total Tax</span>
                                        <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200 w-28 text-right">
                                            ₹{summaryTotalTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-6 justify-end">
                                        <span className="text-slate-400">Pre-Net Amount</span>
                                        <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200 w-28 text-right">
                                            ₹{summaryPreNet.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                </>
                            )}
                            <div className="flex items-center gap-6 justify-end">
                                <span className="text-slate-400">Items Total</span>
                                <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200 w-28 text-right">
                                    ₹{netAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                </span>
                            </div>
                            {totalAdditions > 0 && (
                                <div className="flex items-center gap-6 justify-end text-emerald-600 dark:text-emerald-400">
                                    <span>+ Additions</span>
                                    <span className="font-semibold tabular-nums w-28 text-right">
                                        ₹{totalAdditions.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                            )}
                            {totalDeductions > 0 && (
                                <div className="flex items-center gap-6 justify-end text-red-500">
                                    <span>− Deductions</span>
                                    <span className="font-semibold tabular-nums w-28 text-right">
                                        ₹{totalDeductions.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                    </div>
                </div>

                {/* ── Footer ── */}
                <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 px-6 py-3.5 flex items-center justify-between">
                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Info size={10} /> Fields marked with * are required
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleClear}
                            className="h-9 px-5 text-[13px] font-medium border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 dark:bg-transparent rounded-lg gap-1.5 cursor-pointer"
                        >
                            <RefreshCw size={13} /> {isEdit ? "Reset" : "Clear"}
                        </Button>
                        <Button
                            size="sm"
                            onClick={handleSubmit}
                            disabled={saving}
                            className="h-9 px-6 text-[13px] font-semibold bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white rounded-lg shadow-none gap-1.5 transition-colors disabled:opacity-70 cursor-pointer"
                        >
                            {saving ? (
                                <><RotateCcw size={13} className="animate-spin" /> Saving…</>
                            ) : (
                                <><Save size={13} /> {isEdit ? "Update" : "Submit"}</>
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
