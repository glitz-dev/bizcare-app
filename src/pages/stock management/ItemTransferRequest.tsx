"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import { fetchTransferRequests } from "../../store/features/inventory/stockManagement/itemTransferRequestSlice";
import { type Column } from "react-data-grid";
import { ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import CreateItemTransferRequest from "../../components/CreateItemtransferrequest";

import { PageHeader } from "../../common/PageHeader";
import { PageFilters } from "../../common/PageFilters";
import { DataTable, FilterHeader, StatusBadge, ActionsCell } from "../../common/DataTable";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface ItemTransferRow {
  id: number;
  refNo: string;
  date: string;
  type: string;
  branchFrom: string;
  branchTo: string;
  storeFrom: string;
  storeTo: string;
  status: string;
}

// ─── ItemTransferRequest ───────────────────────────────────────────────────────

export default function ItemTransferRequest() {

  // ── Redux
  const dispatch = useDispatch<AppDispatch>();
  const { transferRequests, transferRequestsLoading } = useSelector(
    (state: RootState) => state.itemTransferRequest
  );

  // ── Filter state
  const [fromDate, setFromDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [toDate, setToDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [selectedItem, setSelectedItem] = useState("");

  // ── View toggle
  const [view, setView] = useState<"list" | "create">("list");
  const [editId, setEditId] = useState<number | null>(null); // null → create mode

  // ── Convert YYYY-MM-DD (date input value) → DD-MM-YYYY (API format)
  const toApiDate = (iso: string) => {
    const [y, m, d] = iso.split("-");
    return `${d}-${m}-${y}`;
  };

  // ── Fetch on mount and whenever view returns to list
  useEffect(() => {
    if (view === "list") {
      dispatch(fetchTransferRequests({ fromDate: toApiDate(fromDate), toDate: toApiDate(toDate) }));
    }
  }, [view]);

  // ── Search handler
  const handleSearch = useCallback(() => {
    dispatch(fetchTransferRequests({ fromDate: toApiDate(fromDate), toDate: toApiDate(toDate) }));
  }, [dispatch, fromDate, toDate]);

  // ── Map API rows → table rows
  const rows: ItemTransferRow[] = useMemo(
    () =>
      transferRequests.map((r) => ({
        id:         r.ItemTransferRequestMId,
        refNo:      r.ItemTransferRequestRefNo,
        date:       r.RequestDate,
        type:       r.TransferType,
        branchFrom: r.ReqFromBranch,
        branchTo:   r.ReqToBranch,
        storeFrom:  r.RequestFromStore,
        storeTo:    r.RequestToStore,
        status:     r.Approved ? "Approved" : "Pending",
      })),
    [transferRequests]
  );

  // ── Action handlers
  const handleView = useCallback((row: ItemTransferRow) => {
    console.log("View", row);
  }, []);

  const handleEdit = useCallback((row: ItemTransferRow) => {
    if (row.status === "Approved") {
      toast.error("Approved transfer requests cannot be edited.");
      return;
    }
    setEditId(row.id);
    setView("create");
  }, []);

  const handleDelete = useCallback((row: ItemTransferRow) => {
    console.log("Delete", row);
  }, []);

  // ── Columns
  const columns: Column<ItemTransferRow>[] = useMemo(
    () => [
      {
        key: "refNo",
        name: "Ref. No",
        width: 140,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={(props as any).filterValue ?? ""}
            onFilterChange={(props as any).onFilterChange ?? (() => {})}
          />
        ),
        renderCell: ({ row }) => (
          <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-sky-400">{row.refNo}</span>
        ),
      },
      {
        key: "date",
        name: "Date",
        width: 120,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={(props as any).filterValue ?? ""}
            onFilterChange={(props as any).onFilterChange ?? (() => {})}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.date}</span>
        ),
      },
      {
        key: "type",
        name: "Type",
        width: 140,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={(props as any).filterValue ?? ""}
            onFilterChange={(props as any).onFilterChange ?? (() => {})}
          />
        ),
        renderCell: ({ row }) => (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-violet-50 text-violet-700 border border-violet-200 dark:bg-violet-400/15 dark:text-violet-300 dark:border-violet-400/30">
            {row.type}
          </span>
        ),
      },
      {
        key: "branchFrom",
        name: "Branch From",
        width: 150,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={(props as any).filterValue ?? ""}
            onFilterChange={(props as any).onFilterChange ?? (() => {})}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.branchFrom}</span>
        ),
      },
      {
        key: "branchTo",
        name: "Branch To",
        width: 150,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={(props as any).filterValue ?? ""}
            onFilterChange={(props as any).onFilterChange ?? (() => {})}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.branchTo}</span>
        ),
      },
      {
        key: "storeFrom",
        name: "Store From",
        width: 150,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={(props as any).filterValue ?? ""}
            onFilterChange={(props as any).onFilterChange ?? (() => {})}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.storeFrom}</span>
        ),
      },
      {
        key: "storeTo",
        name: "Store To",
        width: 150,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={(props as any).filterValue ?? ""}
            onFilterChange={(props as any).onFilterChange ?? (() => {})}
          />
        ),
        renderCell: ({ row }) => (
          <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.storeTo}</span>
        ),
      },
      {
        key: "status",
        name: "Status",
        width: 140,
        renderHeaderCell: (props) => (
          <FilterHeader
            column={props.column}
            filterValue={(props as any).filterValue ?? ""}
            onFilterChange={(props as any).onFilterChange ?? (() => {})}
          />
        ),
        renderCell: ({ row }) => <StatusBadge label={row.status} />,
      },
      {
        key: "actions",
        name: "Actions",
        width: 122,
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
    ],
    [handleView, handleEdit, handleDelete]
  );
  if (view === "create") {
    return (
      <CreateItemTransferRequest
        key={editId ?? "new"}
        editId={editId}
        onBack={() => {
          setEditId(null);
          setView("list");
        }}
      />
    );
  }
  return (
    <>
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <PageHeader
        title="ITEM TRANSFER"
        subtitle="Inventory — Stock Transfer"
        icon={<ArrowLeftRight size={16} className="text-white" />}
        createButtonLabel="NEW ITEM TRANSFER REQUEST"
        showCreateButton
        onCreateClick={() => {
          setEditId(null);
          setView("create");
        }}
      />

      <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#0d1117]">
        {/* ── Filters ──────────────────────────────────────────────────── */}
        <PageFilters
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          selectedItem={selectedItem}
          setSelectedItem={setSelectedItem}
          items={[]}
          itemsLoading={false}
          loading={transferRequestsLoading}
          onSearch={handleSearch}
        />

        <div className="space-y-3">
          {/* ── Results summary ──────────────────────────────────────── */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Transfer Requests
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
            loading={transferRequestsLoading}
            loadingLabel="Fetching transfer requests…"
            rowHeight={40}
            headerRowHeight={60}
          />
        </div>
      </div>
    </>
  );
}
