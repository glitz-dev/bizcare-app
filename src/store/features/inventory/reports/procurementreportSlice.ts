import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET Item/GetItemBySearch?searchStr=<text>
export interface ProcurementItem {
    ItemID: number;
    ItemName: string;
    ItemCode: string | null;
    Description: string | null;
    ItemUnitID: number;
    SubCategoryID: number | null;
    ItemGroupID: number | null;
    ItemUnit: string;
}

// Rows differ per report, so the grid builds its columns from the response keys.
export type ProcurementReportRow = Record<string, any>;

/**
 * Normalised params passed to every buildSpUrl.
 * All optional IDs default to 0 (= "all"), mirroring the legacy showReport()
 * which reset every ID <= 0 to 0 before building the stored-procedure call.
 */
export interface ProcurementReportParams {
    fromDate: string; // yyyy-mm-dd
    toDate: string; // yyyy-mm-dd
    itemId: number; // 0 = all items
    itemTypeId: number;
    categoryId: number;
    itemGroupId: number;
    specId: number;
    storeId: number;
}

export interface ProcurementReportConfig {
    value: string;
    label: string;
    /** Known response keys, used for the header before any rows are loaded */
    columns?: string[];
    /** Builds the spUrl for GET Utils/GetReportData?spUrl=... */
    buildSpUrl?: (p: ProcurementReportParams) => string;
}

export interface FetchProcurementItemsParams {
    searchStr?: string; // empty string returns the full item list
    companyId?: number;
    finYearId?: number;
}

export interface FetchProcurementReportParams {
    report: string; // ProcurementReportConfig.value
    fromDate: string; // yyyy-mm-dd
    toDate: string; // yyyy-mm-dd
    itemId?: number | string; // 0 / empty = all items
    itemTypeId?: number | string;
    categoryId?: number | string;
    itemGroupId?: number | string;
    specId?: number | string;
    storeId?: number | string;
    companyId?: number;
    finYearId?: number;
}

// ─── spUrl builders ───────────────────────────────────────────────────────────
// Format: "<SpName> arg1 ,arg2 ,..." with dates quoted as 'from', 'to'.
// The argument order differs per stored procedure (taken from the legacy
// AngularJS ctrlProcurementReportHandler.showReport).

/** 'from', 'to' */
const dates = (p: ProcurementReportParams) => `'${p.fromDate}', '${p.toDate}'`;

/** ItemType, Category, ItemGroup, Item, Spec, Store */
const six = (p: ProcurementReportParams) =>
    [p.itemTypeId, p.categoryId, p.itemGroupId, p.itemId, p.specId, p.storeId].join(" ,");

/** ItemType, Category, ItemGroup, Item */
const four = (p: ProcurementReportParams) =>
    [p.itemTypeId, p.categoryId, p.itemGroupId, p.itemId].join(" ,");

/** <sp> six..., from, to  (Purchase Indent, Purchase, GR, GR View, Process Order) */
const sixAndDates = (sp: string) => (p: ProcurementReportParams) =>
    `${sp} ${six(p)} ,${dates(p)}`;

// ─── Report catalogue (Select Report dropdown) ────────────────────────────────

export const PROCUREMENT_REPORTS: ProcurementReportConfig[] = [
    {
        value: "PurchaseIndent",
        label: "Purchase Indent",
        columns: [
            "ItemType", "Item", "IndentNo", "IndentDate", "Specifications", "Department",
            "Quantity", "Unit", "RequiredDate", "PurchaseOrdQty", "InpassQty", "SalesOrderNo",
            "CustomerCode", "Prep", "Approvedby", "PartyName", "approvedstatus", "BalanceQty",
        ],
        // MaterialIndend <type> ,<cat> ,<group> ,<item> ,<spec> ,<store> ,'<from>', '<to>'
        buildSpUrl: sixAndDates("MaterialIndend"),
    },
    {
        value: "PurchaseIndentConsolidated",
        label: "Purchase Indent (Consolidated)",
        columns: [
            "IndentNo", "IndentDate", "ItemName", "Unit", "Spec", "Quantity", "POQty",
            "BalanceQty", "IndentCompleted", "InpassQty", "CreatedBy", "ApprovedBy",
        ],
        // rptConsolidatedIndentDetails <item>, <spec>, '<from>', '<to>'
        buildSpUrl: (p) => `rptConsolidatedIndentDetails ${p.itemId}, ${p.specId}, ${dates(p)}`,
    },
    {
        value: "ProcessOrder",
        label: "Process Order",
        columns: [
            "ProcessOrderNo", "ProcessOrderDate", "JobWorker", "Item", "Specifications",
            "Process", "Quantity", "TotalQuantity", "sanctioned", "SanctionedBy", "SanctionedOn",
            "PrepBy", "ItemType", "Store", "PurchaseRate", "PurchaseUnit", "Amount", "RequiredDate",
        ],
        buildSpUrl: sixAndDates("ProcessOrder"),
    },
    {
        value: "PurchaseOrder",
        label: "Purchase Order",
        columns: [
            "PurchaseOrderNo", "OrderDate", "IndentNo", "IndentDate", "Supplier", "Item",
            "Specifications", "OrderQty", "BillQty", "approvedstatus", "ApprovedBy", "PrepBy",
            "ItemType", "SupplyType", "Department", "Store", "IndentQty", "InpassQty",
            "PurchaseRate", "PurchaseUnit", "TotalSGSTAmt", "TotalCGSTAmt", "TotalIGSTAmt",
            "TaxAmount", "NetAmount", "RequiredDate", "SalesOrderNos", "CustCodes",
        ],
        // PurchaseOrder <six> ,0 ,'<from>', '<to>'   (extra 0 before the dates)
        buildSpUrl: (p) => `PurchaseOrder ${six(p)} ,0 ,${dates(p)}`,
    },
    {
        value: "PurchaseOrderConsolidated",
        label: "Purchase Order (Consolidated)",
        columns: [
            "IndentNo", "OrderNo", "OrderDate", "Supplier", "ItemName", "Unit", "Spec", "Rate",
            "POQuantity", "InpassQty", "InpassRejectedQty", "BalanceQty", "PurchaseQty",
            "CreatedBy", "ApprovedBy",
        ],
        buildSpUrl: (p) => `rptConsolidatedPurOrderDetails ${p.itemId}, ${p.specId}, ${dates(p)}`,
    },
    {
        value: "Purchase",
        label: "Purchase",
        columns: [
            "PurchaseNo", "PurchaseDate", "Supplier", "Item", "Hsn", "Spec", "Quantity", "Unit",
            "PurchaseRate", "GrossAmount", "SGSTPer", "TotalSGSTAmt", "CGSTPer", "TotalCGSTAmt",
            "TotalIGSTAmt", "TaxPercentage", "GST", "Amount", "NetAmount", "CategoryName",
            "SubCategoryName", "approvedstatus",
        ],
        buildSpUrl: sixAndDates("Purchase"),
    },
    {
        value: "GoodsReceipt",
        label: "GoodsReceipt",
        columns: [
            "InPassNo", "InPassDate", "AgainstOrder", "Supplier", "Store", "Item",
            "Specifications", "Unit", "InvoiceNo", "Quantity", "qcstatus", "approvedstatus",
        ],
        buildSpUrl: sixAndDates("Inpass"),
    },
    {
        value: "GRDetailed",
        label: "GR - Detailed",
        columns: [
            "InpassNo", "InPassDate", "AgainstDoc", "Supplier", "OrderNo", "OrderDate",
            "Jobworker", "ProcessName", "ProductionOrderNo", "ProductionOrderDate",
            "SalesOrderNo", "SalesOrderDate", "CustomerCode", "ItemName", "Spec", "Unit",
            "LandedQty", "POQty", "ProdCompletionDate", "RequestedDate",
        ],
        // InpassDetailed '<from>', '<to>', <item>
        buildSpUrl: (p) => `InpassDetailed ${dates(p)}, ${p.itemId}`,
    },
    {
        value: "PurchaseGRView",
        label: "Purchase GR View",
        columns: [
            "DocumentName", "InPassNo", "InPassDate", "ItemName", "Spec", "PartyName", "StoreName",
            "OrderedQty", "AcceptedQty", "RejectedQty", "Rate", "Amount", "approvedstatus",
            "Username", "ApprovedBy", "RateON", "BillNo", "BillQty", "IndentNo", "OrderNo",
            "IndentDate", "Purchaseentry", "InvoiceNo", "InvoiceDate", "SettlementNo",
            "SettlementDate",
        ],
        buildSpUrl: sixAndDates("ViewPurchaseOrder"),
    },
    {
        value: "PurchaseItemWise",
        label: "Purchase ItemWise",
        columns: ["ItemName", "TotalAmount", "CategoryName", "SubCategoryName"],
        // NOTE: legacy used SP name "PurchaseCategorywise" for this report. Confirm with backend
        // whether a dedicated item-wise SP exists before changing it.
        buildSpUrl: (p) => `PurchaseCategorywise ${four(p)} ,${dates(p)}`,
    },
    {
        value: "PurchaseCategoryWise",
        label: "Purchase CategoryWise",
        columns: ["CategoryName", "TotalAmount"],
        buildSpUrl: (p) => `Categorywisereport ${four(p)} ,${dates(p)}`,
    },
    {
        value: "PurchaseOrderInvoiceTaxtype",
        label: "Purchase Order Based on InvoiceTaxtype",
        columns: [
            "InvoiceTaxType", "OrderNo", "OrderDate", "Supplier", "StoreName", "Approved",
            "InpassCompleted", "NetAmount", "InpassNos", "SupInvNos",
        ],
        buildSpUrl: (p) => `PurOrderBasedOnInvTaxtype ${dates(p)}`,
    },
    {
        value: "GRInvoiceTaxtype",
        label: "GR Based On InvoiceTaxtype",
        columns: [
            "InvType", "OrderNo", "OrderDate", "InPassNo", "InPassDate", "Supplier", "SupBillNo",
            "CategoryName", "ItemName", "Spec", "OrderQty", "InpassQty", "RejectedQty", "Rate",
            "Amount", "Approved",
        ],
        buildSpUrl: (p) => `RptInpassBasedOnInvTaxType_PO ${dates(p)}, ${p.itemId}`,
    },
    {
        value: "GRStockInDetails",
        label: "GR StockIN Details",
        columns: [
            "InpassNo", "InpassDate", "Item", "Spec", "InpassRate", "InpassUnit", "LandedQty",
            "RejectedQty", "StockRate", "StockUnit",
        ],
        buildSpUrl: (p) => `InpassStockInDetails ${dates(p)}`,
    },
];

// ─── State ────────────────────────────────────────────────────────────────────

export interface ProcurementReportState {
    procurementReportList: ProcurementReportRow[];
    procurementReportLoading: boolean;
    procurementReportError: string | null;

    procurementItems: ProcurementItem[];
    procurementItemsLoading: boolean;
    procurementItemsError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ProcurementReportState = {
    procurementReportList: [],
    procurementReportLoading: false,
    procurementReportError: null,

    procurementItems: [],
    procurementItemsLoading: false,
    procurementItemsError: null,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const BASE_URL = "https://erp.glitzit.com/service/api";

const getCleanToken = (state: RootState): string | null => {
    let token = state.auth.userData?.token || localStorage.getItem("token");
    if (!token) return null;
    token = token.replace(/^Bearer\s+/i, "").trim();
    return token;
};

const getCompanyId = (state: RootState, override?: number): number => {
    return override ?? (state.auth.userData as any)?.companyId ?? 1;
};

const getFinYearId = (state: RootState, override?: number): number => {
    return override ?? (state.auth.userData as any)?.finYearId ?? 2;
};

/** Legacy rule: any ID that is empty, NaN or <= 0 becomes 0 */
const toId = (value?: number | string | null): number => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
};

/** GET helper: unwraps the { Server: { Success, Message, Data } } envelope */
const apiGet = async <T>(
    url: URL,
    token: string,
    companyId: number,
    finYearId: number
): Promise<T[]> => {
    const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: token,
            "x-company-id": String(companyId),
            "x-finyear-id": String(finYearId),
        },
    });

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

    const json = await response.json();

    if (!json?.Server?.Success) {
        throw new Error(json?.Server?.Message ?? "API returned failure");
    }

    return (json.Server.Data ?? []) as T[];
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

/** Item dropdown: Item/GetItemBySearch?searchStr= */
export const fetchProcurementItems = createAsyncThunk<
    ProcurementItem[],
    FetchProcurementItemsParams | void,
    { state: RootState; rejectValue: string }
>(
    "procurementReport/fetchProcurementItems",
    async (params, { rejectWithValue, getState }) => {
        const state = getState();
        const token = getCleanToken(state);
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = getCompanyId(state, params?.companyId);
        const finYearId = getFinYearId(state, params?.finYearId);

        try {
            const url = new URL(`${BASE_URL}/Item/GetItemBySearch`);
            url.searchParams.set("searchStr", params?.searchStr ?? "");

            return await apiGet<ProcurementItem>(url, token, companyId, finYearId);
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

/** Report grid: Utils/GetReportData?spUrl=<per-report stored procedure call> */
export const fetchProcurementReport = createAsyncThunk<
    ProcurementReportRow[],
    FetchProcurementReportParams,
    { state: RootState; rejectValue: string }
>(
    "procurementReport/fetchProcurementReport",
    async (params, { rejectWithValue, getState }) => {
        const state = getState();
        const token = getCleanToken(state);
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const config = PROCUREMENT_REPORTS.find((r) => r.value === params.report);
        if (!config?.buildSpUrl) {
            return rejectWithValue("This report is not connected to an API yet.");
        }

        const companyId = getCompanyId(state, params.companyId);
        const finYearId = getFinYearId(state, params.finYearId);

        try {
            const url = new URL(`${BASE_URL}/Utils/GetReportData`);
            url.searchParams.set(
                "spUrl",
                config.buildSpUrl({
                    fromDate: params.fromDate,
                    toDate: params.toDate,
                    itemId: toId(params.itemId),
                    itemTypeId: toId(params.itemTypeId),
                    categoryId: toId(params.categoryId),
                    itemGroupId: toId(params.itemGroupId),
                    specId: toId(params.specId),
                    storeId: toId(params.storeId),
                })
            );

            return await apiGet<ProcurementReportRow>(url, token, companyId, finYearId);
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const procurementReportSlice = createSlice({
    name: "procurementReport",
    initialState,
    reducers: {
        clearProcurementReport(state) {
            state.procurementReportList = [];
            state.procurementReportLoading = false;
            state.procurementReportError = null;
        },
    },
    extraReducers: (builder) => {
        builder
            // Report
            .addCase(fetchProcurementReport.pending, (state) => {
                state.procurementReportLoading = true;
                state.procurementReportError = null;
            })
            .addCase(fetchProcurementReport.fulfilled, (state, action) => {
                state.procurementReportLoading = false;
                state.procurementReportList = action.payload;
            })
            .addCase(fetchProcurementReport.rejected, (state, action) => {
                state.procurementReportLoading = false;
                state.procurementReportError = action.payload ?? "Unknown error";
            })
            // Items
            .addCase(fetchProcurementItems.pending, (state) => {
                state.procurementItemsLoading = true;
                state.procurementItemsError = null;
            })
            .addCase(fetchProcurementItems.fulfilled, (state, action) => {
                state.procurementItemsLoading = false;
                state.procurementItems = action.payload;
            })
            .addCase(fetchProcurementItems.rejected, (state, action) => {
                state.procurementItemsLoading = false;
                state.procurementItemsError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearProcurementReport } = procurementReportSlice.actions;

export default procurementReportSlice.reducer;
