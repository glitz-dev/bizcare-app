import { memo, useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
    fetchDocumentMasters,
    fetchDefaultStore,
    fetchInvoiceTaxTypes,
    fetchPaymentTypes,
    fetchGSTTypes,
    fetchDefaultState,
    fetchBaseCurrency,
    fetchAllInvoiceTaxTypes,
    fetchCustomers,
    fetchCurrencies,
    fetchStates,
    fetchDeliveryNotes,
    fetchSalesOrders,
    fetchSelectedDNForRetailInvoice,
    fetchStores,
    fetchProducts,
    fetchProductDetails,
    saveSalesInvoice,
    fetchSelectedRetailInvoice,
    updateSalesInvoice,
    clearSelectedRetailInvoice,
    clearUpdateSalesInvoice,
    UpdateSalesInvoicePayload,
    DeliveryNote as SliceDeliveryNote,
    SelectedDNItem,
    Store as StoreItem,
    Currency as CurrencyItem,
    ProductItem as ProductItemType,
    ProductItemDetails,
    SaveSalesInvoicePayload,
    resetDeliveryNotes,
    resetSelectedDNItems,
} from "@/store/features/inventory/sales/salesInvoiceSlice";
import {
    Plus,
    X,
    Trash2,
    RefreshCcw,
    ChevronLeft,
    FileText,
    Hash,
    Calendar,
    ChevronsUpDown,
    Check,
    Save,
    Settings2,
    User,
    DollarSign,
    MapPin,
    MessageSquare,
    Info,
    Package,
    BarChart3,
    Percent,
    Receipt,
    ReceiptText,
    Truck,
    Search,
    ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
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
import { Calendar as CalendarUI } from "@/components/ui/calendar";
import { PageHeader } from "@/common/PageHeader";

// ─── Shared style tokens (mirrors CreateSalesOrder) ───────────────────────────
const fieldInputCls = "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark]";
const textareaCls = "w-full px-3 py-2 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 dark:placeholder:text-slate-500 placeholder:text-slate-300 resize-none transition-all";
const comboTriggerCls = "flex items-center gap-2 h-9 px-3 text-[13px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg transition-all outline-none text-left cursor-pointer select-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400";
const labelCls = "flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const labelIconCls = "text-[#004687] dark:text-blue-400";
const sectionCls = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm h-full";
const sectionHeaderCls = "px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center gap-2";
const sectionBodyCls = "px-5 pt-5 pb-5";
const tableInputCls = "w-full min-w-[80px] h-7 px-2 text-[12px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-500";
const thCls = "py-2.5 px-3 font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide whitespace-nowrap";
const headerBtnCls = "h-7 px-3 bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors border border-white/30 cursor-pointer";
const primaryBtnCls = "bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white";
const amberBtnCls = "border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800";

// ─── Types ────────────────────────────────────────────────────────────────────
interface SalesLineItem {
    id: number;
    salesTID?: number; // server line id (edit mode only)
    itemId: number | null;
    itemCode: string;
    item: string;
    specification: string;
    currentStock: string;
    quantity: string;
    sRate: string;
    taxPercent: string;
    taxAmount: string;
    netAmount: string;
    vatPercent: string;
    cessPercent: string;
    vatAmount: string;
    cessAmount: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function newLineItem(id: number): SalesLineItem {
    return {
        id,
        itemId: null,
        itemCode: "",
        item: "",
        specification: "",
        currentStock: "",
        quantity: "",
        sRate: "",
        taxPercent: "",
        taxAmount: "",
        netAmount: "",
        vatPercent: "",
        cessPercent: "",
        vatAmount: "",
        cessAmount: "",
    };
}

function getToday(): string {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
}

// ─── Combobox ─────────────────────────────────────────────────────────────────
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
    triggerClassName?: string;
    className?: string;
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
    triggerClassName,
    className,
    onOpen,
}: SearchableComboboxProps) {
    const [open, setOpen] = useState(false);
    const selectedLabel = options.find((o) => o.value === value)?.label || value;

    const handleOpenChange = (nextOpen: boolean) => {
        if (nextOpen && onOpen) onOpen();
        setOpen(nextOpen);
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    disabled={disabled}
                    className={cn(
                        comboTriggerCls,
                        "w-full",
                        open && "ring-2 ring-sky-500/30 border-sky-400",
                        selectedLabel ? "text-slate-700 dark:text-slate-200" : "text-slate-300 dark:text-slate-500",
                        "disabled:opacity-50 disabled:cursor-not-allowed",
                        triggerClassName
                    )}
                >
                    <span className="flex-1 truncate">
                        {selectedLabel || placeholder}
                    </span>
                    <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
                </button>
            </PopoverTrigger>
            <PopoverContent
                className={cn("p-0 w-[--radix-popover-trigger-width] dark:bg-slate-900 dark:border-slate-700", className)}
                align="start"
                sideOffset={4}
            >
                <Command className="dark:bg-slate-900">
                    <CommandInput
                        placeholder={searchPlaceholder}
                        className="text-sm dark:text-slate-200 dark:placeholder:text-slate-500"
                    />
                    <CommandList>
                        <CommandEmpty className="py-4 text-center text-xs text-slate-400 dark:text-slate-500">{emptyText}</CommandEmpty>
                        <CommandGroup>
                            {options.map((opt) => (
                                <CommandItem
                                    key={opt.value}
                                    value={opt.label}
                                    onSelect={() => {
                                        onValueChange(opt.value === value ? "" : opt.value);
                                        setOpen(false);
                                    }}
                                    className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                                >
                                    <Check
                                        size={14}
                                        className={cn("shrink-0 text-[#004687] dark:text-blue-400", value === opt.value ? "opacity-100" : "opacity-0")}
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

// ─── FieldLabel ───────────────────────────────────────────────────────────────
function FieldLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
    return (
        <label className={labelCls}>
            <span className={labelIconCls}><Icon size={11} /></span>
            {label}
        </label>
    );
}

// ─── SectionHeader / SectionCard ──────────────────────────────────────────────
function SectionHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
    return (
        <div className={sectionHeaderCls}>
            <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                <Icon size={13} className="text-white" />
            </div>
            <span className="text-[13px] font-semibold text-white uppercase tracking-wide">{title}</span>
        </div>
    );
}

function SectionCard({
    title,
    icon,
    children,
}: {
    title: string;
    icon: React.ElementType;
    children: React.ReactNode;
}) {
    return (
        <div className={sectionCls}>
            <SectionHeader icon={icon} title={title} />
            <div className={sectionBodyCls}>{children}</div>
        </div>
    );
}

// ─── Line Item Row ────────────────────────────────────────────────────────────
const LineItemRow = memo(
    ({
        line,
        idx,
        updateLine,
        removeLine,
        products,
        productsLoading,
        onItemOpen,
        onItemSelect,
    }: {
        line: SalesLineItem;
        idx: number;
        updateLine: (id: number, field: keyof SalesLineItem, value: string) => void;
        removeLine: (id: number) => void;
        products: ProductItemType[];
        productsLoading: boolean;
        onItemOpen: () => void;
        onItemSelect: (lineId: number, product: ProductItemType) => void;
    }) => {
        const cellCls = "px-1 py-1";
        const inputCls = tableInputCls;
        const rowComboCls = "h-7 px-2 text-[12px] rounded-md min-w-[160px] dark:bg-slate-800";

        const itemOptions: ComboboxOption[] = products.map((p) => ({
            value: String(p.ItemID),
            label: p.ItemName,
        }));

        return (
            <tr
                className={cn(
                    "border-t border-slate-100 dark:border-slate-800 transition-colors group",
                    idx % 2 === 0 ? "bg-white dark:bg-slate-900" : "bg-slate-50/40 dark:bg-slate-800/50",
                    "hover:bg-sky-50/30 dark:hover:bg-blue-900/30"
                )}
            >
                {/* # */}
                <td className="px-3 py-1 text-center">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-900/30 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                        {idx + 1}
                    </span>
                </td>

                <td className={cellCls}>
                    <button
                        type="button"
                        className="w-6 h-6 flex items-center justify-center rounded-md text-slate-400 dark:text-slate-500 hover:text-[#004687] dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-all mx-auto cursor-pointer"
                    >
                        <Settings2 size={11} />
                    </button>
                </td>

                {/* Prof # */}
                <td className={cellCls}>
                    <input placeholder="Prof #" className={inputCls} />
                </td>

                {/* Item */}
                <td className={cellCls}>
                    <ComboboxWithClear
                        value={line.item}
                        onClear={() => {
                            updateLine(line.id, "item", "");
                            updateLine(line.id, "itemCode", "");
                            updateLine(line.id, "currentStock", "");
                            updateLine(line.id, "sRate", "");
                            updateLine(line.id, "taxPercent", "");
                            updateLine(line.id, "vatPercent", "");
                            updateLine(line.id, "cessPercent", "");
                        }}
                    >
                        <SearchableCombobox
                            options={itemOptions}
                            value={line.itemId != null ? String(line.itemId) : ""}
                            onValueChange={(v) => {
                                const found = products.find((p) => String(p.ItemID) === v);
                                if (found) onItemSelect(line.id, found);
                            }}
                            placeholder={productsLoading ? "Loading…" : line.item || "Select Item"}
                            searchPlaceholder="Search items…"
                            disabled={productsLoading}
                            onOpen={onItemOpen}
                            triggerClassName={cn(rowComboCls, line.item && "text-slate-700 dark:text-slate-200")}
                            className="w-[240px]"
                        />
                    </ComboboxWithClear>
                </td>

                {/* Specification */}
                <td className={cellCls}>
                    <ComboboxWithClear value={line.specification} onClear={() => updateLine(line.id, "specification", "")}>
                        <SearchableCombobox
                            options={[]}
                            value={line.specification}
                            onValueChange={(v) => updateLine(line.id, "specification", v)}
                            placeholder="Specification"
                            searchPlaceholder="Search specs…"
                            disabled={!line.item}
                            triggerClassName={rowComboCls}
                        />
                    </ComboboxWithClear>
                </td>

                {/* Current Stock */}
                <td className={cellCls}>
                    <input value={line.currentStock} onChange={(e) => updateLine(line.id, "currentStock", e.target.value)} placeholder="Stock" className={cn(inputCls, "text-center")} readOnly />
                </td>

                {/* Quantity */}
                <td className={cellCls}>
                    <input value={line.quantity} onChange={(e) => updateLine(line.id, "quantity", e.target.value)} placeholder="0" type="number" className={cn(inputCls, "text-center font-medium")} />
                </td>

                {/* S.Rate */}
                <td className={cellCls}>
                    <input value={line.sRate} onChange={(e) => updateLine(line.id, "sRate", e.target.value)} placeholder="0.00" type="number" className={cn(inputCls, "text-right")} />
                </td>

                {/* Tax % */}
                <td className={cellCls}>
                    <input value={line.taxPercent} onChange={(e) => updateLine(line.id, "taxPercent", e.target.value)} placeholder="0" type="number" className={cn(inputCls, "text-center")} />
                </td>

                {/* Tax Amt */}
                <td className={cellCls}>
                    <input value={line.taxAmount} onChange={(e) => updateLine(line.id, "taxAmount", e.target.value)} placeholder="0.00" className={cn(inputCls, "text-right")} readOnly />
                </td>

                {/* Net Amount */}
                <td className={cellCls}>
                    <input value={line.netAmount} onChange={(e) => updateLine(line.id, "netAmount", e.target.value)} placeholder="0.00" className={cn(inputCls, "text-right font-medium")} readOnly />
                </td>

                {/* VAT % */}
                <td className={cellCls}>
                    <input value={line.vatPercent} onChange={(e) => updateLine(line.id, "vatPercent", e.target.value)} placeholder="0" type="number" className={cn(inputCls, "text-center")} />
                </td>

                {/* CESS % */}
                <td className={cellCls}>
                    <input value={line.cessPercent} onChange={(e) => updateLine(line.id, "cessPercent", e.target.value)} placeholder="0" type="number" className={cn(inputCls, "text-center")} />
                </td>

                {/* VAT Amt */}
                <td className={cellCls}>
                    <input value={line.vatAmount} onChange={(e) => updateLine(line.id, "vatAmount", e.target.value)} placeholder="0.00" className={cn(inputCls, "text-right")} readOnly />
                </td>

                {/* CESS Amt */}
                <td className={cellCls}>
                    <input value={line.cessAmount} onChange={(e) => updateLine(line.id, "cessAmount", e.target.value)} placeholder="0.00" className={cn(inputCls, "text-right")} readOnly />
                </td>

                {/* Delete */}
                <td className="py-1.5 px-2 text-center">
                    <button
                        type="button"
                        onClick={() => removeLine(line.id)}
                        className="w-6 h-6 rounded-md flex items-center justify-center text-slate-300 dark:text-slate-500 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 opacity-0 group-hover:opacity-100 transition-all mx-auto cursor-pointer"
                        title="Remove row"
                    >
                        <Trash2 size={13} />
                    </button>
                </td>
            </tr>
        );
    }
);
LineItemRow.displayName = "LineItemRow";

// ─── DatePickerField ──────────────────────────────────────────────────────────
function DatePickerField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (val: string) => void;
}) {
    const [open, setOpen] = useState(false);

    const parseDate = (str: string): Date | undefined => {
        const [d, m, y] = str.split("-").map(Number);
        if (!d || !m || !y) return undefined;
        const date = new Date(y, m - 1, d);
        return isNaN(date.getTime()) ? undefined : date;
    };

    const formatDate = (date: Date): string => {
        const d = String(date.getDate()).padStart(2, "0");
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const y = date.getFullYear();
        return `${d}-${m}-${y}`;
    };

    const displayDate = (str: string): string => {
        const date = parseDate(str);
        if (!date) return str;
        return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    };

    const selected = parseDate(value);

    return (
        <div className="flex flex-col">
            <label className={labelCls}>{label}</label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className={cn(
                            comboTriggerCls,
                            "pr-8 w-[145px] relative text-slate-700 dark:text-slate-200",
                            open && "ring-2 ring-sky-500/30 border-sky-400"
                        )}
                    >
                        <span>{displayDate(value)}</span>
                        <Calendar size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    </button>
                </PopoverTrigger>
                <PopoverContent className="p-0 w-auto dark:bg-slate-900 dark:border-slate-700" align="start" sideOffset={4}>
                    <CalendarUI
                        mode="single"
                        selected={selected}
                        onSelect={(date) => {
                            if (date) {
                                onChange(formatDate(date));
                                setOpen(false);
                            }
                        }}
                        initialFocus
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
}

// ─── DeliveryNoteModal ────────────────────────────────────────────────────────
function DeliveryNoteModal({
    open,
    onClose,
    onSelect,
    invTaxTypeID,
    gstTypeID,
    deliveryNotes,
    deliveryNotesLoading,
    deliveryNotesTotalRecords,
    deliveryNotesCurrentPage,
    deliveryNotesRowsPerPage,
    onSearch,
}: {
    open: boolean;
    onClose: () => void;
    onSelect: (dnIds: number[], invTaxTypeID: number, gstTypeID: number) => void;
    invTaxTypeID: number;
    gstTypeID: number;
    deliveryNotes: SliceDeliveryNote[];
    deliveryNotesLoading: boolean;
    deliveryNotesTotalRecords: number;
    deliveryNotesCurrentPage: number;
    deliveryNotesRowsPerPage: number;
    onSearch: (startDate: string, endDate: string, searchStr: string) => void;
}) {
    const [filterBy] = useState("DN Date");
    const [startDate, setStartDate] = useState("07-08-2024");
    const [endDate, setEndDate] = useState(getToday());
    const [customerCode, setCustomerCode] = useState("");
    const [selected, setSelected] = useState<number[]>([]);

    if (!open) return null;

    const totalPages = Math.max(1, Math.ceil(deliveryNotesTotalRecords / deliveryNotesRowsPerPage));

    const toggleRow = (id: number) =>
        setSelected((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );

    const toggleAll = () =>
        setSelected((prev) =>
            prev.length === deliveryNotes.length ? [] : deliveryNotes.map((d) => d.DeliveryNoteID)
        );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/45 dark:bg-black/65"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative z-10 w-[860px] max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-transparent dark:border-slate-700 overflow-hidden">

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-3.5 bg-[#004687] dark:bg-[#0278ff] shrink-0">
                    <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                            <Truck size={14} className="text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-white tracking-widest uppercase">DeliveryNote Details</p>
                            <p className="text-[11px] text-white/60 font-medium">Select delivery notes to link to this invoice</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                    >
                        <X size={15} strokeWidth={2.5} />
                    </button>
                </div>

                {/* Filter Bar */}
                <div className="flex items-end gap-3 px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 shrink-0">
                    {/* Filter By */}
                    <div className="flex flex-col">
                        <label className={labelCls}>Filter By</label>
                        <div className="h-9 px-3 flex items-center text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg min-w-[130px] font-medium">
                            {filterBy}
                        </div>
                    </div>

                    {/* Start Date */}
                    <DatePickerField
                        label="Start Date"
                        value={startDate}
                        onChange={setStartDate}
                    />

                    {/* End Date */}
                    <DatePickerField
                        label="End Date"
                        value={endDate}
                        onChange={setEndDate}
                    />

                    {/* Customer Code */}
                    <div className="flex flex-col flex-1">
                        <label className={labelCls}>Customer Code</label>
                        <div className="relative">
                            <input
                                value={customerCode}
                                onChange={(e) => setCustomerCode(e.target.value)}
                                placeholder="Select Customer Code"
                                className={cn(fieldInputCls, "pr-8")}
                            />
                            <User size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                    </div>

                    {/* Search */}
                    <button
                        type="button"
                        onClick={() => onSearch(startDate, endDate, customerCode)}
                        className={cn("h-9 px-5 text-[13px] font-semibold rounded-lg flex items-center gap-2 transition-colors shrink-0 cursor-pointer", primaryBtnCls)}
                    >
                        <Search size={13} />
                        SEARCH
                    </button>
                </div>

                {/* Table */}
                <div className="flex-1 overflow-auto min-h-0">
                    <table className="w-full text-[12px] text-left border-collapse">
                        <thead className="sticky top-0 z-10">
                            <tr className="bg-[#e8f0f9] dark:bg-slate-800 border-b border-[#004687]/10 dark:border-blue-800/30">
                                <th className={cn(thCls, "w-10 text-center")}>
                                    <input
                                        type="checkbox"
                                        checked={deliveryNotes.length > 0 && selected.length === deliveryNotes.length}
                                        onChange={toggleAll}
                                        className="w-4 h-4 rounded accent-[#004687] dark:accent-blue-500 dark:[color-scheme:dark] cursor-pointer"
                                    />
                                </th>
                                <th className={cn(thCls, "text-left")}>DN #</th>
                                <th className={cn(thCls, "text-left")}>DN Date</th>
                                <th className={cn(thCls, "text-left")}>Customer Code</th>
                                <th className={cn(thCls, "text-left")}>Currency</th>
                            </tr>
                        </thead>
                        <tbody>
                            {deliveryNotesLoading ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-10 text-center text-[13px] text-slate-400 dark:text-slate-500">
                                        <div className="flex items-center justify-center gap-2">
                                            <RefreshCcw size={14} className="animate-spin text-[#004687] dark:text-blue-400" />
                                            Loading delivery notes…
                                        </div>
                                    </td>
                                </tr>
                            ) : deliveryNotes.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-10 text-center text-[13px] text-slate-400 dark:text-slate-500">
                                        No delivery notes found. Adjust filters and click Search.
                                    </td>
                                </tr>
                            ) : (
                                deliveryNotes.map((dn, idx) => {
                                    const isSelected = selected.includes(dn.DeliveryNoteID);
                                    return (
                                        <tr
                                            key={dn.DeliveryNoteID}
                                            onClick={() => toggleRow(dn.DeliveryNoteID)}
                                            className={cn(
                                                "border-t border-slate-100 dark:border-slate-800 cursor-pointer transition-colors",
                                                isSelected
                                                    ? "bg-sky-50 dark:bg-blue-900/30 hover:bg-sky-100/70 dark:hover:bg-blue-900/40"
                                                    : idx % 2 === 0
                                                        ? "bg-white dark:bg-slate-900 hover:bg-sky-50/30 dark:hover:bg-blue-900/30"
                                                        : "bg-slate-50/40 dark:bg-slate-800/50 hover:bg-sky-50/30 dark:hover:bg-blue-900/30"
                                            )}
                                        >
                                            <td className="px-3 py-2 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => toggleRow(dn.DeliveryNoteID)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="w-4 h-4 rounded accent-[#004687] dark:accent-blue-500 dark:[color-scheme:dark] cursor-pointer"
                                                />
                                            </td>
                                            <td className="px-3 py-2 font-semibold text-[#004687] dark:text-blue-400">{dn.ProformaNo}</td>
                                            <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{dn.ProformaDate}</td>
                                            <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{dn.CustomerCode || dn.CustCode || "—"}</td>
                                            <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{dn.Currency}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-slate-900 border-t border-[#ccdff2] dark:border-slate-700 shrink-0">
                    {/* Record count */}
                    <p className="text-[12px] text-slate-500 dark:text-slate-400 font-medium">
                        Showing <span className="text-slate-700 dark:text-slate-200 font-semibold">
                            {deliveryNotes.length === 0 ? 0 : (deliveryNotesCurrentPage - 1) * deliveryNotesRowsPerPage + 1}
                        </span> to{" "}
                        <span className="text-slate-700 dark:text-slate-200 font-semibold">
                            {Math.min(deliveryNotesCurrentPage * deliveryNotesRowsPerPage, deliveryNotesTotalRecords)}
                        </span> of{" "}
                        <span className="text-slate-700 dark:text-slate-200 font-semibold">{deliveryNotesTotalRecords}</span> records{" "}
                        <span className="text-slate-400 dark:text-slate-500">[p.{deliveryNotesCurrentPage}/{totalPages}]</span>
                    </p>

                    {/* Pagination */}
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:text-[#004687] dark:hover:text-blue-400 hover:border-[#004687] dark:hover:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                            disabled={deliveryNotesCurrentPage === 1}
                        >
                            <ChevronLeft size={13} />
                        </button>
                        <button
                            type="button"
                            className="w-7 h-7 flex items-center justify-center rounded-lg bg-[#004687] dark:bg-[#3091ff] text-white text-[12px] font-bold shadow-sm"
                        >
                            {deliveryNotesCurrentPage}
                        </button>
                        <button
                            type="button"
                            className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:text-[#004687] dark:hover:text-blue-400 hover:border-[#004687] dark:hover:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                            disabled={deliveryNotesCurrentPage >= totalPages}
                        >
                            <ChevronRight size={13} />
                        </button>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className={cn("h-9 px-5 text-[13px] font-medium rounded-lg transition-colors cursor-pointer", amberBtnCls)}
                        >
                            BACK
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                if (selected.length > 0) {
                                    onSelect(selected, invTaxTypeID, gstTypeID);
                                    onClose();
                                }
                            }}
                            disabled={selected.length === 0}
                            className={cn("h-9 px-6 text-[13px] font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer", primaryBtnCls)}
                        >
                            CREATE INVOICE
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Server date (YYYY-MM-DD…) → DD-MM-YYYY used by the form
function toDisplayDate(d: string | null | undefined): string {
    if (!d) return getToday();
    const [y, m, day] = d.slice(0, 10).split("-");
    return y && m && day ? `${day}-${m}-${y}` : getToday();
}

// Line tax / net amount from qty, rate and tax % (Inclusive: tax is inside the rate)
function calcLine(qty: number, rate: number, taxPct: number, gstType: string) {
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const base = qty * rate;
    if (gstType === "Inclusive") {
        return { taxAmt: taxPct > 0 ? r2((base * taxPct) / (100 + taxPct)) : 0, netAmt: r2(base) };
    }
    const tax = r2((base * taxPct) / 100);
    return { taxAmt: tax, netAmt: r2(base + tax) };
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface CreateSalesInvoiceProps {
    onClose: () => void;
    /** When set, the form loads this invoice (SalesID) and submits via UpdateChanges */
    editId?: number | null;
    onUpdated?: () => void;
    onSuccess?: (saved: {
        invoiceNo: string;
        invoiceDate: string;
        customerName: string;
        netAmount: number;
        createdBy?: string;
    }) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────
export function CreateSalesInvoice({ onClose, onSuccess, editId, onUpdated }: CreateSalesInvoiceProps) {
    const dispatch = useDispatch<AppDispatch>();
    const {
        documentMasters,
        defaultStore,
        documentMastersLoading,
        invoiceTaxTypes,
        paymentTypes,
        paymentTypesLoading,
        gstTypes,
        gstTypesLoading,
        defaultState,
        baseCurrency,
        allInvoiceTaxTypes,
        allInvoiceTaxTypesLoading,
        customers,
        customersLoading,
        states,
        statesLoading,
        deliveryNotes,
        deliveryNotesLoading,
        deliveryNotesTotalRecords,
        deliveryNotesCurrentPage,
        deliveryNotesRowsPerPage,
        selectedDNItems,
        selectedDNItemsLoading,
        stores,
        storesLoading,
        currencies,
        currenciesLoading,
        products,
        productsLoading,
        saveSalesInvoiceLoading,
        selectedRetailInvoice,
        selectedRetailInvoiceLoading,
        selectedRetailInvoiceError,
        updateSalesInvoiceLoading,
    } = useSelector((state: RootState) => state.salesInvoice);

    const isEditMode = !!editId;
    const submitting = saveSalesInvoiceLoading || updateSalesInvoiceLoading;

    const [showDNModal, setShowDNModal] = useState(false);

    // ── Header fields ──
    const [document, setDocument] = useState("");
    const [invoiceNo, setInvoiceNo] = useState("");
    const [invoiceDate, setInvoiceDate] = useState(getToday());
    const [invoiceTaxType, setInvoiceTaxType] = useState("");
    const [paymentType, setPaymentType] = useState("");
    const [store, setStore] = useState("");

    // ── Customer / financial ──
    const [customer, setCustomer] = useState("");
    const [currency, setCurrency] = useState("");
    const [exchangeRate, setExchangeRate] = useState("");
    const [gstType, setGstType] = useState("Inclusive");
    const [state, setState] = useState("");

    // ── Shipping / billing ──
    const [shippingGST, setShippingGST] = useState("");
    const [shippingPhone, setShippingPhone] = useState("");
    const [billingGST, setBillingGST] = useState("");
    const [billingPhone, setBillingPhone] = useState("");
    const [shippingAddress, setShippingAddress] = useState("");
    const [billingAddress, setBillingAddress] = useState("");

    // ── Bottom ──
    const [remarks, setRemarks] = useState("");
    const [directPurchase, setDirectPurchase] = useState(false);
    const [registered, setRegistered] = useState(false);

    // ── Line items ──
    const [lines, setLines] = useState<SalesLineItem[]>([newLineItem(1)]);

    const netAmount = lines.reduce((sum, l) => sum + (parseFloat(l.netAmount) || 0), 0);

    const grossAmount = lines.reduce(
        (sum, l) => sum + (parseFloat(l.quantity) || 0) * (parseFloat(l.sRate) || 0),
        0
    );
    const totalTax = lines.reduce((sum, l) => sum + (parseFloat(l.taxAmount) || 0), 0);

    const updateLine = useCallback((id: number, field: keyof SalesLineItem, value: string) => {
        setLines((ls) =>
            ls.map((l) => {
                if (l.id !== id) return l;
                const next = { ...l, [field]: value };
                // Edit mode: keep tax / net amounts in sync with qty, rate and tax %
                if (isEditMode && (field === "quantity" || field === "sRate" || field === "taxPercent")) {
                    const { taxAmt, netAmt } = calcLine(
                        parseFloat(next.quantity) || 0,
                        parseFloat(next.sRate) || 0,
                        parseFloat(next.taxPercent) || 0,
                        gstType
                    );
                    next.taxAmount = taxAmt.toFixed(2);
                    next.netAmount = netAmt.toFixed(2);
                }
                return next;
            })
        );
    }, [isEditMode, gstType]);

    const addLine = useCallback(() => {
        setLines((ls) => [...ls, newLineItem(ls.length > 0 ? Math.max(...ls.map((l) => l.id)) + 1 : 1)]);
    }, []);

    const removeLine = useCallback((id: number) => {
        setLines((ls) => (ls.length === 1 ? ls : ls.filter((l) => l.id !== id)));
    }, []);

    // ── Handle item selection in a line row ──
    // 1. Optimistically prefills item name/code on the row immediately.
    // 2. Dispatches fetchProductDetails; on fulfillment patches stock/rate/tax fields.
    const handleItemSelect = useCallback(
        (lineId: number, product: ProductItemType) => {
            // Optimistic update
            setLines((ls) =>
                ls.map((l) =>
                    l.id === lineId
                        ? {
                            ...l,
                            item: product.ItemName,
                            itemId: product.ItemID,
                            itemCode: product.ItemCode ?? "",
                            specification: product.SalesUnit,
                        }
                        : l
                )
            );

            // Resolve IDs needed for the details call
            const selectedCustomer = customers.find(
                (c) => String(c.CustomerID) === customer
            );
            const customerId = selectedCustomer?.CustomerID ?? 0;
            const invoiceTaxTypeId =
                invoiceTaxTypes.find((t) => t.InvoiceTaxType === invoiceTaxType)
                    ?.InvoiceTaxTypeID ?? 1;

            dispatch(
                fetchProductDetails({
                    itemId: product.ItemID,
                    itemCode: product.ItemCode ?? "",
                    customerId,
                    invoiceTaxTypeId,
                    customerCode: selectedCustomer?.CustomerCode ?? "",
                })
            ).then((action) => {
                if (fetchProductDetails.fulfilled.match(action)) {
                    const d: ProductItemDetails = action.payload;
                    setLines((ls) =>
                        ls.map((l) =>
                            l.id === lineId
                                ? {
                                    ...l,
                                    currentStock:
                                        d.CurrentQuantity != null
                                            ? String(d.CurrentQuantity)
                                            : "",
                                    sRate:
                                        d.SalesRate != null ? String(d.SalesRate) : "",
                                    taxPercent:
                                        d.TaxValue != null ? String(d.TaxValue) : "",
                                    vatPercent:
                                        d.VAT != null ? String(d.VAT) : "",
                                    cessPercent:
                                        d.CESS != null ? String(d.CESS) : "",
                                }
                                : l
                        )
                    );
                }
            });
        },
        [dispatch, customers, customer, invoiceTaxTypes, invoiceTaxType]
    );

    const handleSubmit = useCallback(async () => {
        // ── Validate required fields ──
        if (!document) { toast.error("Please select a Document."); return; }
        if (!invoiceNo) { toast.error("Invoice No. is required."); return; }
        if (!invoiceDate) { toast.error("Invoice Date is required."); return; }
        if (!customer) { toast.error("Please select a Customer."); return; }

        const hasValidLine = lines.some(
            (l) => l.item && parseFloat(l.quantity) > 0
        );
        if (!hasValidLine) {
            toast.error("At least one line item with an item and quantity is required.");
            return;
        }

        // ── Resolve lookup objects ──
        const selectedDoc = documentMasters.find((d) => d.DocumentName === document);
        const selectedCustomer = customers.find((c) => String(c.CustomerID) === customer);
        const selectedInvTaxType = invoiceTaxTypes.find((t) => t.InvoiceTaxType === invoiceTaxType);
        const selectedGSTType = gstTypes.find((g) => g.GSTType === gstType);
        const selectedPaymentType = paymentTypes.find((p) => p.PaymentTypeName === paymentType);
        const selectedStore = (stores.length > 0 ? stores : defaultStore ? [defaultStore] : []).find(
            (s) => String(s.StoreID) === store
        );
        const selectedCurrency = currencies.length > 0
            ? currencies.find((c) => c.Currency === currency)
            : null;
        const selectedState = states.length > 0
            ? states.find((s) => s.StateName === state)
            : defaultState?.StateName === state ? defaultState : null;

        // ── Convert DD-MM-YYYY → YYYY-MM-DD for API ──
        const toApiDate = (d: string) => {
            if (!d) return "";
            const parts = d.split("-");
            if (parts.length !== 3) return d;
            return `${parts[2]}-${parts[1]}-${parts[0]}`;
        };

        const apiInvoiceDate = toApiDate(invoiceDate);

        // ── Build line details from current lines ──
        const lstSalesDetails = lines
            .filter((l) => l.item && parseFloat(l.quantity) > 0)
            .map((l) => {
                const qty = parseFloat(l.quantity) || 0;
                const sRate = parseFloat(l.sRate) || 0;
                const grossAmt = qty * sRate;
                const taxAmt = parseFloat(l.taxAmount) || 0;
                const netAmt = parseFloat(l.netAmount) || grossAmt + taxAmt;

                // Find matched selectedDNItem for additional fields (if came from DN)
                const dnItem = selectedDNItems.find((d) => d.ItemName === l.item);

                return {
                    Code: dnItem?.Code ?? "",
                    CompanyName: dnItem?.CompanyName ?? "",
                    DeliveryNoteTID: dnItem?.DeliveryNoteTID ?? 0,
                    DeliveryNoteMID: dnItem?.DeliveryNoteMID ?? 0,
                    CompanyID: dnItem?.CompanyID ?? 0,
                    CompanyName1: dnItem?.CompanyName1 ?? "",
                    ItemID: l.itemId ?? dnItem?.ItemID ?? 0,
                    ItemCode: l.itemCode ?? dnItem?.ItemCode ?? "",
                    ItemName: l.item,
                    ItemDescription: l.specification || null,
                    Quantity: qty,
                    SalesRate: sRate,
                    GrossAmount: grossAmt,
                    UnitMultiplier: dnItem?.UnitMultiplier ?? 1,
                    DiscountPercentage: dnItem?.DiscountPercentage ?? 0,
                    DiscountAmount: dnItem?.DiscountAmount ?? 0,
                    TaxPercentage: parseFloat(l.taxPercent) || 0,
                    Amount: netAmt,
                    SalesUnitID: dnItem?.SalesUnitID ?? 0,
                    UnitID: dnItem?.UnitID ?? 0,
                    SalesUnit: l.specification || dnItem?.SalesUnit || "",
                    ServiceTaxPercentage: dnItem?.ServiceTaxPercentage ?? null,
                    ServiceTaxID: dnItem?.ServiceTaxID ?? null,
                    DeliveryNoteNo: dnItem?.DeliveryNoteNo ?? "",
                    SGSTPer: dnItem?.SGSTPer ?? null,
                    CGSTPer: dnItem?.CGSTPer ?? null,
                    IGSTPer: dnItem?.IGSTPer ?? null,
                    IGSTPerLUT: dnItem?.IGSTPerLUT ?? null,
                    UTGSTPer: dnItem?.UTGSTPer ?? null,
                    CESSPer: parseFloat(l.cessPercent) || null,
                    VATPer: parseFloat(l.vatPercent) || null,
                    SGSTAmt: dnItem?.SGSTAmt ?? null,
                    CGSTAmt: dnItem?.CGSTAmt ?? null,
                    IGSTAmt: dnItem?.IGSTAmt ?? null,
                    IGSTAmtLUT: dnItem?.IGSTAmtLUT ?? null,
                    UTGSTAmt: dnItem?.UTGSTAmt ?? null,
                    VATAmt: parseFloat(l.vatAmount) || null,
                    SoldQuantity: dnItem?.SoldQuantity ?? 0,
                    SalesQuotationMID: dnItem?.SalesQuotationMID ?? 0,
                    CustomerID: selectedCustomer?.CustomerID ?? 0,
                    GrossWgt: dnItem?.GrossWgt ?? 0,
                    SalesQuotationTID: dnItem?.SalesQuotationTID ?? 0,
                    SQQty: dnItem?.SQQty ?? 0,
                    RateOn: dnItem?.RateOn ?? "",
                    PackNo: dnItem?.PackNo ?? 0,
                    Origin: dnItem?.Origin ?? "",
                    Percent: dnItem?.Percent ?? 0,
                    PrintSlNo: dnItem?.PrintSlNo ?? 0,
                    TaxCategoryId: dnItem?.TaxCategoryId ?? 0,
                    PaymentTypeID: selectedPaymentType?.PaymentTypeID ?? 0,
                    PaymentTypeName: paymentType,
                };
            });

        // ── Build proforms (from selectedDNItems linked delivery notes) ──
        const proforms = deliveryNotes
            .filter((dn) => selectedDNItems.some((item) => item.CustomerID === dn.CustomerID))
            .map((dn) => ({
                DeliveryNoteID: dn.DeliveryNoteID,
                ProformaNo: dn.ProformaNo,
                CustCode: dn.CustCode,
                ProformaDate: dn.ProformaDate,
                CurrencyExchRate: dn.CurrencyExchRate,
                Currency: dn.Currency,
                CurrencyID: dn.CurrencyID,
                CustomerID: dn.CustomerID,
                CustomerName: dn.CustomerName,
                CustomerCode: dn.CustomerCode,
                TotalRowCount: dn.TotalRowCount,
            }));

        // ── Totals ──
        const totalQuantity = lstSalesDetails.reduce((s, l) => s + l.Quantity, 0);
        const totalGross = lstSalesDetails.reduce((s, l) => s + l.GrossAmount, 0);
        const totalNet = lstSalesDetails.reduce((s, l) => s + l.Amount, 0);
        const totalTaxAmt = lstSalesDetails.reduce(
            (s, l) => s + (l.Amount - l.GrossAmount),
            0
        );
        const totalVAT = lstSalesDetails.reduce((s, l) => s + (l.VATAmt ?? 0), 0);
        const totalCESS = lstSalesDetails.reduce(
            (s, l) => s + ((l.CESSPer ?? 0) / 100) * l.GrossAmount,
            0
        );

        const payload: SaveSalesInvoicePayload = {
            RetInvDateStr: apiInvoiceDate,
            ReviewDateStr: apiInvoiceDate,
            StartDateStr: apiInvoiceDate,
            EndDateStr: apiInvoiceDate,
            SalesDate: apiInvoiceDate,
            ReviewDate: apiInvoiceDate,
            ReviewedOn: apiInvoiceDate,
            DocumentID: selectedDoc?.DocumentID ?? 0,
            DocumentName: document,
            SalesNo: invoiceNo,
            InvoiceTaxTypeID: selectedInvTaxType?.InvoiceTaxTypeID ?? 0,
            InvoiceTaxType: invoiceTaxType,
            GSTTypeID: selectedGSTType?.GSTTypeID ?? 0,
            GSTType: gstType,
            PaymentTypeID: selectedPaymentType?.PaymentTypeID ?? 0,
            PaymentTypeName: paymentType,
            StoreID: selectedStore?.StoreID ?? 0,
            StoreName: selectedStore?.StoreName ?? "",
            CustomerID: selectedCustomer?.CustomerID ?? 0,
            CustomerName: selectedCustomer?.CustomerName ?? "",
            CustomerCode: selectedCustomer?.CustomerCode ?? null,
            CustomerCodePopup: selectedCustomer?.CustomerCode ?? null,
            CurrencyID: selectedCurrency?.CurrencyID ?? baseCurrency?.CurrencyID ?? 0,
            Currency: currency,
            ExRate: parseFloat(exchangeRate) || 1,
            ExchRate: parseFloat(exchangeRate) || 1,
            StateID: selectedState?.StateID ?? 0,
            StateName: state,
            BillingAddress: billingAddress,
            ShippingID: null,
            SameShippingAddress: shippingAddress === billingAddress,
            DeliveryNoteID: proforms[0]?.DeliveryNoteID ?? 0,
            ProformaNo: proforms[0]?.ProformaNo ?? "",
            GrossAmount: totalGross.toFixed(2),
            GrossAmountBase: totalGross,
            NetAmount: totalNet.toFixed(2),
            PreNetAmount: totalNet.toFixed(2),
            PreNetAmountBase: totalNet.toFixed(2),
            TotalNetAmountWithOutRounding: totalNet.toFixed(2),
            TotalNetAmountWithOutTax: totalGross.toFixed(2),
            TotalQuantity: String(totalQuantity),
            TotalTax: totalTaxAmt,
            TotalTaxBase: totalTaxAmt.toFixed(2),
            TotalDiscount: "0",
            TotalDiscountBase: 0,
            TotalCGSTAmt: 0,
            TotalSGSTAmt: 0,
            TotalIGSTAmt: 0,
            TotalUTGSTAmt: 0,
            TotalCESSAmt: totalCESS,
            TotalVATAmount: totalVAT,
            OtherAdditionalAmount: "0",
            OtherAdditionalAmountBase: "0",
            OtherDeductionAmount: "0",
            OtherDeductionAmountBase: "0",
            TaxPercHead: invoiceTaxType,
            TaxAmountHead: totalTaxAmt.toFixed(2),
            TaxMasterID: selectedDoc?.TaxMasterID ?? 0,
            IsGST: selectedDoc?.IsGST ?? false,
            TaxInvoice: false,
            Intercompany: false,
            IsLocalOrder: false,
            ExpIncSalesOrderDocID: 0,
            CorrespondentID: null,
            CustRefDate: null,
            SalesRefDate: null,
            ChequeDate: null,
            ShipmentDate: null,
            ProbableAdvDate: null,
            ProdCompletionDate: null,
            ProjectedArrivalDate: null,
            DeliveryWeek: null,
            DateTypeList: { Id: 1, Name: "Invoice Date" },
            LstSalesDetails: lstSalesDetails,
            proforms,
        };

        // ── Edit mode: build the UpdateChanges payload from the loaded invoice ──
        if (isEditMode && selectedRetailInvoice) {
            const base = selectedRetailInvoice as Record<string, any>;
            const origLines = selectedRetailInvoice.LstSalesDetails ?? [];
            const exRate = parseFloat(exchangeRate) || 1;
            const intra = /intra/i.test(invoiceTaxType);
            const r2 = (n: number) => Math.round(n * 100) / 100;

            const editLines = lines
                .filter((l) => l.item && parseFloat(l.quantity) > 0)
                .map((l) => {
                    const orig = origLines.find((o) => o.SalesTID === l.salesTID);
                    const qty = parseFloat(l.quantity) || 0;
                    const rate = parseFloat(l.sRate) || 0;
                    const taxPct = parseFloat(l.taxPercent) || 0;
                    const { taxAmt, netAmt } = calcLine(qty, rate, taxPct, gstType);

                    // GST split: keep nulls when the original line carried no GST
                    const gstApplicable = orig
                        ? [orig.SGSTPer, orig.CGSTPer, orig.IGSTPer].some((v) => v != null)
                        : taxPct > 0;
                    const sgstAmt = gstApplicable && intra ? r2(taxAmt / 2) : null;
                    const cgstAmt = gstApplicable && intra && sgstAmt != null ? r2(taxAmt - sgstAmt) : null;
                    const igstAmt = gstApplicable && !intra ? taxAmt : null;

                    return {
                        ...(orig ?? {}),
                        SalesTID: l.salesTID ?? 0,
                        SalesMID: editId,
                        ItemID: l.itemId ?? orig?.ItemID ?? 0,
                        ItemCode: l.itemCode || orig?.ItemCode || "",
                        ItemName: l.item,
                        ItemDescription: l.specification || null,
                        Quantity: qty,
                        SoldQuantity: qty,
                        SalesRate: rate,
                        TaxPercentage: taxPct,
                        TaxAmount: taxAmt,
                        Amount: netAmt,
                        SGSTPer: gstApplicable && intra ? taxPct / 2 : null,
                        CGSTPer: gstApplicable && intra ? taxPct / 2 : null,
                        IGSTPer: gstApplicable && !intra ? taxPct : null,
                        SGSTAmt: sgstAmt,
                        CGSTAmt: cgstAmt,
                        IGSTAmt: igstAmt,
                        CESSPer: parseFloat(l.cessPercent) || null,
                        VATPer: parseFloat(l.vatPercent) || null,
                        VATAmt: parseFloat(l.vatAmount) || 0,
                        CESSAmt: parseFloat(l.cessAmount) || 0,
                    };
                });

            const sum = (f: (x: any) => number) => editLines.reduce((s, x) => s + f(x), 0);
            const totalQty = sum((x) => x.Quantity);
            const totalNet = sum((x) => x.Amount);
            const totalTaxAmt = sum((x) => x.TaxAmount);
            const totalGross = totalNet - totalTaxAmt;

            const sameDate = toDisplayDate(base.SalesDate) === invoiceDate;

            const updatePayload: UpdateSalesInvoicePayload = {
                ...base,
                SalesID: editId as number,
                SalesNo: invoiceNo,
                SalesDate: sameDate ? base.SalesDate : `${apiInvoiceDate}T00:00:00`,
                RetInvDateStr: invoiceDate,
                DocumentID: selectedDoc?.DocumentID ?? base.DocumentID,
                DocumentName: document,
                InvoiceTaxTypeID:
                    selectedInvTaxType?.InvoiceTaxTypeID ??
                    allInvoiceTaxTypes.find((t) => t.InvoiceTaxType === invoiceTaxType)?.InvoiceTaxTypeID ??
                    base.InvoiceTaxTypeID,
                InvoiceTaxType: invoiceTaxType,
                GSTTypeID: selectedGSTType?.GSTTypeID ?? base.GSTTypeID,
                GSTType: gstType,
                PaymentTypeID: selectedPaymentType?.PaymentTypeID ?? base.PaymentTypeID,
                PaymentTypeName: paymentType,
                StoreID: selectedStore?.StoreID ?? base.StoreID,
                StoreName: selectedStore?.StoreName ?? base.StoreName,
                CustomerID: selectedCustomer?.CustomerID ?? base.CustomerID,
                CustomerName: selectedCustomer?.CustomerName ?? base.CustomerName,
                CurrencyID: selectedCurrency?.CurrencyID ?? base.CurrencyID,
                Currency: currency,
                ExRate: exRate,
                ExchRate: exRate,
                StateID: selectedState?.StateID ?? base.StateID,
                StateName: state,
                BillingAddress: billingAddress,
                ShippingAddress: shippingAddress || null,
                BillingGSTNo: billingGST || null,
                BillingPhNo: billingPhone || null,
                ShippingGSTNo: shippingGST || null,
                ShippingPhNo: shippingPhone || null,
                Remarks: remarks || null,
                DirectPurchase: directPurchase,
                Registered: registered,
                GrossAmount: totalGross.toFixed(2),
                GrossAmountBase: totalGross * exRate,
                NetAmount: totalNet.toFixed(2),
                PreNetAmount: totalNet.toFixed(2),
                PreNetAmountBase: (totalNet * exRate).toFixed(2),
                TotalNetAmountWithOutRounding: totalNet.toFixed(2),
                TotalNetAmountWithOutTax: totalGross.toFixed(2),
                TotalQuantity: String(totalQty),
                TotalTax: totalTaxAmt,
                TotalTaxBase: (totalTaxAmt * exRate).toFixed(2),
                TotalDiscount: String(base.TotalDiscount ?? 0),
                TotalSGSTAmt: sum((x) => x.SGSTAmt ?? 0),
                TotalCGSTAmt: sum((x) => x.CGSTAmt ?? 0),
                TotalIGSTAmt: sum((x) => x.IGSTAmt ?? 0),
                TotalUTGSTAmt: sum((x) => x.UTGSTAmt ?? 0),
                TotalCESSAmt: sum((x) => x.CESSAmt ?? 0),
                TotalVATAmount: sum((x) => x.VATAmt ?? 0),
                OtherAdditionalAmount: String(base.OtherAdditionalAmount ?? 0),
                OtherDeductionAmount: String(base.OtherDeductionAmount ?? 0),
                LstSalesDetails: editLines,
            };

            const updateResult = await dispatch(updateSalesInvoice(updatePayload));

            if (updateSalesInvoice.fulfilled.match(updateResult)) {
                toast.success("Sales invoice updated successfully!", {
                    style: {
                        background: "#097969",
                        color: "white",
                        border: "1px solid #d97706",
                    },
                });
                onUpdated?.();
            } else {
                toast.error(
                    typeof updateResult.payload === "string"
                        ? updateResult.payload
                        : "Failed to update sales invoice.", {
                    style: {
                        background: "#FF4433",
                        color: "white",
                        border: "1px solid #d97706",
                    },
                }
                );
            }
            return;
        }

        const result = await dispatch(saveSalesInvoice(payload));

        if (saveSalesInvoice.fulfilled.match(result)) {
            toast.success("Sales invoice saved successfully!", {

                style: {
                    background: "#097969",
                    color: "white",
                    border: "1px solid #d97706",
                },

            });
            onSuccess?.({
                invoiceNo: payload.SalesNo,
                invoiceDate: payload.SalesDate,
                customerName: payload.CustomerName,
                netAmount: parseFloat(payload.NetAmount as string) || 0,
            });
        } else {
            toast.error(
                typeof result.payload === "string"
                    ? result.payload
                    : "Failed to save sales invoice.", {
                style: {
                    background: "#FF4433",
                    color: "white",
                    border: "1px solid #d97706",
                },
            }
            );
        }
    }, [
        document, invoiceNo, invoiceDate, invoiceTaxType, paymentType, store,
        customer, currency, exchangeRate, gstType, state,
        shippingAddress, billingAddress,
        lines, selectedDNItems, deliveryNotes,
        documentMasters, customers, invoiceTaxTypes, gstTypes, paymentTypes,
        stores, defaultStore, currencies, baseCurrency, states, defaultState,
        dispatch, onSuccess, onUpdated,
        isEditMode, editId, selectedRetailInvoice, allInvoiceTaxTypes,
        remarks, billingGST, billingPhone, shippingGST, shippingPhone,
        directPurchase, registered,
    ]);

    const handleClear = () => {
        setCustomer(""); setShippingGST(""); setShippingPhone(""); setBillingGST("");
        setBillingPhone(""); setShippingAddress(""); setBillingAddress(""); setRemarks("");
        setDirectPurchase(false); setRegistered(false);
        setLines([newLineItem(1)]);
    };

    // ── Fetch document masters on mount ──
    useEffect(() => {
        dispatch(fetchDocumentMasters());
        dispatch(fetchDefaultStore());
        dispatch(fetchGSTTypes());
        dispatch(fetchDefaultState());
        dispatch(fetchBaseCurrency());
    }, [dispatch]);

    // ── Prefill Document & Invoice No from default document; fetch tax types ──
    useEffect(() => {
        if (isEditMode || documentMasters.length === 0) return;
        const defaultDoc = documentMasters.find((d) => d.SetDefault) ?? documentMasters[0];
        setDocument(defaultDoc.DocumentName);
        const suffix = defaultDoc.Suffix ? `-${defaultDoc.Suffix}` : "";
        setInvoiceNo(`${defaultDoc.Prefix}${suffix}-${defaultDoc.StartingNo}`);
        dispatch(fetchInvoiceTaxTypes({ documentID: defaultDoc.DocumentID }));
    }, [documentMasters]);

    // ── Prefill Invoice Tax Type from API ──
    useEffect(() => {
        if (isEditMode || invoiceTaxTypes.length === 0) return;
        setInvoiceTaxType(invoiceTaxTypes[0].InvoiceTaxType);
    }, [invoiceTaxTypes]);

    // ── Prefill Store from defaultStore ──
    useEffect(() => {
        if (isEditMode || !defaultStore) return;
        setStore(String(defaultStore.StoreID));
    }, [defaultStore]);

    useEffect(() => {
        if (isEditMode || !defaultState) return;
        setState(defaultState.StateName);
    }, [defaultState]);

    // ── Fetch & prefill Payment Types ──
    useEffect(() => {
        dispatch(fetchPaymentTypes());
    }, [dispatch]);

    useEffect(() => {
        if (isEditMode || !baseCurrency) return;
        setCurrency(baseCurrency.Currency);
        setExchangeRate(String(baseCurrency.ExchRate));
    }, [baseCurrency]);

    useEffect(() => {
        if (isEditMode || paymentTypes.length === 0) return;
        setPaymentType(paymentTypes[0].PaymentTypeName);
    }, [paymentTypes]);

    // ── Resolve numeric IDs needed for fetchSelectedDNForRetailInvoice ──
    const resolvedInvTaxTypeID =
        invoiceTaxTypes.find((t) => t.InvoiceTaxType === invoiceTaxType)?.InvoiceTaxTypeID ?? 0;

    const resolvedGSTTypeID =
        gstTypes.find((g) => g.GSTType === gstType)?.GSTTypeID ?? 0;

    // ── Handle "Create Invoice" click inside the DN modal ──
    const handleDNSelect = useCallback(
        (dnIds: number[], invTaxTypeID: number, gstTypeID: number) => {
            dnIds.forEach((dnId) => {
                dispatch(
                    fetchSelectedDNForRetailInvoice({
                        salesOrderID: dnId,
                        invTaxTypeID,
                        GSTTypeID: gstTypeID,
                    })
                );
            });
        },
        [dispatch]
    );

    // ── Prefill line items table when selectedDNItems arrives from Redux ──
    useEffect(() => {
        if (selectedDNItems.length === 0) return;

        const mapped: SalesLineItem[] = selectedDNItems.map((item: SelectedDNItem, idx: number) => {
            const grossAmt = item.GrossAmount ?? 0;
            const taxAmt = (item.Amount ?? 0) - grossAmt;
            const cessAmt = item.CESSPer != null
                ? parseFloat(((item.CESSPer / 100) * grossAmt).toFixed(2))
                : 0;

            return {
                id: idx + 1,
                itemId: null,
                itemCode: "",
                item: item.ItemName,
                specification: item.ItemDescription ?? "",
                currentStock: "",
                quantity: String(item.Quantity),
                sRate: String(item.SalesRate),
                taxPercent: String(item.TaxPercentage),
                taxAmount: String(taxAmt.toFixed(2)),
                netAmount: String(item.Amount),
                vatPercent: String(item.VATPer ?? ""),
                cessPercent: String(item.CESSPer ?? ""),
                vatAmount: String(item.VATAmt ?? ""),
                cessAmount: String(cessAmt),
            };
        });

        setLines(mapped);
    }, [selectedDNItems]);

    // ── Document options from redux ──
    const documentOptions: ComboboxOption[] = documentMasters.map((d) => ({
        value: d.DocumentName,
        label: d.DocumentName,
    }));
    const taxTypeOptions: ComboboxOption[] = allInvoiceTaxTypes.map((t) => ({
        value: t.InvoiceTaxType,
        label: t.InvoiceTaxType,
    }));
    const paymentTypeOptions: ComboboxOption[] = paymentTypes.map((p) => ({
        value: p.PaymentTypeName,
        label: p.PaymentTypeName,
    }));
    const currencyOptions: ComboboxOption[] = currencies.length > 0
        ? currencies
            .filter((c: CurrencyItem) => c.Currency.trim() !== "")
            .map((c: CurrencyItem) => ({ value: c.Currency, label: c.Currency }))
        : baseCurrency
            ? [{ value: baseCurrency.Currency, label: baseCurrency.Currency }]
            : [];
    const gstTypeOptions: ComboboxOption[] = gstTypes.map((g) => ({
        value: g.GSTType,
        label: g.GSTType,
    }));
    const stateOptions: ComboboxOption[] = states.length > 0
        ? states.map((s) => ({ value: s.StateName, label: s.StateName }))
        : defaultState
            ? [{ value: defaultState.StateName, label: defaultState.StateName }]
            : [];
    const customerOptions: ComboboxOption[] = customers.map((c) => ({
        value: String(c.CustomerID),
        label: c.CustomerName,
    }));
    const storeOptions: ComboboxOption[] = stores.length > 0
        ? stores.map((s: StoreItem) => ({ value: String(s.StoreID), label: s.StoreName }))
        : defaultStore
            ? [{ value: String(defaultStore.StoreID), label: defaultStore.StoreName }]
            : [];

    const tableHeaders = [
        { label: "#", center: true },
        { label: "...", center: true },
        { label: "Prof #" },
        { label: "Item", icon: Package },
        { label: "Specification" },
        { label: "Current Stock" },
        { label: "Quantity", icon: BarChart3 },
        { label: "S.Rate" },
        { label: "Tax %", icon: Percent },
        { label: "Tax Amt.", icon: Receipt },
        { label: "Net Amount" },
        { label: "VAT %" },
        { label: "CESS %" },
        { label: "VAT Amt" },
        { label: "CESS Amt" },
        { label: "", center: true },
    ];

    // ── Reset all local form state on mount ──
    useEffect(() => {
        setDocument("");
        setInvoiceNo("");
        setInvoiceDate(getToday());
        setInvoiceTaxType("");
        setPaymentType("");
        setStore("");
        setCustomer("");
        setCurrency("");
        setExchangeRate("");
        setGstType("Inclusive");
        setState("");
        setShippingGST("");
        setShippingPhone("");
        setBillingGST("");
        setBillingPhone("");
        setShippingAddress("");
        setBillingAddress("");
        setRemarks("");
        setDirectPurchase(false);
        setRegistered(false);
        setLines([newLineItem(1)]);
        setShowDNModal(false);
        dispatch(resetDeliveryNotes());
        dispatch(resetSelectedDNItems());
    }, []);

    // ── Edit mode: load the invoice (and the lookups its dropdowns need) ──
    useEffect(() => {
        if (!isEditMode) return;
        dispatch(fetchSelectedRetailInvoice({ invoiceId: editId as number }));
        dispatch(fetchCustomers());
        dispatch(fetchStores());
        dispatch(fetchCurrencies());
        dispatch(fetchStates());
        dispatch(fetchAllInvoiceTaxTypes());
        return () => {
            dispatch(clearSelectedRetailInvoice());
            dispatch(clearUpdateSalesInvoice());
        };
    }, [dispatch, editId, isEditMode]);

    // ── Edit mode: populate the form once the invoice arrives ──
    useEffect(() => {
        if (!isEditMode || !selectedRetailInvoice || selectedRetailInvoice.SalesID !== editId) return;
        const inv = selectedRetailInvoice;

        setDocument(inv.DocumentName ?? "");
        setInvoiceNo(inv.SalesNo ?? "");
        setInvoiceDate(toDisplayDate(inv.SalesDate));
        setInvoiceTaxType(inv.InvoiceTaxType ?? "");
        setPaymentType(inv.PaymentTypeName ?? "");
        setStore(inv.StoreID != null ? String(inv.StoreID) : "");
        setCustomer(inv.CustomerID != null ? String(inv.CustomerID) : "");
        setCurrency(inv.Currency ?? "");
        setExchangeRate(String(inv.ExRate ?? 1));
        setGstType(inv.GSTType ?? "Inclusive");
        setState(inv.StateName ?? "");
        setShippingGST(inv.ShippingGSTNo ?? "");
        setShippingPhone(inv.ShippingPhNo ?? "");
        setBillingGST(inv.BillingGSTNo ?? "");
        setBillingPhone(inv.BillingPhNo ?? "");
        setShippingAddress(inv.ShippingAddress ?? "");
        setBillingAddress(inv.BillingAddress ?? "");
        setRemarks(inv.Remarks ?? "");
        setDirectPurchase(!!inv.DirectPurchase);
        setRegistered(!!inv.Registered);

        const mapped: SalesLineItem[] = (inv.LstSalesDetails ?? []).map((d, idx) => ({
            id: idx + 1,
            salesTID: d.SalesTID,
            itemId: d.ItemID ?? null,
            itemCode: d.ItemCode ?? "",
            item: d.ItemName ?? "",
            specification: d.ItemDescription ?? "",
            currentStock: "",
            quantity: String(d.Quantity ?? ""),
            sRate: String(d.SalesRate ?? ""),
            taxPercent: String(d.TaxPercentage ?? ""),
            taxAmount: String(d.TaxAmount ?? ""),
            netAmount: String(d.Amount ?? ""),
            vatPercent: d.VATPer != null ? String(d.VATPer) : "",
            cessPercent: d.CESSPer != null ? String(d.CESSPer) : "",
            vatAmount: d.VATAmt != null ? String(d.VATAmt) : "",
            cessAmount: d.CESSAmt != null ? String(d.CESSAmt) : "",
        }));
        setLines(mapped.length > 0 ? mapped : [newLineItem(1)]);

        // Needed by handleItemSelect / product details for this document
        dispatch(fetchInvoiceTaxTypes({ documentID: inv.DocumentID }));
    }, [selectedRetailInvoice, isEditMode, editId, dispatch]);

    if (isEditMode && selectedRetailInvoiceError) {
        return (
            <div className="p-8 flex flex-col items-center gap-3 text-center">
                <p className="text-[13px] text-red-500">{selectedRetailInvoiceError}</p>
                <button
                    type="button"
                    onClick={onClose}
                    className="h-9 px-5 text-[13px] font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                    Back to list
                </button>
            </div>
        );
    }

    if (isEditMode && (selectedRetailInvoiceLoading || selectedRetailInvoice?.SalesID !== editId)) {
        return (
            <div className="p-8 flex items-center justify-center gap-2 text-[13px] text-slate-500 dark:text-slate-400">
                <RefreshCcw size={14} className="animate-spin" /> Loading invoice…
            </div>
        );
    }

    return (
        <div>
            {/* ── Page Header ── */}
            <PageHeader
                title="Sales Invoice"
                subtitle={isEditMode ? "Edit Sales Invoice" : "Create Sales Invoice"}
                icon={<ReceiptText size={16} className="text-white" />}
                createButtonLabel="Sales Invoice List"
                onCreateClick={() => onClose()}
            />

            {/* ── Body ── */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
                <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">

                    {/* ── Section 1: Document Info ── */}
                    <SectionCard title="Invoice Information" icon={FileText}>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div>
                                <FieldLabel icon={FileText} label="Document" />
                                <ComboboxWithClear value={document} onClear={() => setDocument("")}>
                                    <SearchableCombobox
                                        options={documentOptions}
                                        value={document}
                                        onValueChange={(val) => {
                                            setDocument(val);
                                            const selected = documentMasters.find((d) => d.DocumentName === val);
                                            if (selected && !isEditMode) {
                                                const suffix = selected.Suffix ? `-${selected.Suffix}` : "";
                                                setInvoiceNo(`${selected.Prefix}${suffix}-${selected.StartingNo}`);
                                            }
                                        }}
                                        placeholder={documentMastersLoading ? "Loading…" : "Document"}
                                        disabled={documentMastersLoading}
                                    />
                                </ComboboxWithClear>
                            </div>
                            <div>
                                <FieldLabel icon={Hash} label="Invoice No." />
                                <input
                                    value={invoiceNo}
                                    onChange={(e) => setInvoiceNo(e.target.value)}
                                    className={cn(fieldInputCls, "font-mono font-semibold text-[#004687] dark:text-blue-400")}
                                />
                            </div>
                            <div>
                                <FieldLabel icon={Calendar} label="Invoice Date" />
                                <input
                                    value={invoiceDate}
                                    onChange={(e) => setInvoiceDate(e.target.value)}
                                    className={fieldInputCls}
                                />
                            </div>
                            <div>
                                <FieldLabel icon={Receipt} label="Invoice Tax Type" />
                                <ComboboxWithClear value={invoiceTaxType} onClear={() => setInvoiceTaxType("")}>
                                    <SearchableCombobox
                                        options={taxTypeOptions}
                                        value={invoiceTaxType}
                                        onValueChange={setInvoiceTaxType}
                                        placeholder={allInvoiceTaxTypesLoading ? "Loading…" : "Select Tax Type"}
                                        disabled={allInvoiceTaxTypesLoading}
                                        onOpen={() => dispatch(fetchAllInvoiceTaxTypes())}
                                    />
                                </ComboboxWithClear>
                            </div>
                            <div>
                                <FieldLabel icon={DollarSign} label="Payment Type" />
                                <ComboboxWithClear value={paymentType} onClear={() => setPaymentType("")}>
                                    <SearchableCombobox
                                        options={paymentTypeOptions}
                                        value={paymentType}
                                        onValueChange={setPaymentType}
                                        placeholder={paymentTypesLoading ? "Loading…" : "Select Payment Type"}
                                        searchPlaceholder="Search payment types…"
                                        disabled={paymentTypesLoading}
                                    />
                                </ComboboxWithClear>
                            </div>
                            <div>
                                <FieldLabel icon={Package} label="Store" />
                                <ComboboxWithClear value={store} onClear={() => setStore("")}>
                                    <SearchableCombobox
                                        options={storeOptions}
                                        value={store}
                                        onValueChange={setStore}
                                        placeholder={storesLoading ? "Loading…" : "Select Store"}
                                        searchPlaceholder="Search stores…"
                                        disabled={storesLoading}
                                        onOpen={() => dispatch(fetchStores())}
                                    />
                                </ComboboxWithClear>
                            </div>
                            <div className="col-span-2">
                                <FieldLabel icon={User} label="Customer" />
                                <ComboboxWithClear value={customer} onClear={() => setCustomer("")}>
                                    <SearchableCombobox
                                        options={customerOptions}
                                        value={customer}
                                        onValueChange={setCustomer}
                                        placeholder={customersLoading ? "Loading…" : "Select Customer"}
                                        searchPlaceholder="Search customers…"
                                        disabled={customersLoading}
                                        onOpen={() => dispatch(fetchCustomers())}
                                    />
                                </ComboboxWithClear>
                            </div>
                            <div>
                                <FieldLabel icon={DollarSign} label="Currency" />
                                <ComboboxWithClear value={currency} onClear={() => setCurrency("")}>
                                    <SearchableCombobox
                                        options={currencyOptions}
                                        value={currency}
                                        onValueChange={setCurrency}
                                        placeholder={currenciesLoading ? "Loading…" : "Currency"}
                                        searchPlaceholder="Search currencies…"
                                        disabled={currenciesLoading}
                                        onOpen={() => dispatch(fetchCurrencies())}
                                    />
                                </ComboboxWithClear>
                            </div>
                            <div>
                                <FieldLabel icon={Hash} label="Exchange Rate" />
                                <input
                                    value={exchangeRate}
                                    onChange={(e) => setExchangeRate(e.target.value)}
                                    type="number"
                                    className={fieldInputCls}
                                />
                            </div>
                            <div>
                                <FieldLabel icon={Percent} label="GST Type" />
                                <ComboboxWithClear value={gstType} onClear={() => setGstType("")}>
                                    <SearchableCombobox
                                        options={gstTypeOptions}
                                        value={gstType}
                                        onValueChange={setGstType}
                                        placeholder={gstTypesLoading ? "Loading…" : "GST Type"}
                                        disabled={gstTypesLoading}
                                    />
                                </ComboboxWithClear>
                            </div>
                            <div>
                                <FieldLabel icon={MapPin} label="State" />
                                <ComboboxWithClear value={state} onClear={() => setState("")}>
                                    <SearchableCombobox
                                        options={stateOptions}
                                        value={state}
                                        onValueChange={setState}
                                        placeholder={statesLoading ? "Loading…" : "Select State"}
                                        disabled={statesLoading}
                                        onOpen={() => dispatch(fetchStates())}
                                    />
                                </ComboboxWithClear>
                            </div>
                        </div>
                    </SectionCard>

                    {/* ── Section 2: Shipping & Billing ── */}
                    <SectionCard title="Shipping & Billing Details" icon={MapPin}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Shipping */}
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <FieldLabel icon={Hash} label="Shipping GST No." />
                                        <input
                                            value={shippingGST}
                                            onChange={(e) => setShippingGST(e.target.value)}
                                            placeholder="Enter Shipping GST No"
                                            className={fieldInputCls}
                                        />
                                    </div>
                                    <div>
                                        <FieldLabel icon={Hash} label="Shipping Phone No." />
                                        <input
                                            value={shippingPhone}
                                            onChange={(e) => setShippingPhone(e.target.value)}
                                            placeholder="Enter Shipping Phone No."
                                            className={fieldInputCls}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <FieldLabel icon={MapPin} label="Shipping Address" />
                                    <textarea
                                        rows={3}
                                        value={shippingAddress}
                                        onChange={(e) => setShippingAddress(e.target.value)}
                                        placeholder="Enter Shipping Address"
                                        className={textareaCls}
                                    />
                                </div>
                            </div>

                            {/* Billing */}
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <FieldLabel icon={Hash} label="Billing GST No." />
                                        <input
                                            value={billingGST}
                                            onChange={(e) => setBillingGST(e.target.value)}
                                            placeholder="Enter Billing GST No."
                                            className={fieldInputCls}
                                        />
                                    </div>
                                    <div>
                                        <FieldLabel icon={Hash} label="Billing Phone No." />
                                        <input
                                            value={billingPhone}
                                            onChange={(e) => setBillingPhone(e.target.value)}
                                            placeholder="Enter Billing Phone No."
                                            className={fieldInputCls}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <FieldLabel icon={MapPin} label="Billing Address" />
                                    <textarea
                                        rows={3}
                                        value={billingAddress}
                                        onChange={(e) => setBillingAddress(e.target.value)}
                                        placeholder="Enter Billing Address"
                                        className={textareaCls}
                                    />
                                </div>
                            </div>
                        </div>
                    </SectionCard>

                    {/* ── Section 3: Remarks + Options ── */}
                    <div className={sectionCls}>
                        <SectionHeader icon={MessageSquare} title="Remarks & Options" />
                        <div className={cn(sectionBodyCls, "flex items-start gap-6")}>
                            <div className="flex-1">
                                <textarea
                                    rows={3}
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    placeholder="Enter Remarks"
                                    className={textareaCls}
                                />
                            </div>
                            <div className="flex flex-col gap-3 pt-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!customer) {
                                            toast.warning(
                                                "Please select a customer before selecting a delivery note.",
                                                {
                                                    style: {
                                                        background: "#F54927",
                                                        color: "white",
                                                        border: "1px solid #d97706",
                                                    },
                                                }
                                            );
                                            return;
                                        }
                                        dispatch(fetchSalesOrders({ customerID: Number(customer) }));
                                        setShowDNModal(true);
                                    }}
                                    className={cn("h-9 px-4 text-[13px] font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer", primaryBtnCls)}
                                >
                                    SELECT DN
                                </button>
                                <div className="flex items-center gap-6">
                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={directPurchase}
                                            onChange={(e) => setDirectPurchase(e.target.checked)}
                                            className="w-4 h-4 rounded accent-[#004687] dark:accent-blue-500 dark:[color-scheme:dark] cursor-pointer"
                                        />
                                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Direct Purchase</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={registered}
                                            onChange={(e) => setRegistered(e.target.checked)}
                                            className="w-4 h-4 rounded accent-[#004687] dark:accent-blue-500 dark:[color-scheme:dark] cursor-pointer"
                                        />
                                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Registered</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── Section 4: Line Items Table ── */}
                    <div className={sectionCls}>
                        <div className="px-4 py-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
                                    <Package size={13} className="text-white" />
                                </div>
                                <span className="text-[13px] font-semibold text-white uppercase tracking-wide">Line Items</span>
                                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">{lines.length}</span>
                                {selectedDNItemsLoading && (
                                    <span className="flex items-center gap-1 text-[10px] text-white/90 animate-pulse ml-1">
                                        <RefreshCcw size={9} className="animate-spin" /> Loading DN items…
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    className={headerBtnCls}
                                >
                                    <Settings2 size={13} /> Column Settings
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setLines([newLineItem(1)])}
                                    className={headerBtnCls}
                                >
                                    <Trash2 size={12} /> Clear All
                                </button>
                            </div>
                        </div>

                        <div className="px-5 py-4">
                            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                                <table className="w-full text-[12px] text-left border-collapse" style={{ minWidth: 1200 }}>
                                    <thead>
                                        <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                                            {tableHeaders.map((h, i) => (
                                                <th
                                                    key={i}
                                                    className={cn(thCls, h.center ? "text-center" : "text-left")}
                                                >
                                                    {h.label}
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
                                                updateLine={updateLine}
                                                removeLine={removeLine}
                                                products={products}
                                                productsLoading={productsLoading}
                                                onItemOpen={() => dispatch(fetchProducts())}
                                                onItemSelect={handleItemSelect}
                                            />
                                        ))}
                                    </tbody>
                                </table>
                                <button
                                    type="button"
                                    onClick={addLine}
                                    className="w-full py-2.5 text-[11px] font-bold text-[#004687] dark:text-blue-400 hover:bg-[#004687]/5 dark:hover:bg-blue-900/20 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer group"
                                >
                                    <span className="w-5 h-5 rounded-full border-2 border-dashed border-[#004687]/40 dark:border-blue-400/40 group-hover:border-[#004687] dark:group-hover:border-blue-400 flex items-center justify-center transition-colors">
                                        <Plus size={10} />
                                    </span>
                                    Add Line Item
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* ── Section 5: Amount Summary ── */}
                    <div className="flex justify-end">
                        <div className="rounded-xl border border-[#004687]/20 dark:border-blue-800/50 bg-gradient-to-br from-[#004687]/5 to-[#6F8FAF]/5 dark:from-slate-900 dark:to-slate-900 shadow-sm px-6 py-4 min-w-[320px] space-y-2">

                            {/* Gross Amount */}
                            <div className="flex items-center justify-between gap-8">
                                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Gross Amount</p>
                                <span className="text-slate-300 dark:text-slate-600 text-[12px]">:</span>
                                <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300 font-mono min-w-[90px] text-right">
                                    {grossAmount > 0 ? grossAmount.toFixed(2) : "0.00"}
                                </p>
                            </div>

                            {/* Total Tax */}
                            <div className="flex items-center justify-between gap-8">
                                <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Total Tax</p>
                                <span className="text-slate-300 dark:text-slate-600 text-[12px]">:</span>
                                <p className="text-[14px] font-semibold text-slate-600 dark:text-slate-300 font-mono min-w-[90px] text-right">
                                    {totalTax > 0 ? totalTax.toFixed(2) : "0.00"}
                                </p>
                            </div>

                            {/* Divider */}
                            <div className="border-t border-[#004687]/15 dark:border-blue-800/40 pt-2">
                                {/* Net Amount */}
                                <div className="flex items-center justify-between gap-8">
                                    <p className="text-[13px] font-bold text-[#004687] dark:text-blue-400 uppercase tracking-widest">Net Amount</p>
                                    <span className="text-slate-400 dark:text-slate-500 text-[13px]">:</span>
                                    <p className="text-[20px] font-bold text-[#004687] dark:text-blue-400 font-mono min-w-[90px] text-right">
                                        {netAmount > 0 ? netAmount.toFixed(2) : "0.00"}
                                    </p>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>

                {/* ── Footer ── */}
                <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
                        <Info size={10} /> All required fields must be filled before submission
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-9 px-5 text-[13px] font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        {!isEditMode && (
                            <button
                                type="button"
                                onClick={handleClear}
                                className={cn("h-9 px-5 text-[13px] font-medium rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer", amberBtnCls)}
                            >
                                <RefreshCcw size={13} />
                                Clear
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={submitting}
                            className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {submitting ? (
                                <>
                                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    {isEditMode ? "Updating…" : "Saving…"}
                                </>
                            ) : (
                                <>
                                    <Save size={13} />
                                    {isEditMode ? "Update" : "Submit"}
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* ── DN Modal ── */}
            <DeliveryNoteModal
                open={showDNModal}
                onClose={() => setShowDNModal(false)}
                onSelect={handleDNSelect}
                invTaxTypeID={resolvedInvTaxTypeID}
                gstTypeID={resolvedGSTTypeID}
                deliveryNotes={deliveryNotes}
                deliveryNotesLoading={deliveryNotesLoading}
                deliveryNotesTotalRecords={deliveryNotesTotalRecords}
                deliveryNotesCurrentPage={deliveryNotesCurrentPage}
                deliveryNotesRowsPerPage={deliveryNotesRowsPerPage}
                onSearch={(startDate, endDate, searchStr) => {
                    const toApiDate = (d: string) => d.split("-").reverse().join("-");
                    dispatch(fetchDeliveryNotes({ startDate: toApiDate(startDate), endDate: toApiDate(endDate), searchStr, customerID: Number(customer) }));
                }}
            />
        </div>
    );
}
