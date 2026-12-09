import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import type { Column } from "react-data-grid";
import { Loader2, Search, Tags } from "lucide-react";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchUserPartyCategoryDetails,
  deleteUserPartyCategory,
} from "../../store/features/user-details/userpartycategorySlice";
import { PageHeader } from "../../common/PageHeader";
import { DataTable, ActionsCell, FilterHeader } from "../../common/DataTable";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import CreateUserPartyCategory, {
  type UserPartyCategoryRow,
} from "../../components/Createuserpartycategory";

// ─── Brand tokens (sourced from PageHeader.tsx) ────────────────────────────
const BRAND = "#004687";

export default function UserPartyCategory() {
  const dispatch = useDispatch<AppDispatch>();
  const { detailsLoading, deleteLoading } = useSelector((state: RootState) => state.userPartyCategory);

  const [isCreating, setIsCreating] = useState(false);
  const [editingUser, setEditingUser] = useState<UserPartyCategoryRow | null>(null);
  const [pageSize, setPageSize] = useState("10");
  const [search, setSearch] = useState("");
  const [allRows, setAllRows] = useState<UserPartyCategoryRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserPartyCategoryRow | null>(null);

  const loadRows = useCallback(async () => {
    setError(null);
    try {
      const res = await dispatch(fetchUserPartyCategoryDetails()).unwrap();
      setAllRows(res.map((u) => ({ id: u.UsersID, name: u.Username ?? "" })));
    } catch (err) {
      const msg = typeof err === "string" ? err : "Failed to load user party categories";
      setError(msg);
      toast.error(msg);
    }
  }, [dispatch]);

  // Load on mount and again whenever we come back from the create/edit page
  useEffect(() => {
    if (!isCreating) loadRows();
  }, [isCreating, loadRows]);

  const handleEdit = useCallback((row: UserPartyCategoryRow) => {
    setEditingUser(row);
    setIsCreating(true);
  }, []);

  // Opens the confirmation dialog
  const handleDelete = useCallback((row: UserPartyCategoryRow) => {
    setDeleteTarget(row);
  }, []);

  // Runs after the user confirms in the dialog
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const msg = await dispatch(deleteUserPartyCategory({ id: deleteTarget.id })).unwrap();
      toast.success(msg && msg !== "Success" ? msg : "User party category deleted");
      setDeleteTarget(null);
      loadRows();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete user party category");
    }
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allRows;
    return allRows.filter((r) => (r.name ?? "").toLowerCase().includes(q));
  }, [search, allRows]);

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "name",
        name: "User",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-medium text-slate-700">{row.name || "—"}</span>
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
      <CreateUserPartyCategory
        editUser={editingUser}
        onBack={() => {
          setIsCreating(false);
          setEditingUser(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="User Party Category"
        subtitle="User Party Category Management"
        icon={<Tags size={16} className="text-white" />}
        createButtonLabel="Create User Party Category"
        onCreateClick={() => setIsCreating(true)}
      />

      <div className="p-5 space-y-3">
        {/* ── Show entries / Search toolbar ───────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Show</span>
            <Select value={pageSize} onValueChange={setPageSize}>
              <SelectTrigger className="h-8 w-16 text-xs border-slate-200 focus:ring-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-xs font-semibold text-slate-600">entries</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-semibold text-slate-600 shrink-0">Search:</span>
            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                placeholder="Search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-9 text-sm border-slate-200 focus-visible:ring-1"
                style={{ ["--tw-ring-color" as any]: BRAND }}
              />
            </div>
          </div>
        </div>

        {detailsLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 bg-white rounded-xl border border-slate-100 shadow-sm text-xs text-slate-400">
            <Loader2 size={16} className="animate-spin" style={{ color: BRAND }} />
            Loading user party categories…
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey="id"
            loading={false}
            error={error}
            loadingLabel="Loading user party categories…"
            pageSize={Number(pageSize)}
          />
        )}
      </div>

      {/* ── Delete confirmation ─────────────────────────────────────── */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteLoading) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete user party category</DialogTitle>
            <DialogDescription>
              This will remove the party categories assigned to{" "}
              <span className="font-semibold text-slate-700">
                {deleteTarget?.name || "this user"}
              </span>
              . This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteLoading}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteLoading}>
              {deleteLoading && <Loader2 size={14} className="animate-spin mr-2" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
