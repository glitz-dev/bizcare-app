"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Award } from "lucide-react";
import { toast } from "sonner";
import type { Column } from "react-data-grid";

import { PageHeader } from "../../common/PageHeader";
import { DataTable, ActionsCell, FilterHeader } from "../../common/DataTable";
import CreateItemBrand from "../../components/Createitembrand";
import type { AppDispatch, RootState } from "@/store";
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
import {
  fetchItemBrands,
  deleteItemBrand,
  clearDeleteItemBrandStatus,
  type ItemBrandListItem,
} from "../../store/features/settings/inventorysetup/itembrandSlice";

const PAGE_SIZE = 15;

// ─── Types ────────────────────────────────────────────────────────────────────
interface ItemBrandRow {
  id: string;
  itemBrand: string;
  description: string;
}

// ─── Map API response (ItemBrandListItem) to the table row shape ──────────────
function mapItemBrandToRow(item: ItemBrandListItem): ItemBrandRow {
  return {
    id: String(item.BrandID),
    itemBrand: item.BrandName ?? "",
    description: item.BrandDescription ?? "",
  };
}

// DataTable injects filterValue / onFilterChange into these props — pass them through.
const renderFilterHeader = (props: any) => (
  <FilterHeader
    column={props.column}
    filterValue={props.filterValue}
    onFilterChange={props.onFilterChange}
  />
);

const getColumns = (
  onEdit: (row: ItemBrandRow) => void,
  onDelete: (row: ItemBrandRow) => void
): Column<ItemBrandRow>[] => [
  {
    key: "itemBrand",
    name: "Item Brand",
    renderHeaderCell: renderFilterHeader,
    renderCell: ({ row }) => (
      <span className="font-medium text-slate-700">{row.itemBrand || "—"}</span>
    ),
  },
  {
    key: "description",
    name: "Description",
    renderHeaderCell: renderFilterHeader,
    renderCell: ({ row }) => (
      <span className="text-slate-600 truncate">{row.description || "—"}</span>
    ),
  },
  {
    key: "actions",
    name: "Actions",
    width: 100,
    renderCell: ({ row }) => <ActionsCell row={row} onEdit={onEdit} onDelete={onDelete} />,
  },
];

export default function ItemBrand() {
  const [view, setView] = useState<"list" | "create">("list");
  const [editId, setEditId] = useState<number | null>(null); // null = create mode
  const [deleteTarget, setDeleteTarget] = useState<ItemBrandRow | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const itemBrandList = useSelector((s: RootState) => s.itemBrand.itemBrandList);
  const itemBrandListLoading = useSelector((s: RootState) => s.itemBrand.itemBrandListLoading);
  const itemBrandListError = useSelector((s: RootState) => s.itemBrand.itemBrandListError);
  const deleteLoading = useSelector((s: RootState) => s.itemBrand.deleteItemBrandLoading);

  // Fetch on mount, and again whenever we return from the create view so a
  // newly saved item brand shows up in the list.
  useEffect(() => {
    if (view === "list") dispatch(fetchItemBrands());
  }, [dispatch, view]);

  const rows: ItemBrandRow[] = itemBrandList.map(mapItemBrandToRow);

  const columns = useMemo(
    () =>
      getColumns(
        (row) => {
          setEditId(Number(row.id));
          setView("create");
        },
        (row) => setDeleteTarget(row)
      ),
    []
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteItemBrand({ brandId: Number(deleteTarget.id) })).unwrap();
      toast.success("Item brand deleted successfully");
      setDeleteTarget(null);
      dispatch(clearDeleteItemBrandStatus());
      dispatch(fetchItemBrands());
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete item brand");
    }
  };

  const backToList = () => {
    setEditId(null);
    setView("list");
  };

  if (view === "create") {
    return <CreateItemBrand brandId={editId ?? undefined} onBack={backToList} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="ITEM BRAND"
        subtitle="Manage item brands"
        icon={<Award size={16} className="text-white" />}
        createButtonLabel="CREATE ITEM BRAND"
        onCreateClick={() => {
          setEditId(null);
          setView("create");
        }}
      />

      <div className="p-5 space-y-3">
        {/* ── Table (column filters + 15-per-page pagination handled by DataTable) ── */}
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          pageSize={PAGE_SIZE}
          loading={itemBrandListLoading}
          error={itemBrandListError}
          loadingLabel="Loading item brands…"
        />
      </div>

      {/* ── Delete confirmation ───────────────────────────────────────── */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteLoading) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete item brand?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete{" "}
              <span className="font-semibold text-slate-700">{deleteTarget?.itemBrand}</span>.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteLoading}
              onClick={(e) => {
                e.preventDefault(); // keep the dialog open until the API call finishes
                handleConfirmDelete();
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleteLoading ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}