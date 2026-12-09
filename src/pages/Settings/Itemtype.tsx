import { useEffect, useState } from "react";
import { Tag } from "lucide-react";
import type { Column } from "react-data-grid";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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
import {
  DataTable,
  ActionsCell,
  FilterHeader,
  StatusBadge,
} from "../../common/DataTable";

// NOTE: adjust to the actual paths of your store setup / slice
import type { AppDispatch, RootState } from "@/store";
import {
  fetchItemTypes,
  deleteItemType,
  type ItemTypeListItem,
} from "../../store/features/settings/inventorysetup/itemtypeSlice";

import Createitemtype from "../../components/Createitemtype";

export interface ItemTypeRow {
  id: number;
  itemType: string;
  description: string;
  status: string;
}

const PAGE_SIZE = 15;

const toRow = (item: ItemTypeListItem): ItemTypeRow => ({
  id: item.ItemTypeID,
  itemType: item.ItemType,
  description: item.ItemTypeDescription ?? "",
  status: item.Active,
});

const Itemtype = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { itemTypeList, itemTypeListLoading } = useSelector(
    (state: RootState) => state.itemType
  );

  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ItemTypeRow | null>(null);

  useEffect(() => {
    dispatch(fetchItemTypes());
  }, [dispatch]);

  const openCreate = (id?: number) => {
    setEditId(id);
    setShowCreate(true);
  };

  // Also used as the "back to list" handler, so the list is always fresh
  // after a create/edit/cancel.
  const closeCreate = () => {
    setShowCreate(false);
    setEditId(undefined);
    dispatch(fetchItemTypes());
  };

  const rows = itemTypeList.map(toRow);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const requestDelete = (row: ItemTypeRow) => setDeleteTarget(row);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteItemType({ itemTypeId: deleteTarget.id })).unwrap();
      toast.success(`"${deleteTarget.itemType}" deleted`);
      if (pagedRows.length === 1 && currentPage > 1) setPage(currentPage - 1);
      dispatch(fetchItemTypes());
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete item type");
    } finally {
      setDeleteTarget(null);
    }
  };

  // DataTable injects filterValue / onFilterChange into renderHeaderCell
  const filterColumn = (key: keyof ItemTypeRow, name: string, width?: number): Column<any> => ({
    key,
    name,
    width,
    resizable: true,
    renderHeaderCell: (props: any) => (
      <FilterHeader
        column={props.column}
        filterValue={props.filterValue}
        onFilterChange={props.onFilterChange}
      />
    ),
  });

  const columns: Column<any>[] = [
    filterColumn("itemType", "Item Type", 220),
    filterColumn("description", "Description"),
    {
      ...filterColumn("status", "Status", 130),
      renderCell: ({ row }: { row: ItemTypeRow }) => <StatusBadge label={row.status} />,
    },
    {
      key: "actions",
      name: "Actions",
      width: 100,
      renderCell: ({ row }: { row: ItemTypeRow }) => (
        <ActionsCell
          row={row}
          onEdit={(r: ItemTypeRow) => openCreate(r.id)}
          onDelete={() => requestDelete(row)}
        />
      ),
    },
  ];

  if (showCreate) {
    return <Createitemtype itemTypeId={editId} onBack={closeCreate} />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title="Item Type"
          subtitle="Inventory / Item Type / List"
          icon={<Tag size={16} className="text-white" />}
          createButtonLabel="Create Item Type"
          onCreateClick={() => openCreate()}
        />
      </div>

      <div className="px-5 space-y-3">
        {itemTypeListLoading ? (
          <div className="text-sm text-slate-500 py-6 text-center">Loading item types...</div>
        ) : (
          <>
            <DataTable columns={columns} rows={pagedRows} rowKey="id" />

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">
                Page {currentPage} of {totalPages} &middot; {rows.length} item type
                {rows.length === 1 ? "" : "s"}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  className="h-8 px-3 text-sm cursor-pointer"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  className="h-8 px-3 text-sm cursor-pointer"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete item type?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &quot;{deleteTarget?.itemType}&quot;. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 cursor-pointer"
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Itemtype;
