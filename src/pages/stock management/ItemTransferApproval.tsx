"use client";

import { useState, useEffect, useMemo } from "react";
import type { Column } from "react-data-grid";
import { ArrowLeftRight, Search, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
  fetchDefaultStore,
  fetchDocumentMasters,
  fetchAllItemRequestsToApprove,
  fetchSelectedTransferRequest,
  type ItemRequestToApprove,
} from "../../store/features/inventory/stockManagement/itemTransferApprovalSlice";

import { PageHeader } from "../../common/PageHeader";
import {
  DataTable,
  FilterHeader,
  ActionsCell,
} from "../../common/DataTable";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import CreateItemTransferApproval from "../../components/CreateItemTransferApproval";

// ─── Main ──────────────────────────────────────────────────────────────────────
export default function ItemTransferApproval() {
  const dispatch = useDispatch<AppDispatch>();

  const {
    defaultStores,
    itemRequestsToApprove,
    itemRequestsToApproveLoading,
  } = useSelector((s: RootState) => s.itemTransferApproval);

  const [showCreate, setShowCreate] = useState(false);
  const [selectedStore, setSelectedStore] = useState("");
  const [editRow, setEditRow] = useState<ItemRequestToApprove | null>(null);
  const [editLoading, setEditLoading] = useState(false);

  // On mount: fetch the default store, then use its StoreID to load the table
  useEffect(() => {
    dispatch(fetchDefaultStore()).then((action) => {
      if (fetchDefaultStore.fulfilled.match(action)) {
        const store = action.payload[0];
        if (store) {
          setSelectedStore(String(store.StoreID));
          dispatch(fetchAllItemRequestsToApprove({ storeId: 0 }));
        }
      }
    });
  }, [dispatch]);

  // Fire all 3 APIs in parallel, then open the form with the selected row
  const handleEdit = async (row: ItemRequestToApprove) => {
    setEditLoading(true);
    await Promise.all([
      dispatch(fetchDocumentMasters()),
      dispatch(fetchDefaultStore()),
      dispatch(fetchSelectedTransferRequest({ transferRequestId: row.ItemTransferRequestMId })),
    ]);
    setEditRow(row);
    setEditLoading(false);
    setShowCreate(true);
  };

  // Re-fetch when the user picks a different store and hits Search
  const handleSearch = () => {};

  const columns: Column<ItemRequestToApprove>[] = useMemo(() => [
    {
      key: "ItemTransferRequestRefNo", name: "Ref No", width: 160, frozen: true,
      renderHeaderCell: (props) => <FilterHeader column={props.column} filterValue={(props as any).filterValue ?? ""} onFilterChange={(props as any).onFilterChange ?? (() => {})} />,
      renderCell: ({ row }) => <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-sky-400">{row.ItemTransferRequestRefNo}</span>,
    },
    {
      key: "RequestDate", name: "Date", width: 140,
      renderHeaderCell: (props) => <FilterHeader column={props.column} filterValue={(props as any).filterValue ?? ""} onFilterChange={(props as any).onFilterChange ?? (() => {})} />,
      renderCell: ({ row }) => <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.RequestDate}</span>,
    },
    {
      key: "TransferType", name: "Type", width: 250,
      renderHeaderCell: (props) => <FilterHeader column={props.column} filterValue={(props as any).filterValue ?? ""} onFilterChange={(props as any).onFilterChange ?? (() => {})} />,
      renderCell: ({ row }) => <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.TransferType}</span>,
    },
    {
      key: "ReqFromBranch", name: "Branch From", width: 170,
      renderHeaderCell: (props) => <FilterHeader column={props.column} filterValue={(props as any).filterValue ?? ""} onFilterChange={(props as any).onFilterChange ?? (() => {})} />,
      renderCell: ({ row }) => <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.ReqFromBranch}</span>,
    },
    {
      key: "RequestFromStore", name: "Store From", width: 170,
      renderHeaderCell: (props) => <FilterHeader column={props.column} filterValue={(props as any).filterValue ?? ""} onFilterChange={(props as any).onFilterChange ?? (() => {})} />,
      renderCell: ({ row }) => <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.RequestFromStore}</span>,
    },
    {
      key: "RequestToStore", name: "Store To", width: 230,
      renderHeaderCell: (props) => <FilterHeader column={props.column} filterValue={(props as any).filterValue ?? ""} onFilterChange={(props as any).onFilterChange ?? (() => {})} />,
      renderCell: ({ row }) => <span className="text-[12px] text-slate-600 dark:text-slate-300">{row.RequestToStore}</span>,
    },
    {
      key: "actions", name: "Actions", width: 150,
      renderHeaderCell: () => (
        <div className="flex items-center h-full px-2">
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Actions</span>
        </div>
      ),
      renderCell: ({ row }) => (
        <ActionsCell
          row={row}
          onEdit={() => handleEdit(row)}
          onDelete={() => {}}
        />
      ),
    },
  ], []);

  if (showCreate) {
    return (
      <CreateItemTransferApproval
        onBack={() => { setShowCreate(false); setEditRow(null); }}
        editRow={editRow ?? undefined}
      />
    );
  }

  if (editLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-screen bg-slate-50 dark:bg-[#0d1117]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-4 border-[#004687]/20 border-t-[#004687] dark:border-sky-400/20 dark:border-t-sky-400 animate-spin" />
          <span className="text-sm font-semibold text-[#004687] dark:text-sky-400">Loading approval…</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <PageHeader
        title="ITEM TRANSFER APPROVAL"
        subtitle="Inventory — Stock Transfer"
        icon={<ArrowLeftRight size={16} className="text-white" />}
        createButtonLabel="NEW ITEM TRANSFER APPROVAL"
        showCreateButton
        onCreateClick={() => setShowCreate(true)}
      />

      <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#0d1117]">
        {/* ── Store Filter ─────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm px-4 py-3">
          <div className="flex items-end gap-3">
            <div className="flex flex-col gap-1 w-72">
              <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                Store
              </label>
              <div className="relative">
                <Select value={selectedStore} onValueChange={setSelectedStore}>
                  <SelectTrigger className="h-8 text-sm border-slate-200 rounded-lg w-full dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200">
                    <SelectValue placeholder="Select Store" />
                  </SelectTrigger>
                  <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
                    {defaultStores.map((s) => (
                      <SelectItem
                        key={s.StoreID}
                        value={String(s.StoreID)}
                        className="dark:text-slate-200 dark:focus:bg-slate-800"
                      >
                        {s.StoreName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedStore && (
                  <button
                    onClick={() => setSelectedStore("")}
                    className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            <Button
              onClick={handleSearch}
              disabled={!selectedStore || itemRequestsToApproveLoading}
              className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-none dark:bg-[#3091ff] dark:hover:bg-[#79b8ff]"
            >
              <Search size={12} />
              {itemRequestsToApproveLoading ? "Loading…" : "Search"}
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {/* ── Results summary ──────────────────────────────────────── */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Transfer Approvals
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {itemRequestsToApprove.length} {itemRequestsToApprove.length === 1 ? "record" : "records"}
            </span>
          </div>

          {/* ── Data Table ───────────────────────────────────────────── */}
          <DataTable
            columns={columns}
            rows={itemRequestsToApprove}
            rowKey="ItemTransferRequestMId"
            loading={itemRequestsToApproveLoading}
            loadingLabel="Fetching transfer approvals…"
            rowHeight={40}
            headerRowHeight={60}
          />
        </div>
      </div>
    </>
  );
}
