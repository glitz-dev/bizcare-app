import { useCallback, useEffect, useMemo, useState } from "react";
import type { Column } from "react-data-grid";
import { Ruler } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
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
import { PageHeader } from "../../common/PageHeader";
import { DataTable, StatusBadge, ActionsCell, FilterHeader } from "../../common/DataTable";
import CreateItemUnit from "../../components/Createitemunit";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchAllUnits,
  fetchItemUnitById,
  deleteItemUnit,
  type ItemUnitDetail,
} from "../../store/features/settings/inventorysetup/itemunitSlice";

export default function ItemUnit() {
  const [isCreating, setIsCreating] = useState(false);
  const [editingUnit, setEditingUnit] = useState<ItemUnitDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; unit: string } | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const { unitList, unitListLoading, unitListError, deleteUnitLoading } = useSelector(
    (state: RootState) => state.itemUnit
  );

  useEffect(() => {
    dispatch(fetchAllUnits());
  }, [dispatch]);

  const handleEdit = useCallback(
    async (row: { id: number }) => {
      try {
        const unit = await dispatch(fetchItemUnitById({ unitId: row.id })).unwrap();
        setEditingUnit(unit);
        setIsCreating(true);
      } catch (err) {
        toast.error(typeof err === "string" ? err : "Failed to load item unit");
      }
    },
    [dispatch]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteItemUnit({ unitId: deleteTarget.id })).unwrap();
      toast.success("Item unit deleted");
      setDeleteTarget(null);
      dispatch(fetchAllUnits());
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete item unit");
    }
  };

  const rows = useMemo(
    () =>
      unitList.map((u: any) => ({
        id: u.UnitID,
        unit: u.ItemUnitName,
        description: u.ItemUnitDescription ?? "",
        status: u.Active,
      })),
    [unitList]
  );

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "unit",
        name: "Item Unit",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-medium text-slate-700">{row.unit || "—"}</span>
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
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => <StatusBadge label={row.status} />,
      },
      {
        key: "actions",
        name: "Actions",
        width: 110,
        renderCell: ({ row }) => (
          <ActionsCell
            row={row}
            onEdit={() => handleEdit(row)}
            onDelete={() => setDeleteTarget({ id: row.id, unit: row.unit })}
          />
        ),
      },
    ],
    [handleEdit]
  );

  if (isCreating) {
    return (
      <CreateItemUnit
        editUnit={editingUnit}
        onBack={() => {
          setIsCreating(false);
          setEditingUnit(null);
          dispatch(fetchAllUnits());
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="Item Unit"
        subtitle="Item Unit Master"
        icon={<Ruler size={16} className="text-white" />}
        createButtonLabel="Create Item Unit"
        onCreateClick={() => setIsCreating(true)}
      />

      <div className="p-5 space-y-3">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          pageSize={10}
          loading={unitListLoading}
          error={unitListError}
          loadingLabel="Loading item units…"
        />
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteUnitLoading) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete item unit?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete{" "}
              <span className="font-semibold text-slate-700">{deleteTarget?.unit}</span>. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteUnitLoading} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteUnitLoading}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDelete();
              }}
              className="bg-red-600 hover:bg-red-700 text-white cursor-pointer"
            >
              {deleteUnitLoading ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
