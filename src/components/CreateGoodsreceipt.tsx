import { memo, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store";
import {
    fetchDocumentStartWith,
    fetchSupplierJobWorkers,
    fetchPurchaseOrdersForInPass,
    fetchInPassAgainstDoc,
    fetchUserTableColumn,
    fetchItemDetails,
    fetchUnitsOfSelectedItem,
    fetchSelectedPurchaseOrderForInPass,
    clearSelectedPurchaseOrderForInPass,
    checkSupplyInvoiceExist,
    saveGoodsReceipt,
    updateGoodsReceipt,
    disapproveGoodsReceipt,
    fetchSelectedInPass,
    clearSelectedInPass,
    fetchInPassStockTrans,
    clearInPassStockTrans,
    type ItemDetailItem,
    type SaveGoodsReceiptPayload,
    type UpdateGoodsReceiptPayload,
    type SaveInPassDetailLine,
} from "../store/features/inventory/procurement/goodsreceiptSlice"; 
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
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
import {
    Plus,
    X,
    Trash2,
    FileText,
    Hash,
    Calendar,
    Tag,
    Layers,
    User,
    MessageSquare,
    Package,
    Ruler,
    BarChart3,
    Info,
    Save,
    ChevronsUpDown,
    Check,
    Receipt,
    DollarSign,
    PackageCheck,
    Clock,
    Store,
    ArrowLeftRight,
    ShoppingCart,
    ClipboardList,
    PlusCircle,
    AlertTriangle,
    Columns3,
    RefreshCw,
    Boxes,
    Ban,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/common/PageHeader";

// ─── Types ────────────────────────────────────────────────────────────────────
interface LineItem {
    id: number;
    selected: boolean;
    itemId: string;
    item: string;
    specification: string;
    billUnit: string;
    orderedQty: string;
    landedQty: string;
    remainQty: string;
    billQty: string;
    excessQty: string;
    rejectedQty: string;
    rate: string;
    amount: string;
    remarks: string;
    wgt: string;
    damaged: string; // "true" when ticked, "" otherwise
    // Holds values for any table column returned by fetchUserTableColumn that
    // doesn't map to one of the known fields above, keyed by TableColumnID.
    extra: Record<string, string>;
    // Edit mode only: identifiers carried over from the saved receipt line so
    // UpdateChanges updates the existing row instead of inserting a new one.
    inPassTID?: number;
    unitId?: number;
    billUnitId?: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function newLineItem(id: number): LineItem {
    return {
        id,
        selected: false,
        itemId: "",
        item: "",
        specification: "",
        billUnit: "",
        orderedQty: "",
        landedQty: "",
        remainQty: "",
        billQty: "",
        excessQty: "",
        rejectedQty: "",
        rate: "",
        amount: "",
        remarks: "",
        wgt: "",
        damaged: "",
        extra: {},
    };
}

function getToday(): string {
    return new Date().toISOString().split("T")[0];
}

// ─── Line Item Table Column Config ──────────────────────────────────────────
// Canonical fields available on a LineItem row, with the icon/label/width used
// when that column is rendered. `aliases` are normalized ColumnName variants
// used to match against whatever the GetUserTableColumn API returns.
type ItemColumnField =
    | "item"
    | "specification"
    | "billUnit"
    | "orderedQty"
    | "landedQty"
    | "remainQty"
    | "billQty"
    | "excessQty"
    | "rejectedQty"
    | "rate"
    | "amount"
    | "remarks"
    | "wgt"
    | "damaged";

interface ItemColumnDef {
    field: ItemColumnField;
    label: string; // fallback label if API doesn't send a ColumnDisplayName
    icon: React.ElementType;
    width: string;
    aliases: string[]; // normalized ColumnName variants that map to this field
}

const ITEM_COLUMN_DEFS: ItemColumnDef[] = [
    { field: "item", label: "Item", icon: Package, width: "13%", aliases: ["item", "itemname"] },
    { field: "specification", label: "Spec.", icon: Layers, width: "9%", aliases: ["specification", "spec", "itemspec"] },
    { field: "billUnit", label: "Bill Unit", icon: Ruler, width: "8%", aliases: ["billunit", "unit"] },
    { field: "orderedQty", label: "Ordered Qty", icon: BarChart3, width: "8%", aliases: ["orderedqty", "orderqty", "orderedquantity"] },
    { field: "landedQty", label: "Landed Qty", icon: BarChart3, width: "8%", aliases: ["landedqty", "landedquantity"] },
    { field: "remainQty", label: "Remain. Qty", icon: BarChart3, width: "8%", aliases: ["remainqty", "remainingqty", "remainquantity", "balanceqty"] },
    { field: "billQty", label: "Bill Qty", icon: Check, width: "7%", aliases: ["billqty", "billquantity"] },
    { field: "excessQty", label: "Excess Qty", icon: PlusCircle, width: "7%", aliases: ["excessqty", "excessquantity"] },
    { field: "rejectedQty", label: "Rejected Qty", icon: AlertTriangle, width: "7%", aliases: ["rejectedqty", "rejectedquantity", "rejectqty"] },
    { field: "rate", label: "Rate", icon: DollarSign, width: "7%", aliases: ["rate", "purchaserate"] },
    { field: "amount", label: "Amount", icon: DollarSign, width: "8%", aliases: ["amount", "totalamount"] },
    { field: "remarks", label: "Remarks", icon: MessageSquare, width: "9%", aliases: ["remarks", "remark"] },
    { field: "wgt", label: "Wgt(Kg)", icon: BarChart3, width: "7%", aliases: ["wgt", "wgtkg", "weight", "weightkg"] },
    { field: "damaged", label: "Damaged", icon: AlertTriangle, width: "6%", aliases: ["damaged", "isdamaged"] },
];

const normalizeColumnName = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const ITEM_COLUMN_BY_ALIAS: Map<string, ItemColumnDef> = new Map(
    ITEM_COLUMN_DEFS.flatMap((def) => def.aliases.map((alias) => [alias, def] as const))
);

// A visible column is either a "known" field (renders with its dedicated
// input/combobox) or a "dynamic" one (API returned a column we don't have a
// specific renderer for — falls back to a generic text input). Every column
// with Show === true from fetchUserTableColumn ends up here; none are dropped.
interface VisibleColumn {
    key: string; // stable React key — TableColumnID from the API, or the field name for the pre-load fallback
    label: string; // always ColumnDisplayName from the API when available
    icon: React.ElementType;
    width: string;
    field: ItemColumnField | null; // null => dynamic/unmatched column, stored in line.extra[key]
}

const DEFAULT_DYNAMIC_ICON = Tag;

// ─── Searchable Combobox ──────────────────────────────────────────────────────
interface ComboboxOption {
    value: string;
    label: string;
}

interface SearchableComboboxProps {
    options: ComboboxOption[];
    value: string;
    onValueChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    disabled?: boolean;
    className?: string;
    triggerClassName?: string;
    onOpen?: () => void;
}

function SearchableCombobox({
    options,
    value,
    onValueChange,
    placeholder = "Select…",
    searchPlaceholder = "Search…",
    emptyText = "No results found.",
    disabled = false,
    className,
    triggerClassName,
    onOpen,
}: SearchableComboboxProps) {
    const [open, setOpen] = useState(false);
    const selectedLabel = options.find((o) => o.value === value)?.label || value;

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (nextOpen) onOpen?.();
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    disabled={disabled}
                    className={cn(
                        "flex items-center justify-between w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900",
                        "focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all",
                        "disabled:opacity-50 disabled:cursor-not-allowed",
                        "hover:border-slate-300 dark:hover:border-slate-500",
                        triggerClassName
                    )}
                >
                    <span className={cn("truncate", !selectedLabel && "text-slate-400")}>
                        {selectedLabel || placeholder}
                    </span>
                    <ChevronsUpDown size={11} className="ml-1 shrink-0 text-slate-400" />
                </button>
            </PopoverTrigger>
            <PopoverContent
                className={cn("p-0 w-[220px] dark:bg-slate-900 dark:border-slate-700", className)}
                align="start"
                sideOffset={4}
            >
                <Command className="dark:bg-slate-900">
                    <CommandInput placeholder={searchPlaceholder} className="h-8 text-xs dark:text-slate-200" />
                    <CommandList>
                        <CommandEmpty className="py-4 text-center text-xs text-slate-400">
                            {emptyText}
                        </CommandEmpty>
                        <CommandGroup>
                            {options.map((opt) => (
                                <CommandItem
                                    key={opt.value}
                                    value={opt.label}
                                    onSelect={() => {
                                        onValueChange(opt.value === value ? "" : opt.value);
                                        setOpen(false);
                                    }}
                                    className="text-xs cursor-pointer dark:text-slate-200"
                                >
                                    <Check
                                        size={11}
                                        className={cn(
                                            "mr-2 shrink-0",
                                            value === opt.value ? "opacity-100 text-[#004687] dark:text-blue-400" : "opacity-0"
                                        )}
                                    />
                                    {opt.label}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

// ─── Reusable Field Wrapper ───────────────────────────────────────────────────
function FieldLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
    return (
        <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
            <Icon size={12} className="text-[#004687] dark:text-blue-400" />
            {label}
        </label>
    );
}

// ─── Section Card ─────────────────────────────────────────────────────────────
function SectionCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50">
                <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                    <Icon size={13} className="text-white" />
                </div>
                <span className="text-[13px] font-semibold text-white uppercase tracking-wide">{title}</span>
            </div>
            <div className="p-4">{children}</div>
        </div>
    );
}

// ─── ClearableInput ───────────────────────────────────────────────────────────
function ClearableInput({ value, onChange, placeholder, className, ...rest }: Omit<React.ComponentProps<"input">, "onChange"> & { onChange: (v: string) => void }) {
    return (
        <div className="relative">
            <input
                value={value as string}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={cn("w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-600 transition-all pr-7", className)}
                {...rest}
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-500 hover:text-slate-500 dark:hover:text-slate-300 dark:hover:text-slate-400 transition-colors"
                >
                    <X size={11} />
                </button>
            )}
        </div>
    );
}

// ─── ComboboxWithClear ────────────────────────────────────────────────────────
function ComboboxWithClear({
    value,
    onClear,
    children,
}: {
    value: string;
    onClear: () => void;
    children: React.ReactNode;
}) {
    return (
        <div className="relative">
            {children}
            {value && (
                <button
                    type="button"
                    onClick={onClear}
                    className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-500 hover:text-red-400 z-10 transition-colors"
                >
                    <X size={11} />
                </button>
            )}
        </div>
    );
}

// ─── Line Item Row ────────────────────────────────────────────────────────────
// ─── Cell renderer for a single item-column field ─────────────────────────────
function renderLineItemCell(
    col: VisibleColumn,
    line: LineItem,
    updateLine: (id: number, field: keyof LineItem, value: string) => void,
    updateExtraField: (id: number, key: string, value: string) => void,
    inputCls: string,
    itemOptions: ComboboxOption[],
    itemDetailsList: ItemDetailItem[],
    onItemFieldOpen: () => void,
    unitOptions: ComboboxOption[],
    onBillUnitFieldOpen: (itemId: string) => void
) {
    if (col.field === null) {
        // Dynamic column — API returned it but we don't have a dedicated
        // renderer, so fall back to a plain text input bound to line.extra.
        return (
            <input
                value={line.extra[col.key] ?? ""}
                onChange={(e) => updateExtraField(line.id, col.key, e.target.value)}
                placeholder={col.label}
                className={inputCls}
            />
        );
    }

    switch (col.field) {
        case "item":
            return (
                <ComboboxWithClear
                    value={line.itemId}
                    onClear={() => {
                        updateLine(line.id, "item", "");
                        updateLine(line.id, "itemId", "");
                    }}
                >
                    <SearchableCombobox
                        options={itemOptions}
                        value={line.itemId}
                        onValueChange={(v) => {
                            const picked = itemDetailsList.find((it) => String(it.ItemID) === v);
                            updateLine(line.id, "itemId", v);
                            updateLine(line.id, "item", picked ? picked.ItemName : "");
                        }}
                        onOpen={onItemFieldOpen}
                        placeholder="Select Item"
                        searchPlaceholder="Search items…"
                        triggerClassName="h-7 text-[11px]"
                    />
                </ComboboxWithClear>
            );
        case "specification":
            return (
                <input
                    value={line.specification}
                    onChange={(e) => updateLine(line.id, "specification", e.target.value)}
                    placeholder="Specification"
                    className={inputCls}
                />
            );
        case "billUnit":
            return (
                <ComboboxWithClear value={line.billUnit} onClear={() => updateLine(line.id, "billUnit", "")}>
                    <SearchableCombobox
                        options={unitOptions}
                        value={line.billUnit}
                        onValueChange={(v) => updateLine(line.id, "billUnit", v)}
                        onOpen={() => onBillUnitFieldOpen(line.itemId)}
                        placeholder="Bill Unit"
                        searchPlaceholder="Search units…"
                        triggerClassName="h-7 text-[11px]"
                    />
                </ComboboxWithClear>
            );
        case "orderedQty":
            return (
                <input
                    value={line.orderedQty}
                    onChange={(e) => updateLine(line.id, "orderedQty", e.target.value)}
                    placeholder="Ordered Qty"
                    type="number"
                    className={cn(inputCls, "text-center font-medium")}
                />
            );
        case "landedQty":
            return (
                <input
                    value={line.landedQty}
                    onChange={(e) => updateLine(line.id, "landedQty", e.target.value)}
                    placeholder="Landed Qty"
                    type="number"
                    className={cn(inputCls, "text-center font-medium")}
                />
            );
        case "remainQty":
            return (
                <input
                    value={line.remainQty}
                    onChange={(e) => updateLine(line.id, "remainQty", e.target.value)}
                    placeholder="Remain. Qty"
                    type="number"
                    className={cn(inputCls, "text-center font-medium text-slate-500 dark:text-slate-400")}
                />
            );
        case "billQty":
            return (
                <input
                    value={line.billQty}
                    onChange={(e) => updateLine(line.id, "billQty", e.target.value)}
                    placeholder="Bill Qty"
                    type="number"
                    className={cn(inputCls, "text-center font-medium text-[#004687] dark:text-blue-400")}
                />
            );
        case "excessQty":
            return (
                <input
                    value={line.excessQty}
                    onChange={(e) => updateLine(line.id, "excessQty", e.target.value)}
                    placeholder="0"
                    type="number"
                    className={cn(inputCls, "text-center font-medium text-amber-600 dark:text-amber-400")}
                />
            );
        case "rejectedQty":
            return (
                <input
                    value={line.rejectedQty}
                    onChange={(e) => updateLine(line.id, "rejectedQty", e.target.value)}
                    placeholder="0"
                    type="number"
                    className={cn(inputCls, "text-center font-medium text-rose-600 dark:text-rose-400")}
                />
            );
        case "rate":
            return (
                <input
                    value={line.rate}
                    onChange={(e) => updateLine(line.id, "rate", e.target.value)}
                    placeholder="Rate"
                    type="number"
                    className={cn(inputCls, "text-right")}
                />
            );
        case "amount":
            return (
                <input
                    value={line.amount}
                    onChange={(e) => updateLine(line.id, "amount", e.target.value)}
                    placeholder="0.00"
                    type="number"
                    className={cn(inputCls, "text-right font-semibold")}
                />
            );
        case "wgt":
            return (
                <input
                    value={line.wgt}
                    onChange={(e) => updateLine(line.id, "wgt", e.target.value)}
                    placeholder="Wgt"
                    type="number"
                    className={cn(inputCls, "text-center")}
                />
            );
        case "damaged":
            return (
                <div className="flex justify-center">
                    <input
                        type="checkbox"
                        checked={line.damaged === "true"}
                        onChange={(e) => updateLine(line.id, "damaged", e.target.checked ? "true" : "")}
                        className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 cursor-pointer"
                    />
                </div>
            );
        case "remarks":
            return (
                <input
                    value={line.remarks}
                    onChange={(e) => updateLine(line.id, "remarks", e.target.value)}
                    placeholder="Remarks"
                    className={inputCls}
                />
            );
        default:
            return null;
    }
}

const LineItemRow = memo(
    ({
        line,
        idx,
        visibleColumns,
        updateLine,
        updateExtraField,
        toggleSelected,
        removeLine,
        itemOptions,
        itemDetailsList,
        onItemFieldOpen,
        unitOptions,
        onBillUnitFieldOpen,
    }: {
        line: LineItem;
        idx: number;
        visibleColumns: VisibleColumn[];
        updateLine: (id: number, field: keyof LineItem, value: string) => void;
        updateExtraField: (id: number, key: string, value: string) => void;
        toggleSelected: (id: number) => void;
        removeLine: (id: number) => void;
        itemOptions: ComboboxOption[];
        itemDetailsList: ItemDetailItem[];
        onItemFieldOpen: () => void;
        unitOptions: ComboboxOption[];
        onBillUnitFieldOpen: (itemId: string) => void;
    }) => {
        const cellCls = "px-2 py-2";
        const inputCls = "h-7 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 w-full px-2 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500";

        return (
            <tr className={cn(
                "border-b border-slate-100 dark:border-slate-700 transition-colors group",
                idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/40 dark:bg-slate-800/50",
                "hover:bg-blue-50/30 dark:hover:bg-blue-900/30"
            )}>
                {/* SI# */}
                <td className="px-2 py-2 text-center">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-400/15 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                        {idx + 1}
                    </span>
                </td>

                {/* Select checkbox */}
                <td className="px-1 py-2 text-center">
                    <input
                        type="checkbox"
                        checked={line.selected}
                        onChange={() => toggleSelected(line.id)}
                        className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-[#004687] dark:text-blue-400 focus:ring-[#004687]/30 cursor-pointer"
                    />
                </td>

                {/* Delete */}
                <td className="px-1 py-2 text-center">
                    <button
                        type="button"
                        onClick={() => removeLine(line.id)}
                        className="w-6 h-6 inline-flex items-center justify-center rounded-md text-slate-300 dark:text-slate-500 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                    >
                        <Trash2 size={12} />
                    </button>
                </td>

                {/* Columns driven by fetchUserTableColumn — every Show === true column renders */}
                {visibleColumns.map((col) => (
                    <td key={col.key} className={cellCls}>
                        {renderLineItemCell(col, line, updateLine, updateExtraField, inputCls, itemOptions, itemDetailsList, onItemFieldOpen, unitOptions, onBillUnitFieldOpen)}
                    </td>
                ))}
            </tr>
        );
    }
);
LineItemRow.displayName = "LineItemRow";

// ─── Component Props ──────────────────────────────────────────────────────────
interface CreateGoodsReceiptProps {
    onClose?: () => void;
    /** When set, the form loads this goods receipt (InPassID) and runs in edit mode. */
    editId?: number;
    /** Edit mode only: called when the Stock button is clicked. */
    onStock?: (inPassId: number) => void;
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function CreateGoodsreceipt({ onClose, editId, onStock }: CreateGoodsReceiptProps) {
    const dispatch = useDispatch<AppDispatch>();
    const isEdit = editId != null && editId > 0;
    const selectedInPass = useSelector((state: RootState) => state.goodsReceipt.selectedInPass);
    const selectedInPassLoading = useSelector((state: RootState) => state.goodsReceipt.selectedInPassLoading);
    const selectedInPassError = useSelector((state: RootState) => state.goodsReceipt.selectedInPassError);
    const stockTransList = useSelector((state: RootState) => state.goodsReceipt.inPassStockTransList);
    const stockTransLoading = useSelector((state: RootState) => state.goodsReceipt.inPassStockTransLoading);
    const stockTransError = useSelector((state: RootState) => state.goodsReceipt.inPassStockTransError);
    const [stockOpen, setStockOpen] = useState(false);
    const [disapproveOpen, setDisapproveOpen] = useState(false);
    const [disapproveRemark, setDisapproveRemark] = useState("");
    const [disapproveError, setDisapproveError] = useState<string | null>(null);
    const [isDisapproving, setIsDisapproving] = useState(false);

    // NOTE: assumes the root reducer key for this slice is "goodsReceipt" (the slice's `name`).
    // Adjust the state path below if your store mounts it under a different key.
    const documentStartWithList = useSelector(
        (state: RootState) => state.goodsReceipt.documentStartWithList
    );
    const supplierJobWorkerList = useSelector(
        (state: RootState) => state.goodsReceipt.supplierJobWorkerList
    );
    const purchaseOrdersForInPassList = useSelector(
        (state: RootState) => state.goodsReceipt.purchaseOrdersForInPassList
    );
    const inPassAgainstDocList = useSelector(
        (state: RootState) => state.goodsReceipt.inPassAgainstDocList
    );
    const userTableColumnList = useSelector(
        (state: RootState) => state.goodsReceipt.userTableColumnList
    );
    const itemDetailsList = useSelector(
        (state: RootState) => state.goodsReceipt.itemDetailsList
    );
    const itemUnitsList = useSelector(
        (state: RootState) => state.goodsReceipt.itemUnitsList
    );
    const selectedPurchaseOrderForInPassList = useSelector(
        (state: RootState) => state.goodsReceipt.selectedPurchaseOrderForInPassList
    );

    // Header / Form state placeholders
    const [documentType, setDocumentType] = useState("GOODS RECEIPT");
    const [grnNo, setGrnNo] = useState("GR-52");
    const [grnDate, setGrnDate] = useState(getToday());
    const [supplierJobworker, setSupplierJobworker] = useState("");

    const [receivedAt, setReceivedAt] = useState("");
    const [through, setThrough] = useState("");
    const [purchaseOrder, setPurchaseOrder] = useState("");
    const [billNo, setBillNo] = useState("");
    const [time, setTime] = useState("");
    const [billNeeded, setBillNeeded] = useState(true);

    const [remarks, setRemarks] = useState("");

    const [lines, setLines] = useState<LineItem[]>([newLineItem(1)]);

    // Submit flow state
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    // ── Reset the receipt items grid on every mount — clears both local rows
    // and any stale selectedPurchaseOrderForInPassList left in Redux from a
    // previous time this component was mounted, so a leftover PO's details
    // can't silently re-populate the grid before the user picks one. ──
    useEffect(() => {
        setLines([newLineItem(1)]);
        dispatch(clearSelectedPurchaseOrderForInPass());
        dispatch(clearSelectedInPass());
        // Edit mode: load the saved receipt; the prefill effect below fills the form once it arrives.
        if (isEdit) dispatch(fetchSelectedInPass({ inPassId: editId as number }));
        return () => {
            dispatch(clearSelectedInPass());
            dispatch(clearInPassStockTrans());
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── Edit mode: surface a load failure in the footer ──
    useEffect(() => {
        if (isEdit && selectedInPassError) setSubmitError(selectedInPassError);
    }, [isEdit, selectedInPassError]);

    // ── Edit mode: prefill header + lines from the saved goods receipt ──
    useEffect(() => {
        if (!isEdit || !selectedInPass || selectedInPass.InPassID !== editId) return;
        const m = selectedInPass;
        setDocumentType(m.DocumentName);
        setGrnNo(m.InPassNo);
        setGrnDate((m.InPassDate ?? "").slice(0, 10) || getToday());
        setSupplierJobworker(String(m.SupplierID));
        setReceivedAt(m.StoreName ?? "");
        setThrough(m.Through ?? "");
        setPurchaseOrder(m.SelectedDocNo ?? "");
        setBillNo(m.BillNo ?? "");
        setTime((m.InPassTime ?? "").slice(0, 5)); // "00:09:00" → "00:09"
        setBillNeeded(m.BillNeeded);
        setRemarks(m.Remarks ?? "");

        const details = m.LstInPassDetails ?? [];
        setLines(
            details.length > 0
                ? details.map((d) => ({
                      id: d.POTID,
                      selected: false,
                      itemId: String(d.ItemID),
                      item: d.ItemName,
                      specification: "",
                      billUnit: d.BillUnit ?? d.UnitName ?? "",
                      orderedQty: String(d.OrderedQty),
                      landedQty: String(d.LandedQty),
                      remainQty: String(d.RemainingQty),
                      billQty: String(d.BillQty),
                      excessQty: d.ExcessQty != null ? String(d.ExcessQty) : "",
                      rejectedQty: d.RejectedQty != null ? String(d.RejectedQty) : "",
                      rate: String(d.Rate),
                      amount: String(d.Amount),
                      remarks: d.Remarks ?? "",
                      wgt: "",
                      damaged: d.Damaged ? "true" : "",
                      extra: {},
                      inPassTID: d.InPassTID,
                      unitId: d.UnitID,
                      billUnitId: d.BillUnitID,
                  }))
                : [newLineItem(1)]
        );
    }, [isEdit, editId, selectedInPass]);

    // ── Fetch lookups on mount ──
    useEffect(() => {
        dispatch(fetchDocumentStartWith({ documentType: "GOODS RECEIPT" }));
        dispatch(fetchSupplierJobWorkers());
        dispatch(fetchInPassAgainstDoc({ startWith: "GOODS RECEIPT" }));
        // NOTE: "GoodsReceipt_Tbl" is a placeholder tableCode — swap in whatever
        // code the backend actually uses to identify this grid's columns.
        dispatch(fetchUserTableColumn({ tableCode: "GoodsReceipt_Tbl" }));
    }, [dispatch]);

    // ── Prefill Document + Goods Receipt No. once document types load ──
    // (Skipped in edit mode — the receipt keeps its own document and number.)
    useEffect(() => {
        if (isEdit) return;
        if (documentStartWithList.length === 0) return;
        const doc = documentStartWithList.find((d) => d.SetDefault) ?? documentStartWithList[0];
        setDocumentType(doc.DocumentName);
        setGrnNo(`${doc.Prefix}-${doc.StartingNo}`);
    }, [documentStartWithList, isEdit]);

    // NOTE: Purchase Order intentionally has no auto-prefill — it stays on the
    // "Select Order" placeholder until the user picks one.

    // ── Fetch Purchase Orders only when the user opens the field — not on mount —
    // since the result depends on whichever supplier is currently selected. ──
    const handlePurchaseOrderOpen = () => {
        if (inPassAgainstDocList.length === 0) return;
        dispatch(fetchPurchaseOrdersForInPass({
            documentID: inPassAgainstDocList[0].DocumentID,
            supplierId: supplierJobworker ? Number(supplierJobworker) : 0,
        }));
    };

    // ── Fetch full PO details (and prefill the receipt items grid) once a Purchase Order is picked ──
    const handlePurchaseOrderSelect = (value: string) => {
        setPurchaseOrder(value);
        // Received At comes from the selected PO — drop the previous PO's store until the new one loads.
        setReceivedAt("");
        dispatch(clearSelectedPurchaseOrderForInPass());
        const po = purchaseOrdersForInPassList.find((p) => p.SelectedDocNo === value);
        if (po) {
            dispatch(fetchSelectedPurchaseOrderForInPass({ purchaseOrderID: po.ID }));
        }
    };

    useEffect(() => {
        const master = selectedPurchaseOrderForInPassList[0];
        if (!master) return; // nothing fetched yet

        if (!isEdit) setReceivedAt(master.StoreName ?? "");

        const details = master.LstInPassDetails ?? [];

        setLines(
            details.length > 0
                ? details.map((d) => ({
                      id: d.POTID,
                      selected: false,
                      itemId: String(d.ItemID),
                      item: d.ItemName,
                      specification: "",
                      billUnit: d.UnitName ?? "",
                      orderedQty: String(d.OrderedQty),
                      landedQty: String(d.LandedQty),
                      remainQty: String(d.RemainingQty),
                      billQty: String(d.BillQty),
                      excessQty: d.ExcessQty != null ? String(d.ExcessQty) : "",
                      rejectedQty: d.RejectedQty != null ? String(d.RejectedQty) : "",
                      rate: String(d.Rate),
                      amount: String(d.Amount),
                      remarks: d.Remarks ?? "",
                      wgt: "",
                      damaged: d.Damaged ? "true" : "",
                      extra: {},
                  }))
                : [newLineItem(1)] // PO has no detail lines — reset the grid to a single blank row
        );
    }, [selectedPurchaseOrderForInPassList, isEdit]);

    // ── Item table columns: `allColumns` is every field the API knows about
    // (regardless of its Show flag) — the full universe offered in the
    // "Select Fields" picker. `visibleColumns` is just the subset the user
    // has chosen to see in the table, defaulting to the first 15.
    const allColumns: VisibleColumn[] = useMemo(() => {
        if (userTableColumnList.length === 0) {
            return ITEM_COLUMN_DEFS.map((d) => ({ key: d.field, label: d.label, icon: d.icon, width: d.width, field: d.field }));
        }
        const apiColumns: VisibleColumn[] = userTableColumnList.map((c) => {
            const def = ITEM_COLUMN_BY_ALIAS.get(normalizeColumnName(c.ColumnName));
            return {
                key: String(c.TableColumnID),
                label: c.ColumnDisplayName || c.ColumnName,
                icon: def?.icon ?? DEFAULT_DYNAMIC_ICON,
                width: c.Width || def?.width || "8%",
                field: def?.field ?? null,
            };
        });
        // Every receipt field must be offered even if the API list omits it.
        const missing = ITEM_COLUMN_DEFS.filter(
            (d) => !apiColumns.some((c) => c.field === d.field)
        ).map((d) => ({ key: `added-${d.field}`, label: d.label, icon: d.icon, width: d.width, field: d.field }));
        return [...apiColumns, ...missing];
    }, [userTableColumnList]);

    const DEFAULT_VISIBLE_FIELD_COUNT = 15;
    // All receipt fields wherever they sit in the list, plus any other column among the first N.
    const getDefaultFieldKeys = () =>
        allColumns
            .filter((c, i) => c.field !== null || i < DEFAULT_VISIBLE_FIELD_COUNT)
            .map((c) => c.key);
    const [selectedFieldKeys, setSelectedFieldKeys] = useState<string[]>(getDefaultFieldKeys);
    const [fieldsPopoverOpen, setFieldsPopoverOpen] = useState(false);

    // `allColumns` at mount may only be the pre-API fallback list (fewer/different
    // fields than what the real API returns). Once the real list arrives, its keys
    // won't match the fallback keys, so re-apply "first 15" against the real list.
    // If the user has already made a selection that still matches (real keys),
    // this leaves it untouched — it never adds fields beyond what's selected.
    useEffect(() => {
        setSelectedFieldKeys((prev) => {
            const stillValid = prev.filter((k) => allColumns.some((c) => c.key === k));
            if (stillValid.length > 0) return stillValid;
            return getDefaultFieldKeys();
        });
    }, [allColumns]);

    const visibleColumns: VisibleColumn[] = useMemo(
        () => allColumns.filter((c) => selectedFieldKeys.includes(c.key)),
        [allColumns, selectedFieldKeys]
    );

    const toggleFieldKey = (key: string) => {
        setSelectedFieldKeys((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
        );
    };

    const itemOptions: ComboboxOption[] = useMemo(
        () => itemDetailsList.map((it) => ({ value: String(it.ItemID), label: it.ItemName })),
        [itemDetailsList]
    );

    // ── Fetch item details when the user opens the item field's dropdown ──
    const handleItemFieldOpen = () => {
        dispatch(fetchItemDetails());
    };

    const unitOptions: ComboboxOption[] = useMemo(
        () => itemUnitsList.map((u) => ({ value: u.Unit, label: u.Unit })),
        [itemUnitsList]
    );

    // ── Fetch units for the row's selected item when the Bill Unit dropdown opens ──
    const handleBillUnitFieldOpen = (itemId: string) => {
        if (!itemId) return; // no item picked yet on this row — nothing to look up units for
        dispatch(fetchUnitsOfSelectedItem({ itemID: Number(itemId) }));
    };

    const documentOptions: ComboboxOption[] = documentStartWithList.map((d) => ({
        value: d.DocumentName,
        label: d.DocumentName,
    }));
    const supplierJobworkerOptions: ComboboxOption[] = supplierJobWorkerList.map((s) => ({
        value: String(s.SupplierID),
        label: s.SupplierName,
    }));
    const purchaseOrderOptions: ComboboxOption[] = purchaseOrdersForInPassList.map((p) => {
        // firstDescr comes from the API as "Date:15-11-2024" — strip the label, keep the value.
        const poDate = p.firstDescr.replace(/^[^:]*:\s*/, "").trim();
        const parts = [p.SelectedDocNo, poDate, p.SuppilerName].filter(Boolean);
        return {
            value: p.SelectedDocNo,
            label: parts.join(" • "),
        };
    });

    // Calculated fields
    const netBillQty = lines.reduce((sum, l) => sum + (parseFloat(l.billQty) || 0), 0);
    const netRejectedQty = lines.reduce((sum, l) => sum + (parseFloat(l.rejectedQty) || 0), 0);
    const totalAmount = lines.reduce((sum, l) => sum + (parseFloat(l.amount) || 0), 0);

    const updateLine = (id: number, field: keyof LineItem, value: string) => {
        setLines((ls) => ls.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
    };

    const updateExtraField = (id: number, key: string, value: string) => {
        setLines((ls) => ls.map((l) => (l.id === id ? { ...l, extra: { ...l.extra, [key]: value } } : l)));
    };

    const toggleSelected = (id: number) => {
        setLines((ls) => ls.map((l) => (l.id === id ? { ...l, selected: !l.selected } : l)));
    };

    const addLine = () => {
        setLines((ls) => [...ls, newLineItem(ls.length > 0 ? Math.max(...ls.map((l) => l.id)) + 1 : 1)]);
    };

    const removeLine = (id: number) => {
        setLines((ls) => (ls.length === 1 ? ls : ls.filter((l) => l.id !== id)));
    };

    const handleClear = () => {
        if (documentStartWithList.length > 0) {
            const doc = documentStartWithList.find((d) => d.SetDefault) ?? documentStartWithList[0];
            setDocumentType(doc.DocumentName);
            setGrnNo(`${doc.Prefix}-${doc.StartingNo}`);
        } else {
            setDocumentType("GOODS RECEIPT");
            setGrnNo("GR-52");
        }
        setGrnDate(getToday());
        setSupplierJobworker("");
        setReceivedAt("");
        setThrough("");
        setPurchaseOrder("");
        setBillNo("");
        setTime("");
        setBillNeeded(true);
        setRemarks("");
        setLines([newLineItem(1)]);
    };

    // ── Submit: verify the bill isn't already used for this supplier, then save ──
    // ── Stock button: load this receipt's stock transactions and show them in a popup ──
    const handleStock = () => {
        if (!editId) return;
        setStockOpen(true);
        dispatch(fetchInPassStockTrans({ inPassId: editId }));
        onStock?.(editId);
    };

    // ── Disapprove (edit mode): ask for a remark, then disapprove this InPass ──
    const openDisapprove = () => {
        setDisapproveRemark("");
        setDisapproveError(null);
        setDisapproveOpen(true);
    };

    const handleDisapprove = async () => {
        if (!isEdit || !selectedInPass || selectedInPass.InPassID !== editId) return;
        const remark = disapproveRemark.trim();
        if (!remark) {
            setDisapproveError("Please enter a disapproval remark.");
            return;
        }

        setDisapproveError(null);
        setIsDisapproving(true);
        try {
            await dispatch(
                disapproveGoodsReceipt({
                    payload: {
                        InPassID: selectedInPass.InPassID,
                        InPassNo: selectedInPass.InPassNo,
                        DisapproveRemark: remark,
                        LstInPassDetails: [],
                    },
                }),
            ).unwrap();
            setDisapproveOpen(false);
            onClose?.();
        } catch (err) {
            setDisapproveError(typeof err === "string" ? err : "Failed to disapprove the goods receipt.");
        } finally {
            setIsDisapproving(false);
        }
    };

    const handleSubmit = async () => {
        setSubmitError(null);

        if (isEdit && !selectedInPass) {
            setSubmitError("Goods receipt details haven't finished loading yet. Please wait a moment and try again.");
            return;
        }

        if (!supplierJobworker) {
            setSubmitError("Please select a Supplier/Jobworker before submitting.");
            return;
        }
        const validLines = lines.filter((l) => l.itemId);
        if (validLines.length === 0) {
            setSubmitError("Add at least one item line before submitting.");
            return;
        }

        setIsSubmitting(true);
        try {
            // 1. Make sure this Bill No. hasn't already been recorded against this supplier.
            const existResult = await dispatch(
                checkSupplyInvoiceExist({
                    str: billNo,
                    supplierID: Number(supplierJobworker),
                    inpassID: isEdit ? (editId as number) : 0, // 0 = new/unsaved; edit passes its own id so it isn't flagged as its own duplicate
                })
            ).unwrap();

            // NOTE: assumes a non-zero result means a matching supply invoice was
            // already found for this supplier/bill no. — flip this check if the
            // API's convention turns out to be the reverse.
            if (existResult) {
                setSubmitError("A supply invoice with this Bill No. already exists for this supplier.");
                setIsSubmitting(false);
                return;
            }

            // 2. Build the save payload from current header + line state.
            // Edit mode builds from the saved receipt; create mode from the selected purchase order.
            const master = isEdit ? selectedInPass : selectedPurchaseOrderForInPassList[0];
            if (!master) {
                setSubmitError("Purchase order details haven't finished loading yet. Please wait a moment and try again.");
                setIsSubmitting(false);
                return;
            }

            const supplier = supplierJobWorkerList.find((s) => String(s.SupplierID) === supplierJobworker);
            // Received At is read-only, so the store ID comes from the same record as its name.
            const storeId = master.StoreID;
            if (!storeId) {
                setSubmitError("No Received At store found for this purchase order.");
                setIsSubmitting(false);
                return;
            }
            const doc = documentStartWithList.find((d) => d.DocumentName === documentType);
            if (!doc) {
                setSubmitError("Document type details haven't finished loading yet. Please wait a moment and try again.");
                setIsSubmitting(false);
                return;
            }
            const inPassDoc = inPassAgainstDocList[0];
            if (!inPassDoc) {
                setSubmitError('"Against" document details haven\'t finished loading yet. Please wait a moment and try again.');
                setIsSubmitting(false);
                return;
            }

            // Every line submitted must be one of the PO's actual detail lines —
            // its POTID has to match a real PurchaseOrderDetail row on the server,
            // or the backend can't resolve "entity" for that line and throws
            // "Value cannot be null. Parameter name: entity". A row added via
            // "Add Line Item" (not prefilled from the selected PO) carries a
            // locally-generated id instead of a real POTID, so catch that here
            // rather than letting it reach the API.
            const validPOTIDs = new Set((master.LstInPassDetails ?? []).map((d) => d.POTID));
            const invalidLine = validLines.find((l) => !validPOTIDs.has(l.id));
            if (invalidLine) {
                setSubmitError(
                    `"${invalidLine.item || "A manually added line"}" isn't one of the selected purchase order's items and can't be submitted.`
                );
                setIsSubmitting(false);
                return;
            }

            const now = new Date();
            const nowTime = now.toTimeString().slice(0, 8); // "HH:MM:SS"

            // Edit mode: existing lines keep the values they were saved with, as the legacy screen does.
            const savedLines = new Map((selectedInPass?.LstInPassDetails ?? []).map((d) => [d.InPassTID, d]));

            const lstInPassDetails: SaveInPassDetailLine[] = validLines.map((l) => {
                const orig = isEdit && l.inPassTID ? savedLines.get(l.inPassTID) : undefined;
                return {
                InPassTID: l.inPassTID ?? 0, // 0 = new line
                InPassMID: master?.InPassID ?? 0,
                InPassM: null,
                POTID: l.id,
                OrderedQty: Number(l.orderedQty) || 0,
                LandedQty: Number(l.landedQty) || 0,
                ExcessQty: Number(l.excessQty) || 0,
                RejectedQty: l.rejectedQty ? Number(l.rejectedQty) : null,
                Rate: Number(l.rate) || 0,
                Amount: l.amount || "0",
                Remarks: l.remarks || null,
                ItemID: Number(l.itemId) || 0,
                ItemM: null,
                // NOTE: the Bill Unit combobox stores the unit name, not an ID —
                // wire in the real UnitID here if/when the API exposes one per unit.
                UnitID: l.unitId ?? 0,
                ItemUnit: null,
                BatchID: 0,
                ItemBatchM: null,
                CompanyID: orig?.CompanyID ?? 1,
                BranchID: orig?.BranchID ?? null,
                FinYearID: orig?.FinYearID ?? null,
                Status: orig ? orig.Status : true,
                UserID: orig?.UserID ?? 0,
                EntryDate: orig?.EntryDate ?? now.toISOString(),
                ModifiedUserID: null,
                ModifiedDate: null,
                POID: master?.POID ?? 0,
                StockInLedgerID: null,
                StockLedger: null,
                StockInID: null,
                ItemStock: null,
                SpecID: null,
                OutPassQty: null,
                BillQty: Number(l.billQty) || 0,
                BillUnitID: l.billUnitId ?? 0,
                BillUnit: l.billUnit,
                Damaged: l.damaged === "true",
                StockRate: null,
                LstInpassOutDetails: null,
                ItemName: l.item,
                Unit: null,
                UnitMultiplier: 1,
                UnitName: l.billUnit,
                TotalLandedQty: Number(l.landedQty) || 0,
                Spec: null,
                ExactStockCheck: false,
                RemainingQty: l.remainQty,
                PrevLandedQty: 0,
                InpassQty: isEdit ? (orig?.InpassQty ?? 0) : Number(l.landedQty) || 0,
                ShowRate: orig ? orig.ShowRate : true,
                InsufficientStock: false,
                PhyStkDate: orig?.PhyStkDate ?? now.toISOString(),
                Area: isEdit ? "0.00" : "",
                };
            });

            const payload: SaveGoodsReceiptPayload = {
                AgainstDocumentName: inPassDoc?.DocumentName ?? documentType,
                BillNeeded: billNeeded,
                BillNo: billNo,
                // NOTE: this form doesn't currently collect a currency — wire these
                // in if/when a Currency field is added to the header section.
                Currency: "",
                CurrencyID: 0,
                DocumentID: doc?.DocumentID ?? 0,
                DocumentName: documentType,
                DocumentTypeName: inPassDoc?.DocumentTypeName ?? "",
                ExRate: 1,
                GrossAmount: totalAmount,
                InPassDate: grnDate,
                InPassDateStr: grnDate,
                InPassDateTimeStr: `${grnDate} ${time || nowTime}`,
                InPassDocument: null,
                InPassNo: grnNo,
                InPassTime: time || nowTime,
                InPassTimeStr: time || nowTime,
                InspectedDate: null,
                LocationName: master?.LocationName ?? null,
                LstInPass: [],
                LstInPassBOMTDetails: [],
                LstInPassDetails: lstInPassDetails,
                NetAmount: totalAmount,
                OtherAdditionalAmount: 0,
                OtherDeductionAmount: 0,
                PODocID: master?.PODocID ?? 0,
                POID: master?.POID ?? 0,
                PartyCode: master?.PartyCode ?? "",
                ProfNo: master?.ProfNo ?? "",
                SecurityInwardDate: null,
                SelectedDocNo: purchaseOrder,
                StoreID: storeId,
                StoreName: receivedAt,
                SupplierID: Number(supplierJobworker),
                SupplierName: supplier?.SupplierName ?? "",
                SupplierStoreID: supplier?.SupplierStoreID ?? 0,
            };

            // 3. Save (create) or update (edit).
            if (isEdit && selectedInPass) {
                // UpdateChanges takes ISO date-times: receipt date at the current time, and date + entered time.
                const inPassDateIso = new Date(`${grnDate}T${nowTime}`).toISOString();
                const inPassTimeIso = new Date(`${grnDate}T${time || nowTime}`).toISOString();
                const { LstInPassDetails: _savedLines, ...savedMaster } = selectedInPass;
                const updatePayload: UpdateGoodsReceiptPayload = {
                    ...savedMaster, // carries approval / QC / audit fields through unchanged
                    ...payload,
                    InPassID: editId as number,
                    // The create payload sends CurrencyID 0 / no currency; an update must keep the receipt's own
                    // (a 0 here violates the currency foreign key).
                    CurrencyID: selectedInPass.CurrencyID,
                    Currency: doc.Currency ?? "",
                    ExRate: selectedInPass.ExRate,
                    InPassDateStr: grnDate.split("-").reverse().join("-"), // YYYY-MM-DD → DD-MM-YYYY, as the legacy payload
                    InPassDate: inPassDateIso,
                    InPassDateTimeStr: inPassDateIso,
                    InPassTimeStr: inPassTimeIso,
                    LstInPassBOMTDetails: (selectedInPass.LstInPassBOMTDetails ?? null) as unknown[], // null when there are none
                    LstInPass: undefined,
                    InPassDocument: undefined,
                    PartyCode: selectedInPass.PartyCode,
                    ProfNo: selectedInPass.ProfNo,
                    OtherAdditionalAmount: selectedInPass.OtherAdditionalAmount,
                    OtherDeductionAmount: selectedInPass.OtherDeductionAmount,
                    Remarks: remarks || null,
                    Through: through || null,
                };
                // eslint-disable-next-line no-console
                console.debug("[GoodsReceipt] UpdateChanges payload:", updatePayload);
                await dispatch(updateGoodsReceipt({ payload: updatePayload })).unwrap();
            } else {
                // eslint-disable-next-line no-console
                console.debug("[GoodsReceipt] SaveChanges payload:", payload);
                await dispatch(saveGoodsReceipt({ payload })).unwrap();
            }

            handleClear();
            onClose?.();
        } catch (err) {
            setSubmitError(typeof err === "string" ? err : "Failed to submit the goods receipt.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            {/* ── Page Header ── */}
            <PageHeader
                title="Goods Receipt"
                subtitle="Goods Receipt Management"
                icon={<PackageCheck size={16} className="text-white" />}
                createButtonLabel="Goods Receipt Detail"
                onCreateClick={() => onClose?.()}
            />
            <div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">

                    {/* ── Page Container Content ── */}
                    <div className="p-5 bg-slate-50/30 dark:bg-slate-950 space-y-4">

                        {/* ── Section 1: Goods Receipt Details ── */}
                        <SectionCard title="Goods Receipt Details" icon={Receipt}>
                            <div className="grid grid-cols-4 gap-4">
                                <div>
                                    <FieldLabel icon={ClipboardList} label="Document" />
                                    <ComboboxWithClear value={documentType} onClear={() => setDocumentType("")}>
                                        <SearchableCombobox
                                            options={documentOptions}
                                            value={documentType}
                                            onValueChange={setDocumentType}
                                            placeholder="Select Document"
                                            searchPlaceholder="Search documents…"
                                        />
                                    </ComboboxWithClear>
                                </div>
                                <div>
                                    <FieldLabel icon={Hash} label="Goods Receipt No." />
                                    <input
                                        value={grnNo}
                                        onChange={(e) => setGrnNo(e.target.value)}
                                        className="w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all font-mono font-semibold text-[#004687] dark:text-blue-400"
                                    />
                                </div>
                                <div>
                                    <FieldLabel icon={Calendar} label="Date" />
                                    <input
                                        type="date"
                                        value={grnDate}
                                        onChange={(e) => setGrnDate(e.target.value)}
                                        className="dark:[color-scheme:dark] w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all"
                                    />
                                </div>
                                <div>
                                    <FieldLabel icon={User} label="Supplier/Jobworker" />
                                    <ComboboxWithClear value={supplierJobworker} onClear={() => setSupplierJobworker("")}>
                                        <SearchableCombobox
                                            options={supplierJobworkerOptions}
                                            value={supplierJobworker}
                                            onValueChange={setSupplierJobworker}
                                            placeholder="Select Supplier/Jobworker"
                                            searchPlaceholder="Search suppliers…"
                                        />
                                    </ComboboxWithClear>
                                </div>

                                <div>
                                    <FieldLabel icon={Store} label="Received At" />
                                    <input
                                        value={receivedAt}
                                        readOnly
                                        placeholder="Select a Purchase Order"
                                        className="w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 cursor-default focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <FieldLabel icon={ArrowLeftRight} label="Through" />
                                    <ClearableInput value={through} onChange={setThrough} placeholder="Enter Details" />
                                </div>
                                <div>
                                    <FieldLabel icon={ShoppingCart} label="Purchase Order" />
                                    <ComboboxWithClear value={purchaseOrder} onClear={() => { if (!isEdit) { setPurchaseOrder(""); setReceivedAt(""); dispatch(clearSelectedPurchaseOrderForInPass()); } }}>
                                        <SearchableCombobox
                                            options={purchaseOrderOptions}
                                            value={purchaseOrder}
                                            onValueChange={handlePurchaseOrderSelect}
                                            disabled={isEdit}
                                            placeholder="Select Order"
                                            searchPlaceholder="Search orders…"
                                            className="w-[320px]"
                                            onOpen={handlePurchaseOrderOpen}
                                        />
                                    </ComboboxWithClear>
                                </div>
                                <div>
                                    <FieldLabel icon={FileText} label="Bill No." />
                                    <ClearableInput value={billNo} onChange={setBillNo} placeholder="Enter Bill No." />
                                </div>

                                <div />
                                <div />
                                <div />
                                <div>
                                    <FieldLabel icon={Clock} label="Time" />
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="time"
                                            value={time}
                                            onChange={(e) => setTime(e.target.value)}
                                            className="flex-1 h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all"
                                        />
                                        <label className="flex items-center gap-1.5 text-[13px] text-slate-600 dark:text-slate-300 whitespace-nowrap cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={billNeeded}
                                                onChange={(e) => setBillNeeded(e.target.checked)}
                                                className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-[#004687] dark:text-blue-400 focus:ring-[#004687]/30 cursor-pointer"
                                            />
                                            Bill Needed
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </SectionCard>

                        {/* ── Section 2: Line Items Table ── */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                                        <Package size={13} className="text-white" />
                                    </div>
                                    <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Receipt Items</span>
                                    <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/25 text-white text-[10px] font-bold">{lines.length}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Popover open={fieldsPopoverOpen} onOpenChange={setFieldsPopoverOpen}>
                                        <PopoverTrigger asChild>
                                            <button
                                                type="button"
                                                className="h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer"
                                                title="Choose which columns are shown"
                                            >
                                                <Columns3 size={10} /> Select Fields
                                                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-white/25 text-white text-[9px] font-bold">
                                                    {selectedFieldKeys.length}/{allColumns.length}
                                                </span>
                                            </button>
                                        </PopoverTrigger>
                                        <PopoverContent align="end" className="w-64 p-0 dark:bg-slate-900 dark:border-slate-700">
                                            <Command className="dark:bg-slate-900">
                                                <CommandInput placeholder="Search fields..." className="text-xs h-8 dark:text-slate-200" />
                                                <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100 dark:border-slate-700">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedFieldKeys(allColumns.map((c) => c.key))}
                                                        className="text-[10px] font-semibold text-[#004687] dark:text-blue-400 hover:underline"
                                                    >
                                                        Select All
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedFieldKeys(getDefaultFieldKeys())}
                                                        className="text-[10px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 dark:hover:text-slate-300 hover:underline"
                                                    >
                                                        Reset to default
                                                    </button>
                                                </div>
                                                <CommandList className="max-h-72">
                                                    <CommandEmpty>No fields found.</CommandEmpty>
                                                    <CommandGroup>
                                                        {allColumns.map((col) => {
                                                            const checked = selectedFieldKeys.includes(col.key);
                                                            return (
                                                                <CommandItem
                                                                    key={col.key}
                                                                    value={col.label}
                                                                    onSelect={() => toggleFieldKey(col.key)}
                                                                    className="flex items-center gap-2 text-[11px] cursor-pointer dark:text-slate-200"
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={checked}
                                                                        readOnly
                                                                        className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-[#004687] dark:text-blue-400 focus:ring-[#004687]/30 pointer-events-none"
                                                                    />
                                                                    <col.icon size={11} className="opacity-60 shrink-0" />
                                                                    <span className="truncate">{col.label}</span>
                                                                </CommandItem>
                                                            );
                                                        })}
                                                    </CommandGroup>
                                                </CommandList>
                                            </Command>
                                        </PopoverContent>
                                    </Popover>
                                    <button
                                        type="button"
                                        onClick={() => setLines([newLineItem(1)])}
                                        className="h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer"
                                        title="Clear all rows"
                                    >
                                        <Trash2 size={10} /> Clear All
                                    </button>
                                </div>
                            </div>

                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "auto" }}>
                                    <colgroup>
                                        <col style={{ width: 36 }} />
                                        <col style={{ width: 30 }} />
                                        <col style={{ width: 30 }} />
                                        {visibleColumns.map((col) => (
                                            <col key={col.key} />
                                        ))}
                                    </colgroup>
                                    <thead>
                                        <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                                            {[
                                                { key: "si", label: "#", icon: null, center: true },
                                                { key: "chk", label: "", icon: null, center: true },
                                                { key: "del", label: "", icon: null, center: true },
                                                ...visibleColumns.map((col) => ({
                                                    key: col.key,
                                                    label: col.label,
                                                    icon: col.icon,
                                                    center: false,
                                                })),
                                            ].map((h) => (
                                                <th key={h.key} className="text-[#004687]/70 dark:text-blue-300/80" style={{
                                                    padding: "8px 10px",
                                                    fontSize: 9.5,
                                                    fontWeight: 700,
                                                    textTransform: "uppercase",
                                                    letterSpacing: "0.03em",
                                                    textAlign: h.center ? "center" : "left",
                                                    whiteSpace: "nowrap",
                                                    verticalAlign: "middle",
                                                }}>
                                                    {h.icon ? (
                                                        <span className={cn("flex items-center gap-1", h.center ? "justify-center" : "justify-start")}>
                                                            <h.icon size={9} className="opacity-70 shrink-0" />
                                                            <span>{h.label}</span>
                                                        </span>
                                                    ) : h.label}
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
                                                visibleColumns={visibleColumns}
                                                updateLine={updateLine}
                                                updateExtraField={updateExtraField}
                                                toggleSelected={toggleSelected}
                                                removeLine={removeLine}
                                                itemOptions={itemOptions}
                                                itemDetailsList={itemDetailsList}
                                                onItemFieldOpen={handleItemFieldOpen}
                                                unitOptions={unitOptions}
                                                onBillUnitFieldOpen={handleBillUnitFieldOpen}
                                            />
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <button
                                type="button"
                                onClick={addLine}
                                className="w-full py-2.5 text-[11px] font-bold text-[#004687] dark:text-blue-400 hover:bg-[#004687]/5 dark:hover:bg-blue-400/10 border-t border-slate-100 dark:border-slate-700 flex items-center justify-center gap-2 transition-colors cursor-pointer group"
                            >
                                <span className="w-5 h-5 rounded-full border-2 border-dashed border-[#004687]/40 dark:border-blue-400/40 group-hover:border-[#004687] dark:group-hover:border-blue-400 flex items-center justify-center transition-colors">
                                    <Plus size={10} />
                                </span>
                                Add Line Item
                            </button>
                        </div>

                        {/* ── Section 3: Remarks & Summary Stats ── */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                                <div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-slate-50 dark:from-slate-800 to-white dark:to-slate-900 border-b border-slate-100 dark:border-slate-700">
                                    <div className="w-6 h-6 rounded-md bg-[#004687]/10 dark:bg-blue-900/30 flex items-center justify-center">
                                        <MessageSquare size={13} className="text-[#004687] dark:text-blue-400" />
                                    </div>
                                    <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Remarks</span>
                                </div>
                                <div className="p-4">
                                    <Textarea
                                        value={remarks}
                                        onChange={(e) => setRemarks(e.target.value)}
                                        placeholder="Enter Remarks, If Any"
                                        className="text-[13px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg resize-none h-[72px] focus-visible:ring-2 focus-visible:ring-sky-500/30 focus-visible:border-sky-400 bg-white dark:bg-slate-900 placeholder:text-slate-300 dark:placeholder:text-slate-600 transition-all"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-3">
                                <div className="rounded-xl border border-[#004687]/20 dark:border-blue-800/30 bg-gradient-to-br from-[#004687]/5 to-sky-50/40 dark:from-blue-900/20 dark:to-blue-900/10 shadow-sm p-4 flex-1 flex flex-col justify-between">
                                    <div className="flex justify-between items-center border-b border-slate-200/60 dark:border-slate-700/60 pb-2">
                                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                            <Check size={11} className="text-[#6F8FAF]" /> Bill Qty
                                        </span>
                                        <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                                            {netBillQty > 0 ? netBillQty.toLocaleString() : "—"}
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-center border-b border-slate-200/60 dark:border-slate-700/60 py-2">
                                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                            <AlertTriangle size={11} className="text-rose-500 dark:text-rose-400" /> Rej. Qty
                                        </span>
                                        <span className="text-sm font-bold text-rose-600 dark:text-rose-400">
                                            {netRejectedQty > 0 ? netRejectedQty.toLocaleString() : "—"}
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-center pt-2">
                                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                            <DollarSign size={11} className="text-[#004687] dark:text-blue-400" /> Net Amount
                                        </span>
                                        <span className="text-lg font-extrabold text-[#004687] dark:text-blue-400">
                                            {totalAmount > 0 ? totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── Footer ── */}
                    <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 px-6 py-3.5 flex items-center justify-between">
                        {submitError ? (
                            <p className="text-[10px] text-rose-500 dark:text-rose-400 font-medium flex items-center gap-1">
                                <AlertTriangle size={10} /> {submitError}
                            </p>
                        ) : (
                            <p className="text-[10px] text-slate-400 flex items-center gap-1">
                                <Info size={10} /> Complete all mandatory material entries before submitting
                            </p>
                        )}
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onClose}
                                className="h-9 px-5 text-[13px] font-medium border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 dark:bg-transparent rounded-lg"
                            >
                                Cancel
                            </Button>
                            {!isEdit && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleClear}
                                className="h-9 px-5 text-[13px] font-medium border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 dark:bg-transparent rounded-lg gap-1.5 transition-colors cursor-pointer"
                            >
                                <RefreshCw size={13} /> Clear
                            </Button>
                            )}
                            {isEdit && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleStock}
                                    className="h-9 px-5 text-[13px] font-medium border border-[#004687]/30 dark:border-blue-800/50 text-[#004687] dark:text-blue-400 hover:bg-[#004687]/5 dark:hover:bg-blue-400/10 dark:bg-transparent rounded-lg gap-1.5 transition-colors cursor-pointer"
                                >
                                    <Boxes size={13} /> Stock
                                </Button>
                            )}
                            {isEdit && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={openDisapprove}
                                    disabled={isSubmitting || selectedInPassLoading || !selectedInPass}
                                    className="h-9 px-5 text-[13px] font-medium border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:border-rose-300 dark:hover:border-rose-800 dark:bg-transparent rounded-lg gap-1.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    <Ban size={13} /> Disapprove
                                </Button>
                            )}
                            <Button
                                size="sm"
                                onClick={handleSubmit}
                                disabled={isSubmitting || (isEdit && selectedInPassLoading)}
                                className="h-9 px-6 text-[13px] font-semibold bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white rounded-lg shadow-none gap-1.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                <Save size={13} />
                                {isSubmitting ? (isEdit ? "Updating…" : "Submitting…") : isEdit ? "Update" : "Submit"}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Disapprove popup (edit mode) ── */}
            <Dialog open={disapproveOpen} onOpenChange={(open) => { if (!isDisapproving) setDisapproveOpen(open); }}>
                <DialogContent className="w-full sm:max-w-md p-0 gap-0 overflow-hidden dark:bg-slate-900 dark:border-slate-700">
                    <DialogHeader className="px-6 py-4 bg-[#004687] dark:bg-[#0b2a4a] text-left space-y-0">
                        <DialogTitle className="text-white text-[15px] font-semibold tracking-wide uppercase">
                            Disapprove {selectedInPass?.InPassNo}
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            Enter a remark and confirm disapproval of this goods receipt
                        </DialogDescription>
                    </DialogHeader>

                    <div className="p-5 space-y-3">
                        <Textarea
                            value={disapproveRemark}
                            onChange={(e) => setDisapproveRemark(e.target.value)}
                            placeholder="Disapproval remark"
                            disabled={isDisapproving}
                            className="min-h-[90px] text-[13px]"
                        />
                        {disapproveError && (
                            <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                                <AlertTriangle size={11} /> {disapproveError}
                            </p>
                        )}
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setDisapproveOpen(false)}
                                disabled={isDisapproving}
                                className="h-9 px-5 text-[13px] rounded-lg cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                size="sm"
                                onClick={handleDisapprove}
                                disabled={isDisapproving || !disapproveRemark.trim()}
                                className="h-9 px-5 text-[13px] font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-none gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                <Ban size={13} />
                                {isDisapproving ? "Disapproving…" : "Disapprove"}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* ── Stock Transactions popup (edit mode) ── */}
            <Dialog open={stockOpen} onOpenChange={setStockOpen}>
                <DialogContent className="w-full sm:max-w-5xl p-0 gap-0 overflow-hidden dark:bg-slate-900 dark:border-slate-700">
                    <DialogHeader className="px-6 py-4 bg-[#004687] dark:bg-[#0b2a4a] text-left space-y-0">
                        <DialogTitle className="text-white text-[15px] font-semibold tracking-wide uppercase">
                            Stock Transactions
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            Stock transactions posted by this goods receipt
                        </DialogDescription>
                    </DialogHeader>

                    <div className="p-5 max-h-[60vh] overflow-auto">
                        {stockTransLoading ? (
                            <p className="py-8 text-center text-[13px] text-slate-400">Loading stock transactions…</p>
                        ) : stockTransError ? (
                            <p className="py-8 text-center text-[13px] text-rose-500">{stockTransError}</p>
                        ) : stockTransList.length === 0 ? (
                            <p className="py-8 text-center text-[13px] text-slate-400">No stock transactions found.</p>
                        ) : (
                            <table className="w-full border-collapse text-[12px]">
                                <thead>
                                    <tr className="bg-[#004687] dark:bg-[#0b2a4a] text-white">
                                        <th className="px-3 py-2 text-left font-semibold">Item</th>
                                        <th className="px-3 py-2 text-left font-semibold">Size</th>
                                        <th className="px-3 py-2 text-left font-semibold">Design</th>
                                        <th className="px-3 py-2 text-left font-semibold">Spec</th>
                                        <th className="px-3 py-2 text-left font-semibold">Store</th>
                                        <th className="px-3 py-2 text-right font-semibold">Qty.</th>
                                        <th className="px-3 py-2 text-left font-semibold">In/Out</th>
                                        <th className="px-3 py-2 text-left font-semibold">Stock Type</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stockTransList.map((t, i) => (
                                        <tr
                                            key={`${t.ItemID}-${t.StoreID}-${t.StockTypeID}-${i}`}
                                            className="border-b border-slate-100 dark:border-slate-700 odd:bg-white even:bg-slate-50/60 dark:odd:bg-slate-900 dark:even:bg-slate-800/50 text-slate-700 dark:text-slate-200"
                                        >
                                            <td className="px-3 py-2">{t.ItemName}</td>
                                            <td className="px-3 py-2">{t.SizeName ?? ""}</td>
                                            <td className="px-3 py-2">{t.DesignCode ?? ""}</td>
                                            <td className="px-3 py-2">{t.Spec ?? ""}</td>
                                            <td className="px-3 py-2">{t.StoreName}</td>
                                            <td className="px-3 py-2 text-right font-semibold">
                                                {t.ItemQuantity.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </td>
                                            <td className="px-3 py-2">{t.StockStatus}</td>
                                            <td className="px-3 py-2">{t.StockType}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
