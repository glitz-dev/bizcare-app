import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
  FileText, User, Search, ChevronRight, ChevronDown, Check, Minus, Save, RotateCcw, X,
  ListChecks, ShieldCheck, Loader2,
} from "lucide-react";
import { PageHeader } from "../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchAllUsers,
  fetchUserDocuments,
  saveUserDocuments,
} from "../store/features/user-details/userdocumentSlice";
import type { DocumentItem, DocumentTypeItem } from "../store/features/user-details/userdocumentSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface UserDocumentRow {
  id: number;
  name: string;
}

interface CreateUserDocumentProps {
  editUser?: UserDocumentRow | null;
  onBack: () => void;
}

interface DocNode {
  id: string;
  label: string;
  children?: DocNode[]; // a document type has its documents as children; a document is a leaf
  typeId?: number;      // DocumentTypeID
  documentId?: number;  // DocumentID (set on documents only)
}

type CheckState = "all" | "some" | "none";

const LABEL_CLASS = "text-[11px] font-semibold text-slate-500 uppercase tracking-wider";

// Document type (Table) -> documents (Table1, matched on DocumentTypeID).
// Types without documents are skipped; documents whose type isn't in Table go under "Other".
const buildTree = (types: DocumentTypeItem[], docs: DocumentItem[]): DocNode[] => {
  const byType = new Map<number, DocumentItem[]>();
  docs.forEach((d) => {
    const list = byType.get(d.DocumentTypeID);
    if (list) list.push(d);
    else byType.set(d.DocumentTypeID, [d]);
  });

  const toChildren = (list: DocumentItem[]): DocNode[] =>
    list.map((d) => ({
      id: `d-${d.DocumentID}`,
      label: d.DocumentName,
      typeId: d.DocumentTypeID,
      documentId: d.DocumentID,
    }));

  const nodes: DocNode[] = [];
  types.forEach((t) => {
    const list = byType.get(t.DocumentTypeID);
    if (!list?.length) return;
    nodes.push({
      id: `t-${t.DocumentTypeID}`,
      label: t.DocumentTypeName,
      typeId: t.DocumentTypeID,
      children: toChildren(list),
    });
    byType.delete(t.DocumentTypeID);
  });

  const orphans = Array.from(byType.values()).flat();
  if (orphans.length) nodes.push({ id: "t-other", label: "Other", children: toChildren(orphans) });
  return nodes;
};

// ─── Tree helpers ─────────────────────────────────────────────────────────────
const leafIds = (n: DocNode): string[] =>
  n.children?.length ? n.children.flatMap(leafIds) : [n.id];

const nodeState = (n: DocNode, selected: Set<string>): CheckState => {
  const ids = leafIds(n);
  const count = ids.filter((id) => selected.has(id)).length;
  return count === 0 ? "none" : count === ids.length ? "all" : "some";
};

const matchesQuery = (n: DocNode, q: string): boolean =>
  n.label.toLowerCase().includes(q) || !!n.children?.some((c) => matchesQuery(c, q));

const collectGroupIds = (nodes: DocNode[]): string[] =>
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
  node: DocNode;
  depth: number;
  selected: Set<string>;
  expanded: Set<string>;
  forceOpen: boolean;
  onToggle: (n: DocNode) => void;
  onExpand: (id: string) => void;
}) => {
  const state = nodeState(node, selected);
  const hasChildren = !!node.children?.length;
  const open = hasChildren && (forceOpen || expanded.has(node.id));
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

        {depth === 0 && (
          <div
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
              state !== "none" ? "bg-[#004687] text-white" : "bg-slate-100 text-slate-500"
            )}
          >
            <FileText size={14} />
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

        {node.documentId !== undefined && (
          <span className="text-[10px] font-medium text-slate-300 shrink-0">#{node.documentId}</span>
        )}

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

// Searchable single-select dropdown (no extra deps).
// The panel is rendered in a portal on document.body so it escapes any
// overflow-hidden ancestor (e.g. SectionCard) and opens outside the container.
const UserCombobox = ({
  value,
  options,
  onChange,
  loading,
  invalid,
}: {
  value: string;
  options: UserDocumentRow[];
  onChange: (v: string) => void;
  loading?: boolean;
  invalid?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const el = buttonRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({ top: r.bottom + 4, left: r.left, width: r.width });
  }, []);

  // Position before paint, and keep it in sync on scroll / resize
  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true); // capture: also catches inner scroll containers
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  // Outside click: the panel lives in a portal, so check both the button and the panel
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (buttonRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const q = search.trim().toLowerCase();
  const filtered = q ? options.filter((o) => o.name.toLowerCase().includes(q)) : options;
  const selectedName = options.find((o) => String(o.id) === value)?.name;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setSearch("");
          setOpen((o) => !o);
        }}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-md border bg-white px-3 text-sm cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#004687]/30",
          invalid ? "border-red-300" : "border-slate-200",
          selectedName && "pr-14"
        )}
      >
        <span className={cn("truncate", !selectedName && "text-slate-400")}>
          {selectedName ?? (loading ? "Loading users…" : "Select user")}
        </span>
        <ChevronDown size={14} className={cn("shrink-0 text-slate-400 transition-transform", open && "rotate-180")} />
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={panelRef}
            style={{ position: "fixed", top: pos.top, left: pos.left, width: pos.width }}
            className="z-[9999] rounded-md border border-slate-200 bg-white shadow-lg"
          >
            <div className="relative border-b border-slate-100 p-2">
              <Search
                size={14}
                className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <Input
                autoFocus
                placeholder="Search users"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpen(false);
                }}
                className="h-8 pl-8 text-sm border-slate-200 focus-visible:ring-1 focus-visible:ring-[#004687]/30"
              />
            </div>
            <ul role="listbox" className="max-h-60 overflow-y-auto p-1">
              {loading ? (
                <li className="flex items-center justify-center gap-2 py-4 text-xs text-slate-400">
                  <Loader2 size={14} className="animate-spin" />
                  Loading users…
                </li>
              ) : filtered.length === 0 ? (
                <li className="py-4 text-center text-xs text-slate-400">No users found</li>
              ) : (
                filtered.map((o) => {
                  const isSelected = String(o.id) === value;
                  return (
                    <li key={o.id} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => {
                          onChange(String(o.id));
                          setOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm cursor-pointer hover:bg-slate-100",
                          isSelected && "bg-[#004687]/10 font-semibold text-[#004687]"
                        )}
                      >
                        <span className="truncate">{o.name}</span>
                        {isSelected && <Check size={13} className="shrink-0" />}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body
        )}
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function CreateUserDocument({ editUser = null, onBack }: CreateUserDocumentProps) {
  const isEdit = !!editUser;

  const dispatch = useDispatch<AppDispatch>();
  const { documentsLoading, usersLoading, saveLoading } = useSelector(
    (state: RootState) => state.userDocument
  );

  const [user, setUser] = useState(editUser ? String(editUser.id) : "");
  const [users, setUsers] = useState<UserDocumentRow[]>([]);
  const [documentTypes, setDocumentTypes] = useState<DocumentTypeItem[]>([]);
  const [documentItems, setDocumentItems] = useState<DocumentItem[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [userError, setUserError] = useState<string | undefined>();
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const fetchedRef = useRef(false);

  const loadDocuments = useCallback(async () => {
    setDocumentsError(null);
    try {
      const res = await dispatch(fetchUserDocuments()).unwrap();
      setDocumentTypes(res.documentTypes);
      setDocumentItems(res.documents);
    } catch (err) {
      const msg = typeof err === "string" ? err : "Failed to load documents";
      setDocumentsError(msg);
      toast.error(msg);
    }
  }, [dispatch]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await dispatch(fetchAllUsers()).unwrap();
      setUsers(res.map((u) => ({ id: u.userId, name: u.username })));
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to load users");
    }
  }, [dispatch]);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    loadDocuments();
    loadUsers();
  }, [loadDocuments, loadUsers]);

  // In edit mode keep the row's own user selectable even if the user list hasn't loaded / lacks them
  const userOptions = useMemo(
    () => (editUser && !users.some((u) => u.id === editUser.id) ? [editUser, ...users] : users),
    [users, editUser]
  );
  const userName = userOptions.find((u) => String(u.id) === user)?.name;

  const tree = useMemo(() => buildTree(documentTypes, documentItems), [documentTypes, documentItems]);
  const allLeafIds = useMemo(() => tree.flatMap(leafIds), [tree]);
  const allGroupIds = useMemo(() => collectGroupIds(tree), [tree]);

  const visibleTypes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? tree.filter((n) => matchesQuery(n, q)) : tree;
  }, [query, tree]);

  const searching = query.trim().length > 0;
  const allExpanded = allGroupIds.length > 0 && allGroupIds.every((id) => expanded.has(id));

  const activeTypes = tree.filter((n) => nodeState(n, selected) !== "none");
  const progress = allLeafIds.length ? selected.size / allLeafIds.length : 0;

  const toggleNode = (node: DocNode) => {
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

  const handleSubmit = async () => {
    if (!user) {
      setUserError("User is required");
      return;
    }

    // Leaf ids are "d-<DocumentID>"; type nodes ("t-…") are never leaves
    const items = Array.from(selected)
      .filter((id) => id.startsWith("d-"))
      .map((id) => ({
        DocumentID: Number(id.slice(2)),
        UsersId: Number(user),
        Approve: true,
        Disapprove: true,
      }));

    if (items.length === 0) {
      toast.error("Select at least one document");
      return;
    }

    try {
      await dispatch(saveUserDocuments({ items })).unwrap();
      toast.success(isEdit ? "User document updated" : "User document saved");
      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save changes");
    }
  };

  const handleClear = () => {
    setUser("");
    setSelected(new Set());
    setExpanded(new Set());
    setQuery("");
    setUserError(undefined);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="User Document"
        subtitle={isEdit ? "Edit User Document" : "Create User Document"}
        icon={<FileText size={16} className="text-white" />}
        createButtonLabel="User Document Details"
        onCreateClick={onBack}
      />

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 items-start">
          {/* ── Left (2/3): user + documents ──────────────────────────── */}
          <div className="lg:col-span-2 space-y-4">
            <SectionCard
              icon={<User size={16} />}
              title="User"
              description="Pick the user to grant documents to"
            >
              <Field label="User" required error={userError}>
                <div className="relative">
                  <UserCombobox
                    value={user}
                    options={userOptions}
                    loading={usersLoading}
                    invalid={!!userError}
                    onChange={(v) => {
                      setUser(v);
                      setUserError(undefined);
                    }}
                  />
                  {user && (
                    <button
                      type="button"
                      aria-label="Clear user"
                      onClick={() => setUser("")}
                      className="absolute right-9 top-1/2 -translate-y-1/2 h-5 w-5 flex items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </Field>
            </SectionCard>

            <SectionCard
              icon={<ListChecks size={16} />}
              title="Documents"
              description="Choose the document types and documents this user can work with"
              badge={
                <span className="px-2 py-0.5 rounded-full bg-[#004687]/10 text-[#004687] text-[10px] font-bold">
                  {activeTypes.length} of {tree.length} document types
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
                    placeholder="Search documents"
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
                    disabled={allGroupIds.length === 0}
                    className="h-9 px-3 text-xs font-semibold cursor-pointer"
                  >
                    {allExpanded ? "Collapse all" : "Expand all"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelected(new Set(allLeafIds))}
                    disabled={allLeafIds.length === 0}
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

              {documentsLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-400">
                  <Loader2 size={14} className="animate-spin" />
                  Loading documents…
                </div>
              ) : documentsError ? (
                <div className="flex flex-col items-center gap-2 py-8">
                  <p className="text-xs text-red-500">{documentsError}</p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={loadDocuments}
                    className="h-8 px-3 text-xs font-semibold cursor-pointer"
                  >
                    Retry
                  </Button>
                </div>
              ) : visibleTypes.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  {searching ? `No documents match “${query}”` : "No documents available"}
                </p>
              ) : (
                <ul className="space-y-2">
                  {visibleTypes.map((node) => (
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

          {/* ── Right (1/3): live summary ─────────────────────────────── */}
          <div className="space-y-4 lg:sticky lg:top-4">
            <SectionCard
              icon={<ShieldCheck size={16} />}
              title="Access Summary"
              description="A live preview of this user's documents"
            >
              <div className="flex items-center gap-4">
                <ProgressRing value={progress} />
                <div className="min-w-0 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#004687]/10 text-[#004687] text-sm font-bold flex items-center justify-center shrink-0">
                    {userName ? userName.charAt(0).toUpperCase() : <User size={16} />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-700 truncate">
                      {userName || "No user selected"}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {selected.size} of {allLeafIds.length} documents granted
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className={cn(LABEL_CLASS, "mb-2")}>Document Types</p>
                {activeTypes.length === 0 ? (
                  <p className="text-xs text-slate-400">No documents selected yet</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                    {activeTypes.map((n) => (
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
          </div>
        </div>

        {/* ── Actions ─────────────────────────────────────────────────── */}
        <div className="sticky bottom-0 flex items-center justify-end gap-2 bg-white/90 backdrop-blur rounded-xl border border-slate-100 shadow-sm px-4 py-3">
          <p className="mr-auto text-xs text-slate-400 hidden sm:block">
            {activeTypes.length} of {tree.length} document types selected
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={handleClear}
            className="h-8 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <RotateCcw size={13} />
            Clear
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={saveLoading}
            className="h-8 px-4 text-xs font-semibold gap-1.5 bg-[#004687] text-white hover:bg-[#003a70] cursor-pointer"
          >
            {saveLoading ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            {isEdit ? "Update" : "Submit"}
          </Button>
        </div>
      </div>
    </div>
  );
}
