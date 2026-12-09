import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import type { Column } from "react-data-grid";
import { ChevronDown, FileText, Loader2, Play, RotateCcw } from "lucide-react";
import { PageHeader } from "../../common/PageHeader";
import { DataTable, FilterHeader } from "../../common/DataTable";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AppDispatch } from "@/store";
// NOTE: adjust these two import paths to wherever your slices live
import {
  fetchReportData,
  fetchUserDocumentDetails,
} from "../../store/features/user-details/generalreportSlice";

// ─── Brand tokens (sourced from PageHeader.tsx) ────────────────────────────
const BRAND = "#004687";

// ─── Searchable dropdown ───────────────────────────────────────────────────
// Self-contained combobox (no extra dependencies). Click or focus to open the
// full list, type to filter, ↑/↓ to move, Enter to pick, Esc to close.
interface SearchableSelectProps {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Select",
  disabled,
}: SearchableSelectProps) {
  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(selectedLabel);
  const [typed, setTyped] = useState(false); // filter only after the user types
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const filtered = useMemo(() => {
    if (!typed || !query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query, typed]);

  // Keep the input text in sync when the value changes from outside (e.g. Clear)
  useEffect(() => {
    setQuery(selectedLabel);
    setTyped(false);
  }, [selectedLabel]);

  const close = () => {
    setOpen(false);
    setTyped(false);
    setQuery(selectedLabel);
  };

  // Click outside closes the list
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedLabel]);

  // Keep the highlighted row visible while navigating with the keyboard
  useEffect(() => {
    if (!open) return;
    (listRef.current?.children[highlight] as HTMLElement | undefined)?.scrollIntoView({
      block: "nearest",
    });
  }, [highlight, open]);

  const pick = (opt: { value: string; label: string }) => {
    onChange(opt.value);
    setQuery(opt.label);
    setTyped(false);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setHighlight((h) => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      if (open && filtered[highlight]) {
        e.preventDefault();
        pick(filtered[highlight]);
      }
    } else if (e.key === "Escape" || e.key === "Tab") {
      close();
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        disabled={disabled}
        value={query}
        placeholder={placeholder}
        onFocus={() => {
          setHighlight(Math.max(0, options.findIndex((o) => o.value === value)));
          setOpen(true);
        }}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setTyped(true);
          setHighlight(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className="h-9 w-full rounded-md border bg-white pl-3 pr-8 text-sm text-slate-700 outline-none transition-colors placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
        style={{ borderColor: open ? BRAND : "#e2e8f0" }}
      />
      <ChevronDown
        size={15}
        className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 transition-transform ${
          open ? "rotate-180" : ""
        }`}
      />

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-slate-200 bg-white py-1 shadow-lg"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-400">No reports found</li>
          ) : (
            filtered.map((opt, i) => {
              const isHighlighted = i === highlight;
              const isSelected = opt.value === value;
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlight(i)}
                  onMouseDown={(e) => e.preventDefault()} // keep input focus
                  onClick={() => pick(opt)}
                  className={`cursor-pointer px-3 py-2 text-sm ${
                    isHighlighted ? "text-white" : "text-slate-700"
                  } ${isHighlighted || isSelected ? "font-bold" : ""}`}
                  style={isHighlighted ? { backgroundColor: "#2196f3" } : undefined}
                >
                  {opt.label}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

// ─── Report registry ───────────────────────────────────────────────────────
// Each entry describes one report: its label, the columns to show and how to
// load its rows. To add a report, add an entry here — the screen needs no
// other changes.
type ReportRow = Record<string, string | number | null>;

interface ColumnDef {
  key: string;
  name: string;
}

// `columns` is optional: when omitted, the columns are built from the keys of
// the rows the API returns (used for reports whose response shape is generic).
interface ReportDefinition {
  key: string;
  label: string;
  columns?: ColumnDef[];
  fetchRows: (dispatch: AppDispatch) => Promise<ReportRow[]>;
}

// "UserStoreID" -> "User Store ID", "partyCategory" -> "Party Category"
const humanize = (key: string): string =>
  key
    .replace(/_/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());

// Makes any API value safe to put in a grid cell
const toCell = (v: unknown): string | number | null => {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "number") return v;
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return JSON.stringify(v);
};

// Calls Utils/GetReportDataWithLoadedCompany?spUrl=<spName>+<arg>
// Pass spArg = "" to send a trailing "+" with no argument.
const generalReportRows =
  (spName: string, spArg: string | number) =>
  async (dispatch: AppDispatch): Promise<ReportRow[]> => {
    const data = await dispatch(
      fetchReportData({ spName, spArgs: [spArg] })
    ).unwrap();
    return (data as Record<string, unknown>[]).map((row) =>
      Object.fromEntries(Object.entries(row).map(([k, v]) => [k, toCell(v)]))
    );
  };

const REPORTS: ReportDefinition[] = [
  {
    // Utils/GetReportDataWithLoadedCompany?spUrl=rptUserDocumentDetails+1
    key: "user-document",
    label: "User Document",
    columns: [
      { key: "username", name: "User" },
      { key: "usersId", name: "User ID" },
      { key: "documentName", name: "Document" },
      { key: "documentId", name: "Document ID" },
      { key: "userDocumentId", name: "User Document ID" },
      { key: "documentTypeId", name: "Document Type ID" },
      { key: "approve", name: "Approve" },
      { key: "disapprove", name: "Disapprove" },
    ],
    fetchRows: async (dispatch) => {
      const data = await dispatch(fetchUserDocumentDetails()).unwrap();
      return data.map((d: any) => ({
        username: d.Username,
        usersId: d.UsersID,
        documentName: d.DocumentName,
        documentId: d.DocumentID,
        userDocumentId: d.UserDocumentID,
        documentTypeId: d.DocumentTypeID,
        approve: d.Approve,
        disapprove: d.Disapprove,
      }));
    },
  },
  {
    // spUrl=rptUserRoleDetails+  (trailing "+", no argument)
    key: "user-roles",
    label: "User Roles",
    fetchRows: generalReportRows("rptUserRoleDetails", ""),
  },
  {
    // spUrl=rptUserFormWiseStoreDetails+1
    key: "user-store",
    label: "User Store",
    fetchRows: generalReportRows("rptUserFormWiseStoreDetails", 1),
  },
  {
    // spUrl=rptUserPartyCategoryDetails+1
    key: "user-party-category",
    label: "User Party Category",
    fetchRows: generalReportRows("rptUserPartyCategoryDetails", 1),
  },
];

const REPORT_OPTIONS = REPORTS.map((r) => ({ value: r.key, label: r.label }));

export default function GeneralReport() {
  const dispatch = useDispatch<AppDispatch>();

  const [reportKey, setReportKey] = useState("");
  const [pageSize, setPageSize] = useState("50");
  const [rows, setRows] = useState<(ReportRow & { id: number })[]>([]);
  const [shownReportKey, setShownReportKey] = useState<string | null>(null);
  const [shownColumns, setShownColumns] = useState<ColumnDef[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shownReport = useMemo(
    () => REPORTS.find((r) => r.key === shownReportKey) ?? null,
    [shownReportKey]
  );

  const handleShow = async () => {
    const report = REPORTS.find((r) => r.key === reportKey);
    if (!report) {
      toast.error("Please select a report");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await report.fetchRows(dispatch);
      setRows(data.map((r, i) => ({ ...r, id: i + 1 })));
      setShownColumns(
        report.columns ??
          Object.keys(data[0] ?? {}).map((k) => ({ key: k, name: humanize(k) }))
      );
      setShownReportKey(report.key);
    } catch (err) {
      const msg =
        typeof err === "string"
          ? err
          : err instanceof Error
            ? err.message
            : "Failed to load report";
      setRows([]);
      setShownColumns([]);
      setShownReportKey(null);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setReportKey("");
    setRows([]);
    setShownColumns([]);
    setShownReportKey(null);
    setError(null);
  };

  // Picking a different report discards the previous report's results
  const handleReportChange = (value: string) => {
    setReportKey(value);
    if (value !== shownReportKey) {
      setRows([]);
      setShownColumns([]);
      setShownReportKey(null);
      setError(null);
    }
  };

  const columns: Column<any>[] = useMemo(
    () =>
      shownColumns.map((col) => ({
        key: col.key,
        name: col.name,
        renderHeaderCell: (props: any) => <FilterHeader {...props} />,
        renderCell: ({ row }: { row: any }) => (
          <span className="font-medium text-slate-700">
            {row[col.key] === null || row[col.key] === undefined || row[col.key] === ""
              ? "—"
              : row[col.key]}
          </span>
        ),
      })),
    [shownColumns]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="General Report"
        subtitle="Reports"
        icon={<FileText size={16} className="text-white" />}
      />

      <div className="p-5 space-y-3">
        {/* ── Report picker toolbar ───────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
          <div className="w-full sm:w-72 space-y-1.5">
            <span className="block text-xs font-semibold text-slate-600">Select Report</span>
            <SearchableSelect
              options={REPORT_OPTIONS}
              value={reportKey}
              onChange={handleReportChange}
              placeholder="Select Report"
              disabled={loading}
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleShow}
              disabled={loading}
              className="h-9 px-4 text-xs font-semibold rounded-lg gap-1.5 bg-[#004687] text-white hover:bg-[#003a72] cursor-pointer"
            >
              {loading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Play size={13} />
              )}
              Show
            </Button>
            <Button
              variant="outline"
              onClick={handleClear}
              disabled={loading}
              className="h-9 px-4 text-xs font-semibold rounded-lg gap-1.5 border-slate-200 text-slate-600 cursor-pointer"
            >
              <RotateCcw size={13} />
              Clear
            </Button>
          </div>

          {/* Items per page — only once a report is showing */}
          {shownReport && (
            <div className="flex items-center gap-2 sm:ml-auto">
              <span className="text-xs font-semibold text-slate-600">Show</span>
              <Select value={pageSize} onValueChange={setPageSize}>
                <SelectTrigger className="h-8 w-20 text-xs border-slate-200 focus:ring-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xs font-semibold text-slate-600">items per page</span>
            </div>
          )}
        </div>

        {/* ── Results ─────────────────────────────────────────────────── */}
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 bg-white rounded-xl border border-slate-100 shadow-sm text-xs text-slate-400">
            <Loader2 size={16} className="animate-spin" style={{ color: BRAND }} />
            Loading report…
          </div>
        ) : error ? (
          <DataTable columns={[]} rows={[]} rowKey="id" error={error} />
        ) : shownReport ? (
          <DataTable
            key={shownReport.key}
            columns={columns}
            rows={rows}
            rowKey="id"
            pageSize={Number(pageSize)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 py-20 bg-white rounded-xl border border-dashed border-slate-200 text-center">
            <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center">
              <FileText size={18} className="text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">No report to display</p>
            <p className="text-xs text-slate-400">
              Select a report above and click <span className="font-semibold">Show</span>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
