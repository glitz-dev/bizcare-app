"use client";

import { useState, useMemo, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Layers, CalendarDays, Search, Printer, ChevronsUpDown, X, Check } from "lucide-react";
import { type Column } from "react-data-grid";

import type { AppDispatch, RootState } from "@/store";
import {
    fetchCompanies,
    fetchAccountGroups,
    checkFinancialYear,
    fetchAccountGroupSummary,
    clearSummary,
    type GroupSummaryRow,
} from "../../../store/features/Accounts/reports/accountgroupsummarySlice";

import { PageHeader } from "../../../common/PageHeader";
import { DataTable, FilterHeader } from "../../../common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";

// ─── Types ────────────────────────────────────────────────────────────────────
type RowKind = "group" | "total";

interface SummaryRow {
    id: number;
    kind: RowKind;
    accountGroup: string;
    drOpening: number;
    crOpening: number;
    drCurrent: number;
    crCurrent: number;
    drClosing: number;
    crClosing: number;
}

interface Option {
    id: number;
    name: string;
}

type AmountKey = "drOpening" | "crOpening" | "drCurrent" | "crCurrent" | "drClosing" | "crClosing";
type FilterKey = "accountGroup" | AmountKey;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatAmount = (value: number) =>
    value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// API row → grid row. The server's GRAND TOTAL row maps the same way, with kind "total".
const toGridRow = (r: GroupSummaryRow, kind: RowKind, id: number): SummaryRow => ({
    id,
    kind,
    accountGroup: r.GroupName ?? "",
    drOpening: r.DebitOP ?? 0,
    crOpening: r.CreditOP ?? 0,
    drCurrent: r.DebitCur ?? 0,
    crCurrent: r.CreditCur ?? 0,
    drClosing: r.DebitClose ?? 0,
    crClosing: r.CreditClose ?? 0,
});

const today = new Date().toISOString().split("T")[0];

// Financial year starts on 1 April.
const finYearStart = (() => {
    const d = new Date();
    const year = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
    return `${year}-04-01`;
})();

const emptyFilters = (): Record<FilterKey, string> => ({
    accountGroup: "",
    drOpening: "",
    crOpening: "",
    drCurrent: "",
    crCurrent: "",
    drClosing: "",
    crClosing: "",
});

// ─── Searchable dropdown (same look as the Account Head picker in Cash Book) ──
interface ComboFieldProps {
    label: string;
    placeholder: string;
    widthClass: string;
    options: Option[];
    value: number | null;
    onChange: (id: number | null) => void;
    loading?: boolean;
}

function ComboField({ label, placeholder, widthClass, options, value, onChange, loading }: ComboFieldProps) {
    const [open, setOpen] = useState(false);
    const selected = options.find((o) => o.id === value)?.name ?? "";

    return (
        <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                {label}
            </label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <div
                        role="combobox"
                        aria-expanded={open}
                        className={
                            `flex h-8 ${widthClass} items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent dark:bg-slate-900 px-3 text-sm cursor-pointer`
                        }
                    >
                        <span
                            className={
                                selected
                                    ? "truncate text-slate-800 dark:text-slate-200"
                                    : "truncate text-slate-400 dark:text-slate-500"
                            }
                        >
                            {selected || placeholder}
                        </span>
                        <span className="flex items-center gap-1 text-slate-400">
                            {selected && (
                                <button
                                    type="button"
                                    aria-label={`Clear ${label.toLowerCase()}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onChange(null);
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
                <PopoverContent align="start" className={`${widthClass} p-0`}>
                    <Command>
                        <CommandInput placeholder={`Search ${label.toLowerCase()}…`} className="h-8 text-sm" />
                        <CommandList>
                            <CommandEmpty>{loading ? "Loading…" : `No ${label.toLowerCase()} found.`}</CommandEmpty>
                            <CommandGroup>
                                {options.map((o) => (
                                    <CommandItem
                                        key={o.id}
                                        value={o.name}
                                        onSelect={() => {
                                            onChange(o.id);
                                            setOpen(false);
                                        }}
                                        className="text-sm cursor-pointer"
                                    >
                                        <Check
                                            size={14}
                                            className={value === o.id ? "mr-2 opacity-100" : "mr-2 opacity-0"}
                                        />
                                        {o.name}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Accountgroupsummary() {
    const dispatch = useDispatch<AppDispatch>();
    const {
        companyList, companyLoading, groupList, groupLoading,
        rows: apiRows, grandTotalRow, summaryLoading, finYearChecking,
    } = useSelector((s: RootState) => s.accountGroupSummary);

    const companies: Option[] = useMemo(
        () => companyList.map((c: any) => ({ id: c.CompanyID, name: c.CompanyName })),
        [companyList]
    );
    const groups: Option[] = useMemo(
        () => groupList.map((g: any) => ({ id: g.GroupID, name: g.GroupName })),
        [groupList]
    );
    const loading = summaryLoading || finYearChecking;

    const [companyId, setCompanyId] = useState<number | null>(null);
    const [groupId, setGroupId] = useState<number | null>(null);
    const [fromDate, setFromDate] = useState(finYearStart);
    const [toDate, setToDate] = useState(today);

    const [filters, setFilters] = useState<Record<FilterKey, string>>(emptyFilters);

    // Load the dropdown lists once; clear the report when leaving the page.
    useEffect(() => {
        dispatch(fetchCompanies())
            .unwrap()
            .catch((e: any) => toast.error(typeof e === "string" ? e : "Failed to load companies"));
        dispatch(fetchAccountGroups())
            .unwrap()
            .catch((e: any) => toast.error(typeof e === "string" ? e : "Failed to load account groups"));
        return () => {
            dispatch(clearSummary());
        };
    }, [dispatch]);

    // Pre-select the first company once the list arrives (only when nothing is selected yet).
    useEffect(() => {
        if (companies.length) setCompanyId((prev) => prev ?? companies[0].id);
    }, [companies]);

    const handleShow = async () => {
        if (companyId === null) return void toast.error("Select a company.");
        if (!fromDate || !toDate) return void toast.error("Select both dates.");
        if (fromDate > toDate) return void toast.error("From Date cannot be after To Date.");

        try {
            const valid = await dispatch(checkFinancialYear({ fromDate, toDate })).unwrap();
            if (!valid) return void toast.error("Selected dates are not within a valid financial year.");

            await dispatch(
                fetchAccountGroupSummary({ fromDate, toDate, companyId, acGroupId: groupId ?? 0 })
            ).unwrap();
        } catch (e) {
            toast.error(typeof e === "string" ? e : "Failed to fetch account group summary");
        }
    };

    const handlePrint = () => window.print(); // placeholder until a print endpoint exists

    // The grand total row comes from the server; column filters only narrow the group rows.
    const rows: SummaryRow[] = useMemo(() => {
        const active = (Object.entries(filters) as [FilterKey, string][]).filter(([, v]) => v.trim());

        const groupRows = apiRows.map((r: any, i: number) => toGridRow(r, "group", i + 1));
        const filtered = groupRows.filter((row: SummaryRow) =>
            active.every(([key, value]) => {
                const needle = value.trim().toLowerCase();
                const cell = key === "accountGroup" ? row.accountGroup : formatAmount(row[key]);
                return cell.toLowerCase().includes(needle);
            })
        );

        return [...filtered, ...(grandTotalRow ? [toGridRow(grandTotalRow, "total", -1)] : [])];
    }, [filters, apiRows, grandTotalRow]);

    const recordCount = rows.filter((r) => r.kind === "group").length;

    const columns: Column<SummaryRow>[] = useMemo(() => {
        const filterHeader = (key: FilterKey) => (props: any) => (
            <FilterHeader
                column={props.column}
                filterValue={filters[key]}
                onFilterChange={(value: string) => setFilters((prev) => ({ ...prev, [key]: value }))}
                {...(props as any)}
            />
        );

        const textClass = (kind: RowKind) =>
            kind === "group"
                ? "text-xs font-medium text-slate-700 dark:text-slate-200"
                : "text-xs font-bold text-emerald-700 dark:text-emerald-300";

        const amountCol = (key: AmountKey, name: string): Column<SummaryRow> => ({
            key,
            name,
            width: 160,
            resizable: true,
            renderHeaderCell: filterHeader(key),
            renderCell: ({ row }) => {
                const value = row[key];
                return (
                    <div className="w-full text-right">
                        <span
                            className={
                                row.kind === "group"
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
                key: "accountGroup",
                name: "Account Group",
                minWidth: 240,
                resizable: true,
                renderHeaderCell: filterHeader("accountGroup"),
                renderCell: ({ row }) => <span className={textClass(row.kind)}>{row.accountGroup}</span>,
            },
            amountCol("drOpening", "Dr.(Opening)"),
            amountCol("crOpening", "Cr.(Opening)"),
            amountCol("drCurrent", "Dr.(Current)"),
            amountCol("crCurrent", "Cr.(Current)"),
            amountCol("drClosing", "Dr.(Closing)"),
            amountCol("crClosing", "Cr.(Closing)"),
        ] as Column<SummaryRow>[];
    }, [filters]);

    const group = groups.find((g) => g.id === groupId)?.name ?? "";

    return (
        <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
            {/* Header */}
            <PageHeader
                title="Account Group Summary"
                subtitle="Accounts · Reports"
                icon={<Layers size={16} className="text-white" />}
                showCreateButton={false}
            />

            {/* Body */}
            <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

                {/* ── Filters Card ── */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
                    <div className="flex items-end gap-3 flex-wrap">

                        {/* Company */}
                        <ComboField
                            label="Company"
                            placeholder="Select Company"
                            widthClass="w-72"
                            options={companies}
                            value={companyId}
                            onChange={setCompanyId}
                            loading={companyLoading}
                        />

                        {/* Account Group */}
                        <ComboField
                            label="Account Group"
                            placeholder="All Account Groups"
                            widthClass="w-72"
                            options={groups}
                            value={groupId}
                            onChange={setGroupId}
                            loading={groupLoading}
                        />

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
                                disabled={loading}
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
                            Account Group Summary{group ? ` · ${group}` : ""}
                        </p>

                        <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
                            {recordCount} {recordCount === 1 ? "record" : "records"}
                        </span>
                    </div>

                    <DataTable
                        columns={columns}
                        rows={rows}
                        rowKey="id"
                        loading={loading}
                        loadingLabel="Fetching account group summary…"
                    />
                </div>
            </div>
        </div>
    );
}
