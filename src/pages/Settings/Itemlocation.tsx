"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { Column } from "react-data-grid";
import { MapPin } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "../../common/PageHeader";
import {
  DataTable,
  FilterHeader,
  ActionsCell,
  StatusBadge,
} from "../../common/DataTable";
import CreateItemLocation from "@/components/Createitemlocation";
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
import {
  fetchItemLocationList,
  deleteItemLocation,
  clearDeleteItemLocationStatus,
} from "../../store/features/settings/inventorysetup/itemlocationSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ItemLocationRow {
  id: number;
  location: string;
  description: string;
  isCommon: boolean; // not in the list API — the edit form loads the real value
  isActive: boolean;
  status: "Active" | "Inactive"; // string form of isActive so the in-table filter can match it
}

export default function ItemLocation() {
  const dispatch = useDispatch<AppDispatch>();
  const {
    itemLocationList,
    itemLocationListLoading,
    itemLocationListError,
    deleteItemLocationLoading,
  } = useSelector((s: RootState) => s.itemLocation);

  const hasMounted = useRef(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingRow, setEditingRow] = useState<ItemLocationRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ItemLocationRow | null>(null);

  // GetItemLocations on mount
  useEffect(() => {
    if (hasMounted.current) return;
    hasMounted.current = true;
    dispatch(fetchItemLocationList());
  }, [dispatch]);

  // API rows -> table rows
  const rows: ItemLocationRow[] = useMemo(
    () =>
      itemLocationList.map((l: any) => {
        const isActive = l.Active === "Active";
        return {
          id: l.LocationID,
          location: l.LocationName,
          description: l.Description ?? "",
          isCommon: true,
          isActive,
          status: isActive ? "Active" : "Inactive",
        };
      }),
    [itemLocationList]
  );

  const handleCreate = () => {
    setEditingRow(null);
    setShowCreateForm(true);
  };

  const handleEdit = (row: ItemLocationRow) => {
    setEditingRow(row);
    setShowCreateForm(true);
  };

  // Opens the confirm dialog — the actual DeleteItemLocation call happens on confirm
  const handleDeleteClick = (row: ItemLocationRow) => {
    dispatch(clearDeleteItemLocationStatus());
    setDeleteTarget(row);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteItemLocation({ locationId: deleteTarget.id })).unwrap();
      toast.success(`Item location "${deleteTarget.location}" deleted`);
      setDeleteTarget(null);
      dispatch(fetchItemLocationList()); // resync with the server
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete item location");
    }
  };

  // Called by the form after create / update succeeds
  const handleSaved = () => {
    setShowCreateForm(false);
    setEditingRow(null);
    dispatch(fetchItemLocationList());
  };

  const columns: Column<ItemLocationRow>[] = useMemo(
    () => [
      {
        key: "location",
        name: "Location",
        resizable: true,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: ItemLocationRow }) => (
          <span className="font-semibold text-slate-700">{row.location}</span>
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
        renderCell: ({ row }: { row: ItemLocationRow }) => (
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
        renderCell: ({ row }: { row: ItemLocationRow }) => (
          <StatusBadge label={row.status} />
        ),
      },
      {
        key: "actions",
        name: "Actions",
        width: 100,
        resizable: false,
        renderCell: ({ row }: { row: ItemLocationRow }) => (
          <div className="flex items-center justify-center h-full">
            <ActionsCell row={row} onEdit={handleEdit} onDelete={handleDeleteClick} />
          </div>
        ),
      },
    ],
    []
  );

  // Clicking "Create Item Location" (or Edit) swaps the list view for the
  // CreateItemLocation form; its own "Item Location Details" button
  // (onViewDetails) brings the list back.
  if (showCreateForm) {
    return (
      <CreateItemLocation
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
          title="Item Location"
          subtitle="Inventory"
          icon={<MapPin size={16} className="text-white" />}
          createButtonLabel="Create Item Location"
          onCreateClick={handleCreate}
        />
      </div>

      <div className="px-3">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={itemLocationListLoading}
          error={itemLocationListError}
          loadingLabel="Loading item locations…"
          pageSize={10}
        />
      </div>

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          // don't allow dismissing while the request is in flight
          if (!open && !deleteItemLocationLoading) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete item location?</DialogTitle>
            <DialogDescription>
              This will delete{" "}
              <span className="font-semibold text-slate-700">{deleteTarget?.location}</span>.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteItemLocationLoading}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelete}
              disabled={deleteItemLocationLoading}
              className="bg-red-600 hover:bg-red-700 text-white cursor-pointer"
            >
              {deleteItemLocationLoading ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
