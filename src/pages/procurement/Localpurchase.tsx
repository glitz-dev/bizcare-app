"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ShoppingCart, Search, CalendarDays } from "lucide-react";
import type { Column } from "react-data-grid";

import type { AppDispatch, RootState } from "@/store";
import { fetchLocalPurchaseList } from "@/store/features/inventory/procurement/localpurchaseSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PageHeader } from "@/common/PageHeader";
import {
  DataTable,
  FilterHeader,
  ActionsCell,
  StatusBadge,
} from "@/common/DataTable";
import { Createlocalpurchase } from "@/components/Createlocalpurchase";

const PAGE_SIZE = 15;
// DataTable paginates client-side, so the list is requested in one call.
const FETCH_ROWS_PER_PAGE = 1000;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getOneMonthAgo(): string {
  const date = new Date();
  date.setMonth(date.getMonth() - 1);
  return date.toISOString().split("T")[0];
}

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

// Date inputs hold YYYY-MM-DD; the API expects DD-MM-YYYY.
function toApiDate(value: string): string {
  const [y, m, d] = value.split("-");
  return y && m && d ? `${d}-${m}-${y}` : value;
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function Localpurchase() {
  const dispatch = useDispatch<AppDispatch>();
  const { localPurchaseList, localPurchaseListLoading, localPurchaseListError } =
    useSelector((state: RootState) => state.localPurchase);

  const [fromDate, setFromDate] = useState(getOneMonthAgo());
  const [toDate, setToDate] = useState(getToday());
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editPurchaseId, setEditPurchaseId] = useState<number | null>(null);

  const loadList = useCallback(() => {
    dispatch(
      fetchLocalPurchaseList({
        from: toApiDate(fromDate),
        to: toApiDate(toDate),
        rowsPerPage: FETCH_ROWS_PER_PAGE,
      })
    );
  }, [dispatch, fromDate, toDate]);

  // Initial load
  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filterHeader = (props: any) => (
    <FilterHeader
      column={props.column}
      filterValue={props.filterValue ?? ""}
      onFilterChange={props.onFilterChange ?? (() => {})}
    />
  );

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "actions",
        name: "Actions",
        width: 90,
        frozen: true,
        resizable: false,
        renderCell: ({ row }) => (
          <ActionsCell
            row={row}
            onEdit={() => {
              setEditPurchaseId(row.PurchaseID);
              setShowCreateForm(true);
            }}
            onDelete={() => {
              /* TODO */
            }}
          />
        ),
      },
      {
        key: "InvoiceNo",
        name: "Purchase No.",
        width: 120,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => (
          <span className="text-[#004687] font-semibold text-xs">{row.InvoiceNo}</span>
        ),
      },
      { key: "InvoiceDate", name: "Purchase Date", width: 110, renderHeaderCell: filterHeader },
      {
        key: "Supplier",
        name: "Supplier",
        width: 150,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className="text-xs">{row.Supplier ?? "—"}</span>,
      },
      {
        key: "NetAmount",
        name: "Amount",
        width: 100,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => (
          <span className="block text-right font-medium text-xs">
            {Number(row.NetAmount).toLocaleString("en-IN")}
          </span>
        ),
      },
      { key: "Store", name: "Store", width: 110, renderHeaderCell: filterHeader },
      { key: "Username", name: "Created By", width: 110, renderHeaderCell: filterHeader },
      {
        key: "Approve",
        name: "Status",
        width: 110,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <StatusBadge label={row.Approve ?? ""} />,
      },
      { key: "ApprovedBy", name: "Approved By", width: 120, renderHeaderCell: filterHeader },
      { key: "CreatedDate", name: "Created Date", width: 110, renderHeaderCell: filterHeader },
      { key: "ApprovedDate", name: "Approved Date", width: 110, renderHeaderCell: filterHeader },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <TooltipProvider>
      <div className="bg-slate-50 font-sans dark:bg-[#0d1117]">
        {showCreateForm ? (
          <Createlocalpurchase
            purchaseId={editPurchaseId ?? undefined}
            onClose={() => {
              setShowCreateForm(false);
              setEditPurchaseId(null);
              loadList();
            }}
          />
        ) : (
          <>
            <PageHeader
              title="Local Purchase"
              subtitle="Bizcare ERP · Procurement"
              icon={<ShoppingCart size={16} className="text-white" />}
              createButtonLabel="Create New Local Purchase"
              onCreateClick={() => {
                setEditPurchaseId(null);
                setShowCreateForm(true);
              }}
            />
            <div className="p-4 space-y-3 min-w-0">
              {/* Filters */}
              <div className="bg-white dark:bg-[#161b22]  rounded-xl border border-slate-100 dark:border-[#30363d]  shadow-sm px-4 py-3">
                <div
                  className="grid gap-3 items-end"
                  style={{ gridTemplateColumns: "1fr 1fr auto 2fr" }}
                >
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      <CalendarDays size={10} /> From Date
                    </label>
                    <Input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="h-8 text-sm border-slate-200 rounded-lg w-full"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      <CalendarDays size={10} /> To Date
                    </label>
                    <Input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="h-8 text-sm border-slate-200 rounded-lg w-full"
                    />
                  </div>
                  <Button
                    onClick={loadList}
                    disabled={localPurchaseListLoading}
                    className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer dark:bg-[#58a6ff] dark:hover:bg-[#79b8ff] dark:text-[#0d1117] dark:font-semibold dark:shadow-none"
                  >
                    <Search size={12} /> {localPurchaseListLoading ? "Searching…" : "Search"}
                  </Button>
                </div>
              </div>

              <DataTable
                columns={columns}
                rows={localPurchaseList}
                rowKey="PurchaseID"
                loading={localPurchaseListLoading}
                error={localPurchaseListError}
                loadingLabel="Loading local purchases…"
                pageSize={PAGE_SIZE}
              />
            </div>
          </>
        )}
      </div>
    </TooltipProvider>
  );
}
