"use client";

import { useEffect, useMemo, useState } from "react";
import type { Column } from "react-data-grid";
import {  Store as StoreIcon } from "lucide-react";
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
import { Createstore, type StoreFormValues } from "../../components/Createstore";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchStores,
  fetchStoreById,
  deleteStore,
} from "../../store/features/settings/inventorysetup/storeSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
interface StoreRow {
  id: number;
  code: string;
  store: string;
  status: string;
  companyStore: string;
}

export default function Store() {
  const [isCreating, setIsCreating] = useState(false);
  const [editValues, setEditValues] = useState<StoreFormValues | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<StoreRow | null>(null);
  const pageSize = "10";

  const dispatch = useDispatch<AppDispatch>();
  const {
    storeList,
    storeListLoading,
    storeListError,
    storeDetailLoading,
    deleteStoreLoading,
  } = useSelector((state: RootState) => state.store);

  useEffect(() => {
    dispatch(fetchStores());
  }, [dispatch]);

  const openCreate = () => {
    setEditValues(undefined);
    setIsCreating(true);
  };

  const handleEdit = async (row: StoreRow) => {
    try {
      const store = await dispatch(fetchStoreById({ storeId: row.id })).unwrap();

      setEditValues({
        storeId: store.StoreID,
        code: store.StoreCode ?? "",
        store: store.StoreName,
        branchId: store.BranchID,
        departmentId: store.DepartmentID || null,
        isDefault: !!store.SetDefault,
        isActive: store.Active,
        isCommon: store.Common,
        isCompanyStore: !!store.CompanyStore,
      });
      setIsCreating(true);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to load store");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteStore({ storeId: deleteTarget.id })).unwrap();
      toast.success("Store deleted successfully");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete store");
    }
  };

  const rows: StoreRow[] = useMemo(
    () =>
      storeList.map((s: any) => ({
        id: s.StoreID,
        code: s.StoreCode ?? "",
        store: s.StoreName,
        status: s.Active,
        companyStore: (s.CompanyStore ?? "").trim(), // API sends " " when not a company store
      })),
    [storeList]
  );

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "code",
        name: "Code",
        width: 160,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="text-slate-600">{row.code || "—"}</span>
        ),
      },
      {
        key: "store",
        name: "Store",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-medium text-slate-700">{row.store || "—"}</span>
        ),
      },
      {
        key: "status",
        name: "Status",
        width: 140,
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
        key: "companyStore",
        name: "Company Store",
        width: 180,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) =>
          row.companyStore ? (
            <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
              {row.companyStore}
            </span>
          ) : null,
      },
      {
        key: "actions",
        name: "Actions",
        width: 110,
        renderCell: ({ row }) => (
          <ActionsCell
            row={row}
            onEdit={() => handleEdit(row)}
            onDelete={() => setDeleteTarget(row)}
          />
        ),
      },
    ],
    []
  );

  if (isCreating) {
    return (
      <Createstore
        initialValues={editValues}
        onBack={() => {
          setIsCreating(false);
          dispatch(fetchStores());
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="Store"
        subtitle="Store Master"
        icon={<StoreIcon size={16} className="text-white" />}
        createButtonLabel="Create Store"
        onCreateClick={openCreate}
      />
       <div className="p-5">
         <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={storeListLoading || storeDetailLoading}
          error={storeListError}
          loadingLabel="Loading stores…"
          pageSize={Number(pageSize)}
        />
       </div>

      {/* ── Delete confirmation ─────────────────────────────────────── */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteStoreLoading) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete store?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-semibold text-slate-700">{deleteTarget?.store}</span>.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteStoreLoading} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteStoreLoading}
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              className="cursor-pointer bg-red-600 text-white hover:bg-red-700"
            >
              {deleteStoreLoading ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
