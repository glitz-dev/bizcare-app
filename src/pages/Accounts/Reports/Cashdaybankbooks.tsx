"use client";

import { useState, useMemo, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { BookOpen, CalendarDays, Search, Printer, ChevronsUpDown, X, Check } from "lucide-react";
import { type Column } from "react-data-grid";

import type { AppDispatch, RootState } from "@/store";
import {
    fetchCashHeads,
    fetchBankHeads,
    fetchBookEntries,
    clearBookEntries,
    type BookRow as ApiBookRow,
} from "../../../store/features/Accounts/reports/cashdaybankbookSlice";

import { PageHeader } from "../../../common/PageHeader";
import { DataTable, FilterHeader } from "../../../common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";

// ─── Types ────────────────────────────────────────────────────────────────────
type BookType = "day" | "cash" | "bank";
type RowKind = "opening" | "txn" | "total" | "closing";

interface BookRow {
    id: number;
    kind: RowKind;
    document: string;
    voucherDate: string;
    voucherNo: string;
    particulars: string;
    debit: number;
    credit: number;
    narration: string;
}

type FilterKey = "document" | "voucherDate" | "voucherNo" | "particulars" | "debit" | "credit" | "narration";

const BOOK_OPTIONS: { key: BookType; label: string }[] = [
    { key: "day", label: "Day Book" },
    { key: "cash", label: "Cash Book" },
    { key: "bank", label: "Bank Book" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatAmount = (value: number) =>
    value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (v: string | null) => {
    if (!v) return "";
    const m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : v; // YYYY-MM-DD → DD-MM-YYYY, otherwise as-is
};

// API row → grid row. Summary rows (opening / total / closing) read different amount fields.
const toGridRow = (r: ApiBookRow, kind: RowKind, id: number): BookRow => {
    const isTxn = kind === "txn";
    const [debit, credit] =
        kind === "opening" ? [r.DebitOp ?? r.DebitCur, r.CreditOp ?? r.CreditCur]
        : kind === "closing" ? [r.DebitClose ?? r.DebitCur, r.CreditClose ?? r.CreditCur]
        : [r.DebitCur, r.CreditCur];

    return {
        id,
        kind,
        document: isTxn ? r.DocumentName ?? "" : "",
        voucherDate: isTxn ? formatDate(r.VoucherDate) : "",
        voucherNo: isTxn ? r.VoucherNo ?? "" : "",
        particulars: r.Description ?? "",
        debit: debit ?? 0,
        credit: credit ?? 0,
        narration: isTxn ? r.Narration ?? "" : r.Description ?? "",
    };
};

const today = new Date().toISOString().split("T")[0];

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Cashdaybankbooks() {
    const dispatch = useDispatch<AppDispatch>();
    const {
        headList, headLoading, bankHeadList, bankHeadLoading, openingRow, transactions, totalRow, closingRow, bookLoading,
    } = useSelector((s: RootState) => s.cashDayBankBooks);

    const [book, setBook] = useState<BookType>("cash");
    const [fromDate, setFromDate] = useState(today);
    const [toDate, setToDate] = useState(today);

    const [headId, setHeadId] = useState<number | null>(null);
    const [headOpen, setHeadOpen] = useState(false);
    const head = (book === "bank" ? bankHeadList : headList).find((h: any) => h.HeadID === headId)?.HeadName ?? "";

    const [filters, setFilters] = useState<Record<FilterKey, string>>({
        document: "",
        voucherDate: "",
        voucherNo: "",
        particulars: "",
        debit: "",
        credit: "",
        narration: "",
    });

    // Load account heads once; clear book entries when leaving the page.
    useEffect(() => {
        dispatch(fetchCashHeads())
            .unwrap()
            .catch((e: any) => toast.error(typeof e === "string" ? e : "Failed to load account heads"));
        return () => {
            dispatch(clearBookEntries());
        };
    }, [dispatch]);

    // Pre-select the first head once the list arrives (only when nothing is selected yet).
    useEffect(() => {
        if (headList.length) setHeadId((prev) => prev ?? headList[0].HeadID);
    }, [headList]);

    const handleShow = async () => {
        // Cash Book and Bank Book use the ledger API; only Day Book has no API yet.
        if (book === "day") {
            toast.info(`${BOOK_OPTIONS.find((b) => b.key === book)?.label} API is not available yet.`);
            return;
        }
        if (headId === null) return void toast.error("Select an account head.");
        if (!fromDate || !toDate) return void toast.error("Select both dates.");
        if (fromDate > toDate) return void toast.error("From Date cannot be after To Date.");

        try {
            await dispatch(fetchBookEntries({ acHeadId: headId, fromDate, toDate })).unwrap();
        } catch (e) {
            toast.error(typeof e === "string" ? e : "Failed to fetch book entries");
        }
    };

    const handlePrint = () => window.print(); // placeholder until a print endpoint exists

    const headOptions = book === "cash" ? headList : book === "bank" ? bankHeadList : [];

    // Bank heads load when Bank Book is selected (and retry when the dropdown is opened if still empty).
    const loadBankHeads = () => {
        if (bankHeadList.length || bankHeadLoading) return;
        dispatch(fetchBankHeads())
            .unwrap()
            .catch((e: any) => toast.error(typeof e === "string" ? e : "Failed to load bank heads"));
    };

    const handleHeadOpenChange = (open: boolean) => {
        setHeadOpen(open);
        if (open && book === "bank") loadBankHeads();
    };

    const handleBookChange = (next: BookType) => {
        setBook(next);
        dispatch(clearBookEntries());
        setHeadId(next === "cash" ? headList[0]?.HeadID ?? null : null);
        if (next === "bank") loadBankHeads();
    };

    // Opening / total / closing rows come from the server; column filters only narrow the voucher rows.
    const rows: BookRow[] = useMemo(() => {
        const active = (Object.entries(filters) as [FilterKey, string][]).filter(([, v]) => v.trim());

        const txns = transactions.map((r: any, i: number) => toGridRow(r, "txn", i + 1));
        const filtered = txns.filter((row: any) =>
            active.every(([key, value]) => {
                const needle = value.trim().toLowerCase();
                const cell = key === "debit" || key === "credit" ? formatAmount(row[key]) : row[key];
                return cell.toLowerCase().includes(needle);
            })
        );

        return [
            ...(openingRow ? [toGridRow(openingRow, "opening", -1)] : []),
            ...filtered,
            ...(totalRow ? [toGridRow(totalRow, "total", -2)] : []),
            ...(closingRow ? [toGridRow(closingRow, "closing", -3)] : []),
        ];
    }, [filters, openingRow, transactions, totalRow, closingRow]);

    const recordCount = rows.filter((r) => r.kind === "txn").length;

    const columns: Column<BookRow>[] = useMemo(() => {
        const filterHeader = (key: FilterKey) => (props: any) => (
            <FilterHeader
                column={props.column}
                filterValue={filters[key]}
                onFilterChange={(value: string) => setFilters((prev) => ({ ...prev, [key]: value }))}
                {...(props as any)}
            />
        );

        const textClass = (kind: RowKind) =>
            kind === "txn"
                ? "text-xs font-medium text-slate-700 dark:text-slate-200"
                : kind === "total"
                    ? "text-xs font-bold text-emerald-700 dark:text-emerald-300"
                    : "text-xs font-bold text-amber-700 dark:text-amber-300";

        const textCol = (key: FilterKey, name: string, width?: number): Column<BookRow> => ({
            key,
            name,
            width,
            minWidth: width ? undefined : 200,
            resizable: true,
            renderHeaderCell: filterHeader(key),
            renderCell: ({ row }) => <span className={textClass(row.kind)}>{row[key]}</span>,
        });

        const amountCol = (key: "debit" | "credit", name: string): Column<BookRow> => ({
            key,
            name,
            width: 150,
            resizable: true,
            renderHeaderCell: filterHeader(key),
            renderCell: ({ row }) => {
                const value = row[key];
                return (
                    <div className="w-full text-right">
                        <span
                            className={
                                row.kind === "txn"
                                    ? value > 0
                                        ? "text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums"
                                        : "text-xs text-slate-400 dark:text-slate-500 tabular-nums"
                                    : `${textClass(row.kind)} tabular-nums`
                            }
                        >
                            {formatAmount(value)}
                        </span>
                    </div>
                );
            },
        });

        return [
            {
                key: "sno",
                name: "#",
                width: 60,
                frozen: true,
                resizable: false,
                renderHeaderCell: () => (
                    <div className="flex flex-col gap-1 py-1 px-2">
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                            #
                        </div>
                    </div>
                ),
                renderCell: ({ row, rowIdx }: any) => (
                    <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                        {row.kind === "txn" ? rowIdx : ""}
                    </span>
                ),
            },
            textCol("document", "Document", 140),
            textCol("voucherDate", "Voucher Date", 140),
            textCol("voucherNo", "Voucher No", 140),
            textCol("particulars", "Particulars"),
            amountCol("debit", "Debit Amount"),
            amountCol("credit", "Credit Amount"),
            textCol("narration", "Narration"),
        ] as Column<BookRow>[];
    }, [filters]);

    const title = BOOK_OPTIONS.find((b) => b.key === book)?.label ?? "";

    return (
        <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
            {/* Header */}
            <PageHeader
                title="Day Book, Cash Book & Bank Book"
                subtitle="Accounts · Reports"
                icon={<BookOpen size={16} className="text-white" />}
                showCreateButton={false}
            />

            {/* Body */}
            <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

                {/* ── Filters Card ── */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
                    <div className="flex items-end gap-3 flex-wrap">

                        {/* Book type */}
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                Book
                            </label>
                            <div className="flex h-8 items-center rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 gap-0.5">
                                {BOOK_OPTIONS.map(({ key, label }) => (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => handleBookChange(key)}
                                        className={
                                            book === key
                                                ? "h-full px-3 rounded-md text-xs font-semibold cursor-pointer bg-[#004687] text-white dark:bg-[#3091ff]"
                                                : "h-full px-3 rounded-md text-xs font-medium cursor-pointer text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                        }
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* From Date */}
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                                <CalendarDays size={10} /> From Date
                            </label>
                            <Input
                                type="date"
                                value={fromDate}
                                onChange={(e) => setFromDate(e.target.value)}
                                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
                            />
                        </div>

                        {/* To Date */}
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                                <CalendarDays size={10} /> To Date
                            </label>
                            <Input
                                type="date"
                                value={toDate}
                                onChange={(e) => setToDate(e.target.value)}
                                className="h-8 text-sm border-slate-200 rounded-lg w-44 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]"
                            />
                        </div>

                        {/* Account Head */}
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                Account Head
                            </label>
                            <Popover open={headOpen} onOpenChange={handleHeadOpenChange}>
                                <PopoverTrigger asChild disabled={book === "day"}>
                                    <div
                                        role="combobox"
                                        aria-expanded={headOpen}
                                        aria-disabled={book === "day"}
                                        className={
                                            "flex h-8 w-72 items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent dark:bg-slate-900 px-3 text-sm " +
                                            (book === "day" ? "cursor-not-allowed opacity-50" : "cursor-pointer")
                                        }
                                    >
                                        <span
                                            className={
                                                head
                                                    ? "truncate text-slate-800 dark:text-slate-200"
                                                    : "truncate text-slate-400 dark:text-slate-500"
                                            }
                                        >
                                            {book === "day" ? "All heads" : head || "Select Account Head"}
                                        </span>
                                        <span className="flex items-center gap-1 text-slate-400">
                                            {head && book !== "day" && (
                                                <button
                                                    type="button"
                                                    aria-label="Clear account head"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setHeadId(null);
                                                    }}
                                                    className="rounded p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                                >
                                                    <X size={12} />
                                                </button>
                                            )}
                                            <ChevronsUpDown size={12} />
                                        </span>
                                    </div>
                                </PopoverTrigger>
                                <PopoverContent align="start" className="w-72 p-0">
                                    <Command>
                                        <CommandInput placeholder="Search account head…" className="h-8 text-sm" />
                                        <CommandList>
                                            <CommandEmpty>{(book === "bank" ? bankHeadLoading : headLoading) ? "Loading…" : "No account head found."}</CommandEmpty>
                                            <CommandGroup>
                                                {headOptions.map((h: any) => (
                                                    <CommandItem
                                                        key={h.HeadID}
                                                        value={h.HeadName}
                                                        onSelect={() => {
                                                            setHeadId(h.HeadID);
                                                            setHeadOpen(false);
                                                        }}
                                                        className="text-sm cursor-pointer"
                                                    >
                                                        <Check
                                                            size={14}
                                                            className={headId === h.HeadID ? "mr-2 opacity-100" : "mr-2 opacity-0"}
                                                        />
                                                        {h.HeadName}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>

                        {/* Spacer */}
                        <div className="flex-1" />

                        {/* Print + Show */}
                        <div className="flex items-center gap-2 pb-0.5">
                            <Button
                                variant="outline"
                                onClick={handlePrint}
                                className="h-8 px-4 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
                            >
                                <Printer size={12} />
                                Print
                            </Button>
                            <Button
                                onClick={handleShow}
                                disabled={bookLoading}
                                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
                            >
                                <Search size={12} />
                                Show
                            </Button>
                        </div>

                    </div>
                </div>

                {/* ── Table ── */}
                <div className="space-y-3">
                    {/* ── Results summary ── */}
                    <div className="flex items-center justify-between flex-wrap gap-2">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
                            {title}{head && book !== "day" ? ` · ${head}` : ""}
                        </p>

                        <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
                            {recordCount} {recordCount === 1 ? "record" : "records"}
                        </span>
                    </div>

                    <DataTable
                        columns={columns}
                        rows={rows}
                        rowKey="id"
                        loading={bookLoading}
                        loadingLabel="Fetching book entries…"
                    />
                </div>
            </div>
        </div>
    );
}