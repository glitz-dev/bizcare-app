"use client";

import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FileStack, ChevronLeft, ChevronRight } from "lucide-react";
import type { Column } from "react-data-grid";

import { PageHeader } from "../../common/PageHeader";
import { DataTable, ActionsCell, FilterHeader, StatusBadge } from "../../common/DataTable";
import CreateDocument from "../../components/CreateDocument";

import { Button } from "@/components/ui/button";
import type { AppDispatch, RootState } from "@/store";
import { fetchAllDocuments } from "../../store/features/settings/systemsetup/documentSlice";

const ROWS_PER_PAGE = 15;

// ─── Types ────────────────────────────────────────────────────────────────────

interface DocumentRow {
  id: string;
  document: string;
  prefix: string;
  suffix: string;
  currentNo: number;
  documentType: string;
  status: "Active" | "InActive";
}

function getColumns(onEdit: (id: string) => void): Column<DocumentRow>[] {
  return [
    {
      key: "document",
      name: "Document",
      resizable: true,
      renderHeaderCell: (props) => (
        <FilterHeader
          column={props.column}
          filterValue={(props as any).filterValue ?? ""}
          onFilterChange={(props as any).onFilterChange}
        />
      ),
      renderCell: ({ row }) => (
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {row.document || "—"}
        </span>
      ),
    },
    {
      key: "prefix",
      name: "Prefix",
      resizable: true,
      renderHeaderCell: (props) => (
        <FilterHeader
          column={props.column}
          filterValue={(props as any).filterValue ?? ""}
          onFilterChange={(props as any).onFilterChange}
        />
      ),
      renderCell: ({ row }) => (
        <span className="text-slate-600 dark:text-slate-300">{row.prefix || "—"}</span>
      ),
    },
    {
      key: "suffix",
      name: "Suffix",
      resizable: true,
      renderHeaderCell: (props) => (
        <FilterHeader
          column={props.column}
          filterValue={(props as any).filterValue ?? ""}
          onFilterChange={(props as any).onFilterChange}
        />
      ),
      renderCell: ({ row }) => (
        <span className="text-slate-600 dark:text-slate-300">{row.suffix || "—"}</span>
      ),
    },
    {
      key: "currentNo",
      name: "Current No.",
      width: 120,
      resizable: true,
      renderHeaderCell: (props) => (
        <FilterHeader
          column={props.column}
          filterValue={(props as any).filterValue ?? ""}
          onFilterChange={(props as any).onFilterChange}
        />
      ),
      renderCell: ({ row }) => (
        <span className="text-slate-600 dark:text-slate-300 tabular-nums">{row.currentNo}</span>
      ),
    },
    {
      key: "documentType",
      name: "Document Type",
      resizable: true,
      renderHeaderCell: (props) => (
        <FilterHeader
          column={props.column}
          filterValue={(props as any).filterValue ?? ""}
          onFilterChange={(props as any).onFilterChange}
        />
      ),
      renderCell: ({ row }) => (
        <span className="text-slate-600 dark:text-slate-300">{row.documentType || "—"}</span>
      ),
    },
    {
      key: "status",
      name: "Status",
      resizable: true,
      renderHeaderCell: (props) => (
        <FilterHeader
          column={props.column}
          filterValue={(props as any).filterValue ?? ""}
          onFilterChange={(props as any).onFilterChange}
        />
      ),
      renderCell: ({ row }) => <StatusBadge label={row.status === "Active" ? "Approved" : "Rejected"} />,
    },
    {
      key: "actions",
      name: "Actions",
      width: 100,
      resizable: false,
      renderCell: ({ row }) => (
        <div className="flex items-center justify-center h-full">
          <ActionsCell row={row} onEdit={() => onEdit(row.id)} onDelete={() => {}} />
        </div>
      ),
    },
  ];
}

export default function Document() {
  const [view, setView] = useState<"list" | "create">("list");
  const [currentPage, setCurrentPage] = useState(1);
  const [editDocumentId, setEditDocumentId] = useState<number | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const { documentList, documentListLoading, documentListError } = useSelector(
    (state: RootState) => state.document
  );

  const columns = useMemo(
    () =>
      getColumns((id) => {
        setEditDocumentId(Number(id));
        setView("create");
      }),
    []
  );

  // The API currently ignores currentPage/rowsPerPage and always returns the
  // full dataset, so we fetch it whole and paginate client-side.
  // Fetching whenever the list view is shown (on mount AND when coming back from
  // the create/edit form) guarantees the table always has the latest data.
  useEffect(() => {
    if (view !== "list") return;
    dispatch(
      fetchAllDocuments({
        currentPage: 1,
        rowsPerPage: ROWS_PER_PAGE,
        searchStr: "",
      })
    );
  }, [dispatch, view]);

  const allRows: DocumentRow[] = documentList.map((doc) => ({
    id: String(doc.DocumentID),
    document: doc.DocumentName,
    prefix: doc.Prefix ?? "",
    suffix: doc.Suffix ?? "",
    currentNo: doc.StartingNo,
    documentType: doc.DocumentTypeName,
    status: doc.Active,
  }));

  const totalEntries = allRows.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / ROWS_PER_PAGE));
  const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
  const rows = allRows.slice(startIndex, startIndex + ROWS_PER_PAGE);

  const rangeStart = rows.length ? startIndex + 1 : 0;
  const rangeEnd = startIndex + rows.length;

  if (view === "create") {
    return (
      <CreateDocument
        documentId={editDocumentId ?? undefined}
        // Runs after a successful save and when the user goes back. Switching to the
        // list view triggers the refetch effect above.
        onBack={() => {
          setEditDocumentId(null);
          setView("list");
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="DOCUMENT"
        subtitle="Manage document numbering series"
        icon={<FileStack size={16} className="text-white" />}
        createButtonLabel="CREATE NEW DOCUMENT"
        onCreateClick={() => {
          setEditDocumentId(null);
          setView("create");
        }}
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-3 bg-slate-50/30 dark:bg-slate-950">
          {documentListError && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 px-3 py-2 text-xs text-red-600 dark:text-red-400">
              {documentListError}
            </div>
          )}

          {/* ── Table ───────────────────────────────────────────────────── */}
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            {documentListLoading ? (
              <div className="flex items-center justify-center py-16 text-sm text-slate-500 dark:text-slate-400">
                Loading documents…
              </div>
            ) : (
              <DataTable columns={columns} rows={rows} rowKey="id" />
            )}
          </div>

          {/* ── Pagination ─────────────────────────────────────────────── */}
          <div className="flex items-center justify-between px-2">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {rows.length
                ? `Showing ${rangeStart} to ${rangeEnd} of ${totalEntries} entries`
                : "No entries found"}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1 || documentListLoading}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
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
                disabled={currentPage >= totalPages || documentListLoading}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 text-xs px-3 bg-white dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Next <ChevronRight size={14} className="ml-1" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
