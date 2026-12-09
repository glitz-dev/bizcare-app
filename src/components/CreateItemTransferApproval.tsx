"use client";

import React, { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import {
    FileText, Hash, Calendar, Tag, Store, GitBranch,
    StickyNote, Boxes, RefreshCw, Save, Trash2, Plus,
    ChevronsUpDown, ArrowLeftRight, Check,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
    fetchDocumentMasters,
    fetchDefaultStore,
    fetchStoreStartWith,
    fetchTransferRequestStartWith,
    fetchSelectedTransferRequest,
    saveChanges,
    resetSaveChangesState,
    type ItemRequestToApprove,
    type SelectedTransferRequest,
} from "../store/features/inventory/stockManagement/itemTransferApprovalSlice";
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
import { PageHeader } from "@/common/PageHeader";

// ─── Types ─────────────────────────────────────────────────────────────────────
type ApprovalLineItem = {
    id: number;
    barcode: string;
    itemCode: string;
    item: string;
    reqQty: string;
    aprQty: string;
    tId?: number; // ItemTransferRequestTId — links the row back to its request line
};

function makeEmptyRow(id: number): ApprovalLineItem {
    return { id, barcode: "", itemCode: "", item: "", reqQty: "", aprQty: "" };
}

// ─── Mock options ──────────────────────────────────────────────────────────────
const MOCK_TYPES = [{ label: "Internal Transfer", value: "internal" }];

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
    icon, placeholder, value, onChange, type = "text", readOnly,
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
    value, onChange, options, placeholder, searchPlaceholder, emptyText, icon, onOpen,
}: {
    value: string | number;
    onChange: (v: string) => void;
    options: { label: string; value: string | number }[];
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
                            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-base leading-none text-[#93b8d8] hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors"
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
                                    onSelect={() => { onChange(String(opt.value)); setOpen(false); }}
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
}: {
    rows: ApprovalLineItem[];
    onAdd: () => void;
    onRemove: (id: number) => void;
    onUpdate: (id: number, field: keyof ApprovalLineItem, value: string) => void;
}) {
    const readOnlyCellCls =
        "h-7 w-full text-xs border rounded-lg px-2 outline-none cursor-not-allowed bg-gray-100 text-gray-400 border-gray-200 dark:bg-slate-800/50 dark:text-slate-500 dark:border-slate-700";
    const editableCellCls =
        "h-7 w-full text-xs border rounded-lg px-2 text-right outline-none transition-all bg-white text-slate-700 border-[#d1dff0] focus:border-[#004687] focus:shadow-[0_0_0_2px_rgba(0,70,135,0.13)] placeholder:text-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:shadow-[0_0_0_2px_rgba(14,165,233,0.2)] dark:[color-scheme:dark]";
    const thCls = "px-3 py-2.5 font-bold tracking-wide text-[#004687] dark:text-blue-300";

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
                            <th className={cn(thCls, "text-left w-12")}>SI.No.</th>
                            <th className={cn(thCls, "text-left")}>Barcode</th>
                            <th className={cn(thCls, "text-left")}>Item Code</th>
                            <th className={cn(thCls, "text-left min-w-[180px]")}>Item</th>
                            <th className={cn(thCls, "text-right")}>Req. Qty</th>
                            <th className={cn(thCls, "text-right")}>Apr. Qty</th>
                            <th className={cn(thCls, "text-center w-14")}>Options</th>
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
                                <td className="px-2 py-2 min-w-[140px]">
                                    <input readOnly value={row.barcode} placeholder="Barcode" className={readOnlyCellCls} />
                                </td>
                                <td className="px-2 py-2 min-w-[130px]">
                                    <input readOnly value={row.itemCode} placeholder="Item Code" className={readOnlyCellCls} />
                                </td>
                                <td className="px-2 py-2 min-w-[200px]">
                                    <input readOnly value={row.item} placeholder="Item" className={readOnlyCellCls} />
                                </td>
                                <td className="px-2 py-2 min-w-[100px]">
                                    <input readOnly value={row.reqQty} placeholder="Quantity" className={`${readOnlyCellCls} text-right`} />
                                </td>
                                <td className="px-2 py-2 min-w-[100px]">
                                    <input
                                        type="number"
                                        value={row.aprQty}
                                        onChange={(e) => onUpdate(row.id, "aprQty", e.target.value)}
                                        placeholder="Qty"
                                        className={editableCellCls}
                                    />
                                </td>
                                <td className="px-2 py-2 text-center">
                                    <button
                                        onClick={() => onRemove(row.id)}
                                        title="Remove row"
                                        className="w-6 h-6 rounded-md flex items-center justify-center mx-auto transition-colors hover:bg-red-50 dark:hover:bg-red-900/30 cursor-pointer"
                                    >
                                        <Trash2 size={12} className="text-red-400 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition-colors" />
                                    </button>
                                </td>
                            </tr>
                        ))}

                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={7} className="py-8 text-center text-xs text-slate-300 dark:text-slate-600">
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

// ─── Map GetSelectedTransferRequest response → table rows ─────────────────────
// The API returns one object per item line (master fields repeated on each).
function buildRowsFromRequest(data: SelectedTransferRequest[]): ApprovalLineItem[] {
    // Drop only true duplicates (same line + item + batch), never distinct lines
    const seen = new Set<string>();
    const lines = data.filter((item) => {
        const key = `${item.ItemTransferRequestTId ?? ""}|${item.ItemID ?? ""}|${item.BatchID ?? ""}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });

    return lines.map((item, idx) => ({
        id: idx + 1,
        tId: item.ItemTransferRequestTId,
        barcode: item.Barcode ?? "",
        itemCode: item.Itemcode ?? "",
        item: item.ItemName ?? "",
        reqQty: item.Quantity !== null && item.Quantity !== undefined ? String(item.Quantity) : "",
        aprQty: "",
    }));
}

// ─── Main Component ────────────────────────────────────────────────────────────
const CreateItemTransferApproval: React.FC<{ onBack?: () => void; editRow?: ItemRequestToApprove }> = ({ onBack, editRow }) => {
    const dispatch = useDispatch<AppDispatch>();
    const {
        documentMasters,
        defaultStores,
        storesStartWith,
        transferRequestsStartWith,
        selectedTransferRequests,
        saveChangesLoading,
        saveChangesSuccess,
        saveChangesError,
    } = useSelector((s: RootState) => s.itemTransferApproval);
    const companyId = useSelector((s: RootState) => (s.auth.userData as any)?.companyId ?? 1);

    // Header fields
    const [document_, setDocument_] = useState("");
    const [refNo, setRefNo] = useState("");
    const [approvalDate, setApprovalDate] = useState(new Date().toISOString().split("T")[0]);
    const [transferType, setTransferType] = useState("internal");
    const [reqFromStore, setReqFromStore] = useState<number | "">("");

    // Row 2
    const [requestedNo, setRequestedNo] = useState("");
    const [requestedToStore, setRequestedToStore] = useState("");
    const [requestedBranch, setRequestedBranch] = useState("");

    const defaultStoreId = useRef<number | null>(null);

    // ── Mount: fetch document masters + default store + transfer requests ─────
    // In edit mode the parent already dispatched all 3 APIs before navigating here,
    // so we skip the fetches and let the prefill effect below handle the fields.
    useEffect(() => {
        if (editRow) return; // data already in Redux — prefill effect handles it

        dispatch(fetchDocumentMasters()).then((action) => {
            if (fetchDocumentMasters.fulfilled.match(action)) {
                const doc = action.payload[0];
                if (doc) {
                    setDocument_(doc.DocumentName);
                    setRefNo(`${doc.Prefix}${doc.StartingNo}`);
                }
            }
        });

        dispatch(fetchDefaultStore()).then((action) => {
            if (fetchDefaultStore.fulfilled.match(action)) {
                const store = action.payload[0];
                if (store) {
                    defaultStoreId.current = store.StoreID;
                    setReqFromStore(store.StoreID);
                    dispatch(fetchStoreStartWith());
                }
            }
        });

        dispatch(fetchTransferRequestStartWith({ branchId: companyId }));
    }, [dispatch]);

    // ── Edit prefill: runs once when editRow is present and Redux data has landed ──
    useEffect(() => {
        if (!editRow) return;
        if (!documentMasters.length || !defaultStores.length || !selectedTransferRequests.length) return;

        // Document
        const doc = documentMasters[0];
        setDocument_(doc.DocumentName);
        setRefNo(`${doc.Prefix}${doc.StartingNo}`);

        // Store
        const store = defaultStores[0];
        defaultStoreId.current = store.StoreID;
        setReqFromStore(store.StoreID);
        dispatch(fetchStoreStartWith());

        // Transfer requests dropdown
        dispatch(fetchTransferRequestStartWith({ branchId: companyId }));

        // Requested No — use the MId from the table row
        setRequestedNo(String(editRow.ItemTransferRequestMId));

        // Prefill fields from the first SelectedTransferRequest record
        const master = selectedTransferRequests[0];
        setRequestedToStore(String(master.RequestToStoreID));
        setRequestedBranch(String(master.RequestToBranchID));

        // Transfer type
        const isInternal = editRow.TransferType?.toLowerCase().includes("internal");
        setTransferType(isInternal ? "internal" : "external");

        // Build one row per item line
        setRows(buildRowsFromRequest(selectedTransferRequests));
    }, [editRow, documentMasters, defaultStores, selectedTransferRequests]);

    // ── Handler: select a Transfer Request No. → fetch detail + prefill ──────
    const latestRequestedNo = useRef("");

    const handleRequestedNoChange = async (value: string) => {
        setRequestedNo(value);
        latestRequestedNo.current = value;

        if (!value) {
            setRequestedToStore("");
            setRequestedBranch("");
            setRows([makeEmptyRow(1)]);
            return;
        }

        const action = await dispatch(fetchSelectedTransferRequest({ transferRequestId: value }));

        // User picked a different request while this one was loading — ignore the stale response
        if (latestRequestedNo.current !== value) return;

        if (!fetchSelectedTransferRequest.fulfilled.match(action)) {
            toast.error(action.payload ?? "Failed to load the selected transfer request.");
            return;
        }

        // Normalise: expect an array, tolerate a single object
        const raw: unknown = action.payload;
        const data: SelectedTransferRequest[] = Array.isArray(raw) ? raw : raw ? [raw as SelectedTransferRequest] : [];

        if (data.length === 0) {
            toast.error("No items found for the selected transfer request.");
            setRows([makeEmptyRow(1)]);
            return;
        }

        const master = data[0];
        setRequestedToStore(String(master.RequestToStoreID));
        setRequestedBranch(String(master.RequestToBranchID));
        setRows(buildRowsFromRequest(data));
    };

    // Line items
    const [rows, setRows] = useState<ApprovalLineItem[]>([makeEmptyRow(1)]);
    const nextId = () => Math.max(0, ...rows.map((r) => r.id)) + 1;

    const handleAddRow = () => setRows((prev) => [...prev, makeEmptyRow(nextId())]);
    const handleRemoveRow = (id: number) => setRows((prev) => prev.filter((r) => r.id !== id));
    const handleUpdateRow = (id: number, field: keyof ApprovalLineItem, value: string) =>
        setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));

    const [remarks, setRemarks] = useState("");

    const netQuantity = rows.reduce((sum, r) => sum + (parseFloat(r.aprQty) || 0), 0);

    // Keep fields evaluating to an empty string on layout mount so placeholders display correctly
    const requestedToStoreLabel = requestedNo ? requestedToStore : "";
    const requestedBranchLabel = requestedNo ? requestedBranch : "";

    // ── Toast feedback on save state changes ──────────────────────────────────
    useEffect(() => {
        if (saveChangesSuccess) {
            toast.success("Transfer approval saved successfully.", {
                style: {
                    background: "#097969",
                    color: "white",
                    border: "1px solid #d97706",
                }
            });
            dispatch(resetSaveChangesState());
        }
    }, [saveChangesSuccess]);

    useEffect(() => {
        if (saveChangesError) {
            toast.error(saveChangesError,  {
                style: {
                    background: "#FF4433",
                    color: "white",
                    border: "1px solid #d97706",
                },
            });
            dispatch(resetSaveChangesState());
        }
    }, [saveChangesError]);

    // ── Submit handler ────────────────────────────────────────────────────────
    const handleSubmit = () => {
        const master = selectedTransferRequests[0];
        const now = new Date();
        const transferDateISO = now.toISOString(); // "2026-06-17T22:50:06.802Z"
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const dd = String(now.getDate()).padStart(2, "0");
        const yyyy = now.getFullYear();
        const transferDateStr = `${mm}/${dd}/${yyyy}`;

        const selectedDoc = documentMasters[0];

        const itemTransferApprovalT = rows
            .filter((r) => r.aprQty !== "")
            .map((row) => {
                // Find the matching SelectedTransferRequest line by itemCode/barcode
                const matchedLine = selectedTransferRequests.find((sr) =>
                    row.tId !== undefined
                        ? sr.ItemTransferRequestTId === row.tId
                        : sr.Barcode === row.barcode && sr.Itemcode === row.itemCode
                ) ?? selectedTransferRequests[0];

                return {
                    ItemID: matchedLine?.ItemID ?? 0,
                    BatchID: matchedLine?.BatchID ?? 0,
                    Barcode: row.barcode,
                    ItemCode: row.itemCode,
                    ItemName: row.item,
                    Quantity: parseFloat(row.reqQty) || 0,
                    ApprovedQuantity: parseFloat(row.aprQty) || 0,
                    ItemTransferRequestMId: matchedLine?.ItemTransferRequestMId ?? 0,
                    ItemTransferRequestTId: matchedLine?.ItemTransferRequestTId ?? 0,
                    Status: true,
                    StockTypeID: matchedLine?.StockTypeID ?? 0,
                    UnitId: matchedLine?.UnitId ?? 0,
                    UnitMultiplier: matchedLine?.UnitMultiplier ?? 1,
                };
            });

        const payload = {
            BranchName: master?.ReqFromBranch ?? "",
            DocumentID: selectedDoc?.DocumentID ?? 0,
            DocumentName: selectedDoc?.DocumentName ?? document_,
            IsInternalTransfer: transferType === "internal",
            ItemTransferApprovalT: itemTransferApprovalT,
            ItemTransferRefNo: refNo,
            ItemTransferRequestMId: master?.ItemTransferRequestMId ?? Number(requestedNo),
            ItemTransferRequestRefNo: master?.ItemTransferRequestRefNo ?? "",
            RequestFromBranchID: master?.RequestFromBranchID ?? companyId,
            RequestFromStoreID: master?.RequestFromStoreID ?? (reqFromStore as number),
            RequestToBranchID: master?.RequestToBranchID ?? 0,
            RequestToStoreID: master?.RequestToStoreID ?? 0,
            StcokStoreID: reqFromStore as number,
            StockBranchID: companyId,
            StoreName: storesStartWith.find((s) => s.StoreID === reqFromStore)?.StoreName ?? "",
            TotalQuantity: netQuantity,
            TransferDate: transferDateISO,
            TransferDateStr: transferDateStr,
            TransferType: transferType === "internal",
            branchStoreName: master?.ReqFromBranch ?? "",
        };

        dispatch(saveChanges(payload));
    };

    // ── Clear handler ─────────────────────────────────────────────────────────
    const handleClear = () => {
        setDocument_("");
        setRefNo("");
        setApprovalDate(new Date().toISOString().split("T")[0]);
        setTransferType("internal");
        setReqFromStore("");
        setRequestedNo("");
        setRequestedToStore("");
        setRequestedBranch("");
        setRows([makeEmptyRow(1)]);
        setRemarks("");
        dispatch(resetSaveChangesState());
    };

    return (
        <div className="flex flex-col min-h-full bg-slate-50 dark:bg-slate-950">

            {/* ── Page Header ──────────────────────────────────────────────────────── */}
            <PageHeader
                title="Item Transfer Approval"
                subtitle={editRow ? "Edit Item Transfer Approval" : "Create Item Transfer Approval"}
                icon={<ArrowLeftRight size={16} className="text-white" />}
                createButtonLabel="Item Transfer Approval Details"
                onCreateClick={() => onBack?.()}
            />

            {/* ── Form body ──────────────────────────────────────────────────────── */}
            <div className="flex flex-col gap-5 p-5 flex-1">

                {/* ── Header Fields Card ─────────────────────────────────────────── */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-[#ccdff2] dark:border-slate-800 p-6">

                    <div className="flex items-center gap-2.5 mb-5">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#e8f0f9] dark:bg-blue-900/30">
                            <FileText size={15} strokeWidth={2.2} className="text-[#004687] dark:text-blue-400" />
                        </div>
                        <span className="text-sm font-bold tracking-widest uppercase text-[#004687] dark:text-blue-400">
                            Approval Details
                        </span>
                        <div className="flex-1 h-px mx-2 bg-[#ccdff2] dark:bg-slate-800" />
                    </div>

                    {/* Row 1 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                        <div>
                            <FieldLabel icon={FileText} label="Document" />
                            <InputField
                                placeholder="Document Name"
                                value={document_}
                                onChange={setDocument_}
                                icon={<FileText size={14} />}
                                readOnly
                            />
                        </div>
                        <div>
                            <FieldLabel icon={Hash} label="Ref. No." />
                            <InputField
                                icon={<Hash size={14} />}
                                placeholder="Ref. No."
                                value={refNo}
                                onChange={setRefNo}
                                readOnly
                            />
                        </div>
                        <div>
                            <FieldLabel icon={Calendar} label="Approval Date" />
                            <InputField
                                icon={<Calendar size={14} />}
                                placeholder="Approval Date"
                                value={approvalDate}
                                onChange={setApprovalDate}
                                type="date"
                                readOnly
                            />
                        </div>
                        <div>
                            <FieldLabel icon={Tag} label="Transfer Type" />
                            <InputField
                                icon={<Tag size={14} />}
                                placeholder="Transfer Type"
                                value={MOCK_TYPES.find((t) => t.value === transferType)?.label ?? ""}
                                readOnly
                            />
                        </div>
                        <div>
                            <FieldLabel icon={Store} label="Requested From Store" />
                            <SearchableCombobox
                                value={reqFromStore}
                                onChange={(v) => setReqFromStore(v === "" ? "" : Number(v))}
                                options={storesStartWith.map((s) => ({
                                    label: s.StoreName,
                                    value: s.StoreID,
                                }))}
                                placeholder="Select Store"
                                searchPlaceholder="Search store…"
                                emptyText="No stores found."
                                icon={<Store size={14} />}
                                onOpen={() => dispatch(fetchStoreStartWith())}
                            />
                        </div>
                    </div>

                    {/* Row 2 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-5">
                        <div>
                            <FieldLabel icon={Hash} label="Requested No." />
                            <SearchableCombobox
                                value={requestedNo}
                                onChange={handleRequestedNoChange}
                                options={transferRequestsStartWith.map((r) => ({
                                    label: r.ItemTransferRequestRefNo,
                                    value: String(r.ItemTransferRequestMId),
                                }))}
                                placeholder="Select Transfer Req. No."
                                searchPlaceholder="Search req. no…"
                                emptyText="No requests found."
                                icon={<Hash size={14} />}
                            />
                        </div>
                        <div>
                            <FieldLabel icon={Store} label="Requested To Store" />
                            <InputField
                                icon={<Store size={14} />}
                                placeholder="Store name"
                                value={requestedToStoreLabel}
                                readOnly
                            />
                        </div>
                        <div>
                            <FieldLabel icon={GitBranch} label="Requested Branch" />
                            <InputField
                                icon={<GitBranch size={14} />}
                                placeholder="Branch name"
                                value={requestedBranchLabel}
                                readOnly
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
                                <StickyNote size={14} className="absolute left-3 top-3.5 pointer-events-none text-[#93b8d8] dark:text-slate-500" />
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

                {/* ── Action Buttons ──────────────────────────────────────────────── */}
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
                        disabled={saveChangesLoading}
                        className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all hover:shadow-xl hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer bg-[#004687] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
                    >
                        <Save size={15} />
                        {saveChangesLoading ? "Saving…" : "Submit"}
                    </button>
                </div>

            </div>
        </div>
    );
};

export default CreateItemTransferApproval;
