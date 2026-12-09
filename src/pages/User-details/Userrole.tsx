import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import type { Column } from "react-data-grid";
import { ShieldCheck, Search } from "lucide-react";
import { PageHeader } from "../../common/PageHeader";
import { DataTable, StatusBadge, ActionsCell, FilterHeader } from "../../common/DataTable";
import { Input } from "@/components/ui/input";
import CreateUserRole, { type UserRoleRow } from "../../components/Createuserrole";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AppDispatch, RootState } from "@/store";
import { fetchUserRoles } from "../../store/features/user-details/userSlice"; // NOTE: adjust to wherever userSlice.ts lives

// ─── Brand tokens (sourced from PageHeader.tsx) ────────────────────────────
const BRAND = "#004687";

type RoleListRow = UserRoleRow & { status: string };

export default function UserRole() {
  const [isCreating, setIsCreating] = useState(false);
  const [editingRole, setEditingRole] = useState<UserRoleRow | null>(null);
  const [pageSize, setPageSize] = useState("10");
  const [search, setSearch] = useState("");

  const dispatch = useDispatch<AppDispatch>();
  const { userRoleList, userRoleListLoading, userRoleListError } = useSelector(
    (state: RootState) => state.user
  );

  useEffect(() => {
    dispatch(fetchUserRoles());
  }, [dispatch]);

  const handleEdit = (row: UserRoleRow) => {
    setEditingRole(row);
    setIsCreating(true);
  };

  const allRows = useMemo<RoleListRow[]>(
    () =>
      userRoleList.map((r: any) => ({
        id: r.UserRoleId,
        name: r.UserRoleName,
        description: r.Description ?? "",
        status: r.Status === "A" ? "Active" : "Inactive",
      })),
    [userRoleList]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allRows;
    return allRows.filter((r) =>
      [r.name, r.description, r.status].some((v) => v.toLowerCase().includes(q))
    );
  }, [allRows, search]);

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "name",
        name: "User Role",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-medium text-slate-700">{row.name || "—"}</span>
        ),
      },
      {
        key: "description",
        name: "Description",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="text-slate-600">{row.description || "—"}</span>
        ),
      },
      {
        key: "status",
        name: "Status",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => <StatusBadge label={row.status} />,
      },
      {
        key: "actions",
        name: "Actions",
        width: 110,
        renderCell: ({ row }) => <ActionsCell row={row} onEdit={() => handleEdit(row)} />,
      },
    ],
    []
  );

  if (isCreating) {
    return (
      <CreateUserRole
        editRole={editingRole}
        onSaved={() =>
          toast.success(editingRole ? "User role updated successfully" : "User role created successfully")
        }
        onBack={() => {
          setIsCreating(false);
          setEditingRole(null);
          dispatch(fetchUserRoles());
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="User Role"
        subtitle="User Role Management"
        icon={<ShieldCheck size={16} className="text-white" />}
        createButtonLabel="Create User Role"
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

        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={userRoleListLoading}
          error={userRoleListError}
          loadingLabel="Loading user roles…"
          pageSize={Number(pageSize)}
        />
      </div>
    </div>
  );
}
