import { useEffect, useMemo, useState } from "react";
import type { Column } from "react-data-grid";
import { Landmark, Search, Trash2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { PageHeader } from "../../common/PageHeader";
import { DataTable, StatusBadge, ActionsCell, FilterHeader } from "../../common/DataTable";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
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
import CreateBank from "../../components/Createbank";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchAllBanks,
  checkBankDuplication,
  fetchBank,
  deleteBank,
  type BankDetail,
} from "../../store/features/settings/bankSlice";

// ─── Brand tokens (sourced from PageHeader.tsx) ────────────────────────────
const BRAND = "#004687";

export default function Bank() {
  const [isCreating, setIsCreating] = useState(false);
  const [editingBank, setEditingBank] = useState<BankDetail | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{ id: number; bank: string } | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const { bankList, deleteBankLoading } = useSelector((state: RootState) => state.bank);

  useEffect(() => {
    dispatch(fetchAllBanks());
  }, [dispatch]);

  const handleEdit = async (row: { id: number; bank: string }) => {
    try {
      await dispatch(
        checkBankDuplication({ bankName: row.bank, bankId: row.id })
      ).unwrap();

      const bank = await dispatch(fetchBank({ bankId: row.id })).unwrap();

      setEditingBank(bank);
      setIsCreating(true);
    } catch (err) {
      console.error("Failed to load bank for edit:", err);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteBank({ bankId: deleteTarget.id })).unwrap();
      toast.success(`Bank "${deleteTarget.bank}" deleted successfully`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete bank");
      setDeleteTarget(null);
    }
  };

  const rows = useMemo(
    () =>
      bankList.map((b) => ({
        id: b.BankID,
        bank: b.BankName,
        address: b.Address ?? "",
        status: b.Active,
      })),
    [bankList]
  );

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "bank",
        name: "Bank",
        resizable: true,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {row.bank || "—"}
          </span>
        ),
      },
      {
        key: "address",
        name: "Address",
        resizable: true,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="text-slate-600 dark:text-slate-300">{row.address || "—"}</span>
        ),
      },
      {
        key: "status",
        name: "Status",
        resizable: true,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => <StatusBadge label={row.status} />,
      },
      {
        key: "actions",
        name: "Actions",
        width: 110,
        resizable: false,
        renderCell: ({ row }) => (
          <div className="flex items-center justify-center h-full">
            <ActionsCell row={row} onEdit={() => handleEdit(row)} onDelete={() => setDeleteTarget({ id: row.id, bank: row.bank })}
            />
          </div>
        ),
      },
    ],
    [handleEdit]
  );

  if (isCreating) {
    return (
      <CreateBank
        editBank={editingBank}
        onBack={() => {
          setIsCreating(false);
          setEditingBank(null);
          dispatch(fetchAllBanks());
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Bank"
        subtitle="Bank Master"
        icon={<Landmark size={16} className="text-white" />}
        createButtonLabel="Create Bank"
        onCreateClick={() => setIsCreating(true)}
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-3 bg-slate-50/30 dark:bg-slate-950">
          {/* ── Show entries / Search toolbar ───────────────────────────── */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Show</span>
              <Select defaultValue="10">
                <SelectTrigger className="h-8 w-16 text-xs border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 focus:ring-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
                  <SelectItem value="10" className="dark:text-slate-200 dark:focus:bg-slate-800">10</SelectItem>
                  <SelectItem value="25" className="dark:text-slate-200 dark:focus:bg-slate-800">25</SelectItem>
                  <SelectItem value="50" className="dark:text-slate-200 dark:focus:bg-slate-800">50</SelectItem>
                  <SelectItem value="100" className="dark:text-slate-200 dark:focus:bg-slate-800">100</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">entries</span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                Search:
              </span>
              <div className="relative w-full sm:w-64">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                />
                <Input
                  placeholder="Search"
                  className="h-9 pl-9 text-sm border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500 focus-visible:ring-1"
                  style={{ ["--tw-ring-color" as any]: BRAND }}
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <DataTable columns={columns} rows={rows} rowKey="id" />
          </div>
        </div>
      </div>

      {/* ── Delete confirmation ─────────────────────────────────────── */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteBankLoading) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700">
          <AlertDialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 shrink-0 rounded-full bg-red-50 dark:bg-red-900/30 flex items-center justify-center">
                <Trash2 size={16} className="text-red-600 dark:text-red-400" />
              </div>
              <div className="text-left">
                <AlertDialogTitle className="text-base text-slate-800 dark:text-slate-100">
                  Delete bank?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-[13px] text-slate-500 dark:text-slate-400">
                  This will permanently delete{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {deleteTarget?.bank}
                  </span>
                  . This action cannot be undone.
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deleteBankLoading}
              className="cursor-pointer dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteBankLoading}
              onClick={(e) => {
                e.preventDefault(); // keep dialog open until the request finishes
                handleConfirmDelete();
              }}
              className="bg-red-600 text-white hover:bg-red-700 cursor-pointer"
            >
              {deleteBankLoading ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
