"use client";

import React, { useState, useEffect, useRef } from "react";
import {
    FileText, Hash, Calendar, Store, Truck,
    StickyNote, Boxes, RefreshCw, Save,
    Trash2, ChevronsUpDown, ArrowLeftRight, Eye, Plus, Check,
} from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
    fetchDocumentMasters,
    fetchStoreStartWith,
    fetchItemsBySearch,
    fetchItemSpecifications,
    saveMaterialIssue,
    clearItemSpecifications,
    clearSaveState,
    type ItemSpecification,
    type MaterialIssuePayload,
} from "@/store/features/inventory/stockManagement/materialIssueDetailSlice";
import { toast } from "sonner";
import { PageHeader } from "@/common/PageHeader";

// ─── Types ─────────────────────────────────────────────────────────────────────
type LineItem = {
    id: number;
    itemID: number | null;
    item: string;
    specification: string;
    size: string;
    design: string;
    unit: string;
    stock: string;
    reqQty: string;
    issuedQty: string;
    rate: string;
};

function makeEmptyRow(id: number): LineItem {
    return {
        id,
        itemID: null,
        item: "",
        specification: "",
        size: "",
        design: "",
        unit: "",
        stock: "",
        reqQty: "",
        issuedQty: "",
        rate: "",
    };
}

// ─── Shared classes ────────────────────────────────────────────────────────────
const triggerCellCls =
    "w-full flex items-center justify-between px-2.5 h-7 text-xs rounded-lg border bg-white outline-none transition-all text-left cursor-pointer dark:bg-slate-800";

const cellInputCls =
    "h-7 text-xs border rounded-lg px-2 w-full outline-none transition-all bg-white text-slate-700 border-[#d1dff0] focus:border-[#004687] focus:shadow-[0_0_0_2px_rgba(0,70,135,0.13)] placeholder:text-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_2px_rgba(14,165,233,0.2)] dark:[color-scheme:dark]";

const cellInputReadOnlyCls =
    "bg-gray-50 text-gray-900 cursor-not-allowed border-slate-200 focus:border-slate-200 focus:shadow-none dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700 dark:focus:border-slate-700 dark:focus:shadow-none";

const popoverCls = "p-0 dark:bg-slate-900 dark:border-slate-700";

// ─── FieldLabel ────────────────────────────────────────────────────────────────
function FieldLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
    return (
        <label className="flex items-center gap-1.5 text-xs font-semibold tracking-wide mb-1.5 text-[#004687] dark:text-blue-400">
            <Icon size={13} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
            {label}
        </label>
    );
}

// ─── InputField ────────────────────────────────────────────────────────────────
function InputField({
    icon,
    placeholder,
    value,
    onChange,
    type = "text",
    readOnly,
}: {
    icon: React.ReactNode;
    placeholder: string;
    value?: string;
    onChange?: (v: string) => void;
    type?: string;
    readOnly?: boolean;
}) {
    return (
        <div className="relative">
            <input
                type={type}
                value={value}
                readOnly={readOnly}
                onChange={(e) => onChange?.(e.target.value)}
                placeholder={placeholder}
                disabled={readOnly}
                className={cn(
                    "w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border transition-all outline-none placeholder:text-gray-300 dark:placeholder:text-slate-500 font-medium",
                    readOnly
                        ? "bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200 shadow-none dark:bg-slate-800/50 dark:text-slate-500 dark:border-slate-700"
                        : "bg-white text-gray-700 border-[#d1dff0] shadow-[0_1px_3px_rgba(0,70,135,0.05)] focus:border-[#004687] focus:shadow-[0_0_0_3px_rgba(0,70,135,0.13)] dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:shadow-none dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_3px_rgba(14,165,233,0.2)] dark:[color-scheme:dark]"
                )}
            />
            <span
                className={cn(
                    "absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
                    readOnly ? "text-slate-300 dark:text-slate-600" : "text-[#93b8d8] dark:text-slate-500"
                )}
            >
                {icon}
            </span>
        </div>
    );
}

// ─── SearchableCombobox ────────────────────────────────────────────────────────
function SearchableCombobox({
    value,
    onChange,
    options,
    placeholder,
    searchPlaceholder,
    emptyText,
    icon,
    onOpen,
}: {
    value: string;
    onChange: (v: string) => void;
    options: { label: string; value: string }[];
    placeholder: string;
    searchPlaceholder: string;
    emptyText: string;
    icon: React.ReactNode;
    onOpen?: () => void;
}) {
    const [open, setOpen] = useState(false);
    const selectedLabel = options.find((o) => o.value === value)?.label ?? "";

    const handleOpenChange = (next: boolean) => {
        if (next && onOpen) onOpen();
        setOpen(next);
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        "relative w-full flex items-center pl-9 pr-8 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-900 transition-all outline-none text-left font-medium cursor-pointer",
                        open
                            ? "border-[#004687] shadow-[0_0_0_2px_rgba(0,70,135,0.13)] dark:border-sky-400 dark:shadow-[0_0_0_2px_rgba(14,165,233,0.2)]"
                            : "border-[#d1dff0] shadow-[0_1px_3px_rgba(0,70,135,0.05)] dark:border-slate-700 dark:shadow-none",
                        value ? "text-gray-700 dark:text-slate-200" : "text-gray-400 dark:text-slate-500"
                    )}
                >
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#93b8d8] dark:text-slate-500">
                        {icon}
                    </span>
                    <span className="flex-1 truncate">{selectedLabel || placeholder}</span>
                    {value ? (
                        <span
                            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#93b8d8] hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors"
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange("");
                                setOpen(false);
                            }}
                        >
                            ×
                        </span>
                    ) : (
                        <ChevronsUpDown
                            size={14}
                            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#93b8d8] dark:text-slate-500"
                        />
                    )}
                </button>
            </PopoverTrigger>
            <PopoverContent
                className={cn(popoverCls, "w-[var(--radix-popover-trigger-width)]")}
                style={{ zIndex: 50 }}
                align="start"
            >
                <Command className="dark:bg-slate-900">
                    <CommandInput
                        placeholder={searchPlaceholder}
                        className="h-9 text-sm dark:text-slate-200 dark:placeholder:text-slate-500"
                    />
                    <CommandList>
                        <CommandEmpty className="py-4 text-center text-sm text-gray-400 dark:text-slate-500">
                            {emptyText}
                        </CommandEmpty>
                        <CommandGroup>
                            {options.map((opt) => (
                                <CommandItem
                                    key={opt.value}
                                    value={opt.label}
                                    onSelect={() => {
                                        onChange(opt.value);
                                        setOpen(false);
                                    }}
                                    className="flex items-center gap-2 text-sm cursor-pointer text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                                >
                                    <Check
                                        size={13}
                                        className={cn(
                                            "shrink-0 transition-opacity text-[#004687] dark:text-blue-400",
                                            value === opt.value ? "opacity-100" : "opacity-0"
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

// ─── CellInput ─────────────────────────────────────────────────────────────────
function CellInput({
    placeholder,
    value,
    onChange,
    readOnly,
    align = "left",
    type = "text",
}: {
    placeholder: string;
    value: string;
    onChange?: (v: string) => void;
    readOnly?: boolean;
    align?: "left" | "right";
    type?: string;
}) {
    return (
        <input
            type={type}
            readOnly={readOnly}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder={placeholder}
            className={cn(
                cellInputCls,
                align === "right" && "text-right",
                readOnly && cellInputReadOnlyCls
            )}
        />
    );
}

// ─── LineItemCombobox (item search inside table cells) ────────────────────────
function LineItemCombobox({
    displayLabel,
    options,
    loading,
    onChange,
    onOpen,
}: {
    value: string;
    displayLabel: string;
    options: { label: string; value: string }[];
    loading: boolean;
    onChange: (value: string, label: string) => void;
    onOpen: () => void;
}) {
    const [open, setOpen] = useState(false);

    const handleOpenChange = (next: boolean) => {
        if (next) onOpen();
        setOpen(next);
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        triggerCellCls,
                        "min-w-0",
                        open
                            ? "border-[#004687] shadow-[0_0_0_2px_rgba(0,70,135,0.13)] dark:border-sky-400 dark:shadow-[0_0_0_2px_rgba(14,165,233,0.2)]"
                            : "border-[#d1dff0] dark:border-slate-700",
                        displayLabel ? "text-slate-700 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                    )}
                >
                    <span className="truncate flex-1">{displayLabel || "Select Item"}</span>
                    <ChevronsUpDown size={11} className="ml-1 shrink-0 text-[#93b8d8] dark:text-slate-500" />
                </button>
            </PopoverTrigger>
            <PopoverContent className={popoverCls} style={{ width: 260, zIndex: 9999 }} align="start">
                <Command className="dark:bg-slate-900">
                    <CommandInput
                        placeholder="Search item…"
                        className="h-8 text-xs dark:text-slate-200 dark:placeholder:text-slate-500"
                    />
                    <CommandList>
                        {loading ? (
                            <div className="py-4 text-center text-xs text-gray-400 dark:text-slate-500">
                                Loading…
                            </div>
                        ) : (
                            <>
                                <CommandEmpty className="py-4 text-center text-xs text-gray-400 dark:text-slate-500">
                                    No items found.
                                </CommandEmpty>
                                <CommandGroup>
                                    {options.map((opt) => (
                                        <CommandItem
                                            key={opt.value}
                                            value={opt.label}
                                            onSelect={() => {
                                                onChange(opt.value, opt.label);
                                                setOpen(false);
                                            }}
                                            className="text-xs cursor-pointer text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                                        >
                                            {opt.label}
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

// ─── SpecificationCombobox ────────────────────────────────────────────────────
function SpecificationCombobox({
    value,
    options,
    loading,
    onChange,
    onOpen,
}: {
    value: string;
    options: ItemSpecification[];
    loading: boolean;
    onChange: (v: string) => void;
    onOpen: () => boolean; // returns false if item not selected (caller shows toast)
}) {
    const [open, setOpen] = useState(false);

    const handleOpenChange = (next: boolean) => {
        if (next) {
            const canOpen = onOpen();
            if (!canOpen) return; // blocked — toast already fired by caller
        }
        setOpen(next);
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        triggerCellCls,
                        "min-w-0",
                        open
                            ? "border-[#004687] shadow-[0_0_0_2px_rgba(0,70,135,0.13)] dark:border-sky-400 dark:shadow-[0_0_0_2px_rgba(14,165,233,0.2)]"
                            : "border-[#d1dff0] dark:border-slate-700",
                        value ? "text-slate-700 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"
                    )}
                >
                    <span className="truncate flex-1">{value || "Specification"}</span>
                    <ChevronsUpDown size={11} className="ml-1 shrink-0 text-[#93b8d8] dark:text-slate-500" />
                </button>
            </PopoverTrigger>
            <PopoverContent className={popoverCls} style={{ width: 240, zIndex: 9999 }} align="start">
                <Command className="dark:bg-slate-900">
                    <CommandInput
                        placeholder="Search specification…"
                        className="h-8 text-xs dark:text-slate-200 dark:placeholder:text-slate-500"
                    />
                    <CommandList>
                        {loading ? (
                            <div className="py-4 text-center text-xs text-gray-400 dark:text-slate-500">Loading…</div>
                        ) : (
                            <>
                                <CommandEmpty className="py-4 text-center text-xs text-gray-400 dark:text-slate-500">
                                    No specifications found.
                                </CommandEmpty>
                                <CommandGroup>
                                    {options.map((spec) => (
                                        <CommandItem
                                            key={spec.SpecID}
                                            value={spec.Spec}
                                            onSelect={() => {
                                                onChange(spec.Spec);
                                                setOpen(false);
                                            }}
                                            className="text-xs cursor-pointer text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                                        >
                                            {spec.Spec}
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

// ─── Items Table ───────────────────────────────────────────────────────────────
function ItemsTable({
    rows,
    onAdd,
    onRemove,
    onUpdate,
    onItemSelect,
    itemOptions,
    itemsLoading,
    onItemOpen,
    specOptions,
    specsLoading,
    onSpecOpen,
}: {
    rows: LineItem[];
    onAdd: () => void;
    onRemove: (id: number) => void;
    onUpdate: (id: number, field: keyof LineItem, value: string) => void;
    onItemSelect: (rowId: number, itemID: string, itemName: string, unit: string) => void;
    itemOptions: { label: string; value: string; unit: string }[];
    itemsLoading: boolean;
    onItemOpen: () => void;
    specOptions: ItemSpecification[];
    specsLoading: boolean;
    onSpecOpen: (rowId: number) => boolean;
}) {
    const thCls = "px-3 py-2.5 font-bold tracking-wide text-[#004687] dark:text-blue-300 whitespace-nowrap";

    return (
        <div className="rounded-2xl overflow-hidden shadow-sm border border-[#ccdff2] dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="px-6 py-3.5 flex items-center gap-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50">
                <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                    <Boxes size={14} strokeWidth={2.2} color="white" />
                </div>
                <span className="text-sm font-bold text-white tracking-wide">Issue Items</span>
            </div>

            <div className="overflow-x-auto bg-white dark:bg-slate-900">
                <table className="w-full text-xs border-collapse">
                    <thead>
                        <tr className="bg-[#e8f0f9] dark:bg-blue-900/20 border-b-[1.5px] border-[#ccdff2] dark:border-blue-800/30">
                            <th className={cn(thCls, "text-left w-12")}>SI.No.</th>
                            <th className={cn(thCls, "text-left min-w-[180px]")}>Item</th>
                            <th className={cn(thCls, "text-left min-w-[170px]")}>Specification</th>
                            <th className={cn(thCls, "text-left min-w-[130px]")}>Size</th>
                            <th className={cn(thCls, "text-left min-w-[160px]")}>Design</th>
                            <th className={cn(thCls, "text-left min-w-[100px]")}>Unit</th>
                            <th className={cn(thCls, "text-right min-w-[90px]")}>Req. Qty</th>
                            <th className={cn(thCls, "text-right min-w-[100px]")}>Issued Qty</th>
                            <th className={cn(thCls, "text-right min-w-[90px]")}>Rate</th>
                            <th className={cn(thCls, "text-right min-w-[80px]")}>Stock</th>
                            <th className={cn(thCls, "text-center w-20")}>Options</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, idx) => (
                            <tr
                                key={row.id}
                                className={cn(
                                    "border-b border-[#ccdff2] dark:border-slate-800 transition-colors hover:bg-blue-50/30 dark:hover:bg-blue-900/30",
                                    idx % 2 === 1 ? "bg-[#f5f9fd] dark:bg-slate-800/50" : "bg-white dark:bg-slate-900"
                                )}
                            >
                                {/* Sl.No. */}
                                <td className="px-3 py-2 text-center">
                                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                                        {idx + 1}
                                    </span>
                                </td>

                                {/* Item — searchable combobox */}
                                <td className="px-2 py-2">
                                    <LineItemCombobox
                                        value={row.itemID ? String(row.itemID) : ""}
                                        displayLabel={row.item}
                                        options={itemOptions}
                                        loading={itemsLoading}
                                        onOpen={onItemOpen}
                                        onChange={(itemID, itemName) => {
                                            const matched = itemOptions.find((o) => o.value === itemID);
                                            onItemSelect(row.id, itemID, itemName, matched?.unit ?? "");
                                        }}
                                    />
                                </td>

                                {/* Specification */}
                                <td className="px-2 py-2">
                                    <SpecificationCombobox
                                        value={row.specification}
                                        options={specOptions}
                                        loading={specsLoading}
                                        onChange={(v) => onUpdate(row.id, "specification", v)}
                                        onOpen={() => onSpecOpen(row.id)}
                                    />
                                </td>

                                {/* Size */}
                                <td className="px-2 py-2">
                                    <CellInput
                                        placeholder="Size"
                                        value={row.size}
                                        onChange={(v) => onUpdate(row.id, "size", v)}
                                    />
                                </td>

                                {/* Design */}
                                <td className="px-2 py-2">
                                    <CellInput
                                        placeholder="Design"
                                        value={row.design}
                                        onChange={(v) => onUpdate(row.id, "design", v)}
                                    />
                                </td>

                                {/* Unit — read-only, auto-filled */}
                                <td className="px-2 py-2">
                                    <CellInput placeholder="Unit" value={row.unit} readOnly />
                                </td>

                                {/* Req. Qty */}
                                <td className="px-2 py-2">
                                    <CellInput
                                        placeholder="Quantity"
                                        value={row.reqQty}
                                        onChange={(v) => onUpdate(row.id, "reqQty", v)}
                                        type="number"
                                        align="right"
                                    />
                                </td>

                                {/* Issued Qty */}
                                <td className="px-2 py-2">
                                    <CellInput
                                        placeholder="Quantity"
                                        value={row.issuedQty}
                                        onChange={(v) => onUpdate(row.id, "issuedQty", v)}
                                        type="number"
                                        align="right"
                                    />
                                </td>

                                {/* Rate */}
                                <td className="px-2 py-2">
                                    <CellInput
                                        placeholder="0.00"
                                        value={row.rate}
                                        onChange={(v) => onUpdate(row.id, "rate", v)}
                                        type="number"
                                        align="right"
                                    />
                                </td>

                                {/* Stock — read-only */}
                                <td className="px-2 py-2">
                                    <CellInput placeholder="Stock" value={row.stock} readOnly align="right" />
                                </td>

                                {/* Options */}
                                <td className="px-2 py-2">
                                    <div className="flex items-center justify-center gap-1">
                                        <button
                                            className="w-6 h-6 rounded-md flex items-center justify-center transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/30 cursor-pointer"
                                            title="View stock details"
                                        >
                                            <Eye size={12} className="text-blue-400 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 transition-colors" />
                                        </button>
                                        <button
                                            onClick={() => onRemove(row.id)}
                                            className="w-6 h-6 rounded-md flex items-center justify-center transition-colors hover:bg-red-50 dark:hover:bg-red-900/30 cursor-pointer"
                                            title="Remove row"
                                        >
                                            <Trash2 size={12} className="text-red-400 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}

                        {rows.length === 0 && (
                            <tr>
                                <td
                                    colSpan={11}
                                    className="py-10 text-center text-xs text-slate-300 dark:text-slate-600"
                                >
                                    No line items. Click "Add Row" to begin.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="px-5 py-3.5 border-t border-[#ccdff2] dark:border-slate-800 flex items-center">
                <button
                    onClick={onAdd}
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all hover:shadow-sm active:scale-95 bg-[#e8f0f9] text-[#004687] dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 cursor-pointer"
                >
                    <Plus size={13} strokeWidth={2.5} />
                    Add Row
                </button>
            </div>
        </div>
    );
}

// ─── Main Component ────────────────────────────────────────────────────────────
const CreateMaterialIssueDetail: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
    const dispatch = useDispatch<AppDispatch>();

    // ── Redux state ───────────────────────────────────────────────────────────
    const {
        documentMasters,
        documentMastersLoading,
        storesStartWith,
        storesStartWithLoading,
        itemsBySearch,
        itemsBySearchLoading,
        itemSpecifications,
        itemSpecificationsLoading,
        saveLoading,
        savedDocumentNo,
    } = useSelector((state: RootState) => state.materialIssueDetail);

    const itemOptions = itemsBySearch.map((i) => ({
        label: i.ItemName,
        value: String(i.ItemID),
        unit: i.ItemUnit,
    }));

    // ── Derived option lists ──────────────────────────────────────────────────
    const documentOptions = documentMasters.map((d) => ({
        label: d.DocumentName,
        value: String(d.DocumentID),
    }));

    const storeOptions = storesStartWith.map((s) => ({
        label: s.StoreName,
        value: String(s.StoreID),
    }));

    // ── Fetch on mount ────────────────────────────────────────────────────────
    const mountedRef = useRef(false);
    useEffect(() => {
        if (mountedRef.current) return;
        mountedRef.current = true;
        dispatch(fetchDocumentMasters());
        dispatch(fetchStoreStartWith());
    }, [dispatch]);

    // ── Prefill Document + Document No. when documentMasters loads ────────────
    useEffect(() => {
        if (documentMasters.length === 0) return;
        const defaultDoc =
            documentMasters.find((d) => d.SetDefault) ?? documentMasters[0];
        setDocument_(String(defaultDoc.DocumentID));
        const suffix = defaultDoc.Suffix ?? "";
        setDocumentNo(`${defaultDoc.Prefix}${defaultDoc.StartingNo}${suffix}`);
    }, [documentMasters]);

    // ── Header fields ─────────────────────────────────────────────────────────
    const [document_, setDocument_] = useState("");
    const [documentNo, setDocumentNo] = useState("");
    const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
    const [fromStore, setFromStore] = useState("");
    const [toStore, setToStore] = useState("");
    const [vehicleNo, setVehicleNo] = useState("");
    const [remarks, setRemarks] = useState("");

    // ── Line items ────────────────────────────────────────────────────────────
    const [rows, setRows] = useState<LineItem[]>([makeEmptyRow(1)]);
    let nextId = rows.length + 1;

    const handleAddRow = () => {
        setRows((prev) => [...prev, makeEmptyRow(nextId++)]);
    };

    const handleRemoveRow = (id: number) => {
        setRows((prev) => prev.filter((r) => r.id !== id));
    };

    const handleUpdateRow = (id: number, field: keyof LineItem, value: string) => {
        setRows((prev) =>
            prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
        );
    };

    // ── Derived totals ────────────────────────────────────────────────────────
    const totalIssuedQty = rows.reduce(
        (sum, r) => sum + (parseFloat(r.issuedQty) || 0),
        0
    );

    // ── Clear ─────────────────────────────────────────────────────────────────
    const handleClear = () => {
        // Re-derive defaults from Redux state
        if (documentMasters.length > 0) {
            const defaultDoc =
                documentMasters.find((d) => d.SetDefault) ?? documentMasters[0];
            setDocument_(String(defaultDoc.DocumentID));
            const suffix = defaultDoc.Suffix ?? "";
            setDocumentNo(`${defaultDoc.Prefix}${defaultDoc.StartingNo}${suffix}`);
        } else {
            setDocument_("");
            setDocumentNo("");
        }
        setDate(new Date().toISOString().split("T")[0]);
        setFromStore("");
        setToStore("");
        setVehicleNo("");
        setRemarks("");
        setRows([makeEmptyRow(1)]);
    };

    const handleItemSelect = (
        rowId: number,
        itemID: string,
        itemName: string,
        unit: string
    ) => {
        setRows((prev) =>
            prev.map((r) =>
                r.id === rowId
                    ? { ...r, itemID: Number(itemID), item: itemName, unit, specification: "" }
                    : r
            )
        );
        // Clear stale specs when item changes
        dispatch(clearItemSpecifications());
    };

    // Returns true if open is allowed; false if blocked (with toast).
    const handleSpecOpen = (rowId: number): boolean => {
        const row = rows.find((r) => r.id === rowId);
        if (!row?.itemID) {
            toast.error("Please select item", {
                style: {
                    background: "#FF4433",
                    color: "white",
                    border: "1px solid #d97706",
                },
            });
            return false;
        }
        dispatch(fetchItemSpecifications({ itemID: row.itemID }))
            .unwrap()
            .then((specs) => {
                if (specs.length === 0) {
                    toast.warning("No specifications for the selected item", {
                        style: {
                            background: "#4C5C2D",
                            color: "white",
                            border: "1px solid #d97706",
                        }
                    });
                }
            })
            .catch(() => {
                // network/API errors are already captured in Redux; nothing extra needed
            });
        return true;
    };

    // ── Post-save: show success toast and navigate back ───────────────────────
    useEffect(() => {
        if (!savedDocumentNo) return;
        toast.success(`Material Issue saved — ${savedDocumentNo}`, {
            style: {
                background: "#097969",
                color: "white",
                border: "1px solid #003560",
            },
        });
        dispatch(clearSaveState());
        onBack?.();
    }, [savedDocumentNo]);

    // ── Submit ────────────────────────────────────────────────────────────────
    const handleSubmit = () => {
        // Validate: every row that has an item must have issuedQty and rate
        const filledRows = rows.filter((r) => r.itemID !== null && r.item !== "");

        if (filledRows.length === 0) {
            toast.error("Please add at least one line item before saving.", {
                style: { background: "#FF4433", color: "white", border: "1px solid #d97706" },
            });
            return;
        }

        const invalidRow = filledRows.find(
            (r) => !r.issuedQty || parseFloat(r.issuedQty) <= 0 || !r.rate || r.rate.trim() === ""
        );

        if (invalidRow) {
            toast.error("Please enter issued quantity and rate for all line items.", {
                style: { background: "#FF4433", color: "white", border: "1px solid #d97706" },
            });
            return;
        }

        // Resolve selected document master
        const selectedDocMaster = documentMasters.find(
            (d) => String(d.DocumentID) === document_
        );
        const selectedFromStore = storesStartWith.find(
            (s) => String(s.StoreID) === fromStore
        );
        const selectedToStore = storesStartWith.find(
            (s) => String(s.StoreID) === toStore
        );

        const isoDate = date ? new Date(date).toISOString() : new Date().toISOString();
        const dateStr = date || new Date().toISOString().split("T")[0];

        const payload: MaterialIssuePayload = {
            DocumentID: selectedDocMaster?.DocumentID ?? 0,
            DocumentName: selectedDocMaster?.DocumentName ?? "",
            FromCompanyID: 0, // resolved from auth in thunk
            FromStoreID: selectedFromStore?.StoreID ?? 0,
            FromStoreName: selectedFromStore?.StoreName ?? "",
            ToCompanyID: 0,
            ToStoreID: selectedToStore?.StoreID ?? 0,
            ToStoreName: selectedToStore?.StoreName ?? "",
            MaterialIssueDate: isoDate,
            MaterialIssueDateStr: dateStr,
            MaterialIssueNo: documentNo,
            StockStatus: false,
            VehicleNo: vehicleNo,
            Remarks: remarks,
            LstMaterialIssueDetails: filledRows.map((r) => ({
                Status: true,
                ItemName: r.item,
                ItemID: r.itemID!,
                UnitID: 0,
                StockUnit: r.unit,
                IssuedQty: parseFloat(r.issuedQty) || 0,
                ReqQty: parseFloat(r.reqQty) || 0,
                Rate: parseFloat(r.rate) || 0,
                Specification: r.specification,
                Size: r.size,
                Design: r.design,
                Stock: parseFloat(r.stock) || 0,
            })),
        };

        dispatch(saveMaterialIssue(payload));
    };

    return (
        <div className="flex flex-col min-h-full bg-slate-50 dark:bg-slate-950">
            {/* ── Page Header ──────────────────────────────────────────────────── */}
            <PageHeader
                title="Material Issue"
                subtitle="Create Material Issue"
                icon={<ArrowLeftRight size={16} className="text-white" />}
                createButtonLabel="Material Issue Detail"
                onCreateClick={() => onBack?.()}
            />

            {/* ── Form body ────────────────────────────────────────────────────── */}
            <div className="flex flex-col gap-5 p-5 flex-1">

                {/* ── Header Fields Card ─────────────────────────────────────────── */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-[#ccdff2] dark:border-slate-800 p-6">

                    {/* Section label */}
                    <div className="flex items-center gap-2.5 mb-5">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#e8f0f9] dark:bg-blue-900/30">
                            <FileText size={15} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
                        </div>
                        <span className="text-sm font-bold tracking-widest uppercase text-[#004687] dark:text-blue-400">
                            Issue Details
                        </span>
                        <div className="flex-1 h-px mx-2 bg-[#ccdff2] dark:bg-slate-800" />
                    </div>

                    {/* Row 1 — Document · Document No. · Date · From Store · To Store */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                        <div>
                            <FieldLabel icon={FileText} label="Document" />
                            <SearchableCombobox
                                value={document_}
                                onChange={setDocument_}
                                options={documentOptions}
                                placeholder={documentMastersLoading ? "Loading…" : "Select Document"}
                                searchPlaceholder="Search document…"
                                emptyText="No documents found."
                                icon={<FileText size={14} />}
                            />
                        </div>

                        <div>
                            <FieldLabel icon={Hash} label="Document No." />
                            <InputField
                                icon={<Hash size={14} />}
                                placeholder="Document No."
                                value={documentNo}
                                readOnly
                            />
                        </div>

                        <div>
                            <FieldLabel icon={Calendar} label="Date" />
                            <InputField
                                icon={<Calendar size={14} />}
                                placeholder="Date"
                                value={date}
                                onChange={setDate}
                                type="date"
                            />
                        </div>

                        <div>
                            <FieldLabel icon={Store} label="From Store" />
                            <SearchableCombobox
                                value={fromStore}
                                onChange={setFromStore}
                                options={storeOptions}
                                placeholder={storesStartWithLoading ? "Loading…" : "Select Store"}
                                searchPlaceholder="Search store…"
                                emptyText="No stores found."
                                icon={<Store size={14} />}
                            />
                        </div>

                        <div>
                            <FieldLabel icon={Store} label="To Store" />
                            <SearchableCombobox
                                value={toStore}
                                onChange={setToStore}
                                options={storeOptions}
                                placeholder={storesStartWithLoading ? "Loading…" : "Select Store"}
                                searchPlaceholder="Search store…"
                                emptyText="No stores found."
                                icon={<Store size={14} />}
                            />
                        </div>
                    </div>

                    {/* Row 2 — Vehicle No. */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mt-5">
                        <div>
                            <FieldLabel icon={Truck} label="Vehicle No." />
                            <InputField
                                icon={<Truck size={14} />}
                                placeholder="Enter Vehicle Details"
                                value={vehicleNo}
                                onChange={setVehicleNo}
                            />
                        </div>
                    </div>
                </div>

                {/* ── Items Table ────────────────────────────────────────────────── */}
                <ItemsTable
                    rows={rows}
                    onAdd={handleAddRow}
                    onRemove={handleRemoveRow}
                    onUpdate={handleUpdateRow}
                    onItemSelect={handleItemSelect}
                    itemOptions={itemOptions}
                    itemsLoading={itemsBySearchLoading}
                    onItemOpen={() => dispatch(fetchItemsBySearch())}
                    specOptions={itemSpecifications}
                    specsLoading={itemSpecificationsLoading}
                    onSpecOpen={handleSpecOpen}
                />

                {/* ── Footer Card ────────────────────────────────────────────────── */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-[#ccdff2] dark:border-slate-800 p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div>
                            <FieldLabel icon={StickyNote} label="Remarks" />
                            <div className="relative">
                                <textarea
                                    rows={4}
                                    placeholder="Enter Remarks, If Any"
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    className="w-full pl-9 pr-4 pt-3 pb-3 text-sm rounded-xl border bg-white transition-all outline-none resize-none placeholder:text-gray-300 text-gray-700 border-[#d1dff0] shadow-[0_1px_3px_rgba(0,70,135,0.05)] focus:border-[#004687] focus:shadow-[0_0_0_3px_rgba(0,70,135,0.13)] dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:shadow-none dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_3px_rgba(14,165,233,0.2)]"
                                />
                                <StickyNote
                                    size={14}
                                    className="absolute left-3 top-3.5 pointer-events-none text-[#93b8d8] dark:text-slate-500"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col justify-end space-y-3">
                            <div className="border-t border-[#ccdff2] dark:border-slate-800 pt-3" />
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-base font-bold text-[#004687] dark:text-blue-400">
                                    <Boxes size={15} className="text-[#004687] dark:text-blue-400" />
                                    Total Issued Qty
                                </div>
                                <span className="text-gray-300 dark:text-slate-600 text-sm">:</span>
                                <span className="text-2xl font-bold text-gray-800 dark:text-slate-100 tabular-nums">
                                    {totalIssuedQty.toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Action Buttons ─────────────────────────────────────────────── */}
                <div className="flex justify-end gap-3 pb-8">
                    <button
                        onClick={handleClear}
                        className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all hover:shadow-md cursor-pointer border-[#004687] text-[#004687] bg-white hover:bg-[#e8f0f9] dark:border-blue-500/60 dark:text-blue-400 dark:bg-transparent dark:hover:bg-blue-900/30"
                    >
                        <RefreshCw size={15} />
                        Clear
                    </button>

                    <button
                        onClick={handleSubmit}
                        disabled={saveLoading}
                        className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all hover:shadow-xl hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer bg-[#004687] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
                    >
                        <Save size={15} />
                        {saveLoading ? "Saving…" : "Submit"}
                    </button>
                </div>

            </div>
        </div>
    );
};

export default CreateMaterialIssueDetail;
