"use client";

import { useEffect, useMemo, useState } from "react";
import { Layers } from "lucide-react";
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
import { Createsubcategory } from "../../components/Createitemsubcategory";
import type { ItemSubCategoryFormValues } from "../../components/Createitemsubcategory";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchItemSubCategories,
  deleteItemSubCategory,
  type ItemSubCategoryListItem,
} from "../../store/features/settings/inventorysetup/itemsubcategorySlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ItemSubCategoryRow {
  id: number;
  subCategory: string;
  categoryId: number;
  category: string;
  description: string;
  status: string;
}

const ROWS_PER_PAGE = 10;

// Maps a GetItemSubCategorys row onto the shape the table renders
const toRow = (s: ItemSubCategoryListItem): ItemSubCategoryRow => ({
  id: s.SubCategoryID,
  subCategory: s.SubCategoryName,
  categoryId: s.CategoryID,
  category: s.CategoryName,
  description: s.SubCatDescription ?? "",
  status: s.Active,
});

const Itemsubcategory = () => {
  const dispatch = useDispatch<AppDispatch>();
  const {
    itemSubCategoryList,
    itemSubCategoryListLoading,
    itemSubCategoryListError,
    deleteItemSubCategoryLoading,
  } = useSelector((state: RootState) => state.itemSubCategory);

  const [showCreate, setShowCreate] = useState(false);
  const [editRow, setEditRow] = useState<ItemSubCategoryRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ItemSubCategoryRow | null>(null);

  useEffect(() => {
    dispatch(fetchItemSubCategories());
  }, [dispatch]);

  const rows: ItemSubCategoryRow[] = useMemo(
    () => itemSubCategoryList.map(toRow),
    [itemSubCategoryList]
  );

  const openCreate = (row?: ItemSubCategoryRow) => {
    setEditRow(row ?? null);
    setShowCreate(true);
  };

  // Back from the form (after a save or a plain back) — return to the list and refresh it
  const closeCreate = () => {
    setShowCreate(false);
    setEditRow(null);
    dispatch(fetchItemSubCategories());
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await dispatch(deleteItemSubCategory({ id: deleteTarget.id })).unwrap();
      toast.success("Item sub category deleted successfully");
      setDeleteTarget(null);
      dispatch(fetchItemSubCategories());
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete item sub category");
    }
  };

  const columns: Column<any>[] = [
    {
      key: "subCategory",
      name: "Sub Category",
      width: 280,
      resizable: true,
      renderCell: ({ row }: { row: ItemSubCategoryRow }) => (
        <span className="font-medium text-slate-700">{row.subCategory || "—"}</span>
      ),
    },
    {
      key: "category",
      name: "Category",
      width: 240,
      resizable: true,
      renderCell: ({ row }: { row: ItemSubCategoryRow }) => (
        <span className="text-slate-600">{row.category || "—"}</span>
      ),
    },
    {
      key: "description",
      name: "Description",
      resizable: true,
      renderCell: ({ row }: { row: ItemSubCategoryRow }) => (
        <span className="text-slate-600">{row.description || "—"}</span>
      ),
    },
    {
      key: "status",
      name: "Status",
      width: 140,
      renderCell: ({ row }: { row: ItemSubCategoryRow }) => <StatusBadge label={row.status} />,
    },
    {
      key: "actions",
      name: "Actions",
      width: 110,
      renderCell: ({ row }: { row: ItemSubCategoryRow }) => (
        <ActionsCell
          row={row}
          onEdit={(r: ItemSubCategoryRow) => openCreate(r)}
          onDelete={(r: ItemSubCategoryRow) => setDeleteTarget(r)}
        />
      ),
    },
  ];

  if (showCreate) {
    // Placeholder values from the list row — the form loads the full record (incl. Common)
    // by id via GetItemSubCategory as soon as it opens
    const initialValues: ItemSubCategoryFormValues | undefined = editRow
      ? {
          subCategoryId: editRow.id,
          subCategory: editRow.subCategory,
          categoryId: editRow.categoryId,
          category: editRow.category,
          description: editRow.description,
          isActive: editRow.status === "Active",
          isCommon: true,
        }
      : undefined;

    return <Createsubcategory onBack={closeCreate} initialValues={initialValues} />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title="Item Sub Category"
          subtitle="Inventory / Item Sub Category / List"
          icon={<Layers size={16} className="text-white" />}
          createButtonLabel="Create Item Sub Category"
          onCreateClick={() => openCreate()}
        />
      </div>

      <div className="px-5">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={itemSubCategoryListLoading}
          error={itemSubCategoryListError}
          loadingLabel="Loading item sub categories…"
          pageSize={ROWS_PER_PAGE}
        />
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete item sub category?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.subCategory} will be removed permanently. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteItemSubCategoryLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                // keep the dialog open until the request finishes
                e.preventDefault();
                confirmDelete();
              }}
              disabled={deleteItemSubCategoryLoading}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleteItemSubCategoryLoading ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Itemsubcategory;
