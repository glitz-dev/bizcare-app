import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  ShieldCheck, KeyRound, Search, ChevronRight, Check, Minus, Save, RotateCcw,
  Sparkles, X, ListChecks, Building2, Settings, Landmark, Boxes, ShoppingCart,
  TrendingUp, Warehouse, Calculator, BarChart3, Users, FileText, Loader2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PageHeader } from "../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";
import { fetchUserRoleRight, saveUserRoleRight } from "../store/features/user-details/userroleSlice";
import type { RoleRightGrant, UserRoleRightDetail } from "../store/features/user-details/userroleSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface UserRoleRow {
  id: number;
  name: string;
  description: string;
}

interface CreateUserRoleProps {
  editRole?: UserRoleRow | null;
  onBack: () => void;
  onSaved?: () => void; // called after a successful save, just before onBack
}

interface RightsNode {
  id: string;
  label: string;
  children?: RightsNode[]; // sub-rights; a node without children is itself a leaf right
  rightId?: number;        // UserRoleRightId (set on a right and on each of its operations)
  operationId?: number;    // RightOperationId (set on operations only)
}

type CheckState = "all" | "some" | "none";

const LABEL_CLASS = "text-[11px] font-semibold text-slate-500 uppercase tracking-wider";

const slug = (s: string) => s.toLowerCase().replace(/\s+/g, "-");

// Module -> right -> operation tree built from GetUserRoleRight.
// The API repeats some operations on a right (e.g. two "Create" rows under Department);
// the save payload holds one row per operation, so duplicates are merged here.
const buildTree = (detail: UserRoleRightDetail | null): RightsNode[] =>
  (detail?.ModuleList ?? []).map((m) => ({
    id: `m-${m.ModuleId}`,
    label: m.ModuleName,
    children: m.UserRoleRightList.map((r): RightsNode => {
      const ops = r.UserRoleRightOperationList.filter(
        (o, i, all) => all.findIndex((x) => x.RightOperationId === o.RightOperationId) === i
      );
      return {
        id: `r-${r.UserRoleRightId}`,
        label: r.UserRoleRightName,
        rightId: r.UserRoleRightId,
        children: ops.length
          ? ops.map((o) => ({
              id: `o-${r.UserRoleRightId}-${o.RightOperationId}`,
              label: o.RightOperationName,
              rightId: r.UserRoleRightId,
              operationId: o.RightOperationId,
            }))
          : undefined,
      };
    }),
  }));

// Ids already granted to the role (all empty for a new role)
const grantedIds = (detail: UserRoleRightDetail): Set<string> => {
  const ids = new Set<string>();
  detail.ModuleList.forEach((m) =>
    m.UserRoleRightList.forEach((r) => {
      r.UserRoleRightOperationList.forEach((o) => {
        if (o.Granted || o.Checked) ids.add(`o-${r.UserRoleRightId}-${o.RightOperationId}`);
      });
      if (!r.UserRoleRightOperationList.length && (r.Checked || r.IsUserRoleRight)) {
        ids.add(`r-${r.UserRoleRightId}`);
      }
    })
  );
  detail.UserRoleRightOperationTList.forEach((t) => {
    if (!t.Granted) return;
    if (t.ReferenceTypeId === 4) ids.add(`o-${t.UserRoleRightId}-${t.ReferenceId}`);
    else if (t.ReferenceTypeId === 2) ids.add(`r-${t.ReferenceId}`);
  });
  return ids;
};

// Selected leaves -> the grants the save API expects
const buildGrants = (tree: RightsNode[], selected: Set<string>): RoleRightGrant[] =>
  tree.flatMap((m) =>
    (m.children ?? []).flatMap((r): RoleRightGrant[] => {
      if (r.rightId === undefined) return [];
      if (r.children?.length) {
        const ops = r.children.filter((c) => selected.has(c.id)).map((c) => c.operationId!);
        return ops.length ? [{ userRoleRightId: r.rightId, rightOperationIds: ops }] : [];
      }
      return selected.has(r.id) ? [{ userRoleRightId: r.rightId, rightOperationIds: [] }] : [];
    })
  );

const MODULE_ICONS: Record<string, LucideIcon> = {
  "organisation-settings": Building2,
  "system-settings": Settings,
  "financial-settings": Landmark,
  "inventory-settings": Boxes,
  procurement: ShoppingCart,
  sales: TrendingUp,
  "stock-management": Warehouse,
  accounts: Calculator,
  "accounts-reports": BarChart3,
  "user-management": Users,
  "general-reports": FileText,
};

// ─── Tree helpers ─────────────────────────────────────────────────────────────
const leafIds = (n: RightsNode): string[] =>
  n.children?.length ? n.children.flatMap(leafIds) : [n.id];

const nodeState = (n: RightsNode, selected: Set<string>): CheckState => {
  const ids = leafIds(n);
  const count = ids.filter((id) => selected.has(id)).length;
  return count === 0 ? "none" : count === ids.length ? "all" : "some";
};

const matchesQuery = (n: RightsNode, q: string): boolean =>
  n.label.toLowerCase().includes(q) || !!n.children?.some((c) => matchesQuery(c, q));

const collectGroupIds = (nodes: RightsNode[]): string[] =>
  nodes.flatMap((n) => (n.children?.length ? [n.id, ...collectGroupIds(n.children)] : []));

// ─── Building blocks ──────────────────────────────────────────────────────────
const SectionCard = ({
  icon,
  title,
  description,
  badge,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
    <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 bg-slate-50/60">
      <div className="w-8 h-8 rounded-lg bg-[#004687]/10 text-[#004687] flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-bold text-slate-700 truncate">{title}</h2>
        <p className="text-[11px] text-slate-400 truncate">{description}</p>
      </div>
      {badge}
    </div>
    <div className="p-5">{children}</div>
  </div>
);

const Field = ({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) => (
  <div className="space-y-1.5">
    <label className={LABEL_CLASS}>
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    {children}
    {error && <p className="text-[11px] text-red-500">{error}</p>}
  </div>
);

const IconInput = ({
  icon,
  error,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { icon: React.ReactNode; error?: string }) => (
  <div className="relative">
    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
      {icon}
    </span>
    <Input
      {...props}
      className={cn(
        "h-9 pl-9 text-sm border-slate-200 focus-visible:ring-1 focus-visible:ring-[#004687]/30",
        error && "border-red-300 focus-visible:ring-red-200",
        className
      )}
    />
  </div>
);

const TriCheckbox = ({
  state,
  label,
  onChange,
}: {
  state: CheckState;
  label: string;
  onChange: () => void;
}) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={state === "all" ? true : state === "some" ? "mixed" : false}
    aria-label={label}
    onClick={(e) => {
      e.stopPropagation();
      onChange();
    }}
    className={cn(
      "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
      state === "none"
        ? "border-slate-300 bg-white hover:border-[#004687]"
        : "border-[#004687] bg-[#004687] text-white"
    )}
  >
    {state === "all" && <Check size={12} strokeWidth={3} />}
    {state === "some" && <Minus size={12} strokeWidth={3} />}
  </button>
);

const TreeRow = ({
  node,
  depth,
  selected,
  expanded,
  forceOpen,
  onToggle,
  onExpand,
}: {
  node: RightsNode;
  depth: number;
  selected: Set<string>;
  expanded: Set<string>;
  forceOpen: boolean;
  onToggle: (n: RightsNode) => void;
  onExpand: (id: string) => void;
}) => {
  const state = nodeState(node, selected);
  const hasChildren = !!node.children?.length;
  const open = hasChildren && (forceOpen || expanded.has(node.id));
  const Icon = depth === 0 ? MODULE_ICONS[slug(node.label)] ?? ShieldCheck : null;
  const leaves = leafIds(node);
  const count = leaves.filter((id) => selected.has(id)).length;

  return (
    <li
      className={cn(
        depth === 0 && "rounded-xl border transition-all",
        depth === 0 &&
          (state !== "none"
            ? "border-[#004687]/40 bg-blue-50/40 ring-1 ring-[#004687]/10"
            : "border-slate-200 bg-white hover:border-slate-300")
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2.5 cursor-pointer select-none transition-colors",
          depth === 0 ? "px-3 py-2.5" : "rounded-md px-2 py-1.5 hover:bg-slate-100/70"
        )}
        onClick={() => (hasChildren ? onExpand(node.id) : onToggle(node))}
      >
        {hasChildren ? (
          <button
            type="button"
            aria-label={open ? "Collapse" : "Expand"}
            aria-expanded={open}
            onClick={(e) => {
              e.stopPropagation();
              onExpand(node.id);
            }}
            className="h-6 w-6 flex items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
          >
            <ChevronRight size={14} className={cn("transition-transform", open && "rotate-90")} />
          </button>
        ) : (
          <span className="w-6 shrink-0" />
        )}

        <TriCheckbox state={state} label={node.label} onChange={() => onToggle(node)} />

        {Icon && (
          <div
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
              state !== "none" ? "bg-[#004687] text-white" : "bg-slate-100 text-slate-500"
            )}
          >
            <Icon size={14} />
          </div>
        )}

        <span
          className={cn(
            "flex-1 min-w-0 truncate",
            depth === 0 ? "text-[13px] font-semibold text-slate-700" : "text-xs text-slate-600"
          )}
        >
          {node.label}
        </span>

        {hasChildren && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums",
              count > 0 ? "bg-[#004687]/10 text-[#004687]" : "bg-slate-100 text-slate-400"
            )}
          >
            {count}/{leaves.length}
          </span>
        )}
      </div>

      {open && (
        <ul
          className={cn(
            "space-y-0.5 border-l-2 border-slate-200 pl-2",
            depth === 0 ? "ml-[23px] mr-2 mb-2.5" : "ml-[11px]"
          )}
        >
          {node.children!.map((child) => (
            <TreeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              selected={selected}
              expanded={expanded}
              forceOpen={forceOpen}
              onToggle={onToggle}
              onExpand={onExpand}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

const ProgressRing = ({ value }: { value: number }) => {
  const r = 28;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative w-[72px] h-[72px] shrink-0">
      <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke="#004687"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value)}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-[#004687]">
        {Math.round(value * 100)}%
      </span>
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function CreateUserRole({ editRole = null, onBack, onSaved }: CreateUserRoleProps) {
  const isEdit = !!editRole;
  const editRoleId = editRole?.id ?? 0;

  const dispatch = useDispatch<AppDispatch>();
  const { roleRightLoading, saveRoleRightLoading } = useSelector(
    (state: RootState) => state.userRole
  );

  const [name, setName] = useState(editRole?.name ?? "");
  const [description, setDescription] = useState(editRole?.description ?? "");
  const [detail, setDetail] = useState<UserRoleRightDetail | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [errors, setErrors] = useState<{ name?: string }>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Load the rights tree: blank for a new role, with the role's grants for an existing one
  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    dispatch(fetchUserRoleRight({ userRoleId: editRoleId }))
      .unwrap()
      .then((d) => {
        if (cancelled) return;
        if (!d) {
          setLoadError("No rights were returned");
          return;
        }
        const validIds = new Set(buildTree(d).flatMap(leafIds));
        setDetail(d);
        setSelected(new Set(Array.from(grantedIds(d)).filter((id) => validIds.has(id))));
        if (d.UserRoleName) setName(d.UserRoleName);
        if (d.Description) setDescription(d.Description);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(typeof err === "string" ? err : "Failed to load rights");
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch, editRoleId, reloadKey]);

  const loading = roleRightLoading || (!detail && !loadError);

  const tree = useMemo(() => buildTree(detail), [detail]);
  const allLeafIds = useMemo(() => tree.flatMap(leafIds), [tree]);
  const allGroupIds = useMemo(() => collectGroupIds(tree), [tree]);

  const visibleModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? tree.filter((n) => matchesQuery(n, q)) : tree;
  }, [query, tree]);

  const searching = query.trim().length > 0;
  const allExpanded = allGroupIds.length > 0 && allGroupIds.every((id) => expanded.has(id));

  const activeModules = tree.filter((n) => nodeState(n, selected) !== "none");
  const progress = allLeafIds.length ? selected.size / allLeafIds.length : 0;

  const toggleNode = (node: RightsNode) => {
    const ids = leafIds(node);
    setSelected((prev) => {
      const next = new Set(prev);
      const all = ids.every((id) => prev.has(id));
      ids.forEach((id) => (all ? next.delete(id) : next.add(id)));
      return next;
    });
  };

  const toggleExpand = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const validate = (): boolean => {
    const next: { name?: string } = {};
    if (!name.trim()) next.name = "User role is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitError(null);
    try {
      await dispatch(
        saveUserRoleRight({
          userRoleId: editRoleId,
          userRoleName: name.trim(),
          description: description.trim(),
          grants: buildGrants(tree, selected),
        })
      ).unwrap();
      onSaved?.();
      onBack();
    } catch (err) {
      setSubmitError(typeof err === "string" ? err : "Failed to save user role");
    }
  };

  const handleClear = () => {
    setName("");
    setDescription("");
    setSelected(new Set());
    setExpanded(new Set());
    setQuery("");
    setErrors({});
    setSubmitError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="User Role"
        subtitle={isEdit ? "Edit User Role" : "Create User Role"}
        icon={<ShieldCheck size={16} className="text-white" />}
        createButtonLabel="User Role Details"
        onCreateClick={onBack}
      />

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 items-start">
          {/* ── Left (2/3): role details + rights ─────────────────────── */}
          <div className="lg:col-span-2 space-y-4">
            <SectionCard
              icon={<KeyRound size={16} />}
              title="Role Details"
              description="Name this role and say what it is for"
            >
              <div className="grid grid-cols-1 gap-4">
                <Field label="User Role" required error={errors.name}>
                  <IconInput
                    icon={<KeyRound size={14} />}
                    placeholder="e.g. Administrator"
                    value={name}
                    error={errors.name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                  />
                </Field>

                <Field label="Description">
                  <textarea
                    rows={3}
                    placeholder="What can people with this role do?"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full min-h-[84px] resize-y rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#004687]/30"
                  />
                </Field>
              </div>
            </SectionCard>

            <SectionCard
              icon={<ListChecks size={16} />}
              title="User Rights"
              description="Choose the modules and rights this role can access"
              badge={
                <span className="px-2 py-0.5 rounded-full bg-[#004687]/10 text-[#004687] text-[10px] font-bold">
                  {activeModules.length} of {tree.length} modules
                </span>
              }
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
                <div className="relative flex-1">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <Input
                    placeholder="Search modules"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="h-9 pl-9 text-sm border-slate-200 focus-visible:ring-1 focus-visible:ring-[#004687]/30"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setExpanded(allExpanded ? new Set() : new Set(allGroupIds))}
                    className="h-9 px-3 text-xs font-semibold cursor-pointer"
                  >
                    {allExpanded ? "Collapse all" : "Expand all"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelected(new Set(allLeafIds))}
                    className="h-9 px-3 text-xs font-semibold cursor-pointer"
                  >
                    Select all
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelected(new Set())}
                    disabled={selected.size === 0}
                    className="h-9 px-3 text-xs font-semibold cursor-pointer"
                  >
                    Clear
                  </Button>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-400">
                  <Loader2 size={14} className="animate-spin" />
                  Loading rights…
                </div>
              ) : loadError ? (
                <div className="flex flex-col items-center gap-2 py-8">
                  <p className="text-xs text-red-500">{loadError}</p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReloadKey((k) => k + 1)}
                    className="h-8 px-3 text-xs font-semibold cursor-pointer"
                  >
                    Retry
                  </Button>
                </div>
              ) : visibleModules.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  {searching ? `No modules match “${query}”` : "No rights available"}
                </p>
              ) : (
                <ul className="space-y-2">
                  {visibleModules.map((node) => (
                    <TreeRow
                      key={node.id}
                      node={node}
                      depth={0}
                      selected={selected}
                      expanded={expanded}
                      forceOpen={searching}
                      onToggle={toggleNode}
                      onExpand={toggleExpand}
                    />
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          {/* ── Right (1/3): live summary + special rights ────────────── */}
          <div className="space-y-4 lg:sticky lg:top-4">
            <SectionCard
              icon={<ShieldCheck size={16} />}
              title="Access Summary"
              description="A live preview of this role"
            >
              <div className="flex items-center gap-4">
                <ProgressRing value={progress} />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-700 truncate">
                    {name.trim() || "Untitled role"}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {selected.size} of {allLeafIds.length} rights granted
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className={cn(LABEL_CLASS, "mb-2")}>Modules</p>
                {activeModules.length === 0 ? (
                  <p className="text-xs text-slate-400">No modules selected yet</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {activeModules.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => toggleNode(n)}
                        className="group inline-flex items-center gap-1 rounded-full bg-[#004687]/10 px-2.5 py-1 text-[11px] font-semibold text-[#004687] hover:bg-red-50 hover:text-red-500 transition-colors cursor-pointer"
                      >
                        {n.label}
                        <X size={11} className="opacity-50 group-hover:opacity-100" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </SectionCard>

            <SectionCard
              icon={<Sparkles size={16} />}
              title="Special Rights"
              description="Extra permissions beyond module access"
            >
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 py-8">
                <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                  <Sparkles size={16} />
                </div>
                <p className="text-xs text-slate-400">No special rights</p>
              </div>
            </SectionCard>
          </div>
        </div>

        {/* ── Actions ─────────────────────────────────────────────────── */}
        <div className="sticky bottom-0 flex items-center justify-end gap-2 bg-white/90 backdrop-blur rounded-xl border border-slate-100 shadow-sm px-4 py-3">
          {submitError ? (
            <p className="mr-auto text-xs text-red-500">{submitError}</p>
          ) : (
            <p className="mr-auto text-xs text-slate-400 hidden sm:block">
              {activeModules.length} of {tree.length} modules selected
            </p>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={handleClear}
            disabled={saveRoleRightLoading}
            className="h-8 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <RotateCcw size={13} />
            Clear
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={saveRoleRightLoading || loading || !detail}
            className="h-8 px-4 text-xs font-semibold gap-1.5 bg-[#004687] text-white hover:bg-[#003a70] cursor-pointer"
          >
            <Save size={13} />
            {saveRoleRightLoading ? "Saving…" : isEdit ? "Update" : "Submit"}
          </Button>
        </div>
      </div>
    </div>
  );
}
