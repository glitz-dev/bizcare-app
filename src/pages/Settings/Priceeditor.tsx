"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Tags, ChevronsUpDown, X } from "lucide-react";
import type { Column } from "react-data-grid";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchBatchPriceDetails,
  fetchPriceEditorCategories,
  fetchPriceEditorItemCodes,
  fetchPriceEditorItemNames,
  updatePriceDetails,
  clearBatchPriceList,
  clearUpdatePriceStatus,
  type BatchPriceDetail,
  type UpdatePriceDetailPayload,
} from "../../store/features/settings/inventorysetup/priceeditorSlice"; 

// NOTE: adjust these import paths to wherever the files live in your project
import { PageHeader } from "../../common/PageHeader";
import { DataTable, FilterHeader } from "../../common/DataTable";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface PriceRow {
  id: number;
  code: string;
  item: string;
  barcode: string;
  purchaseRate: number | null;
  mrp: number | null;
  hsn: string;
  rate: number | null;
  rateWithTax: number | null;
  wsRate: number | null;
  wsRateWithTax: number | null;
  salesMargin: number | null;
  salesMarginPct: number | null;
  taxPct: number;
  changed: boolean; // true once Rate / W.S.Rate has been edited
}

interface FieldOption {
  id: number;
  label: string;
  sub?: string; 
}

const ROWS_PER_PAGE = 15;
const SEARCH_DEBOUNCE_MS = 300;

const toPriceRow = (b: BatchPriceDetail): PriceRow => ({
  id: b.BatchID,
  code: b.ItemCode ?? "",
  item: b.ItemName,
  barcode: b.BarCode ?? "",
  purchaseRate: b.PurchaseRate,
  mrp: b.Mrp,
  hsn: (b.Hsn ?? "").trim(),
  rate: b.SalesRate,
  rateWithTax: b.SalesRateTax,
  wsRate: b.WholeSaleRate,
  wsRateWithTax: b.WholeSaleRateTax,
  salesMargin: b.SalesMarginAmount,
  salesMarginPct: b.SalesMarginPercentage,
  taxPct: b.TaxValue ?? 0,
  changed: false,
});

const withTax = (rate: number | null, taxPct: number): number | null =>
  rate === null ? null : Math.round(rate * (1 + taxPct / 100) * 100) / 100;

// ─── Searchable field with clear (x) ──────────────────────────────────────────
// onSearch → server-side search (debounced, fires when the popover opens and as the user types).
// Without onSearch, the loaded options are filtered client-side.
const SearchableField = ({
  label,
  value,
  placeholder,
  options,
  loading,
  onChange,
  onSearch,
}: {
  label: string;
  value: string;
  placeholder: string;
  options: FieldOption[];
  loading?: boolean;
  onChange: (option: FieldOption | null) => void;
  onSearch?: (text: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open || !onSearch) return;
    const t = setTimeout(() => onSearch(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, search]);

  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
        {label}
      </label>
      <div className="relative">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex h-9 w-full items-center rounded-md border border-slate-200 bg-white px-3 pr-14 text-left text-sm cursor-pointer hover:border-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#004687]/30"
            >
              <span className={cn("truncate", value ? "text-slate-700" : "text-slate-400")}>
                {value || placeholder}
              </span>
              <ChevronsUpDown size={13} className="absolute right-3 text-slate-300" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
            <Command shouldFilter={!onSearch}>
              <CommandInput
                placeholder={`Search ${label.toLowerCase()}…`}
                className="text-xs"
                value={search}
                onValueChange={setSearch}
              />
              <CommandList>
                <CommandEmpty className="py-4 text-center text-xs text-slate-400">
                  {loading ? "Loading…" : "No results found"}
                </CommandEmpty>
                <CommandGroup>
                  {options.map((opt) => (
                    <CommandItem
                      key={opt.id}
                      value={`${opt.label}-${opt.id}`}
                      className="text-xs cursor-pointer"
                      onSelect={() => {
                        onChange(opt);
                        setOpen(false);
                      }}
                    >
                      {opt.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {value && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => onChange(null)}
            className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X size={13} />
          </button>
        )}
      </div>
    </div>
  );
};

// ─── Editable rate cell ───────────────────────────────────────────────────────
const RateInput = ({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) => (
  <input
    type="number"
    min={0}
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
    onKeyDown={(e) => e.stopPropagation()}
    className="h-7 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#004687]/30"
  />
);

// ─── Page ─────────────────────────────────────────────────────────────────────
const Priceeditor = () => {
  const dispatch = useDispatch<AppDispatch>();
  const {
    batchPriceList,
    batchPriceListLoading,
    batchPriceListError,
    categoryOptions,
    categoryOptionsLoading,
    itemCodeOptions,
    itemCodeOptionsLoading,
    itemNameOptions,
    itemNameOptionsLoading,
    updatePriceLoading,
    updatePriceError,
    updatePriceSuccess,
  } = useSelector((state: RootState) => state.priceEditor);

  const [category, setCategory] = useState("");
  const [categoryId, setCategoryId] = useState(0);
  const [barcode, setBarcode] = useState("");
  const [code, setCode] = useState("");
  const [item, setItem] = useState("");
  const [itemId, setItemId] = useState(0); // shared by Code and Item — they identify the same item
  const [changeRateOnMrp, setChangeRateOnMrp] = useState(false); // TODO: apply once the pricing rule is wired
  const [rows, setRows] = useState<PriceRow[]>([]);
  const lastQuery = useRef({ categoryId: 0, itemId: 0, barcode: "" }); // reused to reload after an update

  const changedRows = useMemo(() => rows.filter((r) => r.changed), [rows]);

  useEffect(() => {
    dispatch(fetchPriceEditorCategories());
    return () => {
      dispatch(clearBatchPriceList());
      dispatch(clearUpdatePriceStatus());
    };
  }, [dispatch]);

  // Sync the editable rows whenever a fresh price list arrives
  useEffect(() => {
    setRows(batchPriceList.map(toPriceRow));
  }, [batchPriceList]);

  const categoryFieldOptions = useMemo<FieldOption[]>(
    () => categoryOptions.map((c: any) => ({ id: c.CategoryID, label: c.CategoryName })),
    [categoryOptions]
  );

  const codeFieldOptions = useMemo<FieldOption[]>(
    () =>
      itemCodeOptions
        .filter((i: any) => !!i.ItemCode)
        .map((i: any) => ({ id: i.ItemID, label: i.ItemCode as string, sub: i.ItemName })),
    [itemCodeOptions]
  );

  const itemFieldOptions = useMemo<FieldOption[]>(
    () => itemNameOptions.map((i: any) => ({ id: i.ItemID, label: i.ItemName, sub: i.ItemCode ?? "" })),
    [itemNameOptions]
  );

  const handleCategoryChange = (opt: FieldOption | null) => {
    setCategory(opt?.label ?? "");
    setCategoryId(opt?.id ?? 0);
  };

  const handleCodeChange = (opt: FieldOption | null) => {
    setCode(opt?.label ?? "");
    setItem(opt?.sub ?? "");
    setItemId(opt?.id ?? 0);
  };

  const handleItemChange = (opt: FieldOption | null) => {
    setItem(opt?.label ?? "");
    setCode(opt?.sub ?? "");
    setItemId(opt?.id ?? 0);
  };

  const handleShow = () => {
    lastQuery.current = { categoryId, itemId, barcode: barcode.trim() };
    dispatch(clearUpdatePriceStatus());
    dispatch(fetchBatchPriceDetails(lastQuery.current));
  };

  const updateRate = (id: number, field: "rate" | "wsRate", value: number | null) => {
    setRows((prev) =>
      prev.map((r: PriceRow) =>
        r.id !== id
          ? r
          : {
              ...r,
              [field]: value,
              [field === "rate" ? "rateWithTax" : "wsRateWithTax"]: withTax(value, r.taxPct),
              changed: true,
            }
      )
    );
  };

  const handleUpdatePrice = async () => {
    const items: UpdatePriceDetailPayload[] = [];
    for (const r of changedRows) {
      const original = batchPriceList.find((b: any) => b.BatchID === r.id);
      if (!original) continue;
      items.push({
        ...original,
        RowSateChanged: false,
        Mrp: original.Mrp ?? 0,
        SalesRate: r.rate ?? 0,
        SalesRateTax: r.rateWithTax ?? 0,
        WholeSaleRate: r.wsRate ?? 0,
        WholeSaleRateTax: r.wsRateWithTax ?? 0,
        SalesMarginAmount: original.SalesMarginAmount ?? 0,
        SalesMarginPercentage: original.SalesMarginPercentage ?? 0,
      });
    }
    if (items.length === 0) return;

    const result = await dispatch(updatePriceDetails({ items }));
    if (updatePriceDetails.fulfilled.match(result)) {
      // reload so the grid shows the saved values and the changed flags reset
      dispatch(fetchBatchPriceDetails(lastQuery.current));
    }
  };

  const columns: Column<any>[] = useMemo(() => {
    const col = (key: string, name: string, width?: number, extra: Partial<Column<any>> = {}): Column<any> => ({
      key,
      name,
      width,
      resizable: true,
      renderHeaderCell: (props: any) => <FilterHeader {...props} />,
      ...extra,
    });

    return [
      col("code", "Code", 110),
      col("item", "Item", undefined, { minWidth: 180 }),
      col("barcode", "Barcode", 130),
      col("purchaseRate", "Purchase Rate", 130),
      col("mrp", "MRP", 110),
      col("hsn", "Hsn", 100),
      col("rate", "Rate", 130, {
        renderCell: ({ row }: { row: PriceRow }) => (
          <RateInput value={row.rate} onChange={(v) => updateRate(row.id, "rate", v)} />
        ),
      }),
      col("rateWithTax", "Rate+Tax", 130),
      col("wsRate", "W.S.Rate", 130, {
        renderCell: ({ row }: { row: PriceRow }) => (
          <RateInput value={row.wsRate} onChange={(v) => updateRate(row.id, "wsRate", v)} />
        ),
      }),
      col("wsRateWithTax", "W.S.Rate+Tax", 140),
      col("salesMargin", "Sales Margin", 130),
      col("salesMarginPct", "Sales Margin %", 140),
      col("taxPct", "Tax %", 90),
    ];
  }, []);

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title="Price Editor"
          subtitle="Inventory / Price Editor"
          icon={<Tags size={16} className="text-white" />}
          showCreateButton={false}
        />
      </div>

      <div className="px-5 space-y-4">
        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <SearchableField
              label="Item Category"
              value={category}
              placeholder="Item Category"
              options={categoryFieldOptions}
              loading={categoryOptionsLoading}
              onChange={handleCategoryChange}
            />

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Barcode
              </label>
              <div className="relative">
                <Input
                  placeholder="Barcode"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="h-9 pr-8 text-sm border-slate-200 focus-visible:ring-1 focus-visible:ring-[#004687]/30"
                />
                {barcode && (
                  <button
                    type="button"
                    aria-label="Clear Barcode"
                    onClick={() => setBarcode("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <SearchableField
              label="Code"
              value={code}
              placeholder="Code"
              options={codeFieldOptions}
              loading={itemCodeOptionsLoading}
              onChange={handleCodeChange}
              onSearch={(text) => dispatch(fetchPriceEditorItemCodes({ startWith: text }))}
            />

            <SearchableField
              label="Item"
              value={item}
              placeholder="Item"
              options={itemFieldOptions}
              loading={itemNameOptionsLoading}
              onChange={handleItemChange}
              onSearch={(text) => dispatch(fetchPriceEditorItemNames({ startWith: text }))}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={changeRateOnMrp}
                onChange={(e) => setChangeRateOnMrp(e.target.checked)}
                className="h-4 w-4 accent-[#004687] cursor-pointer"
              />
              Change Rate On MRP
            </label>
            <div className="flex items-center gap-3">
              {batchPriceListError && (
                <span className="text-xs text-red-600">{batchPriceListError}</span>
              )}
              {updatePriceError && (
                <span className="text-xs text-red-600">{updatePriceError}</span>
              )}
              {updatePriceSuccess && changedRows.length === 0 && (
                <span className="text-xs text-emerald-600">Prices updated</span>
              )}
              {changedRows.length > 0 && (
                <Button
                  type="button"
                  onClick={handleUpdatePrice}
                  disabled={updatePriceLoading}
                  className="h-8 px-4 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                >
                  {updatePriceLoading ? "Updating…" : `Update Price (${changedRows.length})`}
                </Button>
              )}
              <Button
                type="button"
                onClick={handleShow}
                disabled={batchPriceListLoading || updatePriceLoading}
                className="h-8 px-4 text-xs font-semibold bg-[#004687] text-white hover:bg-[#003a70] cursor-pointer"
              >
                {batchPriceListLoading ? "Loading…" : "Show"}
              </Button>
            </div>
          </div>
        </div>

        {/* Price list */}
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loadingLabel="Loading prices…"
          pageSize={ROWS_PER_PAGE}
        />
      </div>
    </div>
  );
};

export default Priceeditor;
