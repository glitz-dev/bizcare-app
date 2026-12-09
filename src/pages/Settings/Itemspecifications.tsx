"use client";

import { useEffect, useMemo, useState } from "react";
import { ListChecks } from "lucide-react";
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
import CreateItemSpecification, {
  ItemSpecificationFormValues,
} from "../../components/Createitemspecifications";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchItemSpecifications,
  type ItemSpecificationListItem,
} from "../../store/features/settings/inventorysetup/itemspecificationSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ItemSpecificationRow {
  id: number;
  specification: string;
  status: string; // "Active" | "Inactive"
}

const ROWS_PER_PAGE = 10;

const toRow = (s: ItemSpecificationListItem): ItemSpecificationRow => ({
  id: s.SpecID,
  specification: (s.Spec ?? "").trim(),
  status: s.Active,
});

const Itemspecifications: any = () => {
  const dispatch = useDispatch<AppDispatch>();
  const {
    itemSpecificationList,
    itemSpecificationListLoading,
    itemSpecificationListError,
  } = useSelector((state: RootState) => state.itemSpecification);

  const [showCreate, setShowCreate] = useState(false);
  const [editRow, setEditRow] = useState<ItemSpecificationRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ItemSpecificationRow | null>(null);

  useEffect(() => {
    dispatch(fetchItemSpecifications());
  }, [dispatch]);

  const rows: ItemSpecificationRow[] = useMemo(
    () => itemSpecificationList.map(toRow),
    [itemSpecificationList]
  );

  const openCreate = (row?: ItemSpecificationRow) => {
    setEditRow(row ?? null);
    setShowCreate(true);
  };

  // Back from the form (after a save or a plain back) — return to the list and refresh it
  const closeCreate = () => {
    setShowCreate(false);
    setEditRow(null);
    dispatch(fetchItemSpecifications());
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    // TODO: dispatch(deleteItemSpecification(...)).unwrap() once the delete API is available
    toast.info("Deleting an item specification isn't wired up yet");
    setDeleteTarget(null);
  };

  const columns: Column<any>[] = [
    {
      key: "specification",
      name: "Specification",
      resizable: true,
      renderCell: ({ row }: { row: ItemSpecificationRow }) => (
        <span className="font-medium text-slate-700">{row.specification || "—"}</span>
      ),
    },
    {
      key: "status",
      name: "Status",
      width: 160,
      renderCell: ({ row }: { row: ItemSpecificationRow }) => <StatusBadge label={row.status} />,
    },
    {
      key: "actions",
      name: "Actions",
      width: 110,
      renderCell: ({ row }: { row: ItemSpecificationRow }) => (
        <ActionsCell
          row={row}
          onEdit={(r: ItemSpecificationRow) => openCreate(r)}
          onDelete={(r: ItemSpecificationRow) => setDeleteTarget(r)}
        />
      ),
    },
  ];

  if (showCreate) {
    // Placeholder values from the list row — the form will load the full record
    // (incl. Common and the item detail rows) by id once the API is wired
    const initialValues: ItemSpecificationFormValues | undefined = editRow
      ? {
          specId: editRow.id,
          specification: editRow.specification,
          isActive: editRow.status === "Active",
          isCommon: true,
        }
      : undefined;

    return <CreateItemSpecification onBack={closeCreate} initialValues={initialValues} />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title="Item Specifications"
          subtitle="Inventory / Item Specifications / List"
          icon={<ListChecks size={16} className="text-white" />}
          createButtonLabel="Create Item Specification"
          onCreateClick={() => openCreate()}
        />
      </div>

      <div className="px-5">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={itemSpecificationListLoading}
          error={itemSpecificationListError}
          loadingLabel="Loading item specifications…"
          pageSize={ROWS_PER_PAGE}
        />
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete item specification?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.specification} will be removed permanently. This can't be undone.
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

export default Itemspecifications;
