"use client";

import { useState, useMemo, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { Action, ThunkDispatch } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { BookText, CalendarDays, Search, ChevronsUpDown, X, Check } from "lucide-react";
import { type Column } from "react-data-grid";

import { PageHeader } from "../../../common/PageHeader";
import { DataTable, FilterHeader } from "../../../common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import {
    fetchAccountGroups,
    checkValidFinancialYear,
    fetchTrialBalanceHeadwise,
    clearFinYearCheck,
    clearTrialBalance,
} from "../../../store/features/Accounts/reports/accountgroupledgerSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
interface AccountGroupRow {
    id: number;
    head: string;
    drOpening: number;
    crOpening: number;
    drCurrent: number;
    crCurrent: number;
    drClosing: number;
    crClosing: number;
    isTotal?: boolean;
}

type AmountKey = "drOpening" | "crOpening" | "drCurrent" | "crCurrent" | "drClosing" | "crClosing";
type FilterKey = "head" | AmountKey;

const AMOUNT_COLUMNS: { key: AmountKey; name: string }[] = [
    { key: "drOpening", name: "Dr.(Opening)" },
    { key: "crOpening", name: "Cr.(Opening)" },
    { key: "drCurrent", name: "Dr.(Current)" },
    { key: "crCurrent", name: "Cr.(Current)" },
    { key: "drClosing", name: "Dr.(Closing)" },
    { key: "crClosing", name: "Cr.(Closing)" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatAmount = (value: number) =>
    value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Accountgroupledger() {
    const dispatch = useDispatch<ThunkDispatch<RootState, unknown, Action>>();
    const {
        groupList, groupLoading, groupError,
        isFinYearValid, finYearLoading, finYearError,
        trialBalanceRows, trialBalanceLoading, trialBalanceError,
    } = useSelector((state: RootState) => state.accountGroupLedger);

    const today = new Date().toISOString().split("T")[0];
    const defaultFrom = "2026-04-01";

    const [group, setGroup] = useState("");
    const [groupId, setGroupId] = useState<number | null>(null); // used when the summary API is wired
    const [groupOpen, setGroupOpen] = useState(false);
    const [groupSearch, setGroupSearch] = useState("");
    const [fromDate, setFromDate] = useState(defaultFrom);
    const [toDate, setToDate] = useState(today);
    const [showMonthly, setShowMonthly] = useState(false);

    const [filters, setFilters] = useState<Record<FilterKey, string>>({
        head: "",
        drOpening: "",
        crOpening: "",
        drCurrent: "",
        crCurrent: "",
        drClosing: "",
        crClosing: "",
    });

    // Load the account group list on mount, then re-query (debounced) as the user types in the dropdown.
    useEffect(() => {
        const timer = setTimeout(() => {
            dispatch(fetchAccountGroups({ startWith: groupSearch.trim() }));
        }, 300);
        return () => clearTimeout(timer);
    }, [dispatch, groupSearch]);

    // Clear report state when leaving the page.
    useEffect(() => {
        return () => {
            dispatch(clearFinYearCheck());
            dispatch(clearTrialBalance());
        };
    }, [dispatch]);

    const [formError, setFormError] = useState<string | null>(null);
    const isLoading = finYearLoading || trialBalanceLoading;

    const handleShow = async () => {
        if (groupId === null) {
            setFormError("Please select an account group.");
            return;
        }
        if (!fromDate || !toDate || fromDate > toDate) {
            setFormError("Please select a valid date range.");
            return;
        }
        setFormError(null);
        dispatch(clearTrialBalance());

        // 1) Make sure the dates fall inside a valid financial year.
        const valid = await dispatch(checkValidFinancialYear({ fromDate, toDate }))
            .unwrap()
            .catch(() => false);
        if (!valid) return; // error / invalid-year message is shown from store state

        // 2) Load the head-wise trial balance for the selected group.
        // sp_TB_Headwise args after the dates: 22, 3, 3, <groupId>, 0, true
        // (assumes the 4th arg is the account group id — it was 6 in your sample).
        dispatch(
            fetchTrialBalanceHeadwise({
                fromDate,
                toDate,
                spArgs: [22, 3, 3, groupId, 0, true],
            })
        );
    };

    const errorMessage =
        formError ??
        finYearError ??
        (isFinYearValid === false ? "The selected dates are not within a valid financial year." : null) ??
        trialBalanceError;

    // Filtered rows, with the grand total (over the filtered rows) appended last.
    const rows: AccountGroupRow[] = useMemo(() => {
        const active = (Object.entries(filters) as [FilterKey, string][]).filter(([, v]) => v.trim());

        const apiRows: AccountGroupRow[] = trialBalanceRows.map((r: any) => ({
            id: r.HeadID,
            head: r.HeadName,
            drOpening: r.DebitOP,
            crOpening: r.CreditOP,
            drCurrent: r.DebitCur,
            crCurrent: r.CreditCur,
            drClosing: r.DebitClose,
            crClosing: r.CreditClose,
        }));

        const filtered = apiRows.filter((row) =>
            active.every(([key, value]) => {
                const needle = value.trim().toLowerCase();
                const cell = key === "head" ? row.head : formatAmount(row[key]);
                return cell.toLowerCase().includes(needle);
            })
        );

        if (filtered.length === 0) return [];

        const total = filtered.reduce<AccountGroupRow>(
            (acc, r) => ({
                ...acc,
                drOpening: acc.drOpening + r.drOpening,
                crOpening: acc.crOpening + r.crOpening,
                drCurrent: acc.drCurrent + r.drCurrent,
                crCurrent: acc.crCurrent + r.crCurrent,
                drClosing: acc.drClosing + r.drClosing,
                crClosing: acc.crClosing + r.crClosing,
            }),
            {
                id: -1, head: "GRAND TOTAL", isTotal: true,
                drOpening: 0, crOpening: 0, drCurrent: 0, crCurrent: 0, drClosing: 0, crClosing: 0,
            }
        );

        return [...filtered, total];
    }, [filters, trialBalanceRows]);

    const recordCount = rows.filter((r) => !r.isTotal).length;

    const columns: Column<AccountGroupRow>[] = useMemo(() => {
        const filterHeader = (key: FilterKey) => (props: any) => (
            <FilterHeader
                column={props.column}
                filterValue={filters[key]}
                onFilterChange={(value: string) => setFilters((prev) => ({ ...prev, [key]: value }))}
                {...(props as any)}
            />
        );

        const plainHeader = (label: string) => () => (
            <div className="flex flex-col gap-1 py-1 px-2">
                <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                    {label}
                </div>
            </div>
        );

        const amountCell = (value: number, isTotal?: boolean) => (
            <div className="w-full text-right">
                <span
                    className={
                        isTotal
                            ? "text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums"
                            : value > 0
                                ? "text-xs font-semibold text-slate-800 dark:text-slate-100 tabular-nums"
                                : "text-xs text-slate-400 dark:text-slate-500 tabular-nums"
                    }
                >
                    {formatAmount(value)}
                </span>
            </div>
        );

        return [
            {
                key: "sno",
                name: "#",
                width: 60,
                frozen: true,
                resizable: false,
                renderHeaderCell: plainHeader("#"),
                renderCell: ({ row, rowIdx }: any) => (
                    <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                        {row.isTotal ? "" : rowIdx + 1}
                    </span>
                ),
            },
            {
                key: "head",
                name: "Account Head",
                minWidth: 240,
                resizable: true,
                renderHeaderCell: filterHeader("head"),
                renderCell: ({ row }) => (
                    <span
                        className={
                            row.isTotal
                                ? "text-xs font-bold text-amber-700 dark:text-amber-300"
                                : "text-xs font-medium text-slate-700 dark:text-slate-200"
                        }
                    >
                        {row.head}
                    </span>
                ),
            },
            ...AMOUNT_COLUMNS.map(({ key, name }) => ({
                key,
                name,
                width: 150,
                resizable: true,
                renderHeaderCell: filterHeader(key),
                renderCell: ({ row }: { row: AccountGroupRow }) => amountCell(row[key], row.isTotal),
            })),
        ] as Column<AccountGroupRow>[];
    }, [filters]);

    return (
        <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0d1117]">
            {/* Header */}
            <PageHeader
                title="Account Group Summary"
                subtitle="Accounts · Reports"
                icon={<BookText size={16} className="text-white" />}
                showCreateButton={false}
            />

            {/* Body */}
            <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">

                {/* ── Filters Card ── */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm px-5 py-4">
                    <div className="flex items-end gap-3 flex-wrap">

                        {/* Account Group */}
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                Account Group
                            </label>
                            <Popover open={groupOpen} onOpenChange={setGroupOpen}>
                                <PopoverTrigger asChild>
                                    <div
                                        role="combobox"
                                        aria-expanded={groupOpen}
                                        className="flex h-8 w-80 cursor-pointer items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent dark:bg-slate-900 px-3 text-sm"
                                    >
                                        <span
                                            className={
                                                group
                                                    ? "truncate text-slate-800 dark:text-slate-200"
                                                    : "truncate text-slate-400 dark:text-slate-500"
                                            }
                                        >
                                            {group || "Select Account Group"}
                                        </span>
                                        <span className="flex items-center gap-1 text-slate-400">
                                            {group && (
                                                <button
                                                    type="button"
                                                    aria-label="Clear account group"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setGroup("");
                                                        setGroupId(null);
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
                                <PopoverContent align="start" className="w-80 p-0">
                                    {/* shouldFilter=false: the API does the "starts with" filtering */}
                                    <Command shouldFilter={false}>
                                        <CommandInput
                                            placeholder="Search account group…"
                                            value={groupSearch}
                                            onValueChange={setGroupSearch}
                                            className="h-8 text-sm"
                                        />
                                        <CommandList>
                                            <CommandEmpty>
                                                {groupLoading ? "Loading…" : (groupError ?? "No account group found.")}
                                            </CommandEmpty>
                                            <CommandGroup>
                                                {groupList.map((item: any) => (
                                                    <CommandItem
                                                        key={item.GroupID}
                                                        value={String(item.GroupID)}
                                                        onSelect={() => {
                                                            setGroup(item.GroupName);
                                                            setGroupId(item.GroupID);
                                                            setGroupSearch("");
                                                            setGroupOpen(false);
                                                        }}
                                                        className="text-sm cursor-pointer"
                                                    >
                                                        <Check
                                                            size={14}
                                                            className={groupId === item.GroupID ? "mr-2 opacity-100" : "mr-2 opacity-0"}
                                                        />
                                                        {item.GroupName}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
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

                        {/* Show Monthly */}
                        <label className="flex h-8 cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 select-none">
                            <input
                                type="checkbox"
                                checked={showMonthly}
                                onChange={(e) => setShowMonthly(e.target.checked)}
                                className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-[#004687] dark:accent-sky-400"
                            />
                            Show Monthly
                        </label>

                        {/* Spacer */}
                        <div className="flex-1" />

                        {/* Show */}
                        <div className="pb-0.5">
                            <Button
                                onClick={handleShow}
                                disabled={isLoading}
                                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none cursor-pointer"
                            >
                                <Search size={12} />
                                Show
                            </Button>
                        </div>

                    </div>
                </div>

                {errorMessage && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                        {errorMessage}
                    </div>
                )}

                {/* ── Table ── */}
                <div className="space-y-3">
                    {/* ── Results summary ── */}
                    <div className="flex items-center justify-between flex-wrap gap-2">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
                            {group || "Account Group"}
                        </p>

                        <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
                            {recordCount} {recordCount === 1 ? "record" : "records"}
                        </span>
                    </div>

                    <DataTable
                        columns={columns}
                        rows={rows}
                        rowKey="id"
                        loading={isLoading}
                        loadingLabel="Fetching account group summary…"
                    />
                </div>
            </div>
        </div>
    );
}
