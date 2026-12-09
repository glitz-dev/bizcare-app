import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET Item/GetItemBySearch?searchStr=<text>
export interface SalesItem {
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
export type SalesReportRow = Record<string, any>;

/**
 * Normalised params passed to every buildSpUrl.
 * All optional IDs default to 0 (= "all"), mirroring the legacy showReport()
 * which reset every ID <= 0 to 0 before building the stored-procedure call.
 */
export interface SalesReportParams {
    fromDate: string; // yyyy-mm-dd
    toDate: string; // yyyy-mm-dd
    itemId: number; // 0 = all items
    itemTypeId: number;
    categoryId: number;
    itemGroupId: number;
    storeId: number;
}

export interface SalesReportConfig {
    value: string;
    label: string;
    /** Known response keys, used for the header before any rows are loaded */
    columns?: string[];
    /** Builds the spUrl for GET Utils/GetReportData?spUrl=... */
    buildSpUrl?: (p: SalesReportParams) => string;
}

export interface FetchSalesItemsParams {
    searchStr?: string; // empty string returns the full item list
    companyId?: number;
    finYearId?: number;
}

export interface FetchSalesReportParams {
    report: string; // SalesReportConfig.value
    fromDate: string; // yyyy-mm-dd
    toDate: string; // yyyy-mm-dd
    itemId?: number | string; // 0 / empty = all items
    itemTypeId?: number | string;
    categoryId?: number | string;
    itemGroupId?: number | string;
    storeId?: number | string;
    companyId?: number;
    finYearId?: number;
}

// ─── spUrl builders ───────────────────────────────────────────────────────────
// Format: "<SpName> arg1 ,arg2 ,..." with dates quoted as 'from', 'to'.
// Argument order per stored procedure is taken from the legacy
// ctrlSalesReportHandler.showReport.

/** 'from', 'to' */
const dates = (p: SalesReportParams) => `'${p.fromDate}', '${p.toDate}'`;

/** ItemType, Category, ItemGroup, Item, Store */
const five = (p: SalesReportParams) =>
    [p.itemTypeId, p.categoryId, p.itemGroupId, p.itemId, p.storeId].join(" ,");

/** ItemType, Category, ItemGroup, Item */
const four = (p: SalesReportParams) =>
    [p.itemTypeId, p.categoryId, p.itemGroupId, p.itemId].join(" ,");

/** <sp> type ,cat ,group ,item ,store ,'from', 'to' */
const fiveAndDates = (sp: string) => (p: SalesReportParams) =>
    `${sp} ${five(p)} ,${dates(p)}`;

/** <sp> type ,cat ,group ,item ,'from', 'to' */
const fourAndDates = (sp: string) => (p: SalesReportParams) =>
    `${sp} ${four(p)} ,${dates(p)}`;

/** <sp> 'from', 'to' */
const datesOnly = (sp: string) => (p: SalesReportParams) => `${sp} ${dates(p)}`;

// ─── Report catalogue (Select Report dropdown) ────────────────────────────────

export const SALES_REPORTS: SalesReportConfig[] = [
    {
        value: "SalesOrder",
        label: "SalesOrder",
        // Keys from the real API response
        columns: [
            "Document", "SalesOrderID", "SalesOrderNo", "CustomerCode", "SalesOrderDate",
            "StoreName", "Item", "Quantity", "Unit", "Currency", "SalesRate", "TotalSGSTAmt",
            "TotalCGSTAmt", "TotalIGSTAmt", "Shipped", "SalesInvNumber", "SalesInvoiceDate",
            "SalesShippmentDate", "StuffingQty", "OutpassQty", "StuffedOutpassCompleted",
        ],
        buildSpUrl: fiveAndDates("SalesOrder"),
    },
    {
        value: "SalesOrderDetails",
        label: "SalesOrder Details",
        columns: [
            "Document", "SalesOrderNo", "CustomerCode", "Currency", "SalesOrderDate", "Item",
            "Quantity", "Unit", "SalesRate", "TaxPercentage", "TaxRate", "Amount",
        ],
        // NOTE: "SalesOrderDetais" (sic) is the SP name used by the legacy code.
        buildSpUrl: fiveAndDates("SalesOrderDetais"),
    },
    {
        value: "ConsolidatedSalesOrder",
        label: "Consolidated SalesOrder",
        columns: ["PartyName", "PartyCode", "Currency", "Amount", "AmountINR"],
        buildSpUrl: fiveAndDates("ConsolidatedSalesOrder"),
    },
    {
        value: "SalesReportItemWise",
        label: "Sales Report- ItemWise",
        columns: [
            "InvoiceNo", "InvoiceDate", "Customer", "PartyCode", "Item", "CategoryName",
            "SubCategoryName", "Unit", "SQM", "Quantity", "SalesRate", "Amount", "ItemAmount",
            "InvoiceAmt",
        ],
        buildSpUrl: fourAndDates("ItemWiseSales"),
    },
    {
        value: "SalesCategoryWise",
        label: "SalesCategoryWise",
        columns: ["ItemName", "TotalAmount", "Amount"],
        buildSpUrl: fourAndDates("SalesCategorywise"),
    },
    {
        value: "LatestOrderedListOfCustomers",
        label: "Latest Ordered List of Customers",
        columns: ["RetInvNo", "Customer", "SalesOrderDate", "CountryName"],
        // Dates only: the Item filter is ignored by this report
        buildSpUrl: datesOnly("GetLatestOrderDateOfSOByCustomer"),
    },
    {
        value: "SalesInvoiceGST",
        label: "Sales Invoice GST",
        columns: [
            "SalesNo", "SalesDate", "Currency", "PartyName", "ItemName", "Quantity", "Salesrate",
            "GrossAmount", "SGSTPer", "SGSTAmt", "CGSTPer", "CGSTAmt", "TaxPercentage", "Amount",
            "TaxableVal", "NetAmount", "OtherDeductionAmount", "OtherAdditionalAmount",
            "RoundOffAmount", "IGSTPer", "ItemRatio", "ItemDiscount", "ItemAddns",
            "GSTCategoryName", "AddOrLess", "IGST",
        ],
        // Dates only: the Item filter is ignored by this report
        buildSpUrl: datesOnly("GetSalesInvoiceGST"),
    },
    {
        value: "SalesQuotation",
        label: "Sales Quotation",
        columns: [
            "QuotationNo", "QuotationDate", "TotalQuantity", "CustomerName", "NetAmount",
            "Approve", "TotalTax",
        ],
        buildSpUrl: fiveAndDates("SalesQuotation"),
    },
    {
        value: "SalesQuotationDetails",
        label: "SalesQuotation Details",
        columns: [
            "QuotationNo", "QuotationDate", "TotalQuantity", "CustomerName", "NetAmount",
            "Approve", "Quantity", "GrossAmount", "TaxRate", "ItemName", "ApprovedDate",
        ],
        buildSpUrl: fiveAndDates("SalesQuotationDetails"),
    },
    {
        value: "DeliveryNote",
        label: "DeliveryNote",
        columns: [
            "DeliveryNoteDate", "DeliveryNoteNo", "DeliveryChallanNo", "GrossAmount",
            "TotalTax", "NetAmount", "Approve", "CustomerName",
        ],
        buildSpUrl: fiveAndDates("DeliveryNote"),
    },
    {
        value: "DeliveryNoteDetail",
        label: "DeliveryNote Detail",
        columns: [
            "DeliveryNoteDate", "DeliveryNoteNo", "DeliveryChallanNo", "TotalQuantity",
            "GrossAmount", "TotalTax", "NetAmount", "Approve", "ItemName", "CustomerName",
            "ApprovedDate",
        ],
        buildSpUrl: fiveAndDates("DeliveryNoteDetail"),
    },
];

// ─── State ────────────────────────────────────────────────────────────────────

export interface SalesReportState {
    salesReportList: SalesReportRow[];
    salesReportLoading: boolean;
    salesReportError: string | null;

    salesItems: SalesItem[];
    salesItemsLoading: boolean;
    salesItemsError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: SalesReportState = {
    salesReportList: [],
    salesReportLoading: false,
    salesReportError: null,

    salesItems: [],
    salesItemsLoading: false,
    salesItemsError: null,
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
export const fetchSalesItems = createAsyncThunk<
    SalesItem[],
    FetchSalesItemsParams | void,
    { state: RootState; rejectValue: string }
>("salesReport/fetchSalesItems", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/Item/GetItemBySearch`);
        url.searchParams.set("searchStr", params?.searchStr ?? "");

        return await apiGet<SalesItem>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Report grid: Utils/GetReportData?spUrl=<per-report stored procedure call> */
export const fetchSalesReport = createAsyncThunk<
    SalesReportRow[],
    FetchSalesReportParams,
    { state: RootState; rejectValue: string }
>("salesReport/fetchSalesReport", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const config = SALES_REPORTS.find((r) => r.value === params.report);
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
                storeId: toId(params.storeId),
            })
        );

        return await apiGet<SalesReportRow>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

// ─── Slice ────────────────────────────────────────────────────────────────────

const salesReportSlice = createSlice({
    name: "salesReport",
    initialState,
    reducers: {
        clearSalesReport(state) {
            state.salesReportList = [];
            state.salesReportLoading = false;
            state.salesReportError = null;
        },
    },
    extraReducers: (builder) => {
        builder
            // Report
            .addCase(fetchSalesReport.pending, (state) => {
                state.salesReportLoading = true;
                state.salesReportError = null;
            })
            .addCase(fetchSalesReport.fulfilled, (state, action) => {
                state.salesReportLoading = false;
                state.salesReportList = action.payload;
            })
            .addCase(fetchSalesReport.rejected, (state, action) => {
                state.salesReportLoading = false;
                state.salesReportError = action.payload ?? "Unknown error";
            })
            // Items
            .addCase(fetchSalesItems.pending, (state) => {
                state.salesItemsLoading = true;
                state.salesItemsError = null;
            })
            .addCase(fetchSalesItems.fulfilled, (state, action) => {
                state.salesItemsLoading = false;
                state.salesItems = action.payload;
            })
            .addCase(fetchSalesItems.rejected, (state, action) => {
                state.salesItemsLoading = false;
                state.salesItemsError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearSalesReport } = salesReportSlice.actions;

export default salesReportSlice.reducer;
