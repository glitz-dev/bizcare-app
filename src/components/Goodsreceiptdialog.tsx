import { useState, useCallback, useMemo, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import type { AppDispatch, RootState } from "@/store";
import {
    fetchInPassDetails,
    fetchInPassDocs,
    fetchInPassItemDetails,
    clearInPassDetails,
    type InPassItemDetail,
} from "@/store/features/inventory/procurement/purchaseSlice";
import {
    Search,
    X,
    Package,
    CalendarDays,
    Hash,
    FileText,
    Building2,
    ShoppingCart,
    ChevronRight,
    ReceiptText,
    BadgeCheck,
    Clock,
    Filter,
    RefreshCw,
    CheckCircle2,
    CircleDot,
    Layers,
    Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GoodsReceiptRow {
    id: number; // InPassID
    grNo: string;
    date: string;
    grAmount: number;
    billNo: string;
    orderNo: string;
    orderDate: string;
    supplier: string;
    against: string;
    orderStatus: string;
}

interface GoodsReceiptDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    invoiceTaxTypeId: number;
    supplierId: number;
    onSelect?: (rows: GoodsReceiptRow[], items: InPassItemDetail[]) => void;
}

function getToday() {
    const d = new Date();
    return d.toISOString().split("T")[0];
}

const fmtAmount = (n: number) =>
    `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: GoodsReceiptRow["orderStatus"] }) {
    const map = {
        Pending: {
            label: "Pending",
            icon: Clock,
            cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30",
            dot: "bg-amber-400",
        },
        Partial: {
            label: "Partial",
            icon: CircleDot,
            cls: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/30",
            dot: "bg-sky-400",
        },
        Completed: {
            label: "Completed",
            icon: BadgeCheck,
            cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30",
            dot: "bg-emerald-400",
        },
        Approved: {
            label: "Approved",
            icon: BadgeCheck,
            cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30",
            dot: "bg-emerald-400",
        },
    };
    const cfg = (map as Record<string, typeof map.Pending | undefined>)[status];
    if (!cfg) {
        return status ? (
            <span className="text-[12px] text-slate-500 dark:text-slate-400">{status}</span>
        ) : null;
    }
    return (
        <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border", cfg.cls)}>
            <span className={cn("w-1.5 h-1.5 rounded-full", cfg.dot)} />
            {cfg.label}
        </span>
    );
}

// ─── Checkbox ─────────────────────────────────────────────────────────────────

function CheckBox({ checked }: { checked: boolean }) {
    return (
        <span
            className={cn(
                "w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors",
                checked
                    ? "bg-[#004687] border-[#004687] dark:bg-[#58a6ff] dark:border-[#58a6ff]"
                    : "bg-white border-slate-300 dark:bg-[#0d1117] dark:border-[#30363d]"
            )}
        >
            {checked && <Check size={11} strokeWidth={3} className="text-white dark:text-[#0d1117]" />}
        </span>
    );
}

// ─── Shared classes ───────────────────────────────────────────────────────────

const labelCls =
    "flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5";

const inputCls =
    "w-full h-9 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-[#30363d] rounded-lg px-3 dark:[color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#004687]/20 dark:focus:ring-[#58a6ff]/30 focus:border-[#004687]/60 dark:focus:border-[#58a6ff] transition-all shadow-sm";

// ─── Main Component ───────────────────────────────────────────────────────────

export default function GoodsReceiptDialog({
    open,
    onOpenChange,
    invoiceTaxTypeId,
    supplierId,
    onSelect,
}: GoodsReceiptDialogProps) {
    const dispatch = useDispatch<AppDispatch>();
    const { inPassDetails, inPassDetailsLoading: loading, inPassDetailsError, inPassDocs } = useSelector(
        (state: RootState) => state.purchase
    );
    const [againstId, setAgainstId] = useState("");

    // Load the "against" documents (GR types) when the dialog opens, default to the first
    useEffect(() => {
        if (open && inPassDocs.length === 0) dispatch(fetchInPassDocs());
    }, [open, inPassDocs.length, dispatch]);

    useEffect(() => {
        if (!againstId && inPassDocs.length > 0) setAgainstId(String(inPassDocs[0].DocumentID));
    }, [inPassDocs, againstId]);
    const [submitting, setSubmitting] = useState(false);
    const [startDate, setStartDate] = useState(getToday());
    const [endDate, setEndDate] = useState(getToday());
    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState<GoodsReceiptRow[]>([]);
    const [searched, setSearched] = useState(false);

    // Map API InPassDetail → table row shape
    const rows = useMemo<GoodsReceiptRow[]>(
        () =>
            inPassDetails.map((d) => ({
                id: d.InPassID,
                grNo: d.InPassNo,
                date: d.InPassDate,
                grAmount: d.InPassAmount,
                billNo: d.BillNo,
                orderNo: d.OrderNo,
                orderDate: d.OrderDate,
                supplier: d.Supplier || d.JobWorker,
                against: d.Against,
                orderStatus: d.OrderStatus,
            })),
        [inPassDetails]
    );

    const toApiDate = (iso: string) => {
        const [y, m, d] = iso.split("-");
        return `${d}-${m}-${y}`;
    };

    const handleSearch = useCallback(() => {
        if (!supplierId) {
            toast.error("Select a supplier first");
            return;
        }
        if (!againstId) {
            toast.error("Select an Against document");
            return;
        }
        setSearched(true);
        dispatch(
            fetchInPassDetails({
                From: toApiDate(startDate),
                To: toApiDate(endDate),
                currentPage: 1,
                documentId: Number(againstId),
                rowsPerPage: 100,
                searchStr: search.trim(),
                supplierID: supplierId,
            })
        );
    }, [dispatch, supplierId, againstId, startDate, endDate, search]);

    const toggleRow = useCallback((row: GoodsReceiptRow) => {
        setSelected((prev) =>
            prev.some((r) => r.id === row.id)
                ? prev.filter((r) => r.id !== row.id)
                : [...prev, row]
        );
    }, []);

    const removeSelected = useCallback((id: number) => {
        setSelected((prev) => prev.filter((r) => r.id !== id));
    }, []);

    const handleSelect = useCallback(async () => {
        if (selected.length === 0) return;
        if (!invoiceTaxTypeId) {
            toast.error("Select an Invoice Tax Type first");
            return;
        }
        setSubmitting(true);
        try {
            const items = await dispatch(
                fetchInPassItemDetails({
                    ids: selected.map((r) => r.id),
                    invTaxTypeID: invoiceTaxTypeId,
                })
            ).unwrap();
            if (items.length === 0) {
                toast.error("No items found for the selected goods receipts");
                return;
            }
            onSelect?.(selected, items);
            onOpenChange(false);
        } catch (err) {
            toast.error(typeof err === "string" ? err : "Failed to load goods receipt items");
        } finally {
            setSubmitting(false);
        }
    }, [selected, invoiceTaxTypeId, dispatch, onSelect, onOpenChange]);

    const handleReset = () => {
        setStartDate(getToday());
        setEndDate(getToday());
        setSearch("");
        dispatch(clearInPassDetails());
        setSearched(false);
    };

    const totalAmount = rows.reduce((s, r) => s + r.grAmount, 0);
    const selectedTotal = selected.reduce((s, r) => s + r.grAmount, 0);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="flex flex-col max-w-[95vw] xl:max-w-[1000px] p-0 gap-0 overflow-hidden rounded-2xl border-0 dark:border dark:border-[#30363d] shadow-2xl bg-white dark:bg-[#161b22]"
                style={{ maxHeight: "94vh" }}
            >
                {/* ── Header ── */}
                <DialogHeader className="p-0 shrink-0">
                    <div className="bg-gradient-to-r from-[#004687] via-[#005da8] to-[#0074cc] dark:from-[#0d2a4a] dark:via-[#0f3560] dark:to-[#11417a] px-6 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center ring-1 ring-white/20 shadow-inner">
                                <ReceiptText size={18} className="text-white" />
                            </div>
                            <div>
                                <DialogTitle className="text-white text-[16px] font-bold tracking-wide leading-tight">
                                    Goods Receipt Details
                                </DialogTitle>
                                <p className="text-white/60 text-[11px] mt-0.5">
                                    Select one or more goods receipts to link to this purchase
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => onOpenChange(false)}
                            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/25 transition-colors flex items-center justify-center border border-white/20 cursor-pointer"
                        >
                            <X size={14} className="text-white" />
                        </button>
                    </div>
                </DialogHeader>

                {/* ── Selected Goods Receipts ── */}
                {selected.length > 0 && (
                    <div className="shrink-0 px-6 pt-3 pb-2 bg-white dark:bg-[#161b22] border-b border-slate-200 dark:border-[#30363d]">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <CheckCircle2 size={14} className="text-[#004687] dark:text-[#58a6ff]" />
                                <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-200">
                                    Selected Goods Receipts
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#004687]/10 text-[#004687] dark:bg-[#58a6ff]/15 dark:text-[#58a6ff]">
                                    {selected.length}
                                </span>
                            </div>
                            <button
                                onClick={() => setSelected([])}
                                className="text-[11px] font-medium text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer"
                            >
                                Clear all
                            </button>
                        </div>
                        <div className="max-h-[96px] overflow-auto rounded-lg border border-slate-200 dark:border-[#30363d]">
                            <table className="w-full text-[12px] border-collapse">
                                <thead className="sticky top-0 z-10">
                                    <tr className="bg-slate-100 dark:bg-[#21262d]">
                                        {["Sl.No.", "GR No.", "Date", "GR Amount", "Bill No.", "Order No.", "Order Date", "Supplier / Job Worker", "Against", ""].map((h, i) => (
                                            <th
                                                key={i}
                                                className="px-3 py-1.5 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide whitespace-nowrap"
                                            >
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {selected.map((row, idx) => (
                                        <tr
                                            key={row.id}
                                            className="border-t border-slate-100 dark:border-[#30363d] bg-[#004687]/[0.04] dark:bg-[#58a6ff]/[0.06]"
                                        >
                                            <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400 font-mono">{idx + 1}</td>
                                            <td className="px-3 py-1.5 font-semibold text-[#004687] dark:text-[#58a6ff] whitespace-nowrap">{row.grNo}</td>
                                            <td className="px-3 py-1.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.date}</td>
                                            <td className="px-3 py-1.5 text-right font-semibold text-slate-800 dark:text-slate-100 tabular-nums whitespace-nowrap">{fmtAmount(row.grAmount)}</td>
                                            <td className="px-3 py-1.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.billNo}</td>
                                            <td className="px-3 py-1.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.orderNo}</td>
                                            <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">{row.orderDate}</td>
                                            <td className="px-3 py-1.5 text-slate-700 dark:text-slate-200 font-medium whitespace-nowrap">{row.supplier}</td>
                                            <td className="px-3 py-1.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.against}</td>
                                            <td className="px-3 py-1.5 text-right">
                                                <button
                                                    onClick={() => removeSelected(row.id)}
                                                    className="w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
                                                    title="Remove"
                                                >
                                                    <X size={12} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ── Filters ── */}
                <div className="shrink-0 bg-slate-50/80 dark:bg-[#161b22] border-b border-slate-200 dark:border-[#30363d] px-6 py-3">
                    <div className="flex flex-wrap items-end gap-3">
                        {/* Start Date */}
                        <div className="flex-1 min-w-[140px]">
                            <label className={labelCls}>
                                <CalendarDays size={10} className="text-[#004687] dark:text-[#58a6ff]" />
                                Start Date
                            </label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className={inputCls}
                            />
                        </div>

                        {/* End Date */}
                        <div className="flex-1 min-w-[140px]">
                            <label className={labelCls}>
                                <CalendarDays size={10} className="text-[#004687] dark:text-[#58a6ff]" />
                                End Date
                            </label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className={inputCls}
                            />
                        </div>

                        {/* Against */}
                        <div className="flex-1 min-w-[160px]">
                            <label className={labelCls}>
                                <FileText size={10} className="text-[#004687] dark:text-[#58a6ff]" />
                                Against
                            </label>
                            <select
                                value={againstId}
                                onChange={(e) => setAgainstId(e.target.value)}
                                className={inputCls}
                            >
                                {inPassDocs.length === 0 && <option value="">Loading…</option>}
                                {inPassDocs.map((d) => (
                                    <option key={d.DocumentID} value={d.DocumentID}>
                                        {d.DisplayDocName || d.DocumentName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Search */}
                        <div className="flex-[2] min-w-[200px]">
                            <label className={labelCls}>
                                <Search size={10} className="text-[#004687] dark:text-[#58a6ff]" />
                                Search
                            </label>
                            <div className="relative">
                                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                                    placeholder="GR No, Supplier, Bill No…"
                                    className={cn(inputCls, "pl-8 placeholder:text-slate-300 dark:placeholder:text-slate-600")}
                                />
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 pb-0.5">
                            <Button
                                size="sm"
                                onClick={handleSearch}
                                disabled={loading}
                                className="h-9 px-5 bg-[#004687] hover:bg-[#003a70] dark:bg-[#58a6ff] dark:hover:bg-[#79b8ff] text-white dark:text-[#0d1117] text-[13px] font-semibold rounded-lg gap-2 shadow-none transition-colors"
                            >
                                {loading ? (
                                    <RefreshCw size={13} className="animate-spin" />
                                ) : (
                                    <Search size={13} />
                                )}
                                Search
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleReset}
                                className="h-9 px-3 border-slate-200 dark:border-[#30363d] text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#21262d] dark:bg-transparent rounded-lg"
                                title="Reset filters"
                            >
                                <RefreshCw size={13} />
                            </Button>
                        </div>
                    </div>
                </div>

                {/* ── Table ── */}
                <div className="overflow-auto flex-1 min-h-0 bg-white dark:bg-[#161b22]">
                    {!searched && !loading && (
                        <div className="flex flex-col items-center justify-center py-16 gap-3">
                            <div className="w-16 h-16 rounded-2xl bg-[#004687]/8 dark:bg-[#58a6ff]/10 flex items-center justify-center">
                                <Filter size={28} className="text-[#004687]/40 dark:text-[#58a6ff]/50" />
                            </div>
                            <p className="text-[14px] font-semibold text-slate-500 dark:text-slate-400">Set filters and click Search</p>
                            <p className="text-[12px] text-slate-400 dark:text-slate-500">Goods receipt records will appear here</p>
                        </div>
                    )}

                    {loading && (
                        <div className="flex flex-col items-center justify-center py-16 gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-[#004687]/10 dark:bg-[#58a6ff]/10 flex items-center justify-center">
                                <RefreshCw size={22} className="text-[#004687] dark:text-[#58a6ff] animate-spin" />
                            </div>
                            <p className="text-[13px] text-slate-500 dark:text-slate-400">Loading records…</p>
                        </div>
                    )}

                    {searched && !loading && rows.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-16 gap-3">
                            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-[#21262d] flex items-center justify-center">
                                <Package size={28} className="text-slate-400" />
                            </div>
                            <p className="text-[14px] font-semibold text-slate-500 dark:text-slate-400">No Records Found</p>
                            <p className="text-[12px] text-slate-400 dark:text-slate-500">{inPassDetailsError ?? "Try adjusting the date range or search query"}</p>
                        </div>
                    )}

                    {!loading && rows.length > 0 && (
                        <table className="w-full text-[13px] border-collapse">
                            <thead className="sticky top-0 z-10">
                                <tr className="bg-[#004687] dark:bg-[#21262d]">
                                    {[
                                        { icon: Hash, label: "Sl.No." },
                                        { icon: ReceiptText, label: "GR No." },
                                        { icon: CalendarDays, label: "Date" },
                                        { icon: null, label: "GR Amount" },
                                        { icon: FileText, label: "Bill No." },
                                        { icon: Layers, label: "Order No." },
                                        { icon: CalendarDays, label: "Order Date" },
                                        { icon: Building2, label: "Supplier / Job Worker" },
                                        { icon: ShoppingCart, label: "Against" },
                                        { icon: BadgeCheck, label: "Order Status" },
                                    ].map(({ icon: Icon, label }) => (
                                        <th
                                            key={label}
                                            className="px-3 py-2.5 text-left text-[11px] font-semibold text-white/90 dark:text-slate-300 uppercase tracking-wide whitespace-nowrap border-r border-white/10 last:border-r-0"
                                        >
                                            <span className="flex items-center gap-1.5">
                                                {Icon && <Icon size={11} className="opacity-70" />}
                                                {label}
                                            </span>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row, idx) => {
                                    const isSelected = selected.some((r) => r.id === row.id);
                                    return (
                                        <tr
                                            key={row.id}
                                            onClick={() => toggleRow(row)}
                                            className={cn(
                                                "cursor-pointer border-b border-slate-100 dark:border-[#30363d] transition-all duration-100",
                                                isSelected
                                                    ? "bg-[#004687]/8 dark:bg-[#58a6ff]/10 ring-1 ring-inset ring-[#004687]/20 dark:ring-[#58a6ff]/30"
                                                    : idx % 2 === 0
                                                        ? "bg-white dark:bg-[#161b22] hover:bg-sky-50/50 dark:hover:bg-[#58a6ff]/5"
                                                        : "bg-slate-50/60 dark:bg-[#0d1117]/60 hover:bg-sky-50/50 dark:hover:bg-[#58a6ff]/5"
                                            )}
                                        >
                                            <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 font-mono text-[12px]">
                                                <div className="flex items-center gap-2">
                                                    <CheckBox checked={isSelected} />
                                                    <span className="text-slate-400">{idx + 1}</span>
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <span className={cn(
                                                    "font-semibold",
                                                    isSelected ? "text-[#004687] dark:text-[#58a6ff]" : "text-slate-700 dark:text-slate-200"
                                                )}>
                                                    {row.grNo}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.date}</td>
                                            <td className="px-3 py-2.5 text-right font-semibold text-slate-800 dark:text-slate-100 tabular-nums whitespace-nowrap">
                                                {fmtAmount(row.grAmount)}
                                            </td>
                                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.billNo}</td>
                                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.orderNo}</td>
                                            <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">{row.orderDate}</td>
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5">
                                                    <div className="w-6 h-6 rounded-md bg-[#004687]/8 dark:bg-[#58a6ff]/10 flex items-center justify-center shrink-0">
                                                        <Building2 size={11} className="text-[#004687] dark:text-[#58a6ff]" />
                                                    </div>
                                                    <span className="text-slate-700 dark:text-slate-200 font-medium">{row.supplier}</span>
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.against}</td>
                                            <td className="px-3 py-2.5">
                                                <StatusBadge status={row.orderStatus} />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* ── Footer ── */}
                <div className="shrink-0 bg-white dark:bg-[#161b22] border-t border-slate-200 dark:border-[#30363d] px-6 py-3.5 flex items-center justify-between">
                    {/* Summary stats */}
                    {rows.length > 0 || selected.length > 0 ? (
                        <div className="flex items-center gap-5 text-[12px]">
                            {rows.length > 0 && (
                                <>
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Layers size={13} className="text-[#004687] dark:text-[#58a6ff]" />
                                        <span>{rows.length} record{rows.length !== 1 ? "s" : ""}</span>
                                    </div>
                                    <div className="w-px h-4 bg-slate-200 dark:bg-[#30363d]" />
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                            {fmtAmount(totalAmount)}
                                        </span>
                                        <span>total value</span>
                                    </div>
                                </>
                            )}
                            {selected.length > 0 && (
                                <>
                                    {rows.length > 0 && <div className="w-px h-4 bg-slate-200 dark:bg-[#30363d]" />}
                                    <div className="flex items-center gap-1.5 text-[#004687] dark:text-[#58a6ff]">
                                        <CheckCircle2 size={13} />
                                        <span className="font-medium">
                                            {selected.length} selected · <span className="tabular-nums">{fmtAmount(selectedTotal)}</span>
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>
                    ) : (
                        <p className="text-[12px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                            <Filter size={12} />
                            Use filters above to search for goods receipts
                        </p>
                    )}

                    {/* Action buttons */}
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenChange(false)}
                            className="h-9 px-5 text-[13px] font-medium border-slate-200 dark:border-[#30363d] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#21262d] dark:bg-transparent rounded-lg"
                        >
                            Cancel
                        </Button>
                        <Button
                            size="sm"
                            onClick={handleSelect}
                            disabled={selected.length === 0 || submitting}
                            className="h-9 px-5 text-[13px] font-semibold bg-[#004687] hover:bg-[#003a70] dark:bg-[#58a6ff] dark:hover:bg-[#79b8ff] text-white dark:text-[#0d1117] rounded-lg gap-2 shadow-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? (
                                <RefreshCw size={14} className="animate-spin" />
                            ) : (
                                <ChevronRight size={14} />
                            )}
                            {selected.length > 1 ? `Add ${selected.length} GRs` : "Select GR"}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
