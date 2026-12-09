import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Building2,
  Pencil,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { PageHeader } from "../../common/PageHeader";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";
import { fetchGetLoginDetails } from "../../store/features/settings/organizationSlice";
import CreateOrganization from "../../components/CreateOrganization";

// ─── Brand tokens (sourced from PageHeader.tsx) ────────────────────────────
const BRAND = "#004687";

// ─── Table row shape (mapped from GetLoginDetails) ─────────────────────────
interface Organisation {
  id: string;
  code: string;
  name: string;
}

const ENTRY_OPTIONS = [10, 25, 50, 100];

type ViewMode = "list" | "create" | "edit";

export default function Organization() {
  const dispatch = useDispatch<AppDispatch>();
  const { loginDetailsList, loginDetailsLoading } = useSelector(
    (s: RootState) => s.organization
  );

  const [view, setView] = useState<ViewMode>("list");

  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [search, setSearch] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [editingOrg, setEditingOrg] = useState<Organisation | null>(null);

  // ─── Fetch on mount ─────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchGetLoginDetails());
  }, [dispatch]);

  // ─── Populate the table from the API response ──────────────────────────────
  useEffect(() => {
    setOrganisations(
      loginDetailsList.map((item) => ({
        id: String(item.CompanyId),
        code: item.CompanyCode,
        name: item.CompanyName,
      }))
    );
  }, [loginDetailsList]);

  // ─── Derived data ───────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return organisations;
    return organisations.filter(
      (o) =>
        o.code.toLowerCase().includes(term) ||
        o.name.toLowerCase().includes(term)
    );
  }, [organisations, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * entriesPerPage;
  const pageRows = filtered.slice(startIdx, startIdx + entriesPerPage);

  // ─── Handlers ───────────────────────────────────────────────────────────────
  function openCreateDialog() {
    setView("create");
  }

  function handleCreateSubmit(data: { name: string; code: string; id?: number }) {
    if (!data.code.trim() || !data.name.trim()) return;
    const newOrg: Organisation = {
      // real CompanyID from CreateNewCompany, so the row can be edited right away
      id: data.id ? String(data.id) : crypto.randomUUID(),
      code: data.code.trim(),
      name: data.name.trim(),
    };
    setOrganisations((prev) => [newOrg, ...prev]);
  }

  function openEditView(org: Organisation) {
    setEditingOrg(org);
    setView("edit");
  }

  function handleEditSubmit(data: { name: string; code: string }) {
    if (!editingOrg) return;
    setOrganisations((prev) =>
      prev.map((o) =>
        o.id === editingOrg.id ? { ...o, code: data.code.trim(), name: data.name.trim() } : o
      )
    );
  }

  if (view === "create") {
    return (
      <CreateOrganization
        onBack={() => setView("list")}
        onSubmit={handleCreateSubmit}
      />
    );
  }

  if (view === "edit" && editingOrg) {
    return (
      <CreateOrganization
        companyId={Number(editingOrg.id)}
        onBack={() => setView("list")}
        onSubmit={handleEditSubmit}
      />
    );
  }

  return (
    <div className="flex flex-col h-full min-h-screen bg-slate-50 dark:bg-[#0d1117]">
      <PageHeader
        title="Organisation"
        subtitle="Organisation Setup"
        icon={<Building2 size={16} className="text-white" />}
        createButtonLabel="Create Organisation"
        showCreateButton
        onCreateClick={openCreateDialog}
      />

      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Show</span>
              <Select
                value={String(entriesPerPage)}
                onValueChange={(v) => {
                  setEntriesPerPage(Number(v));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger
                  className="h-8 w-[68px] text-xs border-slate-200 bg-slate-50 focus-visible:ring-1 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  style={{ ["--tw-ring-color" as any]: BRAND }}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark:bg-slate-900 dark:border-slate-700">
                  {ENTRY_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)} className="dark:text-slate-200 dark:focus:bg-slate-800">
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span>entries</span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-500"
              />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search organisation..."
                className="h-8 pl-8 text-xs border-slate-200 bg-slate-50 focus-visible:ring-1 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500"
                style={{ ["--tw-ring-color" as any]: BRAND }}
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#004687] dark:bg-[#3091ff]">
                  <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-white px-4 py-2.5 w-32">
                    Code
                  </th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-white px-4 py-2.5">
                    Organisation
                  </th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-white px-4 py-2.5 w-28">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {loginDetailsLoading ? (
                  <tr>
                    <td colSpan={3} className="text-center text-xs text-slate-400 dark:text-slate-500 py-10">
                      Loading organisations...
                    </td>
                  </tr>
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-center text-xs text-slate-400 dark:text-slate-500 py-10">
                      No matching organisations found.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((org) => (
                    <tr
                      key={org.id}
                      className="group border-b border-slate-200 dark:border-slate-800 last:border-b-0 hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                        {org.code}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{org.name}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => openEditView(org)}
                          className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-[#004687] dark:hover:text-[#3091ff] hover:bg-[#004687]/[0.08] dark:hover:bg-[#3091ff]/10 transition-colors cursor-pointer"
                          aria-label={`Edit ${org.name}`}
                        >
                          <Pencil size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer / Pagination */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {filtered.length === 0 ? 0 : startIdx + 1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {Math.min(startIdx + entriesPerPage, filtered.length)}
              </span>{" "}
              of <span className="font-semibold text-slate-600 dark:text-slate-300">{filtered.length}</span> entries
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className={cn(
                  "h-7 px-2.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 flex items-center gap-1",
                  safePage === 1
                    ? "text-slate-300 dark:text-slate-600 cursor-not-allowed"
                    : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                )}
              >
                <ChevronLeft size={12} />
                Previous
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setCurrentPage(p)}
                  className={cn(
                    "h-7 w-7 rounded-lg text-[11px] font-semibold border transition-colors",
                    p === safePage
                      ? "text-white border-transparent bg-[#004687] dark:bg-[#3091ff]"
                      : "text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  )}
                >
                  {p}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className={cn(
                  "h-7 px-2.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 flex items-center gap-1",
                  safePage === totalPages
                    ? "text-slate-300 dark:text-slate-600 cursor-not-allowed"
                    : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                )}
              >
                Next
                <ChevronRight size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
