"use client";

import { useEffect, useMemo, useState } from "react";
import { Boxes } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import type { Column } from "react-data-grid";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// NOTE: adjust these import paths to wherever the files live in your project
import { PageHeader } from "../../common/PageHeader";
import { DataTable, ActionsCell, StatusBadge } from "../../common/DataTable";
import CreateItemGroup, { ItemGroupFormValues } from "@/components/Createitemgroup";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchItemGroups,
  deleteItemGroup,
  type ItemGroupListItem,
} from "../../store/features/settings/inventorysetup/itemgroupSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ItemGroupRow {
  id: number;
  groupName: string;
  isDefault: boolean;
  isInventory: boolean;
  status: string;
}

const ROWS_PER_PAGE = 10;

// Maps a GetItemGroupList row onto the shape the table renders (Default / IsInventory can be null)
const toRow = (g: ItemGroupListItem): ItemGroupRow => ({
  id: g.ItemGroupID,
  groupName: g.ItemGroupName,
  isDefault: g.Default ?? false,
  isInventory: g.IsInventory ?? false,
  status: g.Active,
});

// Read-only checkbox used by the Is Default / Is Inventory columns
const FlagCell = ({ checked }: { checked: boolean }) => (
  <input
    type="checkbox"
    checked={checked}
    readOnly
    disabled
    aria-label={checked ? "Yes" : "No"}
    className="h-4 w-4 accent-[#004687]"
  />
);

const Itemgroup = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { itemGroupList, itemGroupListLoading, itemGroupListError } = useSelector(
    (state: RootState) => state.itemGroup
  );

  const [showCreate, setShowCreate] = useState(false);
  const [editRow, setEditRow] = useState<ItemGroupRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ItemGroupRow | null>(null);

  useEffect(() => {
    dispatch(fetchItemGroups());
  }, [dispatch]);

  const rows: ItemGroupRow[] = useMemo(() => itemGroupList.map(toRow), [itemGroupList]);

  const openCreate = (row?: ItemGroupRow) => {
    setEditRow(row ?? null);
    setShowCreate(true);
  };

  // Back from the form (after a save or a plain back) — return to the list and refresh it
  const closeCreate = () => {
    setShowCreate(false);
    setEditRow(null);
    dispatch(fetchItemGroups());
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      const result = await dispatch(deleteItemGroup({ id: target.id })).unwrap();
      toast.success(result.message || `${target.groupName} deleted`);
      // Row is already removed from the store by the slice; refetch to sync with the server
      dispatch(fetchItemGroups());
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete item group");
    }
  };

  const columns: Column<any>[] = [
    {
      key: "groupName",
      name: "Item Group Name",
      resizable: true,
      renderCell: ({ row }: { row: ItemGroupRow }) => (
        <span className="font-medium text-slate-700">{row.groupName || "—"}</span>
      ),
    },
    {
      key: "isDefault",
      name: "Is Default",
      width: 140,
      renderCell: ({ row }: { row: ItemGroupRow }) => <FlagCell checked={row.isDefault} />,
    },
    {
      key: "isInventory",
      name: "Is Inventory",
      width: 140,
      renderCell: ({ row }: { row: ItemGroupRow }) => <FlagCell checked={row.isInventory} />,
    },
    {
      key: "status",
      name: "Status",
      width: 140,
      renderCell: ({ row }: { row: ItemGroupRow }) => <StatusBadge label={row.status} />,
    },
    {
      key: "actions",
      name: "Actions",
      width: 110,
      renderCell: ({ row }: { row: ItemGroupRow }) => (
        <ActionsCell
          row={row}
          onEdit={(r: ItemGroupRow) => openCreate(r)}
          onDelete={(r: ItemGroupRow) => setDeleteTarget(r)}
        />
      ),
    },
  ];

  if (showCreate) {
    // Placeholder values from the list row — the form loads the full record (incl. Common)
    // by id via GetItemGroupById as soon as it opens
    const initialValues: ItemGroupFormValues | undefined = editRow
      ? {
          groupId: editRow.id,
          groupName: editRow.groupName,
          isDefault: editRow.isDefault,
          isInventory: editRow.isInventory,
          isActive: editRow.status === "Active",
          isCommon: true,
        }
      : undefined;

    return <CreateItemGroup onBack={closeCreate} initialValues={initialValues} />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title="Item Group"
          subtitle="Inventory / Item Group / List"
          icon={<Boxes size={16} className="text-white" />}
          createButtonLabel="Create Item Group"
          onCreateClick={() => openCreate()}
        />
      </div>

      <div className="px-5">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={itemGroupListLoading}
          error={itemGroupListError}
          loadingLabel="Loading item groups…"
          pageSize={ROWS_PER_PAGE}
        />
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete item group?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.groupName} will be removed permanently. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Itemgroup;
