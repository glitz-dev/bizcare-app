"use client";

import { useEffect, useMemo, useState } from "react";
import type { Column } from "react-data-grid";
import { Tags, Pencil, Trash2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";

import { PageHeader } from "../../common/PageHeader";
import { DataTable, FilterHeader } from "../../common/DataTable";
import { Createitemcategory } from "../../components/Createitemcategory";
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
import type { AppDispatch, RootState } from "@/store";
import {
  fetchItemCategories,
  deleteItemCategory,
} from "../../store/features/settings/inventorysetup/itemcategorySlice";

// ─── Types ────────────────────────────────────────────────────────────────────
interface ItemCategoryRow {
  id: number;
  category: string;
  description: string;
  status: string;
}

export default function Itemcategory() {
  const [isCreating, setIsCreating] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ItemCategoryRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const pageSize = "10";

  const dispatch = useDispatch<AppDispatch>();
  const { itemCategoryList, itemCategoryListLoading, itemCategoryListError } = useSelector(
    (state: RootState) => state.itemCategory
  );

  useEffect(() => {
    dispatch(fetchItemCategories());
  }, [dispatch]);

  const rows: ItemCategoryRow[] = useMemo(
    () =>
      itemCategoryList.map((c: any) => ({
        id: c.CategoryID,
        category: c.CategoryName,
        description: c.CategoryDescription ?? "",
        status: c.Active,
      })),
    [itemCategoryList]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dispatch(deleteItemCategory({ id: deleteTarget.id })).unwrap();
      toast.success("Item category deleted successfully");
      setDeleteTarget(null);
      dispatch(fetchItemCategories()); // re-sync list/paging with the server
    } catch (err: any) {
      toast.error(typeof err === "string" ? err : err?.message || "Failed to delete item category");
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "category",
        name: "Category",
        width: 280,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-medium text-slate-700">{row.category || "—"}</span>
        ),
      },
      {
        key: "description",
        name: "Description",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="text-slate-600">{row.description || "—"}</span>
        ),
      },
      {
        key: "status",
        name: "Status",
        width: 160,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span
            className={
              row.status === "Active"
                ? "inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                : "inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500"
            }
          >
            {row.status}
          </span>
        ),
      },
      {
        key: "actions",
        name: "Actions",
        width: 120,
        sortable: false,
        resizable: false,
        renderCell: ({ row }) => (
          <div className="flex h-full items-center gap-1">
            <button
              type="button"
              title="Edit"
              aria-label={`Edit ${row.category}`}
              onClick={(e) => {
                e.stopPropagation();
                setEditId(row.id);
                setIsCreating(true);
              }}
              className="rounded-md p-1.5 text-[#004687] transition-colors hover:bg-blue-50 cursor-pointer"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              title="Delete"
              aria-label={`Delete ${row.category}`}
              onClick={(e) => {
                e.stopPropagation();
                setDeleteTarget(row);
              }}
              className="rounded-md p-1.5 text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  if (isCreating) {
    return (
      <Createitemcategory
        editId={editId}
        onBack={() => {
          setIsCreating(false);
          setEditId(null);
          dispatch(fetchItemCategories());
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="Item Category"
        subtitle="Item Category Master"
        icon={<Tags size={16} className="text-white" />}
        createButtonLabel="Create Item Category"
        onCreateClick={() => {
          setEditId(null);
          setIsCreating(true);
        }}
      />
      <div className="p-5">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={itemCategoryListLoading}
          error={itemCategoryListError}
          loadingLabel="Loading item categories…"
          pageSize={Number(pageSize)}
        />
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && !deleting && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete item category?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleteTarget?.category}” will be permanently removed. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDelete();
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
