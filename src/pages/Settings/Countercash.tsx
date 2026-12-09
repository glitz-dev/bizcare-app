"use client";

import { useEffect, useMemo, useState } from "react";
import type { Column } from "react-data-grid";
import { Wallet, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";

import type { RootState, AppDispatch } from "@/store";
import {
  fetchAllCounterCash,
  deleteCounterCash,
  clearCounterCashList,
} from "../../store/features/settings/countercashSlice"; // adjust path to match actual slice location

import { PageHeader } from "../../common/PageHeader";
import { DataTable, FilterHeader, ActionsCell } from "../../common/DataTable";
import GenerateCountercash from "@/components/GenerateCountercash";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// ─── Types ────────────────────────────────────────────────────────────────────
interface CounterCashRow {
  id: string | number;
  machineCode: string;
  userName: string;
  shiftName: string;
  salesDate: string;
  description: string;
}

// "2026-02-03T14:35:53.1" → "03-02-2026" (string slice, so no timezone shift)
const formatSalesDate = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  return m ? `${m[3]}-${m[2]}-${m[1]}` : iso ?? "";
};

export default function CounterCash() {
  const dispatch = useDispatch<AppDispatch>();
  const { counterCashList, counterCashListLoading, counterCashListError, counterCashDeleting } =
    useSelector((state: RootState) => state.counterCash);

  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CounterCashRow | null>(null);

  // Load the list on mount and again whenever the user comes back from the
  // open/close form (a counter may have been opened or closed there)
  useEffect(() => {
    if (!showGenerateForm) dispatch(fetchAllCounterCash());
  }, [dispatch, showGenerateForm]);

  useEffect(
    () => () => {
      dispatch(clearCounterCashList());
    },
    [dispatch]
  );

  const rows = useMemo<CounterCashRow[]>(
    () =>
      counterCashList.map((r: any) => ({
        id: r.CounterCashID,
        machineCode: r.MachineCode,
        userName: r.UserName,
        shiftName: r.ShiftName,
        salesDate: formatSalesDate(r.SalesDate),
        description: r.Description ?? "",
      })),
    [counterCashList]
  );

  // The row's delete button only opens the confirmation dialog
  const handleCloseEntry = (row: CounterCashRow) => setDeleteTarget(row);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = Number(deleteTarget.id);

    try {
      await dispatch(deleteCounterCash({ counterCashId: id })).unwrap();
    } catch (e) {
      toast.error(typeof e === "string" ? e : "Failed to delete the counter cash entry.");
      return;
    }
    setDeleteTarget(null);

    // Reload the list; the response of the delete call is just a bare number, so the
    // list is what confirms the row is really gone.
    try {
      const latest = await dispatch(fetchAllCounterCash()).unwrap();
      if (latest.some((r: any) => r.CounterCashID === id)) {
        toast.error("The counter cash entry could not be deleted.");
      } else {
        toast.success("Counter cash entry deleted.");
      }
    } catch {
      toast.error("Entry deleted, but the list could not be refreshed.");
    }
  };

  const columns: Column<CounterCashRow>[] = useMemo(
    () => [
      {
        key: "machineCode",
        name: "Machine Code",
        resizable: true,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: CounterCashRow }) => (
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {row.machineCode}
          </span>
        ),
      },
      {
        key: "userName",
        name: "UserName",
        resizable: true,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: CounterCashRow }) => (
          <span className="text-slate-600 dark:text-slate-300">
            {row.userName}
          </span>
        ),
      },
      {
        key: "shiftName",
        name: "Shift Name",
        resizable: true,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: CounterCashRow }) => (
          <span className="font-medium text-[#004687] dark:text-[#79b8ff]">
            {row.shiftName}
          </span>
        ),
      },
      {
        key: "salesDate",
        name: "Sales Date",
        resizable: true,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: CounterCashRow }) => (
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {row.salesDate}
          </span>
        ),
      },
      {
        key: "description",
        name: "Description",
        resizable: true,
        renderHeaderCell: (props: any) => (
          <FilterHeader
            column={props.column}
            filterValue={props.filterValue}
            onFilterChange={props.onFilterChange}
          />
        ),
        renderCell: ({ row }: { row: CounterCashRow }) => (
          <span className="text-slate-400 dark:text-slate-500 italic">
            {row.description || "—"}
          </span>
        ),
      },
      {
        key: "actions",
        name: "",
        width: 60,
        resizable: false,
        renderCell: ({ row }: { row: CounterCashRow }) => (
          <div className="flex items-center justify-center h-full">
            <ActionsCell row={row} onDelete={handleCloseEntry} />
          </div>
        ),
      },
    ],
    []
  );

  // Clicking "Open/Close Counter" swaps the list view for the
  // GenerateCountercash form (it loads its own Shift / Machine Code / User
  // lists from the API); its "Counter Cash Details" button (onViewDetails)
  // brings the list back.
  if (showGenerateForm) {
    return (
      <GenerateCountercash onViewDetails={() => setShowGenerateForm(false)} />
    );
  }

  return (
    <div>
      <PageHeader
        title="Counter Cash"
        subtitle="Cash Management"
        icon={<Wallet size={16} className="text-white" />}
        createButtonLabel="Open/Close Counter"
        showCreateButton
        onCreateClick={() => setShowGenerateForm(true)}
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 bg-slate-50/30 dark:bg-slate-950">
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <DataTable
              columns={columns}
              rows={rows}
              rowKey="id"
              loading={counterCashListLoading}
              error={counterCashListError}
              loadingLabel="Loading counter cash entries…"
            />
          </div>
        </div>
      </div>

      {/* ── Delete confirmation ── */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !counterCashDeleting) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 shrink-0 rounded-full bg-red-50 dark:bg-red-900/30 flex items-center justify-center">
                <Trash2 size={16} className="text-red-600 dark:text-red-400" />
              </div>
              <div className="text-left">
                <DialogTitle className="text-base text-slate-800 dark:text-slate-100">
                  Delete counter cash entry?
                </DialogTitle>
                <DialogDescription className="text-[13px] text-slate-500 dark:text-slate-400">
                  This will remove the entry permanently.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {deleteTarget && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 text-[13px]">
              <dt className="text-slate-400 dark:text-slate-500">Machine Code</dt>
              <dd className="font-medium text-slate-700 dark:text-slate-200">{deleteTarget.machineCode}</dd>
              <dt className="text-slate-400 dark:text-slate-500">Shift</dt>
              <dd className="font-medium text-slate-700 dark:text-slate-200">{deleteTarget.shiftName}</dd>
              <dt className="text-slate-400 dark:text-slate-500">User</dt>
              <dd className="font-medium text-slate-700 dark:text-slate-200">{deleteTarget.userName}</dd>
              <dt className="text-slate-400 dark:text-slate-500">Sales Date</dt>
              <dd className="font-medium text-slate-700 dark:text-slate-200 tabular-nums">{deleteTarget.salesDate}</dd>
            </dl>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={counterCashDeleting}
              className="cursor-pointer dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDelete}
              disabled={counterCashDeleting}
              className="bg-red-600 hover:bg-red-700 text-white cursor-pointer"
            >
              {counterCashDeleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
