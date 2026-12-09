"use client";

import { useState, useCallback, useMemo } from "react";
import { type Column } from "react-data-grid";
import { ArrowLeftRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { PageHeader } from "../../common/PageHeader";
import { PageFilters } from "../../common/PageFilters";
import { DataTable, FilterHeader, StatusBadge, ActionsCell } from "../../common/DataTable";

// Adjust the path if your component is in a different folder
import CreateMaterialIssueDetail from "../../components/CreateMaterialIssueDetail";

// ─── Types ────────────────────────────────────────────────────────────────────
interface MaterialIssueRow {
  DocNo: string;
  DocName: string;
  Date: string;
  FromStore: string;
  ToStore: string;
  IssuedQty: number;
  StockStatus: string;
  CreatedBy: string;
  Status: string;
  ApprovedBy: string;
  CreatedDate: string;
  ApprovedDate: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────
const MOCK_ROWS: MaterialIssueRow[] = [
  {
    DocNo: "MI-2026-001",
    DocName: "Issue to Production",
    Date: "18-05-2026",
    FromStore: "Main Warehouse",
    ToStore: "Production Floor",
    IssuedQty: 120,
    StockStatus: "Issued",
    CreatedBy: "Rajan K.",
    Status: "Approved",
    ApprovedBy: "Suresh M.",
    CreatedDate: "18-05-2026",
    ApprovedDate: "19-05-2026",
  },
  {
    DocNo: "MI-2026-002",
    DocName: "Issue to Assembly",
    Date: "20-05-2026",
    FromStore: "Raw Materials Store",
    ToStore: "Assembly Unit",
    IssuedQty: 45,
    StockStatus: "Pending",
    CreatedBy: "Priya N.",
    Status: "Pending",
    ApprovedBy: "—",
    CreatedDate: "20-05-2026",
    ApprovedDate: "—",
  },
  {
    DocNo: "MI-2026-003",
    DocName: "Spare Parts Issue",
    Date: "22-05-2026",
    FromStore: "Spare Parts Store",
    ToStore: "Maintenance Dept",
    IssuedQty: 8,
    StockStatus: "Issued",
    CreatedBy: "Anil T.",
    Status: "Completed",
    ApprovedBy: "Rajan K.",
    CreatedDate: "22-05-2026",
    ApprovedDate: "22-05-2026",
  },
  {
    DocNo: "MI-2026-004",
    DocName: "Packing Materials",
    Date: "25-05-2026",
    FromStore: "Packing Store",
    ToStore: "Dispatch",
    IssuedQty: 300,
    StockStatus: "Partial",
    CreatedBy: "Meena S.",
    Status: "Partial",
    ApprovedBy: "Suresh M.",
    CreatedDate: "25-05-2026",
    ApprovedDate: "25-05-2026",
  },
  {
    DocNo: "MI-2026-005",
    DocName: "Chemical Issue",
    Date: "01-06-2026",
    FromStore: "Chemical Store",
    ToStore: "Lab",
    IssuedQty: 15,
    StockStatus: "Issued",
    CreatedBy: "Rajan K.",
    Status: "Approved",
    ApprovedBy: "Vijay P.",
    CreatedDate: "01-06-2026",
    ApprovedDate: "02-06-2026",
  },
  {
    DocNo: "MI-2026-006",
    DocName: "Electrical Components",
    Date: "05-06-2026",
    FromStore: "Main Warehouse",
    ToStore: "Electrical Dept",
    IssuedQty: 60,
    StockStatus: "Pending",
    CreatedBy: "Anita R.",
    Status: "Pending",
    ApprovedBy: "—",
    CreatedDate: "05-06-2026",
    ApprovedDate: "—",
  },
];

// ─── Shared cell styles ───────────────────────────────────────────────────────
const textCell = "text-[12px] text-slate-600 dark:text-slate-300";

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function MaterialIssueDetail() {
  const navigate = useNavigate();

  const [isCreating, setIsCreating] = useState(false);

  // ── Filter state
  const [fromDate, setFromDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [toDate, setToDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [selectedItem, setSelectedItem] = useState("");

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<MaterialIssueRow[]>(MOCK_ROWS);

  // ── Handlers
  const handleSearch = useCallback(() => {
    setLoading(true);
    // Replace with real dispatch / API call
    setTimeout(() => {
      setRows(MOCK_ROWS);
      setLoading(false);
    }, 800);
  }, []);

  const handleView = useCallback((row: MaterialIssueRow) => {
    console.log("View", row);
  }, []);

  const handleEdit = useCallback(
    (row: MaterialIssueRow) => {
      navigate(`/material-issue/edit/${row.DocNo}`);
    },
    [navigate]
  );

  const handleDelete = useCallback((row: MaterialIssueRow) => {
    console.log("Delete", row);
  }, []);

  // ── Columns
  const columns: Column<MaterialIssueRow>[] = useMemo(() => {
    const filterHeader = (props: any) => (
      <FilterHeader
        column={props.column}
        filterValue={props.filterValue ?? ""}
        onFilterChange={props.onFilterChange ?? (() => {})}
      />
    );

    return [
      {
        key: "DocNo",
        name: "Doc No.",
        width: 130,
        frozen: true,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => (
          <span className="font-mono text-[12px] font-bold text-[#004687] dark:text-sky-400">
            {row.DocNo}
          </span>
        ),
      },
      {
        key: "DocName",
        name: "Doc Name",
        width: 180,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.DocName}</span>,
      },
      {
        key: "Date",
        name: "Date",
        width: 120,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.Date}</span>,
      },
      {
        key: "FromStore",
        name: "From Store",
        width: 160,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.FromStore}</span>,
      },
      {
        key: "ToStore",
        name: "To Store",
        width: 160,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.ToStore}</span>,
      },
      {
        key: "IssuedQty",
        name: "Issued Qty",
        width: 120,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => (
          <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
            {row.IssuedQty.toLocaleString()}
          </span>
        ),
      },
      {
        key: "StockStatus",
        name: "Stock Status",
        width: 140,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <StatusBadge label={row.StockStatus} />,
      },
      {
        key: "CreatedBy",
        name: "Created By",
        width: 140,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.CreatedBy}</span>,
      },
      {
        key: "Status",
        name: "Status",
        width: 130,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <StatusBadge label={row.Status} />,
      },
      {
        key: "ApprovedBy",
        name: "Approved By",
        width: 140,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.ApprovedBy}</span>,
      },
      {
        key: "CreatedDate",
        name: "Created Date",
        width: 130,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.CreatedDate}</span>,
      },
      {
        key: "ApprovedDate",
        name: "Approved Date",
        width: 140,
        renderHeaderCell: filterHeader,
        renderCell: ({ row }) => <span className={textCell}>{row.ApprovedDate}</span>,
      },
      {
        key: "actions",
        name: "Actions",
        width: 122,
        resizable: false,
        renderHeaderCell: () => (
          <div className="flex items-center h-full px-2">
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
              Actions
            </span>
          </div>
        ),
        renderCell: ({ row }) => (
          <ActionsCell
            row={row}
            onView={handleView}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ),
      },
    ];
  }, [handleView, handleEdit, handleDelete]);

  // If the user clicks "Create", show the creation component instead of the list
  if (isCreating) {
    return <CreateMaterialIssueDetail onBack={() => setIsCreating(false)} />;
  }

  return (
    <>
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <PageHeader
        title="MATERIAL ISSUE"
        subtitle="Inventory — Stock Transfer"
        icon={<ArrowLeftRight size={16} className="text-white" />}
        createButtonLabel="NEW MATERIAL ISSUE"
        showCreateButton
        onCreateClick={() => setIsCreating(true)}
      />

      <div className="min-h-screen bg-slate-50 p-6 space-y-6 dark:bg-[#0d1117]">
        {/* ── Filters ──────────────────────────────────────────────────── */}
        <PageFilters
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          selectedItem={selectedItem}
          setSelectedItem={setSelectedItem}
          items={[]}
          itemsLoading={false}
          loading={loading}
          onSearch={handleSearch}
        />

        <div className="space-y-3">
          {/* ── Results summary ──────────────────────────────────────── */}
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide dark:text-slate-400">
              Material Issues
            </p>
            <span className="bg-[#004687]/10 text-[#004687] text-[12px] font-semibold px-3 py-0.5 rounded-full dark:bg-sky-400/15 dark:text-sky-300">
              {rows.length} {rows.length === 1 ? "record" : "records"}
            </span>
          </div>

          {/* ── Data Table ───────────────────────────────────────────── */}
          <DataTable
            columns={columns}
            rows={rows}
            rowKey="DocNo"
            loading={loading}
            loadingLabel="Fetching material issues…"
            rowHeight={40}
            headerRowHeight={60}
          />
        </div>
      </div>
    </>
  );
}