import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Package } from "lucide-react";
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
import { Button } from "@/components/ui/button";

// NOTE: adjust these import paths to wherever the files live in your project
import { PageHeader } from "../../common/PageHeader";
import {
  DataTable,
  ActionsCell,
  FilterHeader,
  StatusBadge,
} from "../../common/DataTable";
import type { AppDispatch, RootState } from "@/store";
import { deleteItem, fetchGstEnable, fetchItems, type ItemListItem } from "../../store/features/settings/inventorysetup/itemSlice";

import Createitem from "../../components/Createitem";

export interface ItemRow {
  id: number;
  code: string;
  item: string;
  itemCategory: string;
  itemSubCategory: string;
  itemGroup: string;
  gstCategory: string;
  hsnCode: string;
  taxCategory: string;
  itemType: string;
  proformaName: string;
  status: string;
}

const ROWS_PER_PAGE = 15;

// Maps a GetItemList row onto the shape the table renders
const toItemRow = (item: ItemListItem): ItemRow => ({
  id: item.ItemID,
  code: item.ItemCode ?? "",
  item: item.ItemName,
  itemCategory: item.CategoryName ?? "",
  itemSubCategory: item.SubCategoryName ?? "",
  itemGroup: item.ItemGroupName ?? "",
  gstCategory: item.GSTCategoryName ?? "",
  hsnCode: item.Hsn?.trim() ?? "",
  taxCategory: item.TaxCategoryName ?? "",
  itemType: item.ItemType,
  proformaName: item.ProformaName ?? "",
  status: item.Active,
});

const Item = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { itemList, itemListLoading, itemListError } = useSelector(
    (state: RootState) => state.item
  );
  const gstEnabled = useSelector((state: RootState) => state.item.gstEnabled);

  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState<number | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<ItemRow | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    dispatch(fetchGstEnable());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchItems({ currentPage, rowsPerPage: ROWS_PER_PAGE }));
  }, [dispatch, currentPage]);

  const rows: ItemRow[] = itemList.map(toItemRow);
  const isLastPage = itemList.length < ROWS_PER_PAGE;

  const openCreate = (id?: number) => {
    setEditId(id);
    setShowCreate(true);
  };

  const closeCreate = () => {
    setShowCreate(false);
    setEditId(undefined);
  };

  // Called by Createitem after a successful save: back to the list, refetch, toast
  const handleSaved = ({ isNew, itemName }: { isNew: boolean; itemName: string }) => {
    closeCreate();
    if (isNew && currentPage !== 1) {
      // the page effect above refetches once the page changes
      setCurrentPage(1);
    } else {
      dispatch(fetchItems({ currentPage, rowsPerPage: ROWS_PER_PAGE }));
    }
    toast.success(isNew ? `${itemName} created` : `${itemName} updated`);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await dispatch(deleteItem({ itemId: target.id })).unwrap();
      toast.success(`${target.item} deleted`);
      dispatch(fetchItems({ currentPage, rowsPerPage: ROWS_PER_PAGE }));
    } catch (err) {
      // The API answers "DeleteFailed" when the item can't be deleted
      toast.error(
        err === "DeleteFailed"
          ? "Deletion not possible. Related entries exist."
          : String(err)
      );
    }
  };

  // DataTable injects filterValue / onFilterChange into renderHeaderCell
  const filterColumn = (key: keyof ItemRow, name: string, width = 150): Column<any> => ({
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
    filterColumn("code", "Code", 110),
    filterColumn("item", "Item", 170),
    filterColumn("itemCategory", "Item Category"),
    filterColumn("itemSubCategory", "Item Sub Category"),
    filterColumn("itemGroup", "Item Group", 170),
    ...(gstEnabled !== false
      ? [
          filterColumn("gstCategory", "GST Category"),
          filterColumn("hsnCode", "HSN Code", 130),
          filterColumn("taxCategory", "Tax Category", 160),
        ]
      : []),
    filterColumn("itemType", "Item Type", 140),
    filterColumn("proformaName", "Proforma Name", 150),
    {
      ...filterColumn("status", "Status", 120),
      renderCell: ({ row }: { row: ItemRow }) => <StatusBadge label={row.status} />,
    },
    {
      key: "actions",
      name: "Actions",
      width: 120,
      renderCell: ({ row }: { row: ItemRow }) => (
        <ActionsCell
          row={row}
          onView={(r: ItemRow) => openCreate(r.id)}
          onEdit={(r: ItemRow) => openCreate(r.id)}
          onDelete={(r: ItemRow) => setDeleteTarget(r)}
        />
      ),
    },
  ];

  if (showCreate) {
    return <Createitem itemId={editId} onBack={closeCreate} onSaved={handleSaved} />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title="Item"
          subtitle="Inventory / Item / List"
          icon={<Package size={16} className="text-white" />}
          createButtonLabel="Create Item"
          onCreateClick={() => openCreate()}
        />
      </div>

      <div className="px-5 space-y-3">
        {itemListError ? (
          <p className="text-sm text-red-600">{itemListError}</p>
        ) : itemListLoading ? (
          <p className="text-sm text-muted-foreground">Loading items…</p>
        ) : (
          <DataTable columns={columns} rows={rows} rowKey="id" pageSize={ROWS_PER_PAGE} />
        )}

        <div className="flex items-center justify-end gap-2">
          <span className="text-sm text-muted-foreground">Page {currentPage}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === 1 || itemListLoading}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={isLastPage || itemListLoading}
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete item?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.item} will be removed permanently. This can't be undone.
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

export default Item;
