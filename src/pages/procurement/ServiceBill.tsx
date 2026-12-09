"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import { type Column } from "react-data-grid";
import {
  DataTable,
  StatusBadge,
  ActionsCell,
  FilterHeader,
} from "../../common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/common/PageHeader";
import { Search, RotateCcw, FileText, CalendarDays } from "lucide-react";
import ServiceBillDetail from "../../components/ServiceBillDetails";
import {
  fetchPurchaseList,
  type PurchaseListItem,
} from "../../store/features/inventory/procurement/serviceBillSlice";

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ServiceBill() {
  const dispatch = useDispatch<AppDispatch>();
  const { purchaseList, purchaseListLoading, purchaseListError } = useSelector(
    (state: RootState) => state.serviceBill
  );

  // ─── Date helpers ────────────────────────────────────────────────────────────
  const toApiDate = (iso: string) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}-${m}-${y}`;
  };

  const today = new Date().toISOString().split("T")[0];
  const fiveYearsAgo = new Date(
    new Date().setFullYear(new Date().getFullYear() - 5)
  )
    .toISOString()
    .split("T")[0];

  const [fromDate, setFromDate] = useState(fiveYearsAgo);
  const [toDate, setToDate] = useState(today);
  const [showDetail, setShowDetail] = useState(false);
  const [searched, setSearched] = useState(false);

  // ─── Fetch on mount ───────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(
      fetchPurchaseList({
        fromDate: toApiDate(fiveYearsAgo),
        toDate: toApiDate(today),
      })
    ).then(() => setSearched(true));
  }, [dispatch]);

  // ─── Search / Reset ───────────────────────────────────────────────────────────
  const handleSearch = useCallback(() => {
    dispatch(
      fetchPurchaseList({
        fromDate: toApiDate(fromDate),
        toDate: toApiDate(toDate),
      })
    ).then(() => setSearched(true));
  }, [dispatch, fromDate, toDate]);

  const handleReset = useCallback(() => {
    setFromDate(fiveYearsAgo);
    setToDate(today);
    setSearched(false);
    dispatch(
      fetchPurchaseList({
        fromDate: toApiDate(fiveYearsAgo),
        toDate: toApiDate(today),
      })
    ).then(() => setSearched(true));
  }, [dispatch]);

  // ─── Columns ────────────────────────────────────────────────────────────────
  const columns: Column<PurchaseListItem>[] = useMemo(
    () => [
      {
        key: "InvoiceDate",
        name: "Date",
        width: 110,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-500 dark:text-white">{row.InvoiceDate}</span>
        ),
      },
      {
        key: "Supplier",
        name: "Supplier",
        width: 180,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-700 font-medium dark:text-white">{row.Supplier}</span>
        ),
      },
      {
        key: "PaymentType",
        name: "Payment Type",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-600 dark:text-white">{row.PaymentType}</span>
        ),
      },
      {
        key: "SupInvoiceDate",
        name: "Sup Invoice Date",
        width: 140,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-500 dark:text-white">{row.SupInvoiceDate ?? "—"}</span>
        ),
      },
      {
        key: "InvoiceNo",
        name: "Doc No",
        width: 120,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="font-mono text-[12px] font-semibold text-[#004687] dark:text-white">{row.InvoiceNo}</span>
        ),
      },
      {
        key: "SupInvoiceNo",
        name: "Sup Invoice No",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="font-mono text-[12px] text-slate-600 dark:text-white">{row.SupInvoiceNo || "—"}</span>
        ),
      },
      {
        key: "TotalAmt",
        name: "Amount",
        width: 120,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] font-semibold text-slate-700 dark:text-white">
            ₹{row.TotalAmt.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </span>
        ),
      },
      {
        key: "Approve",
        name: "Status",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => <StatusBadge label={row.Approve} />,
      },
      {
        key: "ApprovedBy",
        name: "Approved By",
        width: 120,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-500 dark:text-white">{row.ApprovedBy ?? "—"}</span>
        ),
      },
      {
        key: "CreatedDate",
        name: "Created Date",
        width: 120,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-500 dark:text-white">{row.CreatedDate}</span>
        ),
      },
      {
        key: "Username",
        name: "Created By",
        width: 120,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-500 dark:text-white">{row.Username}</span>
        ),
      },
      {
        key: "ApprovedDate",
        name: "Approved Date",
        width: 130,
        renderHeaderCell: (props: any) => (
          <FilterHeader column={props.column} filterValue={props.filterValue ?? ""} onFilterChange={props.onFilterChange} />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-500 dark:text-white">{row.ApprovedDate ?? "—"}</span>
        ),
      },
      {
        key: "actions",
        name: "Actions",
        width: 110,
        renderHeaderCell: () => (
          <div className="flex flex-col gap-1 py-1 px-2">
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider dark:text-white">Actions</div>
            <div className="h-6" />
          </div>
        ),
        renderCell: ({ row }) => (
          <ActionsCell
            row={row}
            onView={() => {}}
            onEdit={() => {}}
            onDelete={() => {}}
          />
        ),
      },
    ],
    []
  );

  // ─── Show Detail Page ────────────────────────────────────────────────────────
  if (showDetail) {
    return (
      <div className="min-h-screen bg-slate-50 font-sans dark:bg-[#0d1117]">
        <ServiceBillDetail onBack={() => setShowDetail(false)} />
      </div>
    );
  }

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50 font-sans dark:bg-[#0d1117]">
      {/* ── Top Bar ── */}
      <PageHeader
        title="Service Bill"
        subtitle="Manage & track all service bills"
        icon={<FileText size={16} className="text-white" />}
        createButtonLabel="Create New Service Bill"
        onCreateClick={() => setShowDetail(true)}
      />

      <main className="px-6 py-5 space-y-5 max-w-[1400px] mx-auto">
        {/* ── Filter Card ── */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-5 py-4 dark:bg-[#161b22]  dark:border-[#30363d]">
          <div className="flex flex-wrap items-end gap-4">
            {/* From Date */}
            <div className="flex flex-col gap-1 min-w-[180px]">
              <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <CalendarDays size={11} className="text-[#004687]" />
                From Date
              </Label>
              <div className="relative">
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-9 text-sm pl-3 border-slate-200 focus-visible:ring-2 focus-visible:ring-[#004687]/30 focus-visible:border-[#004687]/50"
                />
              </div>
            </div>

            {/* To Date */}
            <div className="flex flex-col gap-1 min-w-[180px]">
              <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <CalendarDays size={11} className="text-[#004687]" />
                To Date
              </Label>
              <div className="relative">
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-9 text-sm pl-3 border-slate-200 focus-visible:ring-2 focus-visible:ring-[#004687]/30 focus-visible:border-[#004687]/50"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pb-0.5">
              <Button
                onClick={handleSearch}
                disabled={purchaseListLoading}
                className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer dark:bg-[#58a6ff] dark:hover:bg-[#79b8ff] dark:text-[#0d1117] dark:font-semibold dark:shadow-none"
              >
                <Search size={14} />
                Search
              </Button>
              <Button
                variant="outline"
                onClick={handleReset}
                className="h-9 px-4 text-sm font-medium flex items-center gap-1.5 rounded-lg border-slate-200 text-slate-500 hover:text-slate-700 hover:border-slate-300"
              >
                <RotateCcw size={13} />
                Reset
              </Button>
            </div>
          </div>
        </div>

        {/* ── Data Table ── */}
        <DataTable
          columns={columns}
          rows={purchaseList}
          rowKey="PurchaseID"
          loading={purchaseListLoading}
          loadingLabel="Fetching service bills…"
          rowHeight={38}
          headerRowHeight={60}
        />

        {/* Empty state / error hint */}
        {!purchaseListLoading && searched && purchaseList.length === 0 && !purchaseListError && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FileText size={40} className="text-slate-200 mb-3" />
            <p className="text-sm font-semibold text-slate-400">
              No service bills found for the selected date range.
            </p>
          </div>
        )}
        {!purchaseListLoading && !searched && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FileText size={40} className="text-slate-200 mb-3" />
            <p className="text-sm font-semibold text-slate-400">
              Select a date range and press{" "}
              <span className="text-[#004687]">Search</span> to load service bills.
            </p>
          </div>
        )}
        {!purchaseListLoading && purchaseListError && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FileText size={40} className="text-red-200 mb-3" />
            <p className="text-sm font-semibold text-red-400">
              {purchaseListError}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
