"use client";

import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import { 
  fetchDocumentMasters, 
  fetchDefaultStore,
  fetchBranchStoreStartWith,
  fetchStoreStartWith,
  fetchItemDetailsForOpeningStock,
  fetchBatchDetails,
  saveItemTransferRequest,
  clearSaveTransferRequestStatus,
  fetchSelectedTransferRequest,
  clearSelectedTransferRequest,
} from "../store/features/inventory/stockManagement/itemTransferRequestSlice";
import {
  FileText,
  Hash,
  Calendar,
  Plus,
  Trash2,
  ArrowLeftRight,
  Store,
  GitBranch,
  CalendarDays,
  StickyNote,
  Tag,
  Package,
  Boxes,
  RefreshCw,
  Save,
  Check,
  ChevronsUpDown,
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
import { toast } from "sonner";
import { PageHeader } from "@/common/PageHeader";

// ─── Types ─────────────────────────────────────────────────────────────────────
type TransferLineItem = {
  id: number;
  barcode: string;
  itemCode: string;
  item: string;     // holds selected ItemCode value for combobox
  itemName: string; // holds resolved ItemName for payload
  itemId: number;   // holds resolved ItemID for payload
  batchId: number;  // holds resolved BatchID for payload
  stock: string;
  quantity: string;
  // Edit mode only: preserved from GetSelectedTransferRequest so the update maps to the same detail row
  tId?: number;
  stockTypeId?: number;
  unitId?: number;
  unitMultiplier?: number;
};

function makeEmptyRow(id: number): TransferLineItem {
  return { id, barcode: "", itemCode: "", item: "", itemName: "", itemId: 0, batchId: 0, stock: "", quantity: "" };
}

function getTodayISO(): string {
  return new Date().toISOString().split("T")[0];
}

// ─── Sub-components ────────────────────────────────────────────────────────────
function FieldLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <label className="flex items-center gap-1.5 text-xs font-semibold tracking-wide mb-1.5 text-[#004687] dark:text-blue-400">
      <Icon size={13} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
      {label}
    </label>
  );
}

// InputField Component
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

// SearchableCombobox Component
function SearchableCombobox({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  icon,
  onTriggerClick,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  icon: React.ReactNode;
  onTriggerClick?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen && onTriggerClick) {
      onTriggerClick();
    }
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
              onClick={(e) => { e.stopPropagation(); onChange(""); setOpen(false); }}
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
        className="p-0 w-[var(--radix-popover-trigger-width)] dark:bg-slate-900 dark:border-slate-700"
        style={{ zIndex: 50 }}
        align="start"
      >
        <Command className="dark:bg-slate-900">
          <CommandInput
            placeholder={searchPlaceholder}
            className="h-9 text-sm dark:text-slate-200 dark:placeholder:text-slate-500"
          />
          <CommandList>
            <CommandEmpty className="py-4 text-center text-sm text-gray-400 dark:text-slate-500">{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => { onChange(opt.value); setOpen(false); }}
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

// ─── Items Table ───────────────────────────────────────────────────────────────
function ItemsTable({
  rows,
  onAdd,
  onRemove,
  onUpdate,
  itemOptions,
  itemOptionsLoading,
  onItemSelect, // Dynamic Callback received to handle async populating
}: {
  rows: TransferLineItem[];
  onAdd: () => void;
  onRemove: (id: number) => void;
  onUpdate: (id: number, field: keyof TransferLineItem, value: string) => void;
  itemOptions: { label: string; value: string }[];
  itemOptionsLoading: boolean;
  onItemSelect: (rowId: number, itemCode: string) => void;
}) {
  const cellInputCls =
    "h-7 text-xs border rounded-lg px-2 w-full outline-none transition-all bg-white text-slate-700 border-[#d1dff0] focus:border-[#004687] focus:shadow-[0_0_0_2px_rgba(0,70,135,0.13)] placeholder:text-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_2px_rgba(14,165,233,0.2)] dark:[color-scheme:dark]";

  const cellInput = (
    row: TransferLineItem,
    field: keyof TransferLineItem,
    placeholder: string,
    numeric = false
  ) => (
    <input
      type={numeric ? "number" : "text"}
      value={row[field]}
      onChange={(e) => onUpdate(row.id, field, e.target.value)}
      placeholder={placeholder}
      className={cellInputCls}
    />
  );

  return (
    <div className="rounded-2xl overflow-hidden shadow-sm border border-[#ccdff2] dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="px-6 py-3.5 flex items-center gap-2.5 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50">
        <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
          <Boxes size={14} strokeWidth={2.2} color="white" />
        </div>
        <span className="text-sm font-bold text-white tracking-wide">Transfer Items</span>
      </div>

      <div className="overflow-x-auto bg-white dark:bg-slate-900">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[#e8f0f9] dark:bg-blue-900/20 border-b-[1.5px] border-[#ccdff2] dark:border-blue-800/30">
              <th className="px-3 py-2.5 text-left font-bold tracking-wide w-12 text-[#004687] dark:text-blue-300">SI.No.</th>
              <th className="px-3 py-2.5 text-left font-bold tracking-wide text-[#004687] dark:text-blue-300">Barcode</th>
              <th className="px-3 py-2.5 text-left font-bold tracking-wide text-[#004687] dark:text-blue-300">Item Code</th>
              <th className="px-3 py-2.5 text-left font-bold tracking-wide min-w-[180px] text-[#004687] dark:text-blue-300">Item</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-300">Stock</th>
              <th className="px-3 py-2.5 text-right font-bold tracking-wide text-[#004687] dark:text-blue-300">Quantity</th>
              <th className="px-3 py-2.5 text-center font-bold tracking-wide w-14 text-[#004687] dark:text-blue-300">Options</th>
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
                <td className="px-3 py-2 text-center">
                  <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">{idx + 1}</span>
                </td>
                <td className="px-2 py-2 min-w-[140px]">{cellInput(row, "barcode", "Barcode")}</td>
                <td className="px-2 py-2 min-w-[130px]">{cellInput(row, "itemCode", "Item Code")}</td>
                <td className="px-2 py-2 min-w-[200px]">
                  <SearchableCombobox
                    value={row.item}
                    onChange={(v) => {
                      onItemSelect(row.id, v); // Emits chosen item configuration change handling
                    }}
                    options={itemOptions}
                    placeholder={itemOptionsLoading ? "Loading items…" : "Select Item"}
                    searchPlaceholder="Search item…"
                    emptyText="No items found."
                    icon={<Package size={12} />}
                  />
                </td>
                <td className="px-2 py-2 min-w-[100px]">
                  <input
                    type="number"
                    value={row.stock}
                    onChange={(e) => onUpdate(row.id, "stock", e.target.value)}
                    placeholder="Stock"
                    className={`${cellInputCls} text-right`}
                  />
                </td>
                <td className="px-2 py-2 min-w-[100px]">
                  <input
                    type="number"
                    value={row.quantity}
                    onChange={(e) => onUpdate(row.id, "quantity", e.target.value)}
                    placeholder="Quantity"
                    className={`${cellInputCls} text-right`}
                  />
                </td>
                <td className="px-2 py-2 text-center">
                  <button
                    onClick={() => onRemove(row.id)}
                    className="w-6 h-6 rounded-md flex items-center justify-center mx-auto transition-colors hover:bg-red-50 dark:hover:bg-red-900/30 cursor-pointer"
                  >
                    <Trash2 size={12} className="text-red-400 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors" />
                  </button>
                </td>
              </tr>
            ))}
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
interface CreateItemTransferRequestProps {
  onBack?: () => void;
  /** When set, the form loads this transfer request and saves as an update. */
  editId?: number | null;
}

const CreateItemTransferRequest: React.FC<CreateItemTransferRequestProps> = ({ onBack, editId = null }) => {
  const isEdit = editId !== null && editId !== undefined;

  // ── Redux
  const dispatch = useDispatch<AppDispatch>();
  const { 
    documentMasters, 
    documentMastersLoading,
    defaultStores,
    defaultStoresLoading,
    branchStoresStartWith,
    branchStoresStartWithLoading,
    storesStartWith,
    storesStartWithLoading,
    itemDetails,
    itemDetailsLoading,
    saveTransferRequestLoading,
    saveTransferRequestSuccess,
    saveTransferRequestError,
    selectedTransferRequest,
    selectedTransferRequestLoading,
    selectedTransferRequestError,
  } = useSelector(
    (state: RootState) => state.itemTransferRequest
  );

  // ── Header fields
  const [document_, setDocument_] = useState("");
  const [refNo, setRefNo] = useState("");
  const [requestDate, setRequestDate] = useState(getTodayISO());
  const [transferType, setTransferType] = useState("internal");
  const [requestFromStore, setRequestFromStore] = useState("");
  const [requestToBranch, setRequestToBranch] = useState("");
  const [requestToStore, setRequestToStore] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [remarks, setRemarks] = useState("");

  // ── Fetch dependencies on mount
  useEffect(() => {
    dispatch(fetchDocumentMasters());
    dispatch(fetchDefaultStore());
    dispatch(fetchBranchStoreStartWith());
    dispatch(fetchItemDetailsForOpeningStock());
  }, [dispatch]);

  // ── Edit mode: load the selected request, clear it on leave
  useEffect(() => {
    if (!isEdit) return;
    dispatch(fetchSelectedTransferRequest({ transferRequestId: editId as number }));
    return () => {
      dispatch(clearSelectedTransferRequest());
    };
  }, [dispatch, isEdit, editId]);

  useEffect(() => {
    if (selectedTransferRequestError) toast.error(selectedTransferRequestError);
  }, [selectedTransferRequestError]);

  // Only trust the loaded data if it belongs to the request being edited (guards against stale store data)
  const loadedMaster =
    isEdit &&
    selectedTransferRequest.length > 0 &&
    selectedTransferRequest[0].ItemTransferRequestMId === editId
      ? selectedTransferRequest[0]
      : null;

  const applyLoadedRequest = () => {
    if (!loadedMaster) return;
    const m = loadedMaster;
    setDocument_(m.DocumentName);
    setRefNo(m.ItemTransferRequestRefNo);
    setRequestDate((m.RequestDate || "").slice(0, 10) || getTodayISO());
    setTransferType(m.IsInternalTransfer ? "internal" : "external");
    setRequestFromStore(String(m.RequestFromStoreID));
    setRequestToBranch(m.ReqToBranch ?? "");
    setRequestToStore(String(m.RequestToStoreID));
    setDueDate(m.DueDate ? m.DueDate.slice(0, 10) : "");
    setRemarks(m.Remarks ?? "");

    const lines: TransferLineItem[] = selectedTransferRequest
      .filter((r) => r.ItemID)
      .map((r, i) => ({
        id: i + 1,
        barcode: r.Barcode ?? "",
        itemCode: r.Itemcode ?? "",
        item: r.Itemcode ?? "",
        itemName: r.ItemName ?? "",
        itemId: r.ItemID,
        batchId: r.BatchID,
        stock: "",
        quantity: r.Quantity ? String(r.Quantity) : "",
        tId: r.ItemTransferRequestTId,
        stockTypeId: r.StockTypeID,
        unitId: r.UnitId,
        unitMultiplier: r.UnitMultiplier,
      }));
    setRows(lines.length > 0 ? lines : [makeEmptyRow(1)]);
    setNextId(lines.length + 2);
  };

  useEffect(() => {
    applyLoadedRequest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedMaster]);

  // ── Prefill Document Name and Ref No once document masters load (create mode only)
  useEffect(() => {
    if (isEdit) return;
    if (documentMasters.length === 0) return;
    const defaultDoc = documentMasters.find((d) => d.SetDefault) ?? documentMasters[0];
    setDocument_(defaultDoc.DocumentName);
    setRefNo(`${defaultDoc.Prefix}-${defaultDoc.StartingNo}`);
  }, [documentMasters, isEdit]);

  // ── Prefill Request From Store once default store data loads (create mode only)
  useEffect(() => {
    if (isEdit) return;
    if (defaultStores.length === 0) return;
    setRequestFromStore(String(defaultStores[0].StoreID));
  }, [defaultStores, isEdit]);

  // ── Handle Request From Store field click / dropdown opening
  const handleRequestFromStoreClick = () => {
    dispatch(fetchStoreStartWith());
  };

  // ── Combine default prefilled store option with newly fetched stores list
  const getRequestFromStoreOptions = () => {
    const activeOptions = storesStartWith.map((store) => ({
      label: store.StoreName,
      value: String(store.StoreID),
    }));

    if (defaultStores.length > 0) {
      const defStore = defaultStores[0];
      const exists = activeOptions.some((opt) => opt.value === String(defStore.StoreID));
      if (!exists) {
        activeOptions.unshift({
          label: defStore.StoreName,
          value: String(defStore.StoreID),
        });
      }
    }

    // Edit mode: make sure the saved store is always selectable/visible
    if (loadedMaster && !activeOptions.some((opt) => opt.value === String(loadedMaster.RequestFromStoreID))) {
      activeOptions.unshift({
        label: loadedMaster.RequestFromStore,
        value: String(loadedMaster.RequestFromStoreID),
      });
    }

    return activeOptions;
  };

  const toStoreOptions = (() => {
    const opts = branchStoresStartWith.map((bs) => ({ label: bs.branchStoreName, value: String(bs.ToStoreID) }));
    if (loadedMaster && !opts.some((o) => o.value === String(loadedMaster.RequestToStoreID))) {
      opts.unshift({ label: loadedMaster.RequestToStore, value: String(loadedMaster.RequestToStoreID) });
    }
    return opts;
  })();

  const documentOptions = (() => {
    const opts = documentMasters.map((d) => ({ label: d.DocumentName, value: d.DocumentName }));
    if (loadedMaster && !opts.some((o) => o.value === loadedMaster.DocumentName)) {
      opts.unshift({ label: loadedMaster.DocumentName, value: loadedMaster.DocumentName });
    }
    return opts;
  })();

  // ── Map raw slice data into Combobox option nodes
  const formattedItemOptions = (itemDetails || []).map((item: any) => ({
    label: item.ItemName || "Unknown Item",
    value: String(item.ItemCode || ""),
  }));

  // ── Line items handling
  const [rows, setRows] = useState<TransferLineItem[]>([makeEmptyRow(1)]);
  const [nextId, setNextId] = useState(2);

  // Edit mode: loaded lines must show their item even if it isn't in the searched item list
  const itemOptionsMerged = (() => {
    const opts = [...formattedItemOptions];
    rows.forEach((r) => {
      if (r.item && !opts.some((o) => o.value === r.item)) {
        opts.push({ label: r.itemName || r.item, value: r.item });
      }
    });
    return opts;
  })();

  const handleAddRow = () => {
    setRows((prev) => [...prev, makeEmptyRow(nextId)]);
    setNextId((n) => n + 1);
  };
  const handleRemoveRow = (id: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };
  const handleUpdateRow = (id: number, field: keyof TransferLineItem, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  // ── Triggers fetchBatchDetails on item change and autofills row fields
  const handleItemSelect = async (rowId: number, itemCode: string) => {
    if (!itemCode) {
      setRows((prev) =>
        prev.map((r) =>
          r.id === rowId ? { ...r, item: "", itemCode: "", itemName: "", itemId: 0, batchId: 0, barcode: "" } : r
        )
      );
      return;
    }

    // Set immediate fields first
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId ? { ...r, item: itemCode, itemCode: itemCode } : r
      )
    );

    try {
      // Dispatches fetchBatchDetails thunk action and unwraps the response payload
      const selectedItemId = (itemDetails || []).find((i: any) => i.ItemCode === itemCode)?.ItemID;
      const response = await dispatch(fetchBatchDetails({ itemCode, itemId: selectedItemId })).unwrap();
      
      if (response && response.length > 0) {
        const batchInfo = response[0];
        
        setRows((prev) =>
          prev.map((r) =>
            r.id === rowId
              ? {
                  ...r,
                  barcode:  batchInfo.Barcode   || "",
                  itemCode: batchInfo.ItemCode   || itemCode,
                  itemName: batchInfo.ItemName   || "",
                  itemId:   batchInfo.ItemID     ?? 0,
                  batchId:  batchInfo.BatchID    ?? 0,
                  // item changed → loaded unit/stock-type info no longer applies
                  stockTypeId: undefined,
                  unitId: undefined,
                  unitMultiplier: undefined,
                }
              : r
          )
        );
      }
    } catch (error) {
      console.error("Failed to prefetch batch details for selected item:", error);
    }
  };

  const netQuantity = rows.reduce((sum, r) => sum + (parseFloat(r.quantity) || 0), 0);

  const handleClear = () => {
    if (isEdit) {
      applyLoadedRequest(); // "Reset" restores the saved values
      return;
    }
    setDocument_("");
    setRefNo("");
    setRequestDate(getTodayISO());
    setTransferType("internal");
    
    if (defaultStores.length > 0) {
      setRequestFromStore(String(defaultStores[0].StoreID));
    } else {
      setRequestFromStore("");
    }
    
    setRequestToBranch("");
    setRequestToStore("");
    setDueDate("");
    setRemarks("");
    setRows([makeEmptyRow(1)]);
    setNextId(2);
  };

  // ── Toast on save result
  useEffect(() => {
    if (saveTransferRequestSuccess) {
      dispatch(clearSaveTransferRequestStatus());
      if (isEdit) {
        toast.success("Item transfer request updated successfully.");
        onBack?.();
        return;
      }
      toast.success("Item transfer request saved successfully.");
      handleClear();
      dispatch(fetchDocumentMasters()); // reload so the next Ref No is picked up
    }
  }, [saveTransferRequestSuccess]);

  useEffect(() => {
    if (saveTransferRequestError) {
      toast.error(saveTransferRequestError);
      dispatch(clearSaveTransferRequestStatus());
    }
  }, [saveTransferRequestError]);

  // ── Submit handler
  const handleSubmit = () => {
    // Validation
    if (!document_) { toast.error("Please select a Document."); return; }
    if (!refNo)      { toast.error("Ref. No. is required."); return; }
    if (!requestDate){ toast.error("Request Date is required."); return; }
    if (!requestFromStore) { toast.error("Please select Request From Store."); return; }
    if (!requestToStore)   { toast.error("Please select Request To Store."); return; }

    const filledRows = rows.filter((r) => r.item);
    if (filledRows.length === 0) {
      toast.error("Please add at least one item.");
      return;
    }

    const docMaster = documentMasters.find((d) => d.DocumentName === document_);
    const documentId =
      docMaster?.DocumentID ??
      (loadedMaster && loadedMaster.DocumentName === document_ ? loadedMaster.DocumentID : undefined);
    if (documentId === undefined) { toast.error("Selected Document is invalid. Please reselect it."); return; }

    // ItemID / BatchID come from the batch lookup; 0 means it failed or is still loading
    const badRow = filledRows.find((r) => !r.itemId || !r.batchId);
    if (badRow) {
      toast.error(`Item details are not loaded for "${badRow.itemName || badRow.item}". Please reselect the item.`);
      return;
    }

    const toStoreId = parseInt(requestToStore, 10);
    const fromStoreId = parseInt(requestFromStore, 10);
    if (Number.isNaN(toStoreId) || Number.isNaN(fromStoreId)) {
      toast.error("Invalid store selection.");
      return;
    }
    const fromStoreName =
      [...defaultStores, ...storesStartWith].find((s) => String(s.StoreID) === requestFromStore)?.StoreName ??
      (loadedMaster && String(loadedMaster.RequestFromStoreID) === requestFromStore ? loadedMaster.RequestFromStore : "");
    const toStoreName =
      branchStoresStartWith.find((s) => String(s.ToStoreID) === requestToStore)?.branchStoreName ??
      (loadedMaster && String(loadedMaster.RequestToStoreID) === requestToStore ? loadedMaster.RequestToStore : "");

    const isInternalTransfer = transferType === "internal";

    // requestDate is "YYYY-MM-DD" from the date input
    // transferrequestDateStr must be "DD-MM-YYYY"
    const [yyyy, mm, dd] = requestDate.split("-");
    const transferrequestDateStr = `${dd}-${mm}-${yyyy}`;

    // RequestDate: selected date + current time of day (same form as the working API call)
    const now = new Date();
    const requestDateIso = new Date(
      Number(yyyy), Number(mm) - 1, Number(dd),
      now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds()
    ).toISOString();

    const payload = {
      DesignID: 0,
      DocumentID: documentId,
      DocumentName: document_,
      DueDate: dueDate || null,
      IsInternalTransfer: isInternalTransfer,
      ItemTransferRequestRefNo: refNo,
      LstItemTransferRequestT: filledRows.map((r) => {
        const qty = parseFloat(r.quantity);
        return {
          ItemName: r.itemName || r.item,
          ItemID: r.itemId,
          ItemCode: r.itemCode,
          BatchID: r.batchId,
          // only sent when a quantity was entered (the working request has no Quantity key)
          ...(qty > 0 ? { Quantity: qty } : {}),
          Status: true,
          // edit mode: keep the link to the existing detail row
          ...(r.tId ? { ItemTransferRequestTId: r.tId } : {}),
          ...(r.stockTypeId !== undefined ? { StockTypeID: r.stockTypeId } : {}),
          ...(r.unitId !== undefined ? { UnitId: r.unitId } : {}),
          ...(r.unitMultiplier !== undefined ? { UnitMultiplier: r.unitMultiplier } : {}),
          ...(r.barcode ? { Barcode: r.barcode } : {}),
        };
      }),
      // only sent when filled (the working request has no Remarks key)
      ...(remarks.trim() ? { Remarks: remarks.trim() } : {}),
      RequestDate: requestDateIso,
      RequestFromStoreID: fromStoreId,
      RequestToStoreID: toStoreId,
      SizeID: 0,
      SpecID: 0,
      StoreName: fromStoreName,
      TransferType: isInternalTransfer,
      branchStoreName: toStoreName,
      transferrequestDateStr,
      // ── update-only fields ──
      ...(isEdit && loadedMaster
        ? {
            ItemTransferRequestMId: loadedMaster.ItemTransferRequestMId,
            RequestFromBranchID: loadedMaster.RequestFromBranchID,
            RequestToBranchID: loadedMaster.RequestToBranchID,
            BranchName: loadedMaster.ReqFromBranch,
            DueDateStr: dueDate ? dueDate.split("-").reverse().join("-") : null,
            TotalQuantity: netQuantity,
          }
        : {}),
    };

    if (isEdit && !loadedMaster) {
      toast.error("Transfer request is still loading. Please wait.");
      return;
    }

    dispatch(saveItemTransferRequest(payload));
  };

  const transferTypeOptions = [
    { label: "Internal Transfer", value: "internal" },
    { label: "External Transfer", value: "external" },
    { label: "Branch Transfer", value: "branch" },
  ];

  return (
    <div className="flex flex-col min-h-full bg-slate-50 dark:bg-slate-950">
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <PageHeader
        title="Item Transfer Request"
        subtitle={isEdit ? "Edit Item Transfer Request" : "Create Item Transfer Request"}
        icon={<ArrowLeftRight size={16} className="text-white" />}
        createButtonLabel="Item Transfer Details"
        onCreateClick={() => onBack?.()}
      />

      {/* ── Form body ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-5 p-5 flex-1">

        {isEdit && selectedTransferRequestLoading && (
          <p className="text-xs font-semibold text-[#004687] dark:text-blue-400">Loading transfer request…</p>
        )}

        {/* ── Header Fields Card ─────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-[#ccdff2] dark:border-slate-800 p-6">

          {/* Section label */}
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#e8f0f9] dark:bg-blue-900/30">
              <FileText size={15} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
            </div>
            <span className="text-sm font-bold tracking-widest uppercase text-[#004687] dark:text-blue-400">
              Transfer Details
            </span>
            <div className="flex-1 h-px mx-2 bg-[#ccdff2] dark:bg-slate-800" />
          </div>

          {/* Row 1: Document | Ref. No | Request Date | Transfer Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
              <FieldLabel icon={Hash} label="Ref. No." />
              <InputField
                icon={<Hash size={14} />}
                placeholder="Enter Transfer Request No."
                value={refNo}
                onChange={setRefNo}
                readOnly={isEdit}
              />
            </div>
            <div>
              <FieldLabel icon={Calendar} label="Request Date" />
              <InputField
                icon={<Calendar size={14} />}
                placeholder="Request Date"
                value={requestDate}
                onChange={setRequestDate}
                type="date"
              />
            </div>
            <div>
              <FieldLabel icon={Tag} label="Transfer Type" />
              <SearchableCombobox
                value={transferType}
                onChange={setTransferType}
                options={transferTypeOptions}
                placeholder="Select Transfer Type"
                searchPlaceholder="Search type…"
                emptyText="No types found."
                icon={<Tag size={14} />}
              />
            </div>
          </div>

          {/* Row 2: Request From Store | Request To Branch | Request To Store | Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-5">
            <div>
              <FieldLabel icon={Store} label="Request From Store" />
              <SearchableCombobox
                value={requestFromStore}
                onChange={setRequestFromStore}
                onTriggerClick={handleRequestFromStoreClick}
                options={getRequestFromStoreOptions()}
                placeholder={defaultStoresLoading || storesStartWithLoading ? "Loading stores…" : "Select Store"}
                searchPlaceholder="Search store…"
                emptyText="No stores found."
                icon={<Store size={14} />}
              />
            </div>
            <div>
              <FieldLabel icon={GitBranch} label="Request To Branch" />
              <InputField
                icon={<GitBranch size={14} />}
                placeholder="Disabled Field"
                value={requestToBranch}
                onChange={setRequestToBranch}
                readOnly={true}
              />
            </div>
            <div>
              <FieldLabel icon={Store} label="Request To Store" />
              <SearchableCombobox
                value={requestToStore}
                onChange={setRequestToStore}
                options={toStoreOptions}
                placeholder={branchStoresStartWithLoading ? "Loading…" : "Select Store"}
                searchPlaceholder="Search store…"
                emptyText="No stores found."
                icon={<Store size={14} />}
              />
            </div>
            <div>
              <FieldLabel icon={CalendarDays} label="Due Date" />
              <InputField
                icon={<CalendarDays size={14} />}
                placeholder="Select Due Date"
                value={dueDate}
                onChange={setDueDate}
                type="date"
              />
            </div>
          </div>
        </div>

        {/* ── Items Table ────────────────────────────────────────────────────── */}
        <ItemsTable
          rows={rows}
          onAdd={handleAddRow}
          onRemove={handleRemoveRow}
          onUpdate={handleUpdateRow}
          itemOptions={itemOptionsMerged}
          itemOptionsLoading={itemDetailsLoading}
          onItemSelect={handleItemSelect} 
        />

        {/* ── Footer Card ────────────────────────────────────────────────────── */}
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
                  Net Quantity
                </div>
                <span className="text-gray-300 dark:text-slate-600 text-sm">:</span>
                <span className="text-2xl font-bold text-gray-800 dark:text-slate-100 tabular-nums">
                  {netQuantity.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Action Buttons ─────────────────────────────────────────────────── */}
        <div className="flex justify-end gap-3 pb-8">
          <button
            onClick={handleClear}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all hover:shadow-md cursor-pointer border-[#004687] text-[#004687] bg-white hover:bg-[#e8f0f9] dark:border-blue-500/60 dark:text-blue-400 dark:bg-transparent dark:hover:bg-blue-900/30"
          >
            <RefreshCw size={15} />
            {isEdit ? "Reset" : "Clear"}
          </button>
          <button
            onClick={handleSubmit}
            disabled={saveTransferRequestLoading || (isEdit && selectedTransferRequestLoading)}
            className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all hover:shadow-xl hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer bg-[#004687] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
          >
            <Save size={15} />
            {saveTransferRequestLoading ? "Saving…" : isEdit ? "Update" : "Submit"}
          </button>
        </div>

      </div>
    </div>
  );
};

export default CreateItemTransferRequest;
