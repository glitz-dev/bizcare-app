import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store";
import { fetchDocumentAdditionDeductionHeads } from "@/store/features/inventory/procurement/purchaseSlice";
import { RefreshCw, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdditionSaveRow {
    headId: number;
    ledger: string;
    amount: number;
}

interface AdditionDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    documentId: number;
    invoiceTaxTypeId: number;
    currencyId: number;
    onSave?: (rows: AdditionSaveRow[]) => void;
}

interface DialogRow {
    headId: number;
    particulars: string;
    currency: string;
    base: string; // "Amount (Without Tax)" as typed
    includeTax: boolean;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdditionDialog({
    open,
    onOpenChange,
    documentId,
    invoiceTaxTypeId,
    currencyId,
    onSave,
}: AdditionDialogProps) {
    const dispatch = useDispatch<AppDispatch>();
    const { additionHeads, additionHeadsLoading: loading, additionHeadsError } = useSelector(
        (state: RootState) => state.purchase
    );

    const [rows, setRows] = useState<DialogRow[]>([]);
    const [taxValue, setTaxValue] = useState("0");

    // Call the API every time the modal opens
    useEffect(() => {
        if (!open) return;
        dispatch(
            fetchDocumentAdditionDeductionHeads({
                documentId,
                isAddition: true,
                invoiceTaxTypeID: invoiceTaxTypeId,
                CurrencyID: currencyId,
            })
        );
    }, [open, dispatch, documentId, invoiceTaxTypeId, currencyId]);

    // Prefill the table from the response
    useEffect(() => {
        if (!open || loading) return;
        setRows(
            additionHeads.map((h) => ({
                headId: h.HeadID,
                particulars: h.ServiceItem,
                currency: h.Currency,
                base: "",
                includeTax: false,
            }))
        );
        const first = additionHeads[0];
        setTaxValue(String(first?.TaxPercentage ?? first?.TaxValue ?? 0));
    }, [open, loading, additionHeads]);

    const taxPct = parseFloat(taxValue) || 0;

    const rowAmount = (r: DialogRow) => {
        const base = parseFloat(r.base) || 0;
        return r.includeTax ? base + base * (taxPct / 100) : base;
    };

    const allChecked = rows.length > 0 && rows.every((r) => r.includeTax);

    const updateRow = (idx: number, patch: Partial<DialogRow>) =>
        setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));

    const total = useMemo(
        () => rows.reduce((s, r) => s + rowAmount(r), 0),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [rows, taxPct]
    );

    const handleSave = () => {
        const out = rows
            .map((r) => ({ headId: r.headId, ledger: r.particulars, amount: rowAmount(r) }))
            .filter((r) => r.amount > 0);
        onSave?.(out);
        onOpenChange(false);
    };

    const thCls = "px-3 py-2 text-[11px] font-bold text-white uppercase tracking-wide";
    const inputCls =
        "w-full h-8 px-2 text-[13px] text-right tabular-nums bg-transparent border-b border-slate-300 dark:border-[#30363d] text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#2196f3] placeholder:text-slate-300 dark:placeholder:text-slate-600";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-w-[95vw] xl:max-w-[1000px] p-0 gap-0 overflow-hidden rounded-md border-0 dark:border dark:border-[#30363d] shadow-2xl bg-white dark:bg-[#161b22]"
                style={{ maxHeight: "94vh" }}
            >
                <DialogHeader className="p-0 shrink-0">
                    <div className="bg-[#2196f3] dark:bg-[#0f3560] px-6 py-4">
                        <DialogTitle className="text-white text-[16px] font-bold uppercase tracking-wide">
                            Additions and Deductions
                        </DialogTitle>
                    </div>
                </DialogHeader>

                <div className="p-5 overflow-auto">
                    <div className="border border-slate-200 dark:border-[#30363d] overflow-hidden">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-[#2196f3] dark:bg-[#21262d]">
                                    <th className={cn(thCls, "text-left w-16")}>Sl.No.</th>
                                    <th className={cn(thCls, "text-left")}>Particulars</th>
                                    <th className={cn(thCls, "text-left w-48")}>Currency</th>
                                    <th className={cn(thCls, "text-right w-56")}>Amount(Without Tax)</th>
                                    <th className={cn(thCls, "text-right w-56")}>Amount</th>
                                    <th className={cn(thCls, "text-center w-28")}>Include Tax</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && (
                                    <tr>
                                        <td colSpan={6} className="py-8 text-center text-[13px] text-slate-500 dark:text-slate-400">
                                            <RefreshCw size={14} className="inline animate-spin mr-2" />
                                            Loading…
                                        </td>
                                    </tr>
                                )}
                                {!loading && rows.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="py-8 text-center text-[13px] text-slate-400 dark:text-slate-500">
                                            {additionHeadsError ?? "No addition heads found"}
                                        </td>
                                    </tr>
                                )}
                                {!loading &&
                                    rows.map((r, idx) => (
                                        <tr key={`${r.headId}-${idx}`} className="border-t border-slate-100 dark:border-[#30363d]">
                                            <td className="px-3 py-2 text-[13px] text-slate-600 dark:text-slate-300">{idx + 1}</td>
                                            <td className="px-3 py-2 text-[13px] text-slate-700 dark:text-slate-200">{r.particulars}</td>
                                            <td className="px-3 py-2 text-[13px] text-slate-700 dark:text-slate-200">{r.currency}</td>
                                            <td className="px-3 py-2">
                                                <input
                                                    type="number"
                                                    className={inputCls}
                                                    placeholder="Amt without Tax"
                                                    value={r.base}
                                                    onChange={(e) => updateRow(idx, { base: e.target.value })}
                                                />
                                            </td>
                                            <td className="px-3 py-2">
                                                <input
                                                    readOnly
                                                    className={inputCls}
                                                    placeholder="Amount"
                                                    value={rowAmount(r) ? rowAmount(r).toFixed(2) : ""}
                                                />
                                            </td>
                                            <td className="px-3 py-2 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => updateRow(idx, { includeTax: !r.includeTax })}
                                                    className={cn(
                                                        "w-4 h-4 rounded-[3px] border inline-flex items-center justify-center cursor-pointer",
                                                        r.includeTax
                                                            ? "bg-[#2196f3] border-[#2196f3]"
                                                            : "bg-white border-slate-300 dark:bg-[#0d1117] dark:border-[#30363d]"
                                                    )}
                                                >
                                                    {r.includeTax && <Check size={11} strokeWidth={3} className="text-white" />}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-end gap-6 mt-5 px-1">
                        <div>
                            <label className="block text-[13px] text-slate-600 dark:text-slate-300 mb-1">Tax Value</label>
                            <input
                                type="number"
                                value={taxValue}
                                onChange={(e) => setTaxValue(e.target.value)}
                                className="w-52 h-9 px-3 text-[13px] border border-slate-400 dark:border-[#30363d] bg-white dark:bg-[#0d1117] text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#2196f3]"
                            />
                        </div>
                        <label className="flex items-center gap-2 h-9 text-[13px] text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={allChecked}
                                disabled={rows.length === 0}
                                onChange={(e) => setRows((prev) => prev.map((r) => ({ ...r, includeTax: e.target.checked })))}
                            />
                            Add Tax
                        </label>
                        <span className="ml-auto text-[13px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                            Total: ₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </span>
                    </div>
                </div>

                <div className="border-t border-slate-200 dark:border-[#30363d] px-5 py-4 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={loading}
                        className="h-9 px-5 bg-[#2196f3] hover:bg-[#1e88e5] text-white text-[12px] font-bold uppercase rounded-sm disabled:opacity-50 cursor-pointer"
                    >
                        Save
                    </button>
                    <button
                        type="button"
                        onClick={() => onOpenChange(false)}
                        className="h-9 px-5 bg-[#ffa000] hover:bg-[#fb8c00] text-white text-[12px] font-bold uppercase rounded-sm cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
