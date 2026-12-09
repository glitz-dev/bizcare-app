import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { Column } from "react-data-grid";
import { Coins, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "../../common/PageHeader";
import { DataTable, StatusBadge, ActionsCell, FilterHeader } from "../../common/DataTable";
import CreateCurrency from "../../components/Createcurrency";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { fetchAllCurrencies, deleteCurrency } from "../../store/features/settings/currencySlice";

// ─── Brand tokens (sourced from PageHeader.tsx) ────────────────────────────
const BRAND = "#004687";

export default function Currency() {
  const dispatch = useDispatch<AppDispatch>();
  const [isCreating, setIsCreating] = useState(false);
  const [editingCurrencyId, setEditingCurrencyId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const { currencyList, currencyListLoading, currencyListError } = useSelector(
    (state: RootState) => state.currency
  );

  useEffect(() => {
    dispatch(fetchAllCurrencies());
  }, [dispatch]);

  const rows = useMemo(
    () =>
      currencyList.map((item) => ({
        id: item.CurrencyID,
        code: item.CurrencyCode,
        name: item.Currency,
        status: item.Active,
      })),
    [currencyList]
  );

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "code",
        name: "Code",
        resizable: true,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {row.code || "—"}
          </span>
        ),
      },
      {
        key: "name",
        name: "Currency",
        resizable: true,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="text-slate-600 dark:text-slate-300">{row.name || "—"}</span>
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
            <ActionsCell
              row={row}
              onEdit={(r) => setEditingCurrencyId(r.id)}
              onDelete={(r) => setDeleteTarget({ id: r.id, name: r.name || r.code })}
            />
          </div>
        ),
      },
    ],
    []
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteCurrency({ currencyId: deleteTarget.id })).unwrap();
      toast.success("Currency deleted successfully.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete currency.");
    } finally {
      setIsDeleting(false);
    }
  };

  if (isCreating) {
    return (
      <CreateCurrency
        onBack={() => {
          setIsCreating(false);
          dispatch(fetchAllCurrencies());
        }}
      />
    );
  }

  if (editingCurrencyId != null) {
    return (
      <CreateCurrency
        currencyId={editingCurrencyId}
        onBack={() => {
          setEditingCurrencyId(null);
          dispatch(fetchAllCurrencies());
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Currency"
        subtitle="Currency Master"
        icon={<Coins size={16} className="text-white" />}
        createButtonLabel="Create Currency"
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
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <DataTable
              columns={columns}
              rows={rows}
              rowKey="id"
              loading={currencyListLoading}
              error={currencyListError}
              loadingLabel="Loading currencies…"
            />
          </div>
        </div>
      </div>

      {/* ── Delete confirmation dialog ─────────────────────────────────── */}
      <AlertDialog
        open={deleteTarget != null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700">
          <AlertDialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 shrink-0 rounded-full bg-red-50 dark:bg-red-900/30 flex items-center justify-center">
                <Trash2 size={16} className="text-red-600 dark:text-red-400" />
              </div>
              <div className="text-left">
                <AlertDialogTitle className="text-base text-slate-800 dark:text-slate-100">
                  Delete currency?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-[13px] text-slate-500 dark:text-slate-400">
                  This will permanently delete{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {deleteTarget?.name}
                  </span>
                  . This action cannot be undone.
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isDeleting}
              className="cursor-pointer dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-red-500 hover:bg-red-600 focus:ring-red-500 cursor-pointer"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
