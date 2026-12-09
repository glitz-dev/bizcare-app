"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { Column } from "react-data-grid";
import { Layers } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "../../common/PageHeader";
import {
  DataTable,
  FilterHeader,
  ActionsCell,
  StatusBadge,
} from "../../common/DataTable";
import CreateStockType from "@/components/Createstocktype";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AppDispatch, RootState } from "@/store";
import { fetchStockTypeList, deleteStockType, clearDeleteStockTypeStatus } from "../../store/features/settings/inventorysetup/stocktypeSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface StockTypeRow {
  id: number;
  stockType: string;
  description: string;
  isDefault: boolean;
  isCommon: boolean;
  isActive: boolean;
  status: "Active" | "Inactive"; 
}

export default function StockType() {
  const dispatch = useDispatch<AppDispatch>();
  const {
    stockTypeList,
    stockTypeListLoading,
    stockTypeListError,
    deleteStockTypeLoading,
  } = useSelector((s: RootState) => s.stockType);

  const hasMounted = useRef(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingRow, setEditingRow] = useState<StockTypeRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StockTypeRow | null>(null);

  // GetAllStockTypes on mount
  useEffect(() => {
    if (hasMounted.current) return;
    hasMounted.current = true;
    dispatch(fetchStockTypeList());
  }, [dispatch]);

  // API rows -> table rows. The list API doesn't return Common/Default flags;
  // the edit form loads the full record (GetStockType) to get the real values.
  const rows: StockTypeRow[] = useMemo(
    () =>
      stockTypeList.map((s: any) => {
        const isActive = s.Active === "Active";
        return {
          id: s.TypeID,
          stockType: s.TypeName,
          description: s.TypeDescription ?? "",
          isDefault: false,
          isCommon: true,
          isActive,
          status: isActive ? "Active" : "Inactive",
        };
      }),
    [stockTypeList]
  );

  const handleCreate = () => {
    setEditingRow(null);
    setShowCreateForm(true);
  };

  const handleEdit = (row: StockTypeRow) => {
    setEditingRow(row);
    setShowCreateForm(true);
  };

  // Opens the confirm dialog — the actual DeleteStockType call happens on confirm
  const handleDeleteClick = (row: StockTypeRow) => {
    dispatch(clearDeleteStockTypeStatus());
    setDeleteTarget(row);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteStockType({ typeId: deleteTarget.id })).unwrap();
      toast.success(`Stock type "${deleteTarget.stockType}" deleted`);
      setDeleteTarget(null);
      dispatch(fetchStockTypeList()); // resync with the server
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete stock type");
    }
  };

  // Called by the form after CreateNewStockType succeeds
  const handleSaved = () => {
    setShowCreateForm(false);
    setEditingRow(null);
    dispatch(fetchStockTypeList());
  };

  const columns: Column<StockTypeRow>[] = useMemo(
    () => [
      {
        key: "stockType",
        name: "Stock Type",
        resizable: true,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: StockTypeRow }) => (
          <span className="font-semibold text-slate-700">{row.stockType}</span>
        ),
      },
      {
        key: "description",
        name: "Description",
        resizable: true,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: StockTypeRow }) => (
          <span className="text-slate-600">{row.description || "—"}</span>
        ),
      },
      {
        key: "status",
        name: "Status",
        resizable: true,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: StockTypeRow }) => (
          <StatusBadge label={row.status} />
        ),
      },
      {
        key: "actions",
        name: "Actions",
        width: 100,
        resizable: false,
        renderCell: ({ row }: { row: StockTypeRow }) => (
          <div className="flex items-center justify-center h-full">
            <ActionsCell row={row} onEdit={handleEdit} onDelete={handleDeleteClick} />
          </div>
        ),
      },
    ],
    []
  );

  // Clicking "Create Stock Type" (or Edit) swaps the list view for the
  // CreateStockType form; its own "Stock Type Details" button
  // (onViewDetails) brings the list back.
  if (showCreateForm) {
    return (
      <CreateStockType
        initial={editingRow}
        onViewDetails={() => setShowCreateForm(false)}
        onSaved={handleSaved}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title="Stock Type"
          subtitle="Inventory"
          icon={<Layers size={16} className="text-white" />}
          createButtonLabel="Create Stock Type"
          onCreateClick={handleCreate}
        />
      </div>

      <div className="px-3">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={stockTypeListLoading}
          error={stockTypeListError}
          loadingLabel="Loading stock types…"
          pageSize={10}
        />
      </div>

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          // don't allow dismissing while the request is in flight
          if (!open && !deleteStockTypeLoading) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete stock type?</DialogTitle>
            <DialogDescription>
              This will delete{" "}
              <span className="font-semibold text-slate-700">{deleteTarget?.stockType}</span>.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteStockTypeLoading}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelete}
              disabled={deleteStockTypeLoading}
              className="bg-red-600 hover:bg-red-700 text-white cursor-pointer"
            >
              {deleteStockTypeLoading ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
