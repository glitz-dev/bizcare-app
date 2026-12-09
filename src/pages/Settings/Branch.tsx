import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  GitBranch,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { PageHeader } from "../../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";
import { fetchAllBranches, deleteBranch } from "../../store/features/settings/branchSlice";
import CreateBranch from "../../components/Createbranch";

// ─── Shared style tokens (light: #004687, dark: #3091ff — same as Daybook) ──
const FOCUS_RING =
  "focus-visible:ring-1 focus-visible:ring-[#004687] dark:focus-visible:ring-[#3091ff]";

const FILTER_INPUT_CLS = `h-8 text-xs rounded-lg border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500 ${FOCUS_RING}`;

const NEUTRAL_BTN =
  "border-slate-200 dark:border-slate-700 dark:text-slate-200 dark:bg-transparent";

const PAGER_BTN =
  "h-7 w-7 p-0 rounded-md shadow-none cursor-pointer border-slate-200 dark:border-slate-700 dark:text-slate-200 dark:bg-transparent";

const CARD_CLS =
  "bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm";

const FIELD_LABEL_CLS =
  "text-[10px] font-semibold text-slate-400 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1";

const TH_CLS =
  "text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300 px-4 py-3";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Branch {
  id: string;
  code: string;
  name: string;
  address: string;
}

const ENTRY_OPTIONS = [10, 25, 50, 100];

type ViewMode = "list" | "create" | "edit";

export default function Branch() {
  const [view, setView] = useState<ViewMode>("list");

  const dispatch = useDispatch<AppDispatch>();
  const { branchList, branchListLoading, branchListError, deleteBranchLoading } = useSelector(
    (s: RootState) => s.branch
  );

  useEffect(() => {
    dispatch(fetchAllBranches());
  }, [dispatch]);

  const [branches, setBranches] = useState<Branch[]>([]);

  useEffect(() => {
    setBranches(
      branchList.map((b) => ({
        id: String(b.BranchID),
        code: b.BranchCode,
        name: b.BranchName,
        address: b.Address ?? "",
      }))
    );
  }, [branchList]);

  const [search, setSearch] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Branch | null>(null);

  // ─── Derived data ───────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return branches;
    return branches.filter(
      (b) =>
        b.name.toLowerCase().includes(term) ||
        b.address.toLowerCase().includes(term)
    );
  }, [branches, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * entriesPerPage;
  const pageRows = filtered.slice(startIdx, startIdx + entriesPerPage);

  // ─── Handlers ───────────────────────────────────────────────────────────────
  function openCreateView() {
    setView("create");
  }

  function handleCreateSubmit(data: { code: string; name: string; address: string }) {
    if (!data.code.trim() || !data.name.trim()) return;
    const newBranch: Branch = {
      id: crypto.randomUUID(),
      code: data.code.trim(),
      name: data.name.trim(),
      address: data.address.trim(),
    };
    setBranches((prev) => [newBranch, ...prev]);
    // Reload so the new row carries its real BranchID (needed to open it for editing)
    dispatch(fetchAllBranches());
  }

  function openEditView(branch: Branch) {
    setEditingBranch(branch);
    setView("edit");
  }

  function handleEditSubmit(data: { code: string; name: string; address: string }) {
    if (!editingBranch) return;
    setBranches((prev) =>
      prev.map((b) =>
        b.id === editingBranch.id
          ? {
              ...b,
              code: data.code.trim(),
              name: data.name.trim(),
              address: data.address.trim(),
            }
          : b
      )
    );
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteBranch({ branchId: Number(deleteTarget.id) })).unwrap();
      setBranches((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      toast.success(`Branch "${deleteTarget.name}" deleted successfully.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to delete branch. Please try again.");
    }
  }

  if (view === "create") {
    return <CreateBranch onBack={() => setView("list")} onSubmit={handleCreateSubmit} />;
  }

  if (view === "edit" && editingBranch) {
    return (
      <CreateBranch
        branchId={Number(editingBranch.id)}
        onBack={() => setView("list")}
        onSubmit={handleEditSubmit}
      />
    );
  }

  return (
    <div className="flex flex-col h-full min-h-screen bg-slate-50 dark:bg-[#0d1117]">
      <PageHeader
        title="Branch"
        subtitle="Branch Setup"
        icon={<GitBranch size={16} className="text-white" />}
        createButtonLabel="Create Branch"
        showCreateButton
        onCreateClick={openCreateView}
      />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">
        {/* ── Filters Card ── */}
        <div className={cn(CARD_CLS, "px-5 py-4")}>
          <div className="flex items-end gap-3 flex-wrap">
            {/* Entries per page */}
            <div className="flex flex-col gap-1">
              <label className={FIELD_LABEL_CLS}>Show Entries</label>
              <Select
                value={String(entriesPerPage)}
                onValueChange={(v) => {
                  setEntriesPerPage(Number(v));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger
                  className={cn(
                    "h-8 w-[84px] text-xs rounded-lg border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer",
                    FOCUS_RING
                  )}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
                  {ENTRY_OPTIONS.map((n) => (
                    <SelectItem
                      key={n}
                      value={String(n)}
                      className="dark:text-slate-200 dark:focus:bg-slate-800"
                    >
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Search */}
            <div className="flex flex-col gap-1 w-full sm:w-72">
              <label className={FIELD_LABEL_CLS}>Search</label>
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-400"
                />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search branch..."
                  className={cn(FILTER_INPUT_CLS, "pl-8")}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Table ── */}
        <div className="space-y-3">
          {/* Results summary */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Branch List
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full tabular-nums dark:bg-sky-400/15 dark:text-sky-300">
                {filtered.length} {filtered.length === 1 ? "record" : "records"}
              </span>
            </div>
          </div>

          <div className={cn(CARD_CLS, "overflow-hidden")}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                    <th className={cn(TH_CLS, "w-16")}>#</th>
                    <th className={cn(TH_CLS, "w-80")}>Branch</th>
                    <th className={TH_CLS}>Address</th>
                    <th className={cn(TH_CLS, "w-28")}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {branchListLoading && branches.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center text-xs text-slate-400 dark:text-slate-500 py-12"
                      >
                        Loading branches...
                      </td>
                    </tr>
                  ) : branchListError ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center text-xs font-medium text-red-600 dark:text-red-400 py-12"
                      >
                        {branchListError}
                      </td>
                    </tr>
                  ) : pageRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center text-xs text-slate-400 dark:text-slate-500 py-12"
                      >
                        No matching branches found.
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((branch, idx) => (
                      <tr
                        key={branch.id}
                        className="group border-b border-slate-100 dark:border-slate-800 last:border-b-0 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="px-4 py-3 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                          {startIdx + idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg shrink-0 bg-[#EAF1FA] text-[#004687] dark:bg-[#3091ff]/20 dark:text-[#79b8ff]">
                              <GitBranch size={13} />
                            </span>
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                              {branch.name}
                            </span>
                            {branch.code && (
                              <span className="shrink-0 bg-[#004687]/10 text-[#004687] text-[10px] font-semibold px-2 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
                                {branch.code}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {branch.address || (
                            <span className="text-slate-300 dark:text-slate-600">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditView(branch)}
                              className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#004687] hover:bg-[#004687]/[0.08] dark:text-slate-400 dark:hover:text-[#79b8ff] dark:hover:bg-[#3091ff]/10 transition-colors cursor-pointer"
                              aria-label={`Edit ${branch.name}`}
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(branch)}
                              className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
                              aria-label={`Delete ${branch.name}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer / Pagination */}
          {filtered.length > 0 && (
            <div className="flex items-center justify-between flex-wrap gap-2">
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Showing {startIdx + 1}–{Math.min(startIdx + entriesPerPage, filtered.length)} of{" "}
                {filtered.length}
              </p>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage(1)}
                  aria-label="First page"
                  className={PAGER_BTN}
                >
                  <ChevronsLeft size={14} />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className={PAGER_BTN}
                >
                  <ChevronLeft size={14} />
                </Button>

                <span className="px-2 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  Page {safePage} of {totalPages}
                </span>

                <Button
                  type="button"
                  variant="outline"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                  className={PAGER_BTN}
                >
                  <ChevronRight size={14} />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage(totalPages)}
                  aria-label="Last page"
                  className={PAGER_BTN}
                >
                  <ChevronsRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-[400px] p-0 gap-0 overflow-hidden rounded-2xl dark:bg-slate-900 dark:border-slate-800">
          <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 space-y-0">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg shrink-0 bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
                <Trash2 size={17} />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Delete Branch
                </DialogTitle>
                <p className="text-[11px] text-slate-400 dark:text-slate-400 truncate">
                  This cannot be undone
                </p>
              </div>
            </div>
          </DialogHeader>

          <div className="px-5 py-5">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                "{deleteTarget?.name}"
              </span>
              ?
            </p>
          </div>

          <DialogFooter className="px-5 py-7 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex-row justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteBranchLoading}
              className={cn("h-9 text-xs font-semibold shadow-none cursor-pointer", NEUTRAL_BTN)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={confirmDelete}
              disabled={deleteBranchLoading}
              className="h-9 text-xs font-semibold gap-1.5 shadow-none cursor-pointer bg-red-600 hover:bg-red-700 text-white dark:bg-red-500 dark:hover:bg-red-400"
            >
              <Trash2 size={13} />
              {deleteBranchLoading ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
