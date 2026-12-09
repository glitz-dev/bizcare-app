import { useCallback, useEffect, useMemo, useState } from "react";
import type { Column } from "react-data-grid";
import { ArrowLeftRight } from "lucide-react";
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
import { DataTable, ActionsCell, FilterHeader } from "../../common/DataTable";
import CreateUnitConverter from "../../components/Createunitconverter";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchUnitConverterList,
  fetchUnitConverterById,
  deleteUnitConverter,
  type UnitConverterDetail,
} from "../../store/features/settings/inventorysetup/unitconverterSlice";

export default function UnitConverter() {
  const [isCreating, setIsCreating] = useState(false);
  const [editingConverter, setEditingConverter] = useState<UnitConverterDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UnitConverterDetail | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const { converterList, converterListLoading, converterListError, deleteConverterLoading } = useSelector(
    (state: RootState) => state.unitConverter
  );

  useEffect(() => {
    dispatch(fetchUnitConverterList());
  }, [dispatch]);

  const handleEdit = useCallback(
    async (row: { id: number }) => {
      try {
        const converter = await dispatch(
          fetchUnitConverterById({ unitConverterId: row.id })
        ).unwrap();
        setEditingConverter(converter);
        setIsCreating(true);
      } catch (err) {
        toast.error(typeof err === "string" ? err : "Failed to load unit converter");
      }
    },
    [dispatch]
  );

  const handleDelete = useCallback(
    (row: { id: number }) => {
      const converter = converterList.find((c: any) => c.UnitConverterMID === row.id);
      if (converter) setDeleteTarget(converter);
    },
    [converterList]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteUnitConverter({ converter: deleteTarget })).unwrap();
      toast.success("Unit converter deleted");
      setDeleteTarget(null);
      dispatch(fetchUnitConverterList());
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete unit converter");
    }
  };

  const rows = useMemo(
    () =>
      converterList.map((c: any) => ({
        id: c.UnitConverterMID,
        fromUnit: c.FromUnit,
        toUnit: c.ToUnit,
        multiplier: c.UnitMultiplier,
      })),
    [converterList]
  );

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "fromUnit",
        name: "From Unit",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-medium text-slate-700">{row.fromUnit || "—"}</span>
        ),
      },
      {
        key: "toUnit",
        name: "To Unit",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="text-slate-600">{row.toUnit || "—"}</span>
        ),
      },
      {
        key: "multiplier",
        name: "Unit Multiplier",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="text-slate-600">{row.multiplier}</span>
        ),
      },
      {
        key: "actions",
        name: "Actions",
        width: 110,
        renderCell: ({ row }) => (
          <ActionsCell
            row={row}
            onEdit={() => handleEdit(row)}
            onDelete={() => handleDelete(row)}
          />
        ),
      },
    ],
    [handleEdit, handleDelete]
  );

  if (isCreating) {
    return (
      <CreateUnitConverter
        editConverter={editingConverter}
        onBack={() => {
          setIsCreating(false);
          setEditingConverter(null);
          dispatch(fetchUnitConverterList());
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="Unit Converter"
        subtitle="Unit Converter Master"
        icon={<ArrowLeftRight size={16} className="text-white" />}
        createButtonLabel="Create Unit Converter"
        onCreateClick={() => setIsCreating(true)}
      />

      <div className="p-5 space-y-3">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          pageSize={10}
          loading={converterListLoading}
          error={converterListError}
          loadingLabel="Loading unit converters…"
        />
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteConverterLoading) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete unit converter?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete the conversion{" "}
              <span className="font-semibold text-slate-700">{deleteTarget && `${deleteTarget.FromUnit} → ${deleteTarget.ToUnit}`}</span>. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteConverterLoading} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteConverterLoading}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDelete();
              }}
              className="bg-red-600 hover:bg-red-700 text-white cursor-pointer"
            >
              {deleteConverterLoading ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}