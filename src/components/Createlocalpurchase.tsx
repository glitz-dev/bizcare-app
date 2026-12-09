"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Check, ChevronsUpDown, Plus, ShoppingCart, Trash2, X } from "lucide-react";

import type { AppDispatch, RootState } from "@/store";
import {
  fetchDocumentStartWith,
  fetchPaymentTypes,
  fetchGstTypes,
  fetchDefaultStore,
  fetchUserTableColumn,
  fetchInvoiceTaxTypes,
  fetchStoreStartWith,
  fetchSuppliers,
  fetchAccountHeads,
  fetchOpeningStockItems,
  fetchItemTaxDetails,
  fetchItemSpecifications,
  saveLocalPurchase,
  fetchSelectedPurchase,
  updateLocalPurchase,
  clearSelectedPurchase,
  type DocumentStartWithItem,
  type ItemSpecificationItem,
  type SaveLocalPurchaseDetail,
  type SaveLocalPurchasePayload,
  type TableColumnItem,
  type UpdateLocalPurchaseDetail,
  type UpdateLocalPurchasePayload,
} from "@/store/features/inventory/procurement/localpurchaseSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/common/PageHeader";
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

// ─── Searchable select ────────────────────────────────────────────────────────
interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  size?: "md" | "sm";
}

function SearchableSelect({
  value,
  onChange,
  options,
  placeholder,
  size = "md",
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const height = size === "sm" ? "h-7" : "h-8";

  return (
    <div className="relative">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            role="combobox"
            aria-expanded={open}
            className={`flex ${height} w-full items-center justify-between rounded-lg border border-slate-200 bg-white pl-3 pr-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#004687]/30 dark:border-[#30363d] dark:bg-[#0d1117] dark:focus-visible:ring-[#58a6ff]/30`}
          >
            <span className={`truncate ${value ? "text-slate-900 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"}`}>
              {value || placeholder}
            </span>
            <ChevronsUpDown size={13} className="shrink-0 text-slate-400 dark:text-slate-500" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-[180px] p-0 dark:bg-[#161b22] dark:border-[#30363d]"
        >
          <Command>
            <CommandInput placeholder="Search..." className="h-8 text-sm dark:text-slate-200" />
            <CommandList>
              <CommandEmpty className="py-6 text-center text-xs text-slate-400">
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
                    className="text-sm dark:text-slate-200"
                  >
                    <Check
                      size={14}
                      className={`mr-2 ${value === opt ? "opacity-100 text-[#004687] dark:text-[#58a6ff]" : "opacity-0"}`}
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
          aria-label="Clear"
          onClick={() => onChange("")}
          className="absolute right-7 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

// ─── Field wrapper ────────────────────────────────────────────────────────────
function Field({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputCls = "h-8 text-sm border-slate-200 rounded-lg w-full dark:bg-[#0d1117] dark:border-[#30363d] dark:text-slate-200 dark:placeholder:text-slate-600 dark:focus-visible:ring-[#58a6ff]/30 dark:[color-scheme:dark]";
const cellInputCls = "h-7 text-xs border-slate-200 rounded-md px-2 dark:bg-[#0d1117] dark:border-[#30363d] dark:text-slate-200 dark:placeholder:text-slate-600 dark:focus-visible:ring-[#58a6ff]/30";

// ─── Line items ───────────────────────────────────────────────────────────────
// Columns come from GetUserTableColumn (PurchaseTbl); each row stores its cell
// values keyed by the API's ColumnName.
interface LineRow {
  id: number;
  values: Record<string, string>;
  specs?: ItemSpecificationItem[];
}

const newRow = (id: number): LineRow => ({ id, values: {} });

const num = (v?: string) => (!v || isNaN(Number(v)) ? 0 : Number(v));

type Cells = Record<string, string>;
const grossAmount = (v: Cells) => num(v.Qty) * num(v.PRate);
const discountAmount = (v: Cells) => (grossAmount(v) * num(v.DiscountPercentage)) / 100;
const netPRate = (v: Cells) => num(v.PRate) * (1 - num(v.DiscountPercentage) / 100);
const lineAmount = (v: Cells) => grossAmount(v) - discountAmount(v);

// Read-only columns derived from other cells
const COMPUTED: Record<string, (v: Cells) => number> = {
  GrossAmount: grossAmount,
  DiscountAmount: discountAmount,
  NetPRate: netPRate,
  Amt: lineAmount,
};

const NUMERIC_COLUMNS = new Set([
  "Qty", "POQty", "PRate", "SRate", "MRP", "DiscountPercentage", "TaxPercentage", "TaxRate",
  "SGST", "CGST", "IGST", "UTGST", "VAT", "CESS",
  "SGSTAmt", "CGSTAmt", "IGSTAmt", "UTGSTAmt", "VATAmt", "CESSAmt",
]);

const PINNED_COLUMNS = ["Slno", "Options"];

// ─── Prefill: match grid columns to item fields by loose name ────────────────
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Columns the user types or that are calculated — never prefilled
const NO_PREFILL = new Set([
  "Slno", "Options", "ItemName", "Qty", "POQty", "PRate", "SRate", "MRP", "DiscountPercentage",
  ...Object.keys(COMPUTED),
]);

// Column name (normalised) -> item field, for names that differ from the API
const PREFILL_ALIASES: Record<string, string> = {
  taxpercentage: "TaxValue",
  taxrate: "TaxValue",
  gst: "TaxValue",
  punit: "PurchaseUnit",
  unit: "PurchaseUnit",
  uom: "PurchaseUnitMultiplier",
  code: "ItemCode",
};

const prefillFromItem = (
  cols: { name: string; label: string }[],
  source: Record<string, unknown>
): Cells => {
  const keys = Object.keys(source);
  const out: Cells = {};
  // Exact response keys first, so any matching column fills as before
  keys.forEach((k) => {
    if (k !== "ItemID" && k !== "ItemName") out[k] = source[k] == null ? "" : String(source[k]);
  });
  cols.forEach(({ name, label }) => {
    if (NO_PREFILL.has(name) || /(amt|amount)\s*$/i.test(name) || /(amt|amount)\s*$/i.test(label)) return;
    // Try the column's ColumnName first, then its display label ("P.Unit", "SGST %")
    for (const n of [norm(name), norm(label)]) {
      if (!n) continue;
      const alias = PREFILL_ALIASES[n];
      const key =
        keys.find((k) => norm(k) === n) ??
        (alias && keys.includes(alias) ? alias : undefined) ??
        (n.length >= 4 ? keys.find((k) => norm(k).endsWith(n)) : undefined);
      if (key) {
        out[name] = source[key] == null ? "" : String(source[key]);
        break;
      }
    }
  });
  return out;
};

// ─── Specification column / save helpers ──────────────────────────────────────
const isSpecColumn = (c: { name: string; label: string }) =>
  norm(c.name).startsWith("spec") || norm(c.label) === "specification";

// Cells that must be filled on every item row before saving
const MANDATORY: Record<string, string> = {
  Qty: "Quantity",
  PRate: "Purchase Rate",
  SRate: "Sales Rate",
  MRP: "MRP",
};

const pct = (v?: string) => (v === undefined || v === "" ? null : Number(v));

// Tax split for one line: rates are percents applied on (gross - discount)
const lineTax = (v: Cells) => {
  const taxable = lineAmount(v);
  const amt = (p?: string) => (taxable * num(p)) / 100;
  const sgst = amt(v.SGST);
  const cgst = amt(v.CGST);
  const igst = amt(v.IGST);
  const utgst = amt(v.UTGST);
  const vat = amt(v.VAT);
  const cess = amt(v.CESS);
  return { taxable, sgst, cgst, igst, utgst, vat, cess, total: sgst + cgst + igst + utgst + vat + cess };
};

const dmy = (d: string) => (d ? d.split("-").reverse().join("-") : "");
const isoWithNow = (d: string) =>
  d ? new Date(`${d}T${new Date().toTimeString().slice(0, 8)}`).toISOString() : "";

// ─── Component ────────────────────────────────────────────────────────────────
interface CreatelocalpurchaseProps {
  onClose: () => void;
  purchaseId?: number; // set → edit mode (loads GetSelectedPurchase, saves via UpdateLocalChanges)
}

export function Createlocalpurchase({ onClose, purchaseId }: CreatelocalpurchaseProps) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    documentStartWithList,
    documentStartWithLoading,
    documentStartWithError,
    paymentTypeList,
    paymentTypeLoading,
    paymentTypeError,
    gstTypeList,
    gstTypeLoading,
    gstTypeError,
    defaultStoreList,
    defaultStoreLoading,
    defaultStoreError,
    userTableColumnList,
    userTableColumnLoading,
    userTableColumnError,
    invoiceTaxTypeList,
    invoiceTaxTypeLoading,
    invoiceTaxTypeError,
    storeStartWithList,
    storeStartWithLoading,
    storeStartWithError,
    supplierList,
    supplierLoading,
    supplierError,
    accountHeadList,
    accountHeadLoading,
    accountHeadError,
    openingStockItemList,
    openingStockItemLoading,
    openingStockItemError,
    itemTaxDetailError,
    itemSpecificationError,
    saveLocalPurchaseLoading,
    selectedPurchase,
    selectedPurchaseLoading,
    selectedPurchaseError,
    updateLocalPurchaseLoading,
  } = useSelector((state: RootState) => state.localPurchase);

  const [form, setForm] = useState({
    document: "",
    purchaseNo: "",
    purchaseDate: new Date().toISOString().split("T")[0],
    supplyType: "",
    store: "",
    supplier: "",
    paymentType: "",
    gstType: "",
    accountHead: "",
    supInvoiceNo: "",
    supInvoiceDate: "",
    remarks: "",
  });
  const [rows, setRows] = useState<LineRow[]>([newRow(1)]);

  // ── Load lookups once on mount ──
  const fetchedRef = useRef(false);
  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    dispatch(fetchDocumentStartWith());
    dispatch(fetchPaymentTypes());
    dispatch(fetchGstTypes());
    dispatch(fetchDefaultStore());
    dispatch(fetchUserTableColumn());
    dispatch(fetchStoreStartWith());
    dispatch(fetchSuppliers());
    dispatch(fetchAccountHeads());
    dispatch(fetchOpeningStockItems());
  }, [dispatch]);

  const apiError =
    documentStartWithError ||
    paymentTypeError ||
    gstTypeError ||
    defaultStoreError ||
    userTableColumnError ||
    invoiceTaxTypeError ||
    storeStartWithError ||
    supplierError ||
    accountHeadError ||
    openingStockItemError ||
    itemTaxDetailError ||
    itemSpecificationError ||
    selectedPurchaseError;
  useEffect(() => {
    if (apiError) toast.error(apiError);
  }, [apiError]);

  // ── Document drives Purchase No. and Account Head ──
  const applyDocument = (doc: DocumentStartWithItem) =>
    setForm((prev) => ({
      ...prev,
      document: doc.DocumentName,
      purchaseNo: `${doc.Prefix}-${doc.StartingNo}`,
      accountHead: doc.DebitAccount ?? "",
    }));

  const handleDocumentChange = (name: string) => {
    const doc = documentStartWithList.find((d: any) => d.DocumentName === name);
    if (doc) applyDocument(doc);
    else setForm((prev) => ({ ...prev, document: "", purchaseNo: "", accountHead: "" }));
  };

  // ── Defaults once each lookup arrives ──
  useEffect(() => {
    if (form.document || documentStartWithList.length === 0) return;
    applyDocument(documentStartWithList.find((d: any) => d.SetDefault) ?? documentStartWithList[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentStartWithList]);

  useEffect(() => {
    if (form.paymentType || paymentTypeList.length === 0) return;
    setForm((prev) => ({ ...prev, paymentType: paymentTypeList[0].PaymentTypeName }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentTypeList]);

  useEffect(() => {
    if (form.gstType || gstTypeList.length === 0) return;
    const preferred = gstTypeList.find((g: any) => g.GSTType === "Inclusive") ?? gstTypeList[0];
    setForm((prev) => ({ ...prev, gstType: preferred.GSTType }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gstTypeList]);

  useEffect(() => {
    if (form.store || defaultStoreList.length === 0) return;
    setForm((prev) => ({ ...prev, store: defaultStoreList[0].StoreName }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultStoreList]);

  // Supply Type depends on the selected document's TaxMasterID
  const selectedTaxMasterId = documentStartWithList.find(
    (d: any) => d.DocumentName === form.document
  )?.TaxMasterID;

  useEffect(() => {
    if (selectedTaxMasterId === undefined) return;
    dispatch(fetchInvoiceTaxTypes({ taxMasterId: selectedTaxMasterId }));
  }, [dispatch, selectedTaxMasterId]);

  useEffect(() => {
    if (invoiceTaxTypeList.length === 0) return;
    setForm((prev) =>
      invoiceTaxTypeList.some((t: any) => t.InvoiceTaxType === prev.supplyType)
        ? prev
        : { ...prev, supplyType: invoiceTaxTypeList[0].InvoiceTaxType }
    );
  }, [invoiceTaxTypeList]);

  const documentOptions = documentStartWithList.map((d: any) => d.DocumentName);
  const paymentTypeOptions = paymentTypeList.map((p: any) => p.PaymentTypeName);
  const gstTypeOptions = gstTypeList.map((g: any) => g.GSTType);
  const supplyTypeOptions = invoiceTaxTypeList.map((t: any) => t.InvoiceTaxType);
  const storeOptions = storeStartWithList.map((st: any) => st.StoreName);
  const supplierOptions = supplierList.map((s: any) => s.SupplierName);
  const accountHeadOptions = accountHeadList.map((a: any) => a.HeadName);
  const itemOptions = openingStockItemList.map((i: any) => i.ItemName);

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const ph = (loading: boolean, label: string) => (loading ? "Loading..." : label);

  // ── Items grid ──
  const columns = useMemo(() => {
    const visible = userTableColumnList.filter((c: any) => c.Show);
    const pinned = PINNED_COLUMNS.map((n) => visible.find((c: any) => c.ColumnName === n)).filter(
      (c): c is TableColumnItem => !!c
    );
    const rest = visible.filter((c: any) => !PINNED_COLUMNS.includes(c.ColumnName));
    const cols = [...pinned, ...rest].map((c: any) => ({
      name: c.ColumnName,
      label: c.ColumnDisplayName,
      width: Math.max(parseInt(c.Width, 10) || 100, PINNED_COLUMNS.includes(c.ColumnName) ? 44 : 100),
    }));
    // The API has no Specification column — add one right after Item Name
    const itemIdx = cols.findIndex((c) => c.name === "ItemName");
    if (itemIdx !== -1 && !cols.some(isSpecColumn)) {
      cols.splice(itemIdx + 1, 0, { name: "Specification", label: "Specification", width: 150 });
    }
    return cols;
  }, [userTableColumnList]);

  const tableWidth = columns.reduce((w, c) => w + c.width, 0);

  const updateCell = (id: number, column: string, value: string) =>
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, values: { ...r.values, [column]: value } } : r))
    );

  // Tax rates come from GetItemDetailsWithTaxDetails and depend on the Supply Type
  const invoiceTaxTypeId = invoiceTaxTypeList.find(
    (t: any) => t.InvoiceTaxType === form.supplyType
  )?.InvoiceTaxTypeID;

  const loadItemTax = async (rowId: number, itemID: number, taxTypeId = invoiceTaxTypeId) => {
    if (taxTypeId === undefined) {
      toast.error("Select a Supply Type before choosing items.");
      return;
    }
    try {
      const [tax] = await dispatch(
        fetchItemTaxDetails({ itemID, invoiceTaxTypeId: taxTypeId })
      ).unwrap();
      if (!tax) return;
      setRows((prev) =>
        prev.map((r) => {
          if (r.id !== rowId || r.values.ItemID !== String(itemID)) return r;
          // Item-list fields (Hsn etc.) + tax-detail fields, matched to grid columns
          const listItem = openingStockItemList.find((i: any) => i.ItemID === itemID) ?? {};
          const fetched = prefillFromItem(columns, { ...listItem, ...tax });
          return { ...r, values: { ...r.values, ...fetched } };
        })
      );
    } catch {
      // error is surfaced through itemTaxDetailError toast
    }
  };

  const loadItemSpecs = async (rowId: number, itemID: number) => {
    try {
      const specs = await dispatch(fetchItemSpecifications({ itemID })).unwrap();
      setRows((prev) =>
        prev.map((r) =>
          r.id === rowId && r.values.ItemID === String(itemID) ? { ...r, specs } : r
        )
      );
    } catch {
      // error is surfaced through itemSpecificationError toast
    }
  };

  const handleItemSelect = (rowId: number, name: string) => {
    const item = openingStockItemList.find((i: any) => i.ItemName === name);
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? {
            ...r,
            specs: [],
            values: {
              ...r.values,
              ItemName: name,
              ItemID: item ? String(item.ItemID) : "",
              Spec: "",
              SpecID: "",
            },
          }
          : r
      )
    );
    if (item) {
      loadItemTax(rowId, item.ItemID);
      loadItemSpecs(rowId, item.ItemID);
    }
  };

  const handleSpecSelect = (rowId: number, name: string) => {
    const row = rows.find((r) => r.id === rowId);
    const spec = row?.specs?.find((s) => s.Spec === name);
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? { ...r, values: { ...r.values, Spec: name, SpecID: spec ? String(spec.SpecID) : "" } }
          : r
      )
    );
  };

  // Re-fetch tax for already-selected items when the user changes the Supply Type
  const handleSupplyTypeChange = (name: string) => {
    set("supplyType")(name);
    const id = invoiceTaxTypeList.find((t: any) => t.InvoiceTaxType === name)?.InvoiceTaxTypeID;
    if (id === undefined) return;
    rows.forEach((r) => {
      if (r.values.ItemID) loadItemTax(r.id, Number(r.values.ItemID), id);
    });
  };

  // ── Edit mode: load the purchase, then fill the form and grid once ──
  useEffect(() => {
    if (!purchaseId) return;
    dispatch(fetchSelectedPurchase({ purchaseID: purchaseId }));
    return () => {
      dispatch(clearSelectedPurchase());
    };
  }, [dispatch, purchaseId]);

  const hydratedRef = useRef<number | null>(null);
  useEffect(() => {
    if (!purchaseId || !selectedPurchase || selectedPurchase.PurchaseID !== purchaseId) return;
    if (columns.length === 0 || hydratedRef.current === purchaseId) return;
    hydratedRef.current = purchaseId;
    const sp = selectedPurchase;

    setForm((prev) => ({
      ...prev,
      document: sp.DocumentName,
      purchaseNo: sp.InvoiceNo,
      purchaseDate: sp.InvoiceDate.split("T")[0],
      supplyType: sp.InvoiceTaxType,
      store: sp.StoreName,
      supplier: sp.SupplierName,
      paymentType: sp.PaymentTypeName,
      gstType: sp.GSTType,
      accountHead: sp.DebitHeadName ?? "",
      supInvoiceNo: sp.SupInvoiceNo ?? "",
      supInvoiceDate: sp.SupInvoiceDate ? sp.SupInvoiceDate.split("T")[0] : "",
      remarks: sp.Remarks ?? "",
    }));

    const hydrated: LineRow[] = sp.LstPurchaseDetails.map((d: any, i: number) => {
      // Same keys the item APIs use, so prefillFromItem maps them onto the grid columns
      const src = {
        ItemCode: d.ItemCode,
        PurchaseUnit: d.ItemUnitName ?? d.PurchaseUnit,
        PurchaseUnitID: d.PurchaseUnitID,
        StockTypeID: d.StockTypeID,
        UnitMultiplier: d.UnitMultiplier,
        PurchaseUnitMultiplier: d.UnitMultiplier,
        TaxValue: d.TaxPercentage,
        SGST: d.SGSTPer,
        CGST: d.CGSTPer,
        IGST: d.IGSTPer,
        UTGST: d.UTGSTPer,
        CESS: d.CESSPer,
        VAT: d.VATPer,
      };
      return {
        id: i + 1,
        specs: [],
        values: {
          ...prefillFromItem(columns, src),
          ItemID: String(d.ItemID),
          ItemName: d.ItemName,
          Qty: String(d.Quantity),
          PRate: String(d.PurchaseRate),
          SRate: String(d.SalesRate),
          MRP: String(d.MRP),
          DiscountPercentage: String(d.DiscountPercentage ?? 0),
          Spec: d.Spec ?? "",
          SpecID: d.SpecID == null ? "" : String(d.SpecID),
          DetailID: String(d.PurchaseID),
          PurchaseMasterID: String(d.PurchaseMasterID ?? 0),
        },
      };
    });
    setRows(hydrated.length ? hydrated : [newRow(1)]);
    hydrated.forEach((r) => loadItemSpecs(r.id, Number(r.values.ItemID)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchaseId, selectedPurchase, columns]);

  const addRow = () =>
    setRows((prev) => [...prev, newRow(Math.max(0, ...prev.map((r) => r.id)) + 1)]);

  const removeRow = (id: number) =>
    setRows((prev) => (prev.length === 1 ? [newRow(1)] : prev.filter((r) => r.id !== id)));

  const netAmount = useMemo(
    () => rows.reduce((sum, r) => sum + lineAmount(r.values), 0),
    [rows]
  );

  const handleClear = () => {
    setForm((prev) => ({
      ...prev,
      supplier: "",
      supInvoiceNo: "",
      supInvoiceDate: "",
      remarks: "",
    }));
    setRows([newRow(1)]);
  };

  const handleSubmit = async () => {
    const doc: any = documentStartWithList.find((d: any) => d.DocumentName === form.document);
    const supplier: any = supplierList.find((s: any) => s.SupplierName === form.supplier);
    const paymentType: any = paymentTypeList.find((p: any) => p.PaymentTypeName === form.paymentType);
    const gstType: any = gstTypeList.find((g: any) => g.GSTType === form.gstType);
    const store: any =
      storeStartWithList.find((s: any) => s.StoreName === form.store) ??
      defaultStoreList.find((s: any) => s.StoreName === form.store);
    const accountHead: any = accountHeadList.find((a: any) => a.HeadName === form.accountHead);

    if (!doc) return void toast.error("Select a document.");
    if (invoiceTaxTypeId === undefined) return void toast.error("Select a supply type.");
    if (!store) return void toast.error("Select a store.");
    if (!supplier) return void toast.error("Select a supplier.");
    if (!paymentType) return void toast.error("Select a payment type.");
    if (!gstType) return void toast.error("Select a GST type.");

    // Item rows: skip untouched rows, require item + mandatory cells on the rest
    if (!rows.some((r) => Object.keys(r.values).length > 0)) {
      return void toast.error("Add at least one item.");
    }
    for (let i = 0; i < rows.length; i++) {
      const v = rows[i].values;
      if (Object.keys(v).length === 0) continue;
      if (!v.ItemID) return void toast.error(`Row ${i + 1}: select an item.`);
      const missing = Object.keys(MANDATORY).filter(
        (k) => !v[k]?.trim() || (k === "Qty" && num(v[k]) <= 0)
      );
      if (missing.length) {
        return void toast.error(`Row ${i + 1}: ${missing.map((k) => MANDATORY[k]).join(", ")} required.`);
      }
    }

    const invoiceNo = form.purchaseNo;
    const label = `${new Date().toString()} # ${invoiceNo}`;
    const itemRows = rows.filter((r) => r.values.ItemID);

    const details: SaveLocalPurchaseDetail[] = itemRows.map(({ values: v }) => {
      const t = lineTax(v);
      const qty = num(v.Qty);
      const amount = t.taxable + t.total;
      return {
        Amount: amount.toFixed(3),
        CESSAmt: t.cess.toFixed(4),
        CESSPer: pct(v.CESS),
        CGSTAmt: t.cgst.toFixed(4),
        CGSTPer: pct(v.CGST),
        DiscountAmount: discountAmount(v).toFixed(3),
        DiscountPercentage: num(v.DiscountPercentage),
        GrossAmount: grossAmount(v),
        IGSTAmt: t.igst.toFixed(4),
        IGSTPer: pct(v.IGST),
        ItemCode: v.ItemCode || null,
        ItemID: Number(v.ItemID),
        ItemName: v.ItemName,
        Label: label,
        Mrp: v.MRP,
        NetPRate: (qty ? amount / qty : 0).toFixed(3),
        OrderedQty: 0,
        PurchaseRate: num(v.PRate).toFixed(3),
        PurchaseRateCalc: num(v.PRate),
        PurchaseUnit: v.PurchaseUnit ?? "",
        PurchaseUnitID: Number(v.PurchaseUnitID) || 0,
        Quantity: v.Qty,
        SGSTAmt: t.sgst.toFixed(4),
        SGSTPer: pct(v.SGST),
        SalesRate: v.SRate,
        StockTypeID: Number(v.StockTypeID) || 1,
        StoreID: store.StoreID,
        TDSAmt: 0,
        TaxPercentage: num(v.TaxValue),
        TaxRate: t.total.toFixed(3),
        UTGSTAmt: t.utgst.toFixed(4),
        UTGSTPer: pct(v.UTGST),
        UnitMultiplier: Number(v.UnitMultiplier) || 1,
        VATAmt: t.vat.toFixed(4),
      };
    });

    const sum = (pick: (v: Cells) => number) => itemRows.reduce((s, r) => s + pick(r.values), 0);
    const gross = sum(grossAmount);
    const discount = sum(discountAmount);
    const tax = sum((v) => lineTax(v).total);
    const netTotal = gross - discount + tax;
    const netAmount = Math.round(netTotal);

    const payload: SaveLocalPurchasePayload = {
      BillwiseDiscountAmt: "0.000",
      BillwiseDiscountPer: 0,
      ChequeDate: null,
      DebitHeadID: accountHead?.HeadID ?? doc.DebitHeadID,
      DebitHeadName: accountHead?.HeadName ?? doc.DebitAccount ?? "",
      DocumentID: doc.DocumentID,
      DocumentName: doc.DocumentName,
      GSTType: gstType.GSTType,
      GSTTypeID: gstType.GSTTypeID,
      GrossAmount: gross.toFixed(3),
      InvoiceDate: isoWithNow(form.purchaseDate),
      InvoiceDateStr: dmy(form.purchaseDate),
      InvoiceNo: invoiceNo,
      InvoiceTaxType: form.supplyType,
      InvoiceTaxTypeID: invoiceTaxTypeId,
      InvoiceTypeID: 1,
      IsGST: doc.IsGST,
      LocalPurchaseShow: true,
      LstPurchaseDetails: details,
      NetAmount: netAmount,
      NetTotal: netTotal.toFixed(3),
      OtherAdditionalAmount: "0.000",
      OtherDeductionAmount: "0.000",
      PaymentTypeID: paymentType.PaymentTypeID,
      PaymentTypeName: paymentType.PaymentTypeName,
      PreNetAmount: netTotal.toFixed(3),
      RoundOffAmount: (netAmount - netTotal).toFixed(3),
      ServiceBillShow: false,
      StoreID: store.StoreID,
      StoreName: store.StoreName,
      SupInvoiceDate: isoWithNow(form.supInvoiceDate),
      SupInvoiceDateStr: dmy(form.supInvoiceDate),
      SupInvoiceNo: form.supInvoiceNo,
      SupplierID: supplier.SupplierID,
      SupplierName: supplier.SupplierName,
      TaxAmountHead: "GST Amt",
      TaxMasterID: doc.TaxMasterID,
      TaxPercHead: "GST %",
      TotalCESSAmt: sum((v) => lineTax(v).cess),
      TotalCGSTAmt: sum((v) => lineTax(v).cgst),
      TotalDiscount: discount.toFixed(3),
      TotalIGSTAmt: sum((v) => lineTax(v).igst),
      TotalQuantity: sum((v) => num(v.Qty)).toFixed(3),
      TotalSGSTAmt: sum((v) => lineTax(v).sgst),
      TotalTDS: "0.000",
      TotalTDSAmt: 0,
      TotalTax: tax.toFixed(3),
      TotalUTGSTAmt: sum((v) => lineTax(v).utgst),
      TotalVATAmount: sum((v) => lineTax(v).vat),
    };

    // Edit mode: send the loaded purchase back with the edited values on top
    if (purchaseId && selectedPurchase) {
      const updateDetails = details.map((d, i) => {
        const v = itemRows[i].values;
        const orig = selectedPurchase.LstPurchaseDetails.find(
          (o: any) => o.PurchaseID === Number(v.DetailID)
        );
        return {
          ...orig,
          ...d,
          PurchaseID: Number(v.DetailID) || 0,
          PurchaseMasterID: Number(v.PurchaseMasterID) || 0,
          SpecID: v.SpecID ? Number(v.SpecID) : null,
          Spec: v.Spec || null,
        } as UpdateLocalPurchaseDetail;
      });
      const updatePayload: UpdateLocalPurchasePayload = {
        ...selectedPurchase,
        ...payload,
        Remarks: form.remarks || null,
        PurchaseID: purchaseId,
        LstPurchaseDetails: updateDetails,
      };
      try {
        await dispatch(updateLocalPurchase({ payload: updatePayload })).unwrap();
        toast.success(`Local purchase ${invoiceNo} updated successfully.`);
        onClose();
      } catch (err) {
        toast.error(typeof err === "string" ? err : "Failed to update local purchase.");
      }
      return;
    }

    try {
      const result = await dispatch(saveLocalPurchase({ payload })).unwrap();
      toast.success(`Local purchase ${result.invoiceNo ?? invoiceNo} saved successfully.`);
      handleClear();
      // Pull the next Purchase No. for the same document
      const docs = await dispatch(fetchDocumentStartWith()).unwrap();
      const next = docs.find((d: any) => d.DocumentName === form.document);
      if (next) applyDocument(next);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save local purchase.");
    }
  };

  const renderCell = (column: { name: string; label: string }, row: LineRow, idx: number) => {
    const v = row.values;
    if (column.name === "Slno") {
      return <span className="text-slate-500 dark:text-slate-400 font-medium">{idx + 1}</span>;
    }
    if (column.name === "Options") {
      return (
        <button
          type="button"
          aria-label="Remove row"
          onClick={() => removeRow(row.id)}
          className="h-7 w-7 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer"
        >
          <Trash2 size={13} />
        </button>
      );
    }
    if (column.name === "ItemName") {
      return (
        <SearchableSelect
          size="sm"
          value={v.ItemName ?? ""}
          onChange={(val) => handleItemSelect(row.id, val)}
          options={itemOptions}
          placeholder={ph(openingStockItemLoading, "Select Item")}
        />
      );
    }
    if (isSpecColumn(column)) {
      return (
        <SearchableSelect
          size="sm"
          value={v.Spec ?? ""}
          onChange={(val) => handleSpecSelect(row.id, val)}
          options={(row.specs ?? []).map((s) => s.Spec)}
          placeholder={v.ItemID ? "Select Spec" : "Select item first"}
        />
      );
    }
    const computed = COMPUTED[column.name];
    if (computed) {
      return <span className="block text-right text-slate-600 dark:text-slate-300">{computed(v).toFixed(2)}</span>;
    }
    return (
      <Input
        type={NUMERIC_COLUMNS.has(column.name) ? "number" : "text"}
        value={v[column.name] ?? ""}
        onChange={(e) => updateCell(row.id, column.name, e.target.value)}
        placeholder={column.label}
        className={cellInputCls}
      />
    );
  };

  return (
    <>
      <PageHeader
        title="Local Purchase"
        subtitle="Bizcare ERP · Procurement"
        icon={<ShoppingCart size={16} className="text-white" />}
        createButtonLabel="Local Purchase Details"
        onCreateClick={onClose}
      />
      <div className="p-4 space-y-3 min-w-0">
        {purchaseId && selectedPurchaseLoading && (
          <div className="text-xs text-slate-400">Loading purchase…</div>
        )}
        {/* Header fields */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-4 space-y-3 dark:bg-[#161b22] dark:border-[#30363d]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Field label="Document">
              <SearchableSelect value={form.document} onChange={handleDocumentChange} options={documentOptions} placeholder={ph(documentStartWithLoading, "Select Document")} />
            </Field>
            <Field label="Purchase No.">
              <Input value={form.purchaseNo} readOnly className={`${inputCls} bg-slate-50 text-slate-600 dark:read-only:bg-[#1c2432] dark:read-only:text-slate-400`} />
            </Field>
            <Field label="Purchase Date">
              <Input type="date" value={form.purchaseDate} onChange={(e) => set("purchaseDate")(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Supply Type">
              <SearchableSelect value={form.supplyType} onChange={handleSupplyTypeChange} options={supplyTypeOptions} placeholder={ph(invoiceTaxTypeLoading, "Select Supply Type")} />
            </Field>
            <Field label="Store">
              <SearchableSelect value={form.store} onChange={set("store")} options={storeOptions} placeholder={ph(defaultStoreLoading || storeStartWithLoading, "Select Store")} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Field label="Supplier" className="lg:col-span-2">
              <SearchableSelect value={form.supplier} onChange={set("supplier")} options={supplierOptions} placeholder={ph(supplierLoading, "Select Supplier")} />
            </Field>
            <Field label="Payment Type">
              <SearchableSelect value={form.paymentType} onChange={set("paymentType")} options={paymentTypeOptions} placeholder={ph(paymentTypeLoading, "Select Payment Type")} />
            </Field>
            <Field label="GST Type">
              <SearchableSelect value={form.gstType} onChange={set("gstType")} options={gstTypeOptions} placeholder={ph(gstTypeLoading, "Select GST Type")} />
            </Field>
            <Field label="Account Head">
              <SearchableSelect value={form.accountHead} onChange={set("accountHead")} options={accountHeadOptions} placeholder={ph(documentStartWithLoading || accountHeadLoading, "Select Account Head")} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Field label="Sup Invoice No.">
              <Input value={form.supInvoiceNo} onChange={(e) => set("supInvoiceNo")(e.target.value)} placeholder="Sup Invoice No." className={inputCls} />
            </Field>
            <Field label="Sup Invoice Date">
              <Input type="date" value={form.supInvoiceDate} onChange={(e) => set("supInvoiceDate")(e.target.value)} className={inputCls} />
            </Field>
          </div>
        </div>

        {/* Line items */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden dark:bg-[#161b22] dark:border-[#30363d]">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 dark:border-[#30363d]">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Items</span>
            <Button
              type="button"
              variant="outline"
              onClick={addRow}
              className="h-7 px-2.5 text-xs rounded-lg gap-1 border-slate-200 text-[#004687] dark:border-[#30363d] dark:text-[#58a6ff] dark:hover:bg-[#58a6ff]/15 cursor-pointer"
            >
              <Plus size={12} /> Add Row
            </Button>
          </div>

          {userTableColumnLoading ? (
            <div className="py-10 text-center text-xs text-slate-400">Loading item columns…</div>
          ) : columns.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Item columns are unavailable.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="border-collapse text-xs" style={{ width: tableWidth, minWidth: "100%" }}>
                <thead>
                  <tr className="bg-[#004687] dark:bg-gradient-to-r dark:from-[#58a6ff] dark:via-[#58a6ff] dark:to-[#79b8ff]">
                    {columns.map((c) => (
                      <th
                        key={c.name}
                        className={`px-2 py-2.5 text-white dark:text-[#0d1117] font-semibold text-[11px] uppercase tracking-wider whitespace-nowrap ${COMPUTED[c.name] ? "text-right" : "text-left"}`}
                        style={{ width: c.width, borderRight: "1px solid rgba(255,255,255,0.15)" }}
                      >
                        {c.name === "Options" ? "" : c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={`border-b border-slate-200 dark:border-[#30363d] ${idx % 2 === 0 ? "bg-white dark:bg-[#161b22]" : "bg-slate-50 dark:bg-[#0d1117]"
                        }`}
                    >
                      {columns.map((c) => (
                        <td key={c.name} className="px-1 py-1.5">
                          {renderCell(c, row, idx)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Remarks + Net amount */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end px-4 py-4 border-t border-slate-100 dark:border-[#30363d]">
            <Field label="Remarks">
              <textarea
                value={form.remarks}
                onChange={(e) => set("remarks")(e.target.value)}
                placeholder="Enter Remarks, If Any"
                rows={3}
                className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#004687]/30 dark:bg-[#0d1117] dark:border-[#30363d] dark:text-slate-200 dark:placeholder:text-slate-600 dark:focus-visible:ring-[#58a6ff]/30"
              />
            </Field>
            <div className="flex items-center justify-end gap-6">
              <span className="text-sm font-semibold text-[#004687] dark:text-[#58a6ff]">Net Amount</span>
              <span className="text-2xl font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                {netAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-slate-100 dark:border-[#30363d]">
            {!purchaseId && (
              <Button
                type="button"
                variant="outline"
                onClick={handleClear}
                className="h-8 px-4 text-xs font-semibold rounded-lg border-amber-300 text-amber-600 hover:bg-amber-50 dark:border-amber-500/40 dark:text-amber-400 dark:hover:bg-amber-500/10 cursor-pointer"
              >
                Clear
              </Button>
            )}
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={saveLocalPurchaseLoading || updateLocalPurchaseLoading || (!!purchaseId && !selectedPurchase)}
              className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] text-white dark:bg-[#58a6ff] dark:hover:bg-[#79b8ff] dark:text-[#0d1117] text-xs font-semibold rounded-lg shadow-none cursor-pointer"
            >
              {purchaseId
                ? updateLocalPurchaseLoading ? "Updating..." : "Update"
                : saveLocalPurchaseLoading ? "Saving..." : "Submit"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
