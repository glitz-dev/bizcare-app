import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { Column } from "react-data-grid";
import {
  MapPinned,
  Search,
  Loader2,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "../../common/PageHeader";
import { DataTable, StatusBadge, ActionsCell, FilterHeader } from "../../common/DataTable";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import CreateState from "../../components/Createstate";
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
import {
  fetchAllStates,
  deleteState,
  fetchState,
  type StateDetail,
} from "../../store/features/settings/stateSlice";

// ─── Brand tokens (sourced from PageHeader.tsx) ────────────────────────────
const BRAND = "#004687";

export default function State() {
  const [isCreating, setIsCreating] = useState(false);
  const [editingState, setEditingState] = useState<StateDetail | null>(null);
  const dispatch = useDispatch<AppDispatch>();
  const { stateList, stateListLoading } = useSelector((state: RootState) => state.state);

  // States for Delete Dialog
  const [stateToDelete, setStateToDelete] = useState<{ id: number; state: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ─── Pagination & Search States ─────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch all states whenever this component is active
  useEffect(() => {
    if (!isCreating) {
      dispatch(fetchAllStates());
    }
  }, [dispatch, isCreating]);

  const handleEdit = useCallback(
    async (row: { id: number; state: string }) => {
      try {
        const detail = await dispatch(fetchState({ stateId: row.id })).unwrap();
        setEditingState(detail);
        setIsCreating(true);
      } catch (err) {
        console.error("Failed to load state for edit:", err);
        toast.error(typeof err === "string" ? err : "Failed to load state");
      }
    },
    [dispatch]
  );

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "code",
        name: "Code",
        width: 100,
        resizable: true,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {row.code || "—"}
          </span>
        ),
      },
      {
        key: "state",
        name: "State",
        resizable: true,
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {row.state || "—"}
          </span>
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
              onEdit={() => handleEdit(row)}
              onDelete={() => setStateToDelete({ id: row.id, state: row.state })}
            />
          </div>
        ),
      },
    ],
    [handleEdit]
  );

  // 1. Map raw Redux data to rows
  const formattedRows = useMemo(() => {
    return stateList.map((item) => ({
      id: item.StateID,
      code: item.StateCode,
      state: item.StateName,
      status: item.Active,
    }));
  }, [stateList]);

  // 2. Filter rows based on search query
  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return formattedRows;
    const lowerQuery = searchQuery.toLowerCase();
    return formattedRows.filter(
      (r) =>
        r.state?.toLowerCase().includes(lowerQuery) ||
        r.code?.toLowerCase().includes(lowerQuery)
    );
  }, [formattedRows, searchQuery]);

  // 3. Slice rows for pagination
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredRows.slice(start, start + rowsPerPage);
  }, [filteredRows, currentPage, rowsPerPage]);

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleDeleteConfirm = async () => {
    if (!stateToDelete) return;
    try {
      setIsDeleting(true);
      await dispatch(deleteState({ stateId: stateToDelete.id })).unwrap();
      toast.success(`State "${stateToDelete.state}" deleted successfully`);
      dispatch(fetchAllStates());

      // Safety check: if deleting leaves current page empty, go back 1 page
      if (paginatedRows.length === 1 && currentPage > 1) {
        setCurrentPage((p) => p - 1);
      }
    } catch (error) {
      toast.error(typeof error === "string" ? error : "Failed to delete state");
    } finally {
      setIsDeleting(false);
      setStateToDelete(null);
    }
  };

  if (isCreating) {
    return (
      <CreateState
        editState={editingState}
        onBack={() => {
          setIsCreating(false);
          setEditingState(null);
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="State"
        subtitle="State Master"
        icon={<MapPinned size={16} className="text-white" />}
        createButtonLabel="Create State"
        onCreateClick={() => setIsCreating(true)}
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-3 bg-slate-50/30 dark:bg-slate-950">
          {/* ── Show entries / Search toolbar ───────────────────────────── */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Show</span>
              <Select
                value={String(rowsPerPage)}
                onValueChange={(v) => {
                  setRowsPerPage(Number(v));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="h-8 w-16 text-xs border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 focus:ring-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
                  <SelectItem value="10" className="dark:text-slate-200 dark:focus:bg-slate-800">10</SelectItem>
                  <SelectItem value="15" className="dark:text-slate-200 dark:focus:bg-slate-800">15</SelectItem>
                  <SelectItem value="25" className="dark:text-slate-200 dark:focus:bg-slate-800">25</SelectItem>
                  <SelectItem value="50" className="dark:text-slate-200 dark:focus:bg-slate-800">50</SelectItem>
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
                  placeholder="Search code or state"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="h-9 pl-9 text-sm border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500 focus-visible:ring-1"
                  style={{ ["--tw-ring-color" as any]: BRAND }}
                />
              </div>
            </div>
          </div>

          {/* ── Table & Pagination Area ───────────────────────────────── */}
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            {stateListLoading ? (
              <div className="flex flex-col items-center justify-center gap-2 py-16">
                <Loader2
                  size={26}
                  className="animate-spin text-[#004687] dark:text-blue-400"
                />
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Loading states...
                </span>
              </div>
            ) : (
              <DataTable columns={columns} rows={paginatedRows} rowKey="id" />
            )}
          </div>

          {/* Pagination Controls */}
          {!stateListLoading && filteredRows.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-3">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Showing {(currentPage - 1) * rowsPerPage + 1} to{" "}
                {Math.min(currentPage * rowsPerPage, filteredRows.length)} of{" "}
                {filteredRows.length} entries
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="h-8 text-xs px-3 bg-white dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft size={14} className="mr-1" /> Prev
                </Button>
                <div className="text-xs font-semibold px-2 text-slate-600 dark:text-slate-300">
                  Page {currentPage} of {totalPages}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="h-8 text-xs px-3 bg-white dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Next <ChevronRight size={14} className="ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Delete confirmation ─────────────────────────────────────── */}
      <AlertDialog
        open={stateToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setStateToDelete(null);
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
                  Delete state?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-[13px] text-slate-500 dark:text-slate-400">
                  This will permanently delete{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {stateToDelete?.state}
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
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault(); // keep dialog open until the request finishes
                handleDeleteConfirm();
              }}
              className="bg-red-600 text-white hover:bg-red-700 cursor-pointer"
            >
              {isDeleting ? <Loader2 size={14} className="animate-spin mr-2" /> : null}
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
