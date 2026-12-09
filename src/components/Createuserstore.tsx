import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import type { Column } from "react-data-grid";
import { Loader2, Store } from "lucide-react";
import type { AppDispatch } from "@/store";
import {
  fetchAllUsers,
  fetchCompanyStores,
  fetchUserStoreAssignments,
  saveUserStore,
  updateUserStore,
  type UserStoreAssignment,
} from "../store/features/user-details/userstoreSlice";
import { PageHeader } from "../common/PageHeader";
import { DataTable, FilterHeader } from "../common/DataTable";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function Checkbox({
  checked,
  onCheckedChange,
  ...props
}: {
  checked: boolean | "indeterminate";
  onCheckedChange: (checked: boolean) => void;
  "aria-label"?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = checked === "indeterminate";
  }, [checked]);

  return (
    <input
      {...props}
      ref={inputRef}
      type="checkbox"
      checked={checked === true}
      onChange={(event) => onCheckedChange(event.target.checked)}
      className="h-4 w-4 accent-[#004687]"
    />
  );
}

// ─── Types ─────────────────────────────────────────────────────────────────
export interface UserStoreRow {
  id: number;
  name: string;
}

interface StoreItem {
  id: number;
  name: string;
}

interface CreateUserStoreProps {
  /** When provided, the form opens in edit mode for this user. */
  editUser?: UserStoreRow | null;
  onBack: () => void;
}

export default function CreateUserStore({ editUser = null, onBack }: CreateUserStoreProps) {
  const dispatch = useDispatch<AppDispatch>();
  const isEdit = !!editUser;

  const [users, setUsers] = useState<UserStoreRow[]>([]);
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [userId, setUserId] = useState<string>(editUser ? String(editUser.id) : "");
  const [accessAllJobWorkers, setAccessAllJobWorkers] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load users + stores (and the existing assignment when editing)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [u, s, assigned] = await Promise.all([
          dispatch(fetchAllUsers()).unwrap(),
          dispatch(fetchCompanyStores()).unwrap(),
          editUser
            ? dispatch(fetchUserStoreAssignments({ id: editUser.id })).unwrap()
            : Promise.resolve<UserStoreAssignment[]>([]),
        ]);
        if (cancelled) return;
        setUsers(u.map((x) => ({ id: x.userId, name: x.username })));
        setStores(s.map((x) => ({ id: x.StoreID, name: x.StoreName })));
        setSelectedIds(new Set(assigned.map((a) => a.StoreID)));
        if (editUser) setAccessAllJobWorkers(assigned.some((a) => a.AccessAllJobWorkers));
      } catch (err) {
        if (cancelled) return;
        const msg = typeof err === "string" ? err : "Failed to load stores";
        setError(msg);
        toast.error(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editUser, dispatch]);

  const userOptions = useMemo(() => {
    if (editUser && !users.some((u) => u.id === editUser.id)) return [editUser, ...users];
    return users;
  }, [users, editUser]);

  const allSelected = stores.length > 0 && selectedIds.size === stores.length;
  const someSelected = selectedIds.size > 0 && !allSelected;

  const toggleStore = useCallback((id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback(
    (checked: boolean) => {
      setSelectedIds(checked ? new Set(stores.map((s) => s.id)) : new Set());
    },
    [stores]
  );

  const handleClear = () => {
    if (!isEdit) setUserId("");
    setAccessAllJobWorkers(false);
    setSelectedIds(new Set());
  };

  const handleSubmit = async () => {
    if (!userId) {
      toast.error("Please select a user");
      return;
    }
    if (selectedIds.size === 0) {
      toast.error("Please select at least one store");
      return;
    }

    setSaving(true);
    try {
      const storeIds = Array.from(selectedIds);
      const msg = isEdit
        ? await dispatch(
            updateUserStore({
              items: storeIds.map((storeId) => ({
                StoreID: storeId,
                UsersId: Number(userId),
                AccessAllJobWorkers: accessAllJobWorkers,
              })),
            })
          ).unwrap()
        : await dispatch(
            saveUserStore({
              items: storeIds.map((storeId) => ({
                StoreID: storeId,
                UsersId: Number(userId),
              })),
            })
          ).unwrap();
      toast.success(msg && msg !== "Success" ? msg : "User store saved");
      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save user store");
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<any>[] = useMemo(
    () => [
      {
        key: "select",
        name: "",
        width: 56,
        renderHeaderCell: () => (
          <div className="flex h-full items-center justify-center">
            <Checkbox
              checked={allSelected ? true : someSelected ? "indeterminate" : false}
              onCheckedChange={(v: any) => toggleAll(v === true)}
              aria-label="Select all stores"
            />
          </div>
        ),
        renderCell: ({ row }) => (
          <div className="flex h-full items-center justify-center">
            <Checkbox
              checked={selectedIds.has(row.id)}
              onCheckedChange={(v: any) => toggleStore(row.id, v === true)}
              aria-label={`Select ${row.name}`}
            />
          </div>
        ),
      },
      {
        key: "name",
        name: "Store",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-medium text-slate-700">{row.name || "—"}</span>
        ),
      },
    ],
    [allSelected, someSelected, selectedIds, toggleAll, toggleStore]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="User Store"
        subtitle={isEdit ? "Edit User Store" : "Create User Store"}
        icon={<Store size={16} className="text-white" />}
        createButtonLabel="User Store Details"
        onCreateClick={onBack}
      />

      <div className="p-5 space-y-3">
        {/* ── User / access toolbar ───────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
          <div className="w-full sm:w-80 space-y-1.5">
            <span className="block text-xs font-semibold text-slate-600">User</span>
            <Select value={userId} onValueChange={setUserId} disabled={isEdit || loading}>
              <SelectTrigger className="h-9 w-full text-sm border-slate-200 focus:ring-1">
                <SelectValue placeholder="Select User" />
              </SelectTrigger>
              <SelectContent>
                {userOptions.map((u) => (
                  <SelectItem key={u.id} value={String(u.id)}>
                    {u.name || "—"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <label className="flex h-9 cursor-pointer items-center gap-2">
            <Checkbox
              checked={accessAllJobWorkers}
              onCheckedChange={(v: any) => setAccessAllJobWorkers(v === true)}
            />
            <span className="text-xs font-semibold text-slate-600">Access All Job Workers</span>
          </label>
        </div>

        {/* ── Store selection ─────────────────────────────────────────── */}
        <DataTable
          columns={columns}
          rows={stores}
          rowKey="id"
          loading={loading}
          error={error}
          loadingLabel="Loading stores…"
        />

        {/* ── Actions ─────────────────────────────────────────────────── */}
        <div className="flex items-center justify-end gap-2 bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
          <Button
            onClick={handleSubmit}
            disabled={saving || loading}
            className="h-8 px-4 text-xs font-semibold rounded-lg bg-[#004687] text-white hover:bg-[#003a72] cursor-pointer"
          >
            {saving && <Loader2 size={13} className="animate-spin mr-2" />}
            Submit
          </Button>
          <Button
            variant="outline"
            onClick={handleClear}
            disabled={saving}
            className="h-8 px-4 text-xs font-semibold rounded-lg border-slate-200 text-slate-600 cursor-pointer"
          >
            Clear
          </Button>
        </div>
      </div>
    </div>
  );
}
