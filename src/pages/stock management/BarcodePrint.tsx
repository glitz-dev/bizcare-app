"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Barcode, Check, ChevronsUpDown, Printer, RotateCcw, Search, X } from "lucide-react";
import type { Column } from "react-data-grid";

import type { AppDispatch, RootState } from "@/store";
import {
  fetchItemCategoriesStartWith,
  fetchItemTypesStartWith,
  fetchBarcodeDetails,
  clearBarcodeDetails,
} from "../../store/features/inventory/stockManagement/barcodeprintSlice";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { PageHeader } from "@/common/PageHeader";
import { DataTable, FilterHeader } from "@/common/DataTable";

const PAGE_SIZE = 50;

// TODO: fill from the print-module API when it is available
const PRINT_MODULES: string[] = [];

// ─── Shared styles ────────────────────────────────────────────────────────────
const textCell = "text-[12px] text-slate-600 dark:text-slate-300";
const labelCls =
  "text-[10px] font-semibold text-slate-400 uppercase tracking-widest dark:text-slate-400";
const primaryBtnCls =
  "h-8 px-4 bg-[#004687] hover:bg-[#003a70] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]";

// ─── Searchable select ────────────────────────────────────────────────────────
function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <label className={labelCls}>{label}</label>
      <div className="relative">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              role="combobox"
              aria-expanded={open}
              className={cn(
                "flex h-8 w-full items-center justify-between rounded-lg border bg-white px-3 text-sm outline-none transition-all cursor-pointer dark:bg-slate-800",
                open
                  ? "border-[#004687] shadow-[0_0_0_2px_rgba(0,70,135,0.13)] dark:border-sky-400 dark:shadow-[0_0_0_2px_rgba(14,165,233,0.2)]"
                  : "border-slate-200 dark:border-slate-700"
              )}
            >
              <span
                className={cn(
                  "truncate",
                  value ? "text-slate-900 dark:text-slate-200" : "text-slate-500 dark:text-slate-500"
                )}
              >
                {value || placeholder}
              </span>
              <ChevronsUpDown size={14} className="shrink-0 text-slate-400 dark:text-slate-500" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-[var(--radix-popover-trigger-width)] min-w-[180px] p-0 dark:bg-slate-900 dark:border-slate-700"
          >
            <Command className="dark:bg-slate-900">
              <CommandInput
                placeholder="Search..."
                className="h-8 text-sm dark:text-slate-200 dark:placeholder:text-slate-500"
              />
              <CommandList>
                <CommandEmpty className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                  No results found.
                </CommandEmpty>
                <CommandGroup>
                  {options.map((opt) => (
                    <CommandItem
                      key={opt}
                      value={opt}
                      onSelect={() => {
                        onChange(opt);
                        setOpen(false);
                      }}
                      className="text-sm cursor-pointer text-slate-700 dark:text-slate-200 dark:data-[selected=true]:bg-slate-800"
                    >
                      <Check
                        size={14}
                        className={cn(
                          "mr-2 text-[#004687] dark:text-blue-400",
                          value === opt ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {opt}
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
            onClick={() => onChange("")}
            className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 cursor-pointer"
          >
            <X size={12} />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface BarcodeRow {
  BatchID: number;
  ItemID: number;
  ItemCode: string;
  ItemName: string;
  BatchNo: string;
  BarCode: string;
  NewBarCode: string;
  MRP: string;
  Rate: string;
  NoOfPrint: string;
}

interface RowEdit {
  NewBarCode?: string;
  NoOfPrint?: string;
}

const cellInputCls =
  "h-7 text-xs border-slate-200 rounded-md px-2 bg-white text-slate-700 placeholder:text-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:placeholder:text-slate-500 dark:[color-scheme:dark]";

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Barcodeprint() {
  const dispatch = useDispatch<AppDispatch>();
  const {
    itemCategories,
    itemCategoriesLoading,
    itemCategoriesError,
    itemTypes,
    itemTypesLoading,
    itemTypesError,
    barcodeDetails,
    barcodeDetailsLoading,
    barcodeDetailsError,
  } = useSelector((state: RootState) => state.barcodePrint);

  const [category, setCategory] = useState("");
  const [itemType, setItemType] = useState("");
  const [printModule, setPrintModule] = useState("");
  const [edits, setEdits] = useState<Record<number, RowEdit>>({}); // keyed by BatchID

  const fetchedRef = useRef(false);
  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    dispatch(fetchItemCategoriesStartWith());
    dispatch(fetchItemTypesStartWith());
    return () => {
      dispatch(clearBarcodeDetails());
    };
  }, [dispatch]);

  useEffect(() => {
    if (itemCategoriesError) toast.error(itemCategoriesError);
  }, [itemCategoriesError]);
  useEffect(() => {
    if (itemTypesError) toast.error(itemTypesError);
  }, [itemTypesError]);
  useEffect(() => {
    if (barcodeDetailsError) toast.error(barcodeDetailsError);
  }, [barcodeDetailsError]);

  const categoryOptions = useMemo(
    () => itemCategories.map((c: any) => c.CategoryName),
    [itemCategories]
  );
  const itemTypeOptions = useMemo(() => itemTypes.map((t: any) => t.ItemType), [itemTypes]);

  const handleShow = async () => {
    const categoryId = itemCategories.find((c: any) => c.CategoryName === category)?.CategoryID;
    const itemTypeId = itemTypes.find((t: any) => t.ItemType === itemType)?.ItemTypeID;
    if (categoryId == null) return void toast.error("Select a category.");
    if (itemTypeId == null) return void toast.error("Select an item type.");

    setEdits({});
    try {
      const list = await dispatch(fetchBarcodeDetails({ categoryId, itemTypeId })).unwrap();
      if (list.length === 0) toast.info("No items found for the selected filters.");
    } catch {
      // error toast is shown by the barcodeDetailsError effect
    }
  };

  const handleClear = () => {
    setCategory("");
    setItemType("");
    setPrintModule("");
    setEdits({});
    dispatch(clearBarcodeDetails());
  };

  const setEdit = (batchId: number, patch: RowEdit) =>
    setEdits((prev) => ({ ...prev, [batchId]: { ...prev[batchId], ...patch } }));

  const rows: BarcodeRow[] = useMemo(
    () =>
      barcodeDetails.map((i: any) => ({
        BatchID: i.BatchID,
        ItemID: i.ItemId,
        ItemCode: i.ItemCode ?? "",
        ItemName: i.ItemName,
        BatchNo: i.BatchNo ?? "",
        BarCode: i.BarCode ?? "",
        NewBarCode: edits[i.BatchID]?.NewBarCode ?? i.NewBarcode ?? "",
        MRP: i.Mrp == null ? "" : i.Mrp.toFixed(2),
        Rate: i.SalesRate == null ? "" : i.SalesRate.toFixed(2),
        NoOfPrint: edits[i.BatchID]?.NoOfPrint ?? "",
      })),
    [barcodeDetails, edits]
  );

  const handlePrint = () => {
    if (!printModule) return void toast.error("Select a print module.");
    const toPrint = rows.filter((r) => Number(r.NoOfPrint) > 0);
    if (toPrint.length === 0) return void toast.error("Enter No. of Print for at least one item.");
    // TODO: send `toPrint` to the barcode print API with the selected print module
    toast.info("Barcode print API is not connected yet.");
  };

  const filterHeader = (props: any) => (
    <FilterHeader
      column={props.column}
      filterValue={props.filterValue ?? ""}
      onFilterChange={props.onFilterChange ?? (() => {})}
    />
  );

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "ItemCode",
        name: "Code",
        width: 130,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }: { row: BarcodeRow }) => (
          <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-sky-400">
            {row.ItemCode}
          </span>
        ),
      },
      {
        key: "ItemName",
        name: "Item",
        width: 260,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }: { row: BarcodeRow }) => <span className={textCell}>{row.ItemName}</span>,
      },
      {
        key: "BatchNo",
        name: "Batch",
        width: 120,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }: { row: BarcodeRow }) => <span className={textCell}>{row.BatchNo}</span>,
      },
      {
        key: "BarCode",
        name: "BarCode",
        width: 200,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }: { row: BarcodeRow }) => <span className={textCell}>{row.BarCode}</span>,
      },
      {
        key: "NewBarCode",
        name: "New BarCode",
        width: 200,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }: { row: BarcodeRow }) => (
          <Input
            value={row.NewBarCode}
            onChange={(e) => setEdit(row.BatchID, { NewBarCode: e.target.value })}
            placeholder="New BarCode"
            className={cellInputCls}
          />
        ),
      },
      {
        key: "MRP",
        name: "MRP",
        width: 100,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }: { row: BarcodeRow }) => (
          <span className={cn(textCell, "tabular-nums")}>{row.MRP}</span>
        ),
      },
      {
        key: "Rate",
        name: "Rate",
        width: 110,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }: { row: BarcodeRow }) => (
          <span className={cn(textCell, "tabular-nums")}>{row.Rate}</span>
        ),
      },
      {
        key: "NoOfPrint",
        name: "No. of Print",
        width: 130,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }: { row: BarcodeRow }) => (
          <Input
            type="number"
            min={0}
            value={row.NoOfPrint}
            onChange={(e) => setEdit(row.BatchID, { NoOfPrint: e.target.value })}
            placeholder="0"
            className={cellInputCls}
          />
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <>
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <PageHeader
        title="BARCODE PRINT"
        subtitle="Bizcare ERP — Inventory"
        icon={<Barcode size={16} className="text-white" />}
        showCreateButton={false}
      />

      <div className="min-h-screen bg-slate-50 p-6 space-y-6 min-w-0 dark:bg-[#0d1117]">
        {/* ── Filters ──────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3 space-y-3 dark:bg-slate-900 dark:border-slate-800">
          <div className="grid gap-3 items-end" style={{ gridTemplateColumns: "1fr 1fr auto" }}>
            <SelectField
              label="Category"
              value={category}
              onChange={setCategory}
              options={categoryOptions}
              placeholder={itemCategoriesLoading ? "Loading..." : "Select Category"}
            />
            <SelectField
              label="Item Type"
              value={itemType}
              onChange={setItemType}
              options={itemTypeOptions}
              placeholder={itemTypesLoading ? "Loading..." : "Select Item Type"}
            />
            <div className="flex items-center gap-2">
              <Button onClick={handleShow} disabled={barcodeDetailsLoading} className={primaryBtnCls}>
                <Search size={12} /> Show
              </Button>
              <Button
                variant="outline"
                onClick={handleClear}
                className="h-8 px-4 text-xs font-semibold rounded-lg gap-1.5 border-amber-300 text-amber-600 hover:bg-amber-50 cursor-pointer dark:bg-transparent dark:border-amber-400/50 dark:text-amber-400 dark:hover:bg-amber-400/10"
              >
                <RotateCcw size={12} /> Clear
              </Button>
            </div>
          </div>

          <div className="grid gap-3 items-end" style={{ gridTemplateColumns: "1fr 1fr auto" }}>
            <SelectField
              label="Print Module"
              value={printModule}
              onChange={setPrintModule}
              options={PRINT_MODULES}
              placeholder="Select Print Module"
            />
            <div />
            <Button onClick={handlePrint} className={primaryBtnCls}>
              <Printer size={12} /> Print
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {/* ── Results summary ──────────────────────────────────────── */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Barcode Details
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {rows.length} {rows.length === 1 ? "record" : "records"}
            </span>
          </div>

          {/* ── Data Table ───────────────────────────────────────────── */}
          <DataTable
            columns={columns}
            rows={rows}
            rowKey="BatchID"
            loading={barcodeDetailsLoading}
            loadingLabel="Loading barcode details…"
            pageSize={PAGE_SIZE}
            rowHeight={40}
            headerRowHeight={60}
          />
        </div>
      </div>
    </>
  );
}
