"use client";

import { useState, useMemo } from "react";
import { ArrowLeftRight, CalendarDays, Store, Search, X } from "lucide-react";
import { type Column } from "react-data-grid";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { PageHeader } from "../../common/PageHeader";
import { DataTable, FilterHeader, ActionsCell, StatusBadge } from "../../common/DataTable";

// ─── Types ────────────────────────────────────────────────────────────────────
interface MaterialReceiveRow {
  id: number;
  docNo: string;
  date: string;
  documentName: string;
  fromStore: string;
  toStore: string;
  issuedQty: number;
  status: string;
  approvedBy: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────
const MOCK_ROWS: MaterialReceiveRow[] = [];

// ─── Shared styles ────────────────────────────────────────────────────────────
const textCell = "text-[12px] text-slate-600 dark:text-slate-300";
const labelCls =
  "text-[10px] font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1 dark:text-slate-400";
const fieldCls =
  "h-8 text-sm border-slate-200 rounded-lg w-full bg-white dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:[color-scheme:dark]";

// ─── Filters Bar ─────────────────────────────────────────────────────────────
interface MaterialReceiveFiltersProps {
  fromDate: string;
  setFromDate: (v: string) => void;
  toDate: string;
  setToDate: (v: string) => void;
  selectedStore: string;
  setSelectedStore: (v: string) => void;
  stores: { StoreID: number; StoreName: string }[];
  storesLoading: boolean;
  loading: boolean;
  onSearch: () => void;
}

function MaterialReceiveFilters({
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  selectedStore,
  setSelectedStore,
  stores,
  storesLoading,
  loading,
  onSearch,
}: MaterialReceiveFiltersProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3 dark:bg-slate-900 dark:border-slate-800">
      <div
        className="grid gap-3 items-end"
        style={{ gridTemplateColumns: "1fr 1fr 2fr auto" }}
      >
        {/* From Date */}
        <div className="flex flex-col gap-1">
          <label className={labelCls}>
            <CalendarDays size={10} /> From Date
          </label>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className={fieldCls}
          />
        </div>

        {/* To Date */}
        <div className="flex flex-col gap-1">
          <label className={labelCls}>
            <CalendarDays size={10} /> To Date
          </label>
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className={fieldCls}
          />
        </div>

        {/* Receiving Store */}
        <div className="flex flex-col gap-1">
          <label className={labelCls}>
            <Store size={10} /> Receiving Store
          </label>
          <div className="relative">
            <Select value={selectedStore} onValueChange={setSelectedStore}>
              <SelectTrigger className={fieldCls}>
                <SelectValue placeholder="Select Store" />
              </SelectTrigger>
              <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
                {storesLoading ? (
                  <SelectItem value="__loading__" disabled>
                    Loading stores…
                  </SelectItem>
                ) : stores.length === 0 ? (
                  <SelectItem value="__empty__" disabled>
                    No stores available
                  </SelectItem>
                ) : (
                  stores.map((s) => (
                    <SelectItem
                      key={s.StoreID}
                      value={String(s.StoreID)}
                      className="dark:text-slate-200 dark:focus:bg-slate-800"
                    >
                      {s.StoreName}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {selectedStore && (
              <button
                onClick={() => setSelectedStore("")}
                className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center">
          <Button
            onClick={onSearch}
            disabled={loading}
            className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
          >
            <Search size={12} />
            {loading ? "Searching…" : "Search"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function MaterialReceive() {
  const today = new Date().toISOString().split("T")[0];
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

  const [fromDate, setFromDate] = useState(monthAgo);
  const [toDate, setToDate] = useState(today);
  const [selectedStore, setSelectedStore] = useState("");
  const [loading, setLoading] = useState(false);
  const [rows] = useState<MaterialReceiveRow[]>(MOCK_ROWS);

  // Mock store list — replace with Redux selector
  const stores: { StoreID: number; StoreName: string }[] = [];
  const storesLoading = false;

  const handleSearch = () => {
    setLoading(true);
    // TODO: dispatch fetchMaterialReceive({ fromDate, toDate, storeId: selectedStore })
    setTimeout(() => setLoading(false), 800);
  };

  const handleView = (row: MaterialReceiveRow) => {
    console.log("View", row);
    // TODO: navigate to view page
  };

  const handleEdit = (row: MaterialReceiveRow) => {
    console.log("Edit", row);
    // TODO: navigate to edit page
  };

  const handleDelete = (row: MaterialReceiveRow) => {
    console.log("Delete", row);
    // TODO: dispatch deleteMaterialReceive(row.id)
  };

  const columns: Column<MaterialReceiveRow>[] = useMemo(() => {
    const filterHeader = (props: any) => (
      <FilterHeader
        column={props.column}
        filterValue={props.filterValue ?? ""}
        onFilterChange={props.onFilterChange ?? (() => {})}
      />
    );

    return [
      {
        key: "docNo",
        name: "Doc No.",
        width: 130,
        resizable: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => (
          <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-sky-400">
            {row.docNo}
          </span>
        ),
      },
      {
        key: "date",
        name: "Date",
        width: 120,
        resizable: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.date}</span>,
      },
      {
        key: "documentName",
        name: "Document Name",
        width: 180,
        resizable: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.documentName}</span>,
      },
      {
        key: "fromStore",
        name: "From Store",
        width: 160,
        resizable: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.fromStore}</span>,
      },
      {
        key: "toStore",
        name: "To Store",
        width: 160,
        resizable: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.toStore}</span>,
      },
      {
        key: "issuedQty",
        name: "Issued Qty",
        width: 120,
        resizable: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => (
          <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
            {row.issuedQty.toLocaleString()}
          </span>
        ),
      },
      {
        key: "status",
        name: "Status",
        width: 130,
        resizable: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <StatusBadge label={row.status} />,
      },
      {
        key: "approvedBy",
        name: "Approved By",
        width: 140,
        resizable: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.approvedBy}</span>,
      },
      {
        key: "actions",
        name: "Actions",
        width: 122,
        resizable: false,
        renderHeaderCell: () => (
          <div className="flex items-center h-full px-2">
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
              Actions
            </span>
          </div>
        ),
        renderCell: ({ row }) => (
          <ActionsCell
            row={row}
            onView={handleView}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ),
      },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <PageHeader
        title="MATERIAL RECEIVE"
        subtitle="Inventory — Receive"
        icon={<ArrowLeftRight size={16} className="text-white" />}
        showCreateButton={false}
      />

      <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#0d1117]">
        {/* ── Filters ──────────────────────────────────────────────────── */}
        <MaterialReceiveFilters
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          selectedStore={selectedStore}
          setSelectedStore={setSelectedStore}
          stores={stores}
          storesLoading={storesLoading}
          loading={loading}
          onSearch={handleSearch}
        />

        <div className="space-y-3">
          {/* ── Results summary ──────────────────────────────────────── */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Material Receives
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {rows.length} {rows.length === 1 ? "record" : "records"}
            </span>
          </div>

          {/* ── Data Table ───────────────────────────────────────────── */}
          <DataTable
            columns={columns}
            rows={rows}
            rowKey="id"
            loading={loading}
            loadingLabel="Fetching material receive records…"
            rowHeight={40}
            headerRowHeight={60}
          />
        </div>
      </div>
    </>
  );
}
