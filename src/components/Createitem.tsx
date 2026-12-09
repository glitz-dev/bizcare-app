import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Archive,
  ArrowLeft,
  Award,
  Barcode,
  BookOpen,
  Boxes,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Coins,
  FileText,
  Folder,
  FolderOpen,
  Hash,
  IndianRupee,
  Layers,
  Loader2,
  Maximize2,
  MapPin,
  Package,
  Percent,
  Receipt,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tag,
  Users,
  ArrowLeftRight,
  Building2,
  Gem,
  ListChecks,
  Palette,
  PencilLine,
  Shapes,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import type { AppDispatch, RootState } from "@/store";
import {
  clearItemDetail,
  fetchAccountHeads,
  fetchGstCategories,
  fetchItemBrands,
  fetchItemById,
  fetchItemCategories,
  fetchItemGroups,
  fetchItemLocations,
  fetchItemSubCategories,
  fetchItemTypes,
  fetchItemUnits,
  fetchStockTypes,
  saveItem,
  type ItemDetail,
  type ItemState,
  type SaveItemPayload,
} from "../store/features/settings/inventorysetup/itemSlice";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
interface TabsContextValue {
  value: string;
  setValue: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

const Tabs = ({ defaultValue, children, className = "" }: {
  defaultValue: string;
  children: ReactNode;
  className?: string;
}) => {
  const [value, setValue] = useState(defaultValue);
  return (
    <TabsContext.Provider value={{ value, setValue }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
};

const TabsList = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={className}>{children}</div>
);

const TabsTrigger = ({ value, children, className = "" }: {
  value: string;
  children: ReactNode;
  className?: string;
}) => {
  const tabs = useContext(TabsContext);
  if (!tabs) return null;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={tabs.value === value}
      data-state={tabs.value === value ? "active" : "inactive"}
      className={className}
      onClick={() => tabs.setValue(value)}
    >
      {children}
    </button>
  );
};

const TabsContent = ({ value, children, className = "" }: {
  value: string;
  children: ReactNode;
  className?: string;
}) => {
  const tabs = useContext(TabsContext);
  return tabs?.value === value ? <div className={className}>{children}</div> : null;
};

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const FieldShell = ({
  label,
  icon: Icon,
  required = false,
  children,
}: {
  label: string;
  icon: LucideIcon;
  required?: boolean;
  children: ReactNode;
}) => (
  <div className="space-y-1.5">
    <Label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">
      <Icon size={13} className="shrink-0 text-[#004687]" />
      {label}
      {required && <span className="ml-0.5 text-red-500">*</span>}
    </Label>
    {children}
  </div>
);

interface Option {
  value: string;
  label: string;
}

// The GST list has ~1,400 rows. Mounting that many Radix menu items on open is
// what made the dropdown slow, so only PAGE_SIZE items are rendered at a time
// and the next batch is appended as the user scrolls to the bottom.
const PAGE_SIZE = 50;

const ComboField = ({
  label,
  icon,
  placeholder,
  required = false,
  options,
  value,
  loading,
  onSelect,
}: {
  label: string;
  icon: LucideIcon;
  placeholder: string;
  required?: boolean;
  options: Option[];
  value: string;
  loading: boolean;
  onSelect: (value: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const inputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, search]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setSearch("");
      setVisible(PAGE_SIZE);
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setVisible(PAGE_SIZE);
    if (contentRef.current) contentRef.current.scrollTop = 0;
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
      setVisible((v) => Math.min(v + PAGE_SIZE, filtered.length));
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Keep Radix's menu typeahead from swallowing the keystrokes
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[0]) {
        onSelect(filtered[0].value);
        handleOpenChange(false);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      contentRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    }
  };

  return (
    <FieldShell label={label} icon={icon} required={required}>
      <DropdownMenu open={open} onOpenChange={handleOpenChange}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between h-9 font-normal text-sm cursor-pointer"
          >
            <span className={selected ? "truncate" : "truncate text-slate-400"}>
              {selected ? selected.label : placeholder}
            </span>
            {loading ? (
              <Loader2 className="size-4 shrink-0 animate-spin text-[#004687]" />
            ) : (
              <ChevronDown className="size-4 shrink-0 opacity-50" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          ref={contentRef}
          onScroll={handleScroll}
          className="max-h-64 w-[var(--radix-dropdown-menu-trigger-width)] overflow-y-auto"
        >
          <div className="sticky top-0 z-10 -mx-1 -mt-1 mb-1 border-b border-slate-100 bg-white p-1.5">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                ref={inputRef}
                value={search}
                onChange={handleSearch}
                onKeyDown={handleInputKeyDown}
                placeholder="Search..."
                className="h-8 pl-7 text-sm"
              />
            </div>
          </div>

          {options.length === 0 ? (
            <div className="flex items-center gap-2 px-2 py-1.5 text-sm text-slate-500">
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin text-[#004687]" />
                  Loading...
                </>
              ) : (
                "No options available"
              )}
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-2 py-1.5 text-sm text-slate-500">No results found</div>
          ) : (
            filtered.slice(0, visible).map((o) => (
              <DropdownMenuItem
                key={o.value}
                onSelect={() => onSelect(o.value)}
                // Radix focuses items on hover, which pulls focus out of the search box
                onPointerMove={(e) => e.preventDefault()}
                className="hover:bg-accent hover:text-accent-foreground"
              >
                {o.label}
              </DropdownMenuItem>
            ))
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </FieldShell>
  );
};

type OptionKey =
  | "itemType"
  | "itemCategory"
  | "itemSubCategory"
  | "itemGroup"
  | "itemBrand"
  | "itemLocation"
  | "gstCategory"
  | "taxCategory"
  | "purchaseUnit"
  | "stockUnit"
  | "salesUnit"
  | "accountHead"
  | "style"
  | "materialUsed"
  | "shape";

interface ItemForm {
  itemCode: string;
  itemName: string;
  itemType: string;
  itemCategory: string;
  itemSubCategory: string;
  itemGroup: string;
  itemBrand: string;
  itemLocation: string;
  gstCategory: string;
  hsn: string;
  taxCategory: string;
  purchaseUnit: string;
  purchaseUnitMultiplier: string;
  stockUnit: string;
  unitMultiplier: string;
  salesUnit: string;
  salesRate: string;
  basicCost: string;
  nameInProforma: string;
  accountHead: string;
  style: string;
  materialUsed: string;
  shape: string;
  editItemName: boolean;
  descriptionForCustomers: string;
  descriptionForVendors: string;
  descriptionForDeliveryOrders: string;
  descriptionForInternalTransfer: string;
  active: boolean;
  common: boolean;
  canBeSold: boolean;
  canBePurchased: boolean;
  scalable: boolean;
}

const INITIAL_FORM: ItemForm = {
  itemCode: "",
  itemName: "",
  itemType: "",
  itemCategory: "",
  itemSubCategory: "",
  itemGroup: "",
  itemBrand: "",
  itemLocation: "",
  gstCategory: "",
  hsn: "",
  taxCategory: "",
  purchaseUnit: "",
  purchaseUnitMultiplier: "",
  stockUnit: "",
  unitMultiplier: "",
  salesUnit: "",
  salesRate: "",
  basicCost: "",
  nameInProforma: "",
  accountHead: "",
  style: "",
  materialUsed: "",
  shape: "",
  editItemName: false,
  descriptionForCustomers: "",
  descriptionForVendors: "",
  descriptionForDeliveryOrders: "",
  descriptionForInternalTransfer: "",
  active: true,
  common: true,
  canBeSold: true,
  canBePurchased: false,
  scalable: false,
};

interface CreateitemProps {
  onBack: () => void;
  /** Called after a successful save so the parent can go back to the list, refetch and show a toast. */
  onSaved: (result: { isNew: boolean; itemName: string }) => void;
  /** When set, the form is in edit mode: the item is fetched and used to prefill the form. */
  itemId?: number;
}

// Maps a GetItemById record onto the form's string-based dropdown state.
// The GST combo stores GSTCategoryTID (the unique row id), which isn't on the
// item record itself — that's resolved separately once gstCategories has loaded,
// by matching GSTCategoryMID + TaxCategoryID back to a row.
const mapDetailToForm = (d: ItemDetail): ItemForm => ({
  itemCode: d.ItemCode ?? "",
  itemName: d.ItemName ?? "",
  itemType: d.ItemTypeID ? String(d.ItemTypeID) : "",
  itemCategory: d.CategoryID ? String(d.CategoryID) : "",
  itemSubCategory: d.SubCategoryID ? String(d.SubCategoryID) : "",
  itemGroup: d.ItemGroupID ? String(d.ItemGroupID) : "",
  itemBrand: d.BrandID ? String(d.BrandID) : "",
  itemLocation: d.LocationID ? String(d.LocationID) : "",
  gstCategory: "",
  hsn: d.Hsn?.trim() ?? "",
  taxCategory: d.TaxCategory ?? "",
  purchaseUnit: d.PurchaseUnitID ? String(d.PurchaseUnitID) : "",
  purchaseUnitMultiplier: d.PurchaseUnitMultiplier != null ? String(d.PurchaseUnitMultiplier) : "",
  stockUnit: d.StockUnitID ? String(d.StockUnitID) : "",
  unitMultiplier: d.UnitMultiplier != null ? String(d.UnitMultiplier) : "",
  salesUnit: d.SalesUnitID ? String(d.SalesUnitID) : "",
  salesRate: d.SalesRate != null ? String(d.SalesRate) : "",
  basicCost: d.BasicCost != null ? String(d.BasicCost) : "",
  nameInProforma: d.ProformaName ?? "",
  accountHead: d.HeadID ? String(d.HeadID) : "",
  style: d.StyleID ? String(d.StyleID) : "",
  materialUsed: d.MaterialUsedID ? String(d.MaterialUsedID) : "",
  shape: "",
  editItemName: Boolean(d.EditItemName),
  descriptionForCustomers: d.DescriptionForCustomers ?? "",
  descriptionForVendors: d.DescriptionForVendors ?? "",
  descriptionForDeliveryOrders: d.DescriptionForDO ?? "",
  descriptionForInternalTransfer: d.DescriptionForIT ?? "",
  active: d.Active,
  common: d.Common,
  canBeSold: d.CanBeSold,
  canBePurchased: d.CanBePurchased,
  scalable: Boolean(d.IsScalable),
});

const Createitem = ({ onBack, onSaved, itemId }: CreateitemProps) => {
  const [form, setForm] = useState<ItemForm>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  const isEdit = !!itemId;

  const dispatch = useDispatch<AppDispatch>();
  const item = useSelector((state: RootState) => (state as unknown as { item: ItemState }).item);

  useEffect(() => {
    dispatch(fetchItemTypes());
    dispatch(fetchItemCategories());
    dispatch(fetchItemSubCategories());
    dispatch(fetchItemGroups());
    dispatch(fetchItemBrands());
    dispatch(fetchItemLocations());
    dispatch(fetchGstCategories());
    dispatch(fetchItemUnits());
    dispatch(fetchAccountHeads());
    dispatch(fetchStockTypes());
  }, [dispatch]);

  // Edit mode: fetch the item and clear the cached detail again on unmount so
  // the next time this form opens (create, or a different item) starts clean.
  useEffect(() => {
    if (!itemId) return;
    setPrefilled(false);
    dispatch(fetchItemById({ itemId }));
    return () => {
      dispatch(clearItemDetail());
    };
  }, [dispatch, itemId]);

  // Prefill the form once the detail for this exact item has arrived
  useEffect(() => {
    const detail = item.itemDetail;
    if (!itemId || !detail || detail.ItemID !== itemId) return;
    setForm(mapDetailToForm(detail));
    setPrefilled(true);
  }, [item.itemDetail, itemId]);

  // The GST combo's value is GSTCategoryTID, which isn't on the item record —
  // resolve it once both the detail and the GST category list are available
  useEffect(() => {
    const detail = item.itemDetail;
    if (!itemId || !detail || detail.ItemID !== itemId) return;
    if (item.gstCategories.length === 0) return;
    const match = item.gstCategories.find(
      (g) => g.GSTCategoryMID === detail.GSTCategoryMID && g.TaxCategoryId === detail.TaxCategoryID
    );
    if (match) {
      setForm((prev) => ({ ...prev, gstCategory: String(match.GSTCategoryTID) }));
    }
  }, [item.itemDetail, item.gstCategories, itemId]);

  useEffect(() => {
    if (item.itemDetailError) toast.error(item.itemDetailError);
  }, [item.itemDetailError]);

  const unitOptions = useMemo<Option[]>(
    () => item.itemUnits.map((u) => ({ value: String(u.UnitID), label: u.ItemUnitName })),
    [item.itemUnits]
  );

  const OPTIONS = useMemo<Record<OptionKey, Option[]>>(
    () => ({
      itemType: item.itemTypes.map((o) => ({ value: String(o.ItemTypeID), label: o.ItemType })),
      itemCategory: item.itemCategories.map((o) => ({ value: String(o.CategoryID), label: o.CategoryName })),
      itemSubCategory: item.itemSubCategories.map((o) => ({ value: String(o.SubCategoryID), label: o.SubCategoryName })),
      itemGroup: item.itemGroups.map((o) => ({ value: String(o.ItemGroupId), label: o.ItemGroupName })),
      itemBrand: item.itemBrands.map((o) => ({ value: String(o.BrandID), label: o.BrandName })),
      itemLocation: item.itemLocations.map((o) => ({ value: String(o.LocationID), label: o.LocationName })),
      // GSTCategoryMID repeats per tax rate — GSTCategoryTID is the unique row id
      gstCategory: item.gstCategories.map((o) => ({ value: String(o.GSTCategoryTID), label: o.GstCategoryDesc })),
      taxCategory: [], // TODO: no tax category API yet
      style: [], // TODO: no style API yet
      materialUsed: [], // TODO: no material API yet
      shape: [], // TODO: no shape API yet
      purchaseUnit: unitOptions,
      stockUnit: unitOptions,
      salesUnit: unitOptions,
      // first row from the API is a blank placeholder
      accountHead: item.accountHeads
        .filter((o) => o.HeadName.trim() !== "")
        .map((o) => ({ value: String(o.HeadID), label: o.HeadName })),
    }),
    [
      item.itemTypes,
      item.itemCategories,
      item.itemSubCategories,
      item.itemGroups,
      item.itemBrands,
      item.itemLocations,
      item.gstCategories,
      item.accountHeads,
      unitOptions,
    ]
  );

  const LOADING: Record<OptionKey, boolean> = {
    itemType: item.itemTypesLoading,
    itemCategory: item.itemCategoriesLoading,
    itemSubCategory: item.itemSubCategoriesLoading,
    itemGroup: item.itemGroupsLoading,
    itemBrand: item.itemBrandsLoading,
    itemLocation: item.itemLocationsLoading,
    gstCategory: item.gstCategoriesLoading,
    taxCategory: false,
    style: false,
    materialUsed: false,
    shape: false,
    purchaseUnit: item.itemUnitsLoading,
    stockUnit: item.itemUnitsLoading,
    salesUnit: item.itemUnitsLoading,
    accountHead: item.accountHeadsLoading,
  };

  const set = <K extends keyof ItemForm>(key: K, value: ItemForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const decimal = (key: keyof ItemForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (/^\d*\.?\d*$/.test(v)) set(key, v as never);
  };

  // Selecting a stock unit prefills the sales unit with the same value
  const handleStockUnitSelect = (v: string) =>
    setForm((prev) => ({ ...prev, stockUnit: v, salesUnit: v }));

  // Selecting a purchase unit prefills stock/sales unit with the same unit,
  // and both multipliers with 1 (same unit on both sides = 1:1 conversion)
  const handlePurchaseUnitSelect = (v: string) =>
    setForm((prev) => ({
      ...prev,
      purchaseUnit: v,
      purchaseUnitMultiplier: "1",
      stockUnit: v,
      unitMultiplier: "1",
      salesUnit: v,
    }));

  // Selecting a GST category prefills HSN and Tax Category from that row
  const handleGstCategorySelect = (v: string) => {
    const match = item.gstCategories.find((o) => String(o.GSTCategoryTID) === v);
    setForm((prev) => ({
      ...prev,
      gstCategory: v,
      hsn: match ? match.HSN.trim() : prev.hsn,
      taxCategory: match ? match.TaxCategoryName : prev.taxCategory,
    }));
  };

  const combo = (
    key: OptionKey,
    label: string,
    icon: LucideIcon,
    placeholder: string,
    required = false
  ) => (
    <ComboField
      label={label}
      icon={icon}
      placeholder={placeholder}
      required={required}
      options={OPTIONS[key]}
      value={form[key]}
      loading={LOADING[key]}
      onSelect={(v) => set(key, v as never)}
    />
  );

  // Maps the form (which stores dropdown ids as strings) onto the SaveChanges payload
  const buildPayload = (): SaveItemPayload => {
    const id = (v: string) => (v ? Number(v) : 0);
    const num = (v: string, fallback: number) => (v.trim() ? Number(v) : fallback);

    const itemType = item.itemTypes.find((o) => String(o.ItemTypeID) === form.itemType);
    const category = item.itemCategories.find((o) => String(o.CategoryID) === form.itemCategory);
    const subCategory = item.itemSubCategories.find((o) => String(o.SubCategoryID) === form.itemSubCategory);
    const group = item.itemGroups.find((o) => String(o.ItemGroupId) === form.itemGroup);
    const brand = item.itemBrands.find((o) => String(o.BrandID) === form.itemBrand);
    const location = item.itemLocations.find((o) => String(o.LocationID) === form.itemLocation);
    const gst = item.gstCategories.find((o) => String(o.GSTCategoryTID) === form.gstCategory);
    const head = item.accountHeads.find((o) => String(o.HeadID) === form.accountHead);
    const unitOf = (v: string) => item.itemUnits.find((u) => String(u.UnitID) === v);
    const purchaseUnit = unitOf(form.purchaseUnit);
    const stockUnit = unitOf(form.stockUnit);
    const salesUnit = unitOf(form.salesUnit);

    // There's no stock type field on the form yet — default to GOOD STOCK
    const stockType =
      item.stockTypes.find((t) => t.TypeName.toUpperCase() === "GOOD STOCK") ?? item.stockTypes[0];

    return {
      ItemID: itemId ?? 0,
      ItemCode: form.itemCode.trim(),
      ItemName: form.itemName.trim(),
      ProformaName: form.nameInProforma.trim(),
      Active: form.active,
      Common: form.common,
      CanBeSold: form.canBeSold,
      CanBePurchased: form.canBePurchased,
      IsScalable: form.scalable,
      IsServiceItem: itemType?.ItemType === "Services",

      ItemTypeID: id(form.itemType),
      ItemType: itemType?.ItemType ?? "",
      StockTypeID: stockType?.TypeID ?? 1,
      TypeName: stockType?.TypeName ?? "GOOD STOCK",

      BrandID: id(form.itemBrand),
      BrandName: brand?.BrandName ?? "",
      CategoryID: id(form.itemCategory),
      CategoryName: category?.CategoryName ?? "",
      SubCategoryID: id(form.itemSubCategory),
      SubCategoryName: subCategory?.SubCategoryName ?? "",
      ItemGroupID: id(form.itemGroup),
      ItemGroupName: group?.ItemGroupName ?? "",
      LocationID: id(form.itemLocation),
      LocationName: location?.LocationName ?? "",

      GSTCategoryMID: gst?.GSTCategoryMID ?? 0,
      GSTCategoryName: gst?.GSTCategoryName ?? "",
      GstCategoryDesc: gst?.GstCategoryDesc ?? "",
      Hsn: form.hsn.trim(),
      TaxCategoryID: gst?.TaxCategoryId ?? 0,
      TaxCategory: form.taxCategory,
      HeadID: id(form.accountHead),
      ServiceAccHeadName: head?.HeadName ?? "",

      BasicCost: form.basicCost || "0",
      SalesRate: form.salesRate || "0",

      StockUnitID: id(form.stockUnit),
      StockUnitName: stockUnit?.ItemUnitName ?? "",
      PurchaseUnitID: id(form.purchaseUnit),
      PurchaseUnit: purchaseUnit?.ItemUnitName ?? "",
      PurchaseUnitMultiplier: num(form.purchaseUnitMultiplier, 1),
      SalesUnitID: id(form.salesUnit),
      SalesUnit: salesUnit?.ItemUnitName ?? "",
      UnitMultiplier: num(form.unitMultiplier, 1),

      ItemQualityList: null,
      ItemRouteBomList: [],
      ItemVendorList: [],
    };
  };

  const handleSave = async () => {
    if (!form.itemCode.trim()) return toast.error("Item code is required");
    if (!form.itemName.trim()) return toast.error("Item name is required");
    if (!form.itemType) return toast.error("Select an item type");

    setSaving(true);
    try {
      await dispatch(saveItem({ item: buildPayload() })).unwrap();
      onSaved({ isNew: !isEdit, itemName: form.itemName.trim() });
    } catch (err) {
      // the thunk rejects with a plain string message
      toast.error(
        typeof err === "string"
          ? err
          : err instanceof Error
            ? err.message
            : "Couldn't save the item"
      );
    } finally {
      setSaving(false);
    }
  };

  // In edit mode, "Clear" reverts to the loaded item instead of wiping it blank
  const handleClear = () => {
    const detail = item.itemDetail;
    if (isEdit && detail && detail.ItemID === itemId) {
      const match = item.gstCategories.find(
        (g) => g.GSTCategoryMID === detail.GSTCategoryMID && g.TaxCategoryId === detail.TaxCategoryID
      );
      setForm({ ...mapDetailToForm(detail), gstCategory: match ? String(match.GSTCategoryTID) : "" });
    } else {
      setForm(INITIAL_FORM);
    }
  };

  const tabClass =
    "rounded-none border-b-2 border-transparent px-4 pb-2.5 pt-2 text-sm font-medium text-slate-500 shadow-none cursor-pointer data-[state=active]:border-[#004687] data-[state=active]:bg-transparent data-[state=active]:text-[#004687] data-[state=active]:shadow-none";

  return (
    <div className="overflow-hidden shadow-sm bg-white">
      {/* Header */}
      <div className="bg-[#004687] px-5 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            <Package size={16} className="text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-white font-bold text-sm tracking-wide truncate">
              Item
            </h1>
            <p className="text-blue-200 text-[10px] tracking-widest uppercase">
              {isEdit ? "Edit Item" : "Item Details"}
            </p>
          </div>
        </div>

        <Button
          onClick={onBack}
          className="bg-white text-[#004687] hover:bg-blue-50 font-semibold text-xs h-8 px-3 rounded-lg shadow-none gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft size={13} />
          Item Details
        </Button>
      </div>

      {/* Form */}
      {isEdit && item.itemDetailLoading && !prefilled ? (
        <div className="flex items-center justify-center gap-2 p-16 text-sm text-slate-500">
          <Loader2 size={16} className="animate-spin text-[#004687]" />
          Loading item…
        </div>
      ) : (
      <div className="p-6">
        {/* Code + Name */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-7xl">
          <FieldShell label="Item Code" icon={Barcode}>
            <Input
              id="itemCode"
              value={form.itemCode}
              onChange={(e) => set("itemCode", e.target.value)}
              placeholder="Item Code"
            />
          </FieldShell>
          <div className="sm:col-span-2">
            <FieldShell label="Item Name" icon={Tag}>
              <Input
                id="itemName"
                value={form.itemName}
                onChange={(e) => set("itemName", e.target.value)}
                placeholder="Item Name"
              />
            </FieldShell>
          </div>
        </div>

        <Tabs defaultValue="general" className="mt-6 max-w-7xl">
          <TabsList className="flex h-auto w-full justify-start gap-2 rounded-none border-b border-slate-100 bg-transparent px-0 py-0">
            <TabsTrigger value="general" className={tabClass}>General</TabsTrigger>
            <TabsTrigger value="properties" className={tabClass}>Properties</TabsTrigger>
            <TabsTrigger value="notes" className={tabClass}>Notes</TabsTrigger>
            <TabsTrigger value="inventory" className={tabClass}>Inventory</TabsTrigger>
            <TabsTrigger value="extras" className={tabClass}>Extras</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="pt-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {combo("itemType", "Item Type", Layers, "Select item type", true)}
              {combo("itemCategory", "Item Category", Folder, "Select item category")}
              {combo("itemSubCategory", "Item Sub-Category", FolderOpen, "Select item sub-category")}
              {combo("itemGroup", "Item Group", Boxes, "Select item group")}

              {combo("itemBrand", "Item Brand", Award, "Select item brand")}
              {combo("itemLocation", "Item Location", MapPin, "Select item location")}
              <div className="sm:col-span-2">
                <ComboField
                  label="GST Category"
                  icon={Percent}
                  placeholder="GST Category -- HSN -- Tax Schedule"
                  options={OPTIONS.gstCategory}
                  value={form.gstCategory}
                  loading={LOADING.gstCategory}
                  onSelect={handleGstCategorySelect}
                />
              </div>

              <FieldShell label="HSN" icon={Hash}>
                <Input
                  value={form.hsn}
                  onChange={(e) => set("hsn", e.target.value)}
                  placeholder="HSN"
                />
              </FieldShell>
              <FieldShell label="Tax Category" icon={Receipt}>
                <Input
                  value={form.taxCategory}
                  onChange={(e) => set("taxCategory", e.target.value)}
                  placeholder="Tax category"
                />
              </FieldShell>
              <ComboField
                label="Purchase Unit"
                icon={ShoppingCart}
                placeholder="Select purchase unit"
                options={OPTIONS.purchaseUnit}
                value={form.purchaseUnit}
                loading={LOADING.purchaseUnit}
                onSelect={handlePurchaseUnitSelect}
              />
              <FieldShell label="Purchase Unit Multiplier" icon={Calculator}>
                <Input
                  inputMode="decimal"
                  value={form.purchaseUnitMultiplier}
                  onChange={decimal("purchaseUnitMultiplier")}
                  placeholder="Purchase unit multiplier"
                />
              </FieldShell>

              <ComboField
                label="Stock Unit"
                icon={Archive}
                placeholder="Select stock unit"
                options={OPTIONS.stockUnit}
                value={form.stockUnit}
                loading={LOADING.stockUnit}
                onSelect={handleStockUnitSelect}
              />
              <FieldShell label="Unit Multiplier" icon={Calculator}>
                <Input
                  inputMode="decimal"
                  value={form.unitMultiplier}
                  onChange={decimal("unitMultiplier")}
                  placeholder="Unit multiplier"
                />
              </FieldShell>
              {combo("salesUnit", "Sales Unit", Store, "Select sales unit")}
              <FieldShell label="Sales Rate" icon={IndianRupee}>
                <Input
                  inputMode="decimal"
                  value={form.salesRate}
                  onChange={decimal("salesRate")}
                  placeholder="Sales rate"
                />
              </FieldShell>

              <FieldShell label="Basic Cost" icon={Coins}>
                <Input
                  inputMode="decimal"
                  value={form.basicCost}
                  onChange={decimal("basicCost")}
                  placeholder="Basic cost"
                />
              </FieldShell>
              <FieldShell label="Name In Proforma" icon={FileText}>
                <Input
                  value={form.nameInProforma}
                  onChange={(e) => set("nameInProforma", e.target.value)}
                  placeholder="Name in proforma"
                />
              </FieldShell>
              {combo("accountHead", "Account Head", BookOpen, "Select account head")}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-6">
              {(
                [
                  ["active", "Active", CheckCircle2],
                  ["common", "Common", Users],
                  ["canBeSold", "Can Be Sold", ShoppingBag],
                  ["canBePurchased", "Can Be Purchased", ShoppingCart],
                  ["scalable", "Scalable", Maximize2],
                ] as const
              ).map(([key, label, Icon]) => (
                <div key={key} className="flex items-center gap-2">
                  <input
                    id={`item-${key}`}
                    type="checkbox"
                    checked={form[key]}
                    onChange={(e) => set(key, e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#004687] focus:ring-[#004687]/30 cursor-pointer"
                  />
                  <Label
                    htmlFor={`item-${key}`}
                    className="flex items-center gap-1.5 text-sm text-slate-600 cursor-pointer"
                  >
                    <Icon size={14} className="shrink-0 text-[#004687]" />
                    {label}
                  </Label>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="properties" className="pt-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {combo("style", "Style", Palette, "Select style")}
              {combo("materialUsed", "Material Used", Gem, "Select material")}
              {combo("shape", "Shape", Shapes, "Select shape")}
              <div className="flex items-end">
                <div className="flex h-9 items-center gap-2">
                  <input
                    id="item-editItemName"
                    type="checkbox"
                    checked={form.editItemName}
                    onChange={(e) => set("editItemName", e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#004687] focus:ring-[#004687]/30 cursor-pointer"
                  />
                  <Label
                    htmlFor="item-editItemName"
                    className="flex items-center gap-1.5 text-sm text-slate-600 cursor-pointer"
                  >
                    <PencilLine size={14} className="shrink-0 text-[#004687]" />
                    Edit Item Name
                  </Label>
                </div>
              </div>
            </div>

            {/* Available Qualities */}
            <div className="mt-8">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                <ListChecks size={16} className="text-[#004687]" />
                <h3 className="text-sm font-semibold text-[#004687]">Available Qualities</h3>
              </div>
              <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-[#004687] text-white">
                    <tr className="text-xs font-semibold uppercase tracking-wide">
                      <th className="w-28 px-4 py-2.5 text-center">Select</th>
                      <th className="px-4 py-2.5 text-left">Quality Code</th>
                      <th className="px-4 py-2.5 text-left">Quality</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* TODO: render rows from the qualities API */}
                    <tr>
                      <td colSpan={3} className="px-4 py-10 text-center text-sm text-slate-400">
                        No qualities available
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="notes" className="pt-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <FieldShell label="Description For Customers" icon={Users}>
                <Textarea
                  rows={4}
                  value={form.descriptionForCustomers}
                  onChange={(e) => set("descriptionForCustomers", e.target.value)}
                  placeholder="Description for customers"
                />
              </FieldShell>
              <FieldShell label="Description For Vendors" icon={Building2}>
                <Textarea
                  rows={4}
                  value={form.descriptionForVendors}
                  onChange={(e) => set("descriptionForVendors", e.target.value)}
                  placeholder="Description for vendors"
                />
              </FieldShell>
              <FieldShell label="Description For Delivery Orders" icon={Truck}>
                <Textarea
                  rows={4}
                  value={form.descriptionForDeliveryOrders}
                  onChange={(e) => set("descriptionForDeliveryOrders", e.target.value)}
                  placeholder="Description for delivery orders"
                />
              </FieldShell>
              <FieldShell label="Description For Internal Transfer" icon={ArrowLeftRight}>
                <Textarea
                  rows={4}
                  value={form.descriptionForInternalTransfer}
                  onChange={(e) => set("descriptionForInternalTransfer", e.target.value)}
                  placeholder="Description for internal transfer"
                />
              </FieldShell>
            </div>
          </TabsContent>

          {(["inventory", "extras"] as const).map((tab) => (
            <TabsContent key={tab} value={tab} className="pt-5">
              <p className="text-sm text-slate-500">
                Fields for this tab haven't been added yet.
              </p>
            </TabsContent>
          ))}
        </Tabs>

        {/* Actions */}
        <div className="flex items-end justify-end gap-2 mt-8 pt-5 border-t border-slate-100 max-w-7xl">
          <Button
            variant="outline"
            onClick={handleClear}
            disabled={saving}
            className="h-9 px-4 text-xs font-semibold cursor-pointer"
          >
            Clear
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="h-9 px-5 text-xs font-semibold bg-[#004687] hover:bg-[#00396e] cursor-pointer gap-1.5"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            {isEdit ? "Update" : "Submit"}
          </Button>
        </div>
      </div>
      )}
    </div>
  );
};

export default Createitem;
