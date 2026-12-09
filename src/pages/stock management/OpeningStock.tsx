"use client";
import { useState, useCallback, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { type Column } from "react-data-grid";
import {
    Package,
    Eye,
    RefreshCw,
    Save,
    CalendarDays,
    Layers,
    Tag,
    FolderOpen,
    Warehouse,
    BoxesIcon,
    ChevronLeft,
    ChevronRight,
    ChevronsUpDown,
    Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from "@/components/ui/dialog";
import { DataTable, FilterHeader } from "../../common/DataTable";
import { PageHeader } from "../../common/PageHeader";
import { Toaster } from "sonner";
import { toast } from "sonner";
import type { AppDispatch, RootState } from "@/store";
import {
    clearOpeningStockDetails,
    fetchDefaultStore,
    fetchOpeningStockCategories,
    fetchOpeningStockDetails,
    fetchOpeningStockItemGroups,
    fetchOpeningStockItems,
    fetchOpeningStockItemTypes,
    fetchOpeningStockStores,
    type OpeningStockDetail,
} from "../../store/features/inventory/stockManagement/openingstockSlice";

// ─── Types ────────────────────────────────────────────────────────────────────

type OpeningStockRow = {
    id: number;
    itemCode: string;
    item: string;
    spec: string;
    design: string;
    size: string;
    store: string;
    unit: string;
    openingStock: number;
    purchaseRate: number | null;
    salesRate: number | null;
};

// ─── Constants & mapping ──────────────────────────────────────────────────────

const ROWS_PER_PAGE = 25;

const toRow = (d: OpeningStockDetail, idx: number, storeName: string): OpeningStockRow => ({
    id: idx + 1,
    itemCode: d.ItemCode ?? "",
    item: d.ItemName,
    spec: d.Spec ?? "",
    design: "", // not returned by GetOpeningStockDetails
    size: "", // not returned by GetOpeningStockDetails
    store: storeName,
    unit: d.PurchaseUnit ?? "",
    openingStock: d.OpStock ?? 0,
    purchaseRate: d.PurchaseRate,
    salesRate: d.SalesRate,
});

// ─── Searchable dropdown ──────────────────────────────────────────────────────

type SearchableOption = { value: string; label: string };

const SearchableSelect = ({
    value,
    onChange,
    options,
    placeholder,
}: {
    value: string;
    onChange: (value: string) => void;
    options: SearchableOption[];
    placeholder: string;
}) => {
    const [open, setOpen] = useState(false);
    const selected = options.find((o) => o.value === value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="h-9 w-full justify-between px-3 text-[12px] font-normal border-slate-200 bg-white hover:bg-white cursor-pointer dark:border-slate-700 dark:bg-[#0d1117] dark:hover:bg-[#0d1117]"
                >
                    <span className={`truncate ${selected ? "text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>
                        {selected ? selected.label : placeholder}
                    </span>
                    <ChevronsUpDown size={13} className="ml-2 shrink-0 text-slate-400" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="start"
                className="p-0 min-w-[180px]"
                style={{ width: "var(--radix-popover-trigger-width)" }}
            >
                <Command>
                    <CommandInput placeholder="Search..." className="h-9 text-[12px]" />
                    <CommandList onWheel={(e) => e.stopPropagation()}>
                        <CommandEmpty className="py-4 text-center text-[12px] text-slate-500">
                            No results found.
                        </CommandEmpty>
                        <CommandGroup>
                            {options.map((o) => (
                                <CommandItem
                                    key={o.value}
                                    value={o.label}
                                    className="text-[12px]"
                                    onSelect={() => {
                                        onChange(o.value);
                                        setOpen(false);
                                    }}
                                >
                                    <Check
                                        size={13}
                                        className={`mr-2 ${o.value === value ? "opacity-100" : "opacity-0"}`}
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
};

// ─── Add Stock dialog ─────────────────────────────────────────────────────────

type AddStockValues = {
    item: string;
    design: string;
    specification: string;
    size: string;
    sqMeter: string;
    through: string;
    openingStock: string;
    purchaseRate: string;
    salesRate: string;
    store: string;
    remarks: string;
};

const EMPTY_STOCK_FORM: AddStockValues = {
    item: "",
    design: "",
    specification: "",
    size: "",
    sqMeter: "",
    through: "stockOrder",
    openingStock: "0",
    purchaseRate: "",
    salesRate: "",
    store: "",
    remarks: "",
};

// TODO: Design / Specification / Size / Through have no API wired yet.
const NO_OPTIONS: SearchableOption[] = [];
const THROUGH_OPTIONS: SearchableOption[] = [{ value: "stockOrder", label: "Stock Order" }];

const fieldLabelCls = "text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400";
const fieldInputCls = "h-9 text-[12px] border-slate-200 focus:border-[#004687] bg-white dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-100 dark:focus:border-sky-500 dark:[color-scheme:dark]";

const AddStockDialog = ({
    open,
    onOpenChange,
    initialItem,
    initialStore,
    itemOptions,
    storeOptions,
    onSave,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialItem: string;
    initialStore: string;
    itemOptions: SearchableOption[];
    storeOptions: SearchableOption[];
    onSave: (values: AddStockValues) => void;
}) => {
    const [form, setForm] = useState<AddStockValues>(EMPTY_STOCK_FORM);

    // Fresh form each time the dialog opens, prefilled from the page filters
    useEffect(() => {
        if (open) setForm({ ...EMPTY_STOCK_FORM, item: initialItem, store: initialStore });
    }, [open, initialItem, initialStore]);

    const setField = (key: keyof AddStockValues) => (value: string) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const handleSubmit = () => {
        if (!form.item) {
            toast.error("Please select an item.");
            return;
        }
        if (!form.store) {
            toast.error("Please select a store.");
            return;
        }
        if (form.openingStock === "" || Number(form.openingStock) < 0) {
            toast.error("Opening stock must be 0 or more.");
            return;
        }
        onSave(form);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="p-0 gap-0 overflow-hidden sm:max-w-3xl dark:bg-[#161b22] dark:border-slate-800 [&>button]:text-white [&>button]:opacity-80 [&>button:hover]:opacity-100">
                {/* Header */}
                <div className="bg-[#004687] dark:bg-[#60A5FA] px-6 py-3.5 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                        <Package size={16} className="text-white" />
                    </div>
                    <div>
                        <DialogTitle className="text-[13px] font-medium text-white uppercase tracking-widest leading-tight">
                            Product Opening Stock
                        </DialogTitle>
                        <DialogDescription className="text-[11px] text-white/60 mt-0.5">
                            Add opening stock for an item
                        </DialogDescription>
                    </div>
                </div>

                {/* Body */}
                <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
                    {/* Item */}
                    <div className="flex flex-col gap-1.5">
                        <Label className={fieldLabelCls}>
                            <BoxesIcon size={12} className="text-slate-400" />
                            Item <span className="text-red-500">*</span>
                        </Label>
                        <SearchableSelect
                            value={form.item}
                            onChange={setField("item")}
                            placeholder="Select Item"
                            options={itemOptions}
                        />
                    </div>

                    {/* Design / Specifications */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label className={fieldLabelCls}>Design</Label>
                            <SearchableSelect
                                value={form.design}
                                onChange={setField("design")}
                                placeholder="Select Design"
                                options={NO_OPTIONS}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label className={fieldLabelCls}>Specifications</Label>
                            <SearchableSelect
                                value={form.specification}
                                onChange={setField("specification")}
                                placeholder="Select Specification"
                                options={NO_OPTIONS}
                            />
                        </div>
                    </div>

                    {/* Size / Sq. Meter */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                            <Label className={fieldLabelCls}>Size</Label>
                            <SearchableSelect
                                value={form.size}
                                onChange={setField("size")}
                                placeholder="Select Size"
                                options={NO_OPTIONS}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label className={fieldLabelCls}>Sq. Meter</Label>
                            <Input
                                type="number"
                                value={form.sqMeter}
                                placeholder="Enter Square Meter"
                                onChange={(e) => setField("sqMeter")(e.target.value)}
                                className={fieldInputCls}
                            />
                        </div>
                    </div>

                    {/* Through / Opening Stock / Purchase Rate / Sales Rate */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label className={fieldLabelCls}>Through</Label>
                            <SearchableSelect
                                value={form.through}
                                onChange={setField("through")}
                                placeholder="Select"
                                options={THROUGH_OPTIONS}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label className={fieldLabelCls}>Opening Stock</Label>
                            <Input
                                type="number"
                                value={form.openingStock}
                                onChange={(e) => setField("openingStock")(e.target.value)}
                                className={fieldInputCls}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label className={fieldLabelCls}>Purchase Rate</Label>
                            <Input
                                type="number"
                                value={form.purchaseRate}
                                placeholder="Enter Pur. Rate"
                                onChange={(e) => setField("purchaseRate")(e.target.value)}
                                className={fieldInputCls}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label className={fieldLabelCls}>Sales Rate</Label>
                            <Input
                                type="number"
                                value={form.salesRate}
                                placeholder="Enter Sales Rate"
                                onChange={(e) => setField("salesRate")(e.target.value)}
                                className={fieldInputCls}
                            />
                        </div>
                    </div>

                    {/* Store / Remarks */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label className={fieldLabelCls}>
                                <Warehouse size={12} className="text-slate-400" />
                                Store <span className="text-red-500">*</span>
                            </Label>
                            <SearchableSelect
                                value={form.store}
                                onChange={setField("store")}
                                placeholder="Select Store"
                                options={storeOptions}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                            <Label className={fieldLabelCls}>Remarks</Label>
                            <textarea
                                value={form.remarks}
                                placeholder="Remarks, if any"
                                onChange={(e) => setField("remarks")(e.target.value)}
                                className="w-full min-h-[84px] resize-none rounded-md border border-slate-200 bg-white px-3 py-2 text-[12px] outline-none placeholder:text-slate-400 focus:border-[#004687] dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-100 dark:focus:border-sky-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <DialogFooter className="border-t border-slate-100 dark:border-slate-800 px-6 py-6 flex-row justify-end gap-2 sm:justify-end">
                    <Button
                        size="sm"
                        className="h-9 px-4 bg-amber-500 hover:bg-amber-600 text-white text-[12px] font-semibold uppercase tracking-wider cursor-pointer"
                        onClick={() => onOpenChange(false)}
                    >
                        Close
                    </Button>
                    <Button
                        size="sm"
                        className="h-9 px-4 bg-[#004687] hover:bg-[#003a73] text-white text-[12px] font-semibold uppercase tracking-wider gap-1.5 cursor-pointer dark:bg-[#60A5FA] dark:hover:bg-[#79b8ff] dark:text-black"
                        onClick={handleSubmit}
                    >
                        <Save size={13} />
                        Save
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const OpeningStock = () => {
    const today = new Date().toISOString().split("T")[0];

    const [date, setDate] = useState(today);
    const dispatch = useDispatch<AppDispatch>();
    const {
        defaultStore,
        itemTypes,
        categories,
        itemGroups,
        stores,
        items,
        openingStockTotalRows,
        openingStockLoading: loading,
    } = useSelector((state: RootState) => state.openingStock);

    const defaultStoreValue = defaultStore ? String(defaultStore.StoreID) : "";

    const [itemType, setItemType] = useState("");
    const [itemCategory, setItemCategory] = useState("");
    const [itemGroup, setItemGroup] = useState("");
    const [item, setItem] = useState("");
    const [store, setStore] = useState("");

    const [tableVisible, setTableVisible] = useState(false);
    const [rows, setRows] = useState<OpeningStockRow[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [addStockOpen, setAddStockOpen] = useState(false);

    // ── Lookups ──────────────────────────────────────────────────────────────

    useEffect(() => {
        dispatch(fetchDefaultStore());
        dispatch(fetchOpeningStockItemTypes());
        dispatch(fetchOpeningStockCategories());
        dispatch(fetchOpeningStockItemGroups());
        dispatch(fetchOpeningStockStores());
    }, [dispatch]);

    // Apply the default store once it arrives, unless the user has already picked
    useEffect(() => {
        if (defaultStoreValue) setStore((prev) => prev || defaultStoreValue);
    }, [defaultStoreValue]);

    // Item dropdown: load the full item list once when the page mounts
    useEffect(() => {
        dispatch(fetchOpeningStockItems());
    }, [dispatch]);

    // Shared by the filter section and the Add Stock popup
    const itemOptions: SearchableOption[] = useMemo(
        () =>
            items.map((o: any) => ({
                value: String(o.ItemID ?? o.ItemId),
                label: o.ItemName,
            })),
        [items]
    );

    // ── Handlers ─────────────────────────────────────────────────────────────

    const loadRows = useCallback(
        async (page: number) => {
            try {
                const result = await dispatch(
                    fetchOpeningStockDetails({
                        storeId: store,
                        itemTypeId: itemType,
                        itemGroupId: itemGroup,
                        itemId: item,
                        categoryId: itemCategory,
                        rowsPerPage: ROWS_PER_PAGE,
                        currentPage: page,
                    })
                ).unwrap();

                const storeName =
                    stores.find((s: any) => String(s.StoreID) === store)?.StoreName ??
                    defaultStore?.StoreName ??
                    "";

                setRows(result.rows.map((d, idx) => toRow(d, idx, storeName)));
                setCurrentPage(page);
                setTableVisible(true);
            } catch (err) {
                toast.error(typeof err === "string" ? err : "Failed to load opening stock.");
            }
        },
        [dispatch, store, itemType, itemGroup, item, itemCategory, stores, defaultStore]
    );

    const handleShow = useCallback(() => loadRows(1), [loadRows]);

    const handleAddStockSave = useCallback((values: AddStockValues) => {
        // TODO: dispatch the save thunk with `values` once the save API is available
        console.log("Add stock payload", values);
        toast.info("Save API is not connected yet.");
    }, []);

    const totalPages = Math.max(1, Math.ceil(openingStockTotalRows / ROWS_PER_PAGE));

    const handleReset = useCallback(() => {
        setDate(today);
        setItemType("");
        setItemCategory("");
        setItemGroup("");
        setItem("");
        setStore(defaultStoreValue);
        setTableVisible(false);
        setRows([]);
        setCurrentPage(1);
        dispatch(clearOpeningStockDetails());
    }, [dispatch, today, defaultStoreValue]);

    const handleCellChange = useCallback(
        (id: number, field: keyof OpeningStockRow, value: string) => {
            setRows((prev) =>
                prev.map((r) =>
                    r.id === id ? { ...r, [field]: value === "" ? null : parseFloat(value) } : r
                )
            );
        },
        []
    );

    // ── Format date for display ───────────────────────────────────────────────
    const formatDisplay = (iso: string) => {
        const [y, m, d] = iso.split("-");
        return `${d}-${m}-${y}`;
    };

    // ─── Columns ──────────────────────────────────────────────────────────────

    const filterHeader = (props: any) => (
        <FilterHeader
            column={props.column}
            filterValue={props.filterValue ?? ""}
            onFilterChange={props.onFilterChange}
        />
    );

    const dash = <span className="text-slate-300">—</span>;

    const columns: Column<OpeningStockRow>[] = useMemo(
        () => [
            {
                key: "itemCode",
                name: "Item Code",
                width: 120,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-sky-400">
                        {row.itemCode}
                    </span>
                ),
            },
            {
                key: "item",
                name: "Item",
                width: 240,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-sky-400/15 flex items-center justify-center shrink-0">
                            <Package size={11} className="text-[#004687] dark:text-sky-400" />
                        </div>
                        <span className="text-[12px] font-medium text-slate-700 dark:text-slate-200">{row.item}</span>
                    </div>
                ),
            },
            {
                key: "spec",
                name: "Spec",
                width: 140,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <span className="text-[12px] text-slate-500">{row.spec || dash}</span>
                ),
            },
            {
                key: "design",
                name: "Design",
                width: 130,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <span className="text-[12px] text-slate-500">{row.design || dash}</span>
                ),
            },
            {
                key: "size",
                name: "Size",
                width: 110,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <span className="text-[12px] text-slate-500">{row.size || dash}</span>
                ),
            },
            {
                key: "store",
                name: "Store",
                width: 150,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#004687]/10 text-[#004687] border border-[#004687]/20 dark:bg-sky-400/15 dark:text-sky-300 dark:border-sky-400/30">
                        {row.store}
                    </span>
                ),
            },
            {
                key: "unit",
                name: "Unit",
                width: 100,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                        {row.unit || dash}
                    </span>
                ),
            },
            {
                key: "openingStock",
                name: "Opening Stock",
                width: 150,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <Input
                        type="number"
                        value={row.openingStock ?? ""}
                        onChange={(e) => handleCellChange(row.id, "openingStock", e.target.value)}
                        className="h-7 w-full text-right text-[12px] font-mono tabular-nums border-slate-200 focus:border-[#004687] bg-white px-2 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-100 dark:focus:border-sky-500"
                    />
                ),
            },
            {
                key: "purchaseRate",
                name: "Purchase Rate",
                width: 150,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <Input
                        type="number"
                        value={row.purchaseRate ?? ""}
                        placeholder="0.00"
                        onChange={(e) => handleCellChange(row.id, "purchaseRate", e.target.value)}
                        className="h-7 w-full text-right text-[12px] font-mono tabular-nums border-slate-200 focus:border-[#004687] bg-white px-2 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-100 dark:focus:border-sky-500"
                    />
                ),
            },
            {
                key: "salesRate",
                name: "Sales Rate",
                width: 150,
                renderHeaderCell: filterHeader,
                renderCell: ({ row }) => (
                    <Input
                        type="number"
                        value={row.salesRate ?? ""}
                        placeholder="0.00"
                        onChange={(e) => handleCellChange(row.id, "salesRate", e.target.value)}
                        className="h-7 w-full text-right text-[12px] font-mono tabular-nums border-slate-200 focus:border-[#004687] bg-white px-2 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-100 dark:focus:border-sky-500"
                    />
                ),
            },
        ],
        [handleCellChange] // eslint-disable-line react-hooks/exhaustive-deps
    );

    // ─── Render ───────────────────────────────────────────────────────────────

    const labelCls = "flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400";

    return (
        <>
            <Toaster richColors position="top-right" />

            <AddStockDialog
                open={addStockOpen}
                onOpenChange={setAddStockOpen}
                initialItem={item}
                initialStore={store}
                itemOptions={itemOptions}
                storeOptions={stores.map((o: any) => ({ value: String(o.StoreID), label: o.StoreName }))}
                onSave={handleAddStockSave}
            />

            <PageHeader
                title="OPENING STOCK"
                subtitle="Inventory — Stock Management"
                icon={<Package size={16} className="text-white" />}
                createButtonLabel="ADD STOCK"
                onCreateClick={() => setAddStockOpen(true)}
            />

            <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#0d1117]">
                {/* Filter Card */}
                <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 shadow-sm dark:bg-[#161b22] dark:border-slate-800">
                    <div className="flex flex-wrap gap-4 items-end">
                        {/* Date */}
                        <div className="flex flex-col gap-1.5 min-w-[160px] flex-1">
                            <Label className={labelCls}>
                                <CalendarDays size={12} className="text-slate-400" />
                                Date
                            </Label>
                            <Input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="h-9 text-[12px] border-slate-200 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-100 dark:[color-scheme:dark]"
                            />
                        </div>

                        {/* Item Type */}
                        <div className="flex flex-col gap-1.5 min-w-[180px] flex-1">
                            <Label className={labelCls}>
                                <Layers size={12} className="text-slate-400" />
                                Item Type
                            </Label>
                            <SearchableSelect
                                value={itemType}
                                onChange={setItemType}
                                placeholder="Select Item Type"
                                options={itemTypes.map((o: any) => ({ value: String(o.ItemTypeID), label: o.ItemType }))}
                            />
                        </div>

                        {/* Item Category */}
                        <div className="flex flex-col gap-1.5 min-w-[180px] flex-1">
                            <Label className={labelCls}>
                                <Tag size={12} className="text-slate-400" />
                                Item Category
                            </Label>
                            <SearchableSelect
                                value={itemCategory}
                                onChange={setItemCategory}
                                placeholder="Select Item Category"
                                options={categories.map((o: any) => ({ value: String(o.CategoryID), label: o.CategoryName }))}
                            />
                        </div>

                        {/* Item Group */}
                        <div className="flex flex-col gap-1.5 min-w-[180px] flex-1">
                            <Label className={labelCls}>
                                <FolderOpen size={12} className="text-slate-400" />
                                Item Group
                            </Label>
                            <SearchableSelect
                                value={itemGroup}
                                onChange={setItemGroup}
                                placeholder="Select Item Group"
                                options={itemGroups.map((o: any) => ({ value: String(o.ItemGroupId), label: o.ItemGroupName }))}
                            />
                        </div>

                        {/* Store */}
                        <div className="flex flex-col gap-1.5 min-w-[160px] flex-1">
                            <Label className={labelCls}>
                                <Warehouse size={12} className="text-slate-400" />
                                Store
                            </Label>
                            <SearchableSelect
                                value={store}
                                onChange={setStore}
                                placeholder="Select Store"
                                options={stores.map((o: any) => ({ value: String(o.StoreID), label: o.StoreName }))}
                            />
                        </div>

                        {/* Item */}
                        <div className="flex flex-col gap-1.5 min-w-[220px] flex-1">
                            <Label className={labelCls}>
                                <BoxesIcon size={12} className="text-slate-400" />
                                Item
                            </Label>
                            <SearchableSelect
                                value={item}
                                onChange={setItem}
                                placeholder="Select Item"
                                options={itemOptions}
                            />
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                            <Button
                                size="sm"
                                className="h-9 px-4 bg-[#004687] hover:bg-[#003a73] text-white text-[12px] dark:bg-[#60A5FA] dark:hover:bg-[#79b8ff] dark:text-black font-semibold uppercase tracking-wider gap-1.5 cursor-pointer"
                                onClick={handleShow}
                                disabled={loading}
                            >
                                <Eye size={13} />
                                {loading ? "Loading..." : "Show"}
                            </Button>
                            <Button
                                size="sm"
                                className="h-9 px-4 bg-amber-500 hover:bg-amber-600 text-white text-[12px] font-semibold uppercase tracking-wider gap-1.5 cursor-pointer"
                                onClick={handleReset}
                            >
                                <RefreshCw size={13} />
                                Reset
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Stock Table */}
                {tableVisible && (
                    <div className="space-y-3">
                        <DataTable
                            columns={columns}
                            rows={rows}
                            rowKey="id"
                            loading={loading}
                            rowHeight={40}
                            headerRowHeight={60}
                        />

                        {/* Pagination */}
                        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm flex items-center justify-between dark:bg-[#161b22] dark:border-slate-800">
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Showing {rows.length} of {openingStockTotalRows} records · {formatDisplay(date)}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0 text-[#004687] hover:bg-[#004687]/10 cursor-pointer dark:text-sky-400 dark:hover:bg-sky-400/10"
                                    disabled={loading || currentPage <= 1}
                                    onClick={() => loadRows(currentPage - 1)}
                                >
                                    <ChevronLeft size={14} />
                                </Button>
                                <span>
                                    Page {currentPage} of {totalPages}
                                </span>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0 text-[#004687] hover:bg-[#004687]/10 cursor-pointer dark:text-sky-400 dark:hover:bg-sky-400/10"
                                    disabled={loading || currentPage >= totalPages}
                                    onClick={() => loadRows(currentPage + 1)}
                                >
                                    <ChevronRight size={14} />
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};

export default OpeningStock;
