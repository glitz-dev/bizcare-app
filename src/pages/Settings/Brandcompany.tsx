"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Tag } from "lucide-react";
import { toast } from "sonner";
import type { Column } from "react-data-grid";

import { PageHeader } from "../../common/PageHeader";
import { DataTable, ActionsCell, FilterHeader } from "../../common/DataTable";
import CreateBrandCompany from "../../components/Createbrandcompany";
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
  fetchBrandCompanies,
  deleteBrandCompany,
  clearDeleteBrandCompanyStatus,
  type BrandCompanyListItem,
} from "../../store/features/settings/inventorysetup/brandcompanySlice";

const PAGE_SIZE = 15;

// ─── Types ────────────────────────────────────────────────────────────────────
interface BrandCompanyRow {
  id: string;
  brandCompany: string;
  description: string;
}

// ─── Map API response (BrandCompanyListItem) to the table row shape ───────────
function mapBrandCompanyToRow(item: BrandCompanyListItem): BrandCompanyRow {
  return {
    id: String(item.BrandCompanyID),
    brandCompany: item.BrandCompanyName ?? "",
    description: item.Description ?? "",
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
  onEdit: (row: BrandCompanyRow) => void,
  onDelete: (row: BrandCompanyRow) => void
): Column<BrandCompanyRow>[] => [
  {
    key: "brandCompany",
    name: "Brand Company",
    renderHeaderCell: renderFilterHeader,
    renderCell: ({ row }) => (
      <span className="font-medium text-slate-700">{row.brandCompany || "—"}</span>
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

export default function BrandCompany() {
  const [view, setView] = useState<"list" | "create">("list");
  const [editId, setEditId] = useState<number | null>(null); // null = create mode
  const [deleteTarget, setDeleteTarget] = useState<BrandCompanyRow | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const brandCompanyList = useSelector((s: RootState) => s.brandCompany.brandCompanyList);
  const brandCompanyListLoading = useSelector((s: RootState) => s.brandCompany.brandCompanyListLoading);
  const brandCompanyListError = useSelector((s: RootState) => s.brandCompany.brandCompanyListError);
  const deleteLoading = useSelector((s: RootState) => s.brandCompany.deleteBrandCompanyLoading);

  // Fetch on mount, and again whenever we return from the create view so a
  // newly saved brand company shows up in the list.
  useEffect(() => {
    if (view === "list") dispatch(fetchBrandCompanies());
  }, [dispatch, view]);

  const rows: BrandCompanyRow[] = brandCompanyList.map(mapBrandCompanyToRow);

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
      await dispatch(deleteBrandCompany({ brandCompanyId: Number(deleteTarget.id) })).unwrap();
      toast.success("Brand company deleted successfully");
      setDeleteTarget(null);
      dispatch(clearDeleteBrandCompanyStatus());
      dispatch(fetchBrandCompanies());
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete brand company");
    }
  };

  const backToList = () => {
    setEditId(null);
    setView("list");
  };

  if (view === "create") {
    return <CreateBrandCompany brandCompanyId={editId ?? undefined} onBack={backToList} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="BRAND COMPANY"
        subtitle="Manage brand companies"
        icon={<Tag size={16} className="text-white" />}
        createButtonLabel="CREATE BRAND COMPANY"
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
          loading={brandCompanyListLoading}
          error={brandCompanyListError}
          loadingLabel="Loading brand companies…"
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
            <AlertDialogTitle>Delete brand company?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete{" "}
              <span className="font-semibold text-slate-700">{deleteTarget?.brandCompany}</span>.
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
