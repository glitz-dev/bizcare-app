import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import type { Column } from "react-data-grid";
import { Loader2, Tags } from "lucide-react";
import type { AppDispatch } from "@/store";
import {
  fetchAllUsers,
  fetchPartyCategories,
  fetchUserPartyCategoryAssignments,
  saveUserPartyCategory,
  updateUserPartyCategory,
  type UserPartyCategoryAssignment,
} from "../store/features/user-details/userpartycategorySlice";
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
export interface UserPartyCategoryRow {
  id: number;
  name: string;
}

interface PartyCategoryItem {
  id: number;
  name: string;
}

interface CreateUserPartyCategoryProps {
  /** When provided, the form opens in edit mode for this user. */
  editUser?: UserPartyCategoryRow | null;
  onBack: () => void;
}

export default function CreateUserPartyCategory({
  editUser = null,
  onBack,
}: CreateUserPartyCategoryProps) {
  const dispatch = useDispatch<AppDispatch>();
  const isEdit = !!editUser;

  const [users, setUsers] = useState<UserPartyCategoryRow[]>([]);
  const [categories, setCategories] = useState<PartyCategoryItem[]>([]);
  const [userId, setUserId] = useState<string>(editUser ? String(editUser.id) : "");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load users + party categories (and the existing assignment when editing)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [u, c, assigned] = await Promise.all([
          dispatch(fetchAllUsers()).unwrap(),
          dispatch(fetchPartyCategories()).unwrap(),
          editUser
            ? dispatch(fetchUserPartyCategoryAssignments({ id: editUser.id })).unwrap()
            : Promise.resolve<UserPartyCategoryAssignment[]>([]),
        ]);
        if (cancelled) return;
        setUsers(u.map((x) => ({ id: x.userId, name: x.username })));
        setCategories(c.map((x) => ({ id: x.ID, name: x.PartyCategory })));
        // The API can return the same category more than once, so a Set de-duplicates
        setSelectedIds(new Set(assigned.map((a) => a.PartyCategoryID)));
      } catch (err) {
        if (cancelled) return;
        const msg = typeof err === "string" ? err : "Failed to load party categories";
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

  // Make sure the user being edited always appears in the dropdown
  const userOptions = useMemo(() => {
    if (editUser && !users.some((u) => u.id === editUser.id)) return [editUser, ...users];
    return users;
  }, [users, editUser]);

  const allSelected = categories.length > 0 && selectedIds.size === categories.length;
  const someSelected = selectedIds.size > 0 && !allSelected;

  const toggleCategory = useCallback((id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback(
    (checked: boolean) => {
      setSelectedIds(checked ? new Set(categories.map((c) => c.id)) : new Set());
    },
    [categories]
  );

  const handleClear = () => {
    if (!isEdit) setUserId("");
    setSelectedIds(new Set());
  };

  const handleSubmit = async () => {
    if (!userId) {
      toast.error("Please select a user");
      return;
    }
    if (selectedIds.size === 0) {
      toast.error("Please select at least one party category");
      return;
    }

    setSaving(true);
    try {
      const items = Array.from(selectedIds).map((categoryId) => ({
        PartyCategoryID: categoryId,
        UsersId: Number(userId),
      }));
      const msg = isEdit
        ? await dispatch(updateUserPartyCategory({ items })).unwrap()
        : await dispatch(saveUserPartyCategory({ items })).unwrap();
      toast.success(msg && msg !== "Success" ? msg : "User party category saved");
      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save user party category");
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
              onCheckedChange={(v) => toggleAll(v === true)}
              aria-label="Select all party categories"
            />
          </div>
        ),
        renderCell: ({ row }) => (
          <div className="flex h-full items-center justify-center">
            <Checkbox
              checked={selectedIds.has(row.id)}
              onCheckedChange={(v) => toggleCategory(row.id, v === true)}
              aria-label={`Select ${row.name}`}
            />
          </div>
        ),
      },
      {
        key: "name",
        name: "Party Category",
        renderHeaderCell: (props) => <FilterHeader {...(props as any)} />,
        renderCell: ({ row }) => (
          <span className="font-medium text-slate-700">{row.name || "—"}</span>
        ),
      },
    ],
    [allSelected, someSelected, selectedIds, toggleAll, toggleCategory]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="User Party Category"
        subtitle={isEdit ? "Edit User Party Category" : "Create User Party Category"}
        icon={<Tags size={16} className="text-white" />}
        createButtonLabel="User Party Category Details"
        onCreateClick={onBack}
      />

      <div className="p-5 space-y-3">
        {/* ── User toolbar ────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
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
        </div>

        {/* ── Party category selection ────────────────────────────────── */}
        <DataTable
          columns={columns}
          rows={categories}
          rowKey="id"
          loading={loading}
          error={error}
          loadingLabel="Loading party categories…"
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
