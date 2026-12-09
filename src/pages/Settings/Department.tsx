"use client";

import { useEffect, useMemo, useState } from "react";
import type { Column } from "react-data-grid";
import { Building2 } from "lucide-react";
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
import {
  Createdepartment,
  type DepartmentFormValues,
} from "../../components/Createdepartment";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchDepartments,
  fetchDepartmentById,
  deleteDepartment,
} from "../../store/features/settings/inventorysetup/departmentSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
interface DepartmentRow {
  id: number;
  code: string;
  department: string;
  status: string;
}

export default function Department() {
  const [isCreating, setIsCreating] = useState(false);
  const [editValues, setEditValues] = useState<DepartmentFormValues | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<DepartmentRow | null>(null);
  const pageSize = "10";

  const dispatch = useDispatch<AppDispatch>();
  const {
    departmentList,
    departmentListLoading,
    departmentListError,
    departmentDetailLoading,
    deleteDepartmentLoading,
  } = useSelector((state: RootState) => state.department);

  useEffect(() => {
    dispatch(fetchDepartments());
  }, [dispatch]);

  const openCreate = () => {
    setEditValues(undefined);
    setIsCreating(true);
  };

  const handleEdit = async (row: DepartmentRow) => {
    try {
      const department = await dispatch(
        fetchDepartmentById({ departmentId: row.id })
      ).unwrap();

      setEditValues({
        departmentId: department.DepartmentID,
        code: department.DepartmentCode ?? "",
        department: department.DepartmentName,
        storeId: department.StoreID || null,
        isDefault: !!department.Default,
        isCommon: department.Common,
        isActive: department.Active,
      });
      setIsCreating(true);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to load department");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteDepartment({ departmentId: deleteTarget.id })).unwrap();
      toast.success("Department deleted successfully");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete department");
    }
  };

  const rows: DepartmentRow[] = useMemo(
    () =>
      departmentList.map((d: any) => ({
        id: d.DepartmentID,
        code: d.DepartmentCode ?? "",
        department: d.DepartmentName,
        status: d.Active,
      })),
    [departmentList]
  );

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "code",
        name: "Code",
        width: 200,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="text-slate-600">{row.code || "—"}</span>
        ),
      },
      {
        key: "department",
        name: "Department",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-medium text-slate-700">{row.department || "—"}</span>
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
      <Createdepartment
        initialValues={editValues}
        onBack={() => {
          setIsCreating(false);
          dispatch(fetchDepartments());
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="Department"
        subtitle="Department Master"
        icon={<Building2 size={16} className="text-white" />}
        createButtonLabel="Create Department"
        onCreateClick={openCreate}
      />
      <div className="p-5">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={departmentListLoading || departmentDetailLoading}
          error={departmentListError}
          loadingLabel="Loading departments…"
          pageSize={Number(pageSize)}
        />
      </div>

      {/* ── Delete confirmation ─────────────────────────────────────── */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteDepartmentLoading) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete department?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-semibold text-slate-700">{deleteTarget?.department}</span>.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteDepartmentLoading} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteDepartmentLoading}
              onClick={(e) => {
                e.preventDefault(); // keep the dialog open until the request finishes
                confirmDelete();
              }}
              className="cursor-pointer bg-red-600 text-white hover:bg-red-700"
            >
              {deleteDepartmentLoading ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
