import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET Item/GetItemBySearch?searchStr=<text>
export interface InventoryItem {
    ItemID: number;
    ItemName: string;
    ItemCode: string | null;
    Description: string | null;
    ItemUnitID: number;
    SubCategoryID: number | null;
    ItemGroupID: number | null;
    ItemUnit: string;
}

// Stock Summary row (Utils/GetReportData)
export interface StockSummaryRow {
    ItemID: number;
    Item: string;
    SpecID: number | null;
    Specifications: string | null;
    ItemTypeID: number;
    ItemType: string;
    CategoryID: number;
    ItemCategory: string;
    SubCategoryID: number | null;
    ItemSubCategory: string | null;
    ItemGroupID: number | null;
    ItemGroup: string | null;
    StoreID: number;
    Store: string;
    UnitID: number;
    Unit: string;
    OpStkIN: number;
    OpStkOUT: number;
    OpStk: number;
    StkIN: number;
    StkOUT: number;
    CurrentStk: number;
    Stock: number;
    StockTypeID: number;
    TypeName: string;
}

// Rows differ per report, so the grid can build its columns from the response keys.
export type InventoryReportRow = Record<string, any>;

export interface InventoryReportParams {
    fromDate: string; // yyyy-mm-dd
    toDate: string; // yyyy-mm-dd
    itemId: number; // 0 = all items
    itemTypeId: number;
    categoryId: number;
    itemGroupId: number;
    subCategoryId: number;
    specId: number;
    storeId: number;
    /** Legacy scope.showAllItems (only used by Stock Summary) */
    showZeroStock: boolean;
}

export interface InventoryReportColumn {
    key: string; // response key
    name: string; // grid header
}

export interface InventoryReportConfig {
    value: string;
    label: string;
    /** Columns to show (key + header), used before rows load and to hide ID columns */
    columns?: InventoryReportColumn[];
    /**
     * Builds the spUrl for GET Utils/GetReportData?spUrl=...
     * Reports without it are listed in the dropdown but not connected yet.
     */
    buildSpUrl?: (p: InventoryReportParams) => string;
}

export interface FetchInventoryItemsParams {
    searchStr?: string; // empty string returns the full item list
    companyId?: number;
    finYearId?: number;
}

export interface FetchInventoryReportParams {
    report: string; // InventoryReportConfig.value
    fromDate: string; // yyyy-mm-dd
    toDate: string; // yyyy-mm-dd
    itemId?: number | string; // 0 / empty = all items
    itemTypeId?: number | string;
    categoryId?: number | string;
    itemGroupId?: number | string;
    subCategoryId?: number | string;
    specId?: number | string;
    storeId?: number | string;
    showZeroStock?: boolean;
    companyId?: number;
    finYearId?: number;
}

// ─── spUrl builders ───────────────────────────────────────────────────────────
// Format: "<SpName> arg1 ,arg2 ,..." with dates quoted as 'from', 'to'.
// SP names and argument orders are taken from the legacy
// ctrlStockReportHandler.showReport (each report uses its own order).

/** 'from', 'to' */
const dates = (p: InventoryReportParams) => `'${p.fromDate}', '${p.toDate}'`;

/** Item, Spec, ItemType, Category, ItemGroup, Store */
const itemFirst = (p: InventoryReportParams) =>
    [p.itemId, p.specId, p.itemTypeId, p.categoryId, p.itemGroupId, p.storeId].join(" ,");

/** ItemType, Category, ItemGroup, Item, Spec, Store */
const typeFirst = (p: InventoryReportParams) =>
    [p.itemTypeId, p.categoryId, p.itemGroupId, p.itemId, p.specId, p.storeId].join(" ,");

/** <sp> item ,spec ,type ,cat ,group ,store ,'from', 'to' */
const itemFirstAndDates = (sp: string) => (p: InventoryReportParams) =>
    `${sp} ${itemFirst(p)} ,${dates(p)}`;

/** <sp> 'from', 'to' */
const datesOnly = (sp: string) => (p: InventoryReportParams) => `${sp} ${dates(p)}`;

// ─── Report catalogue (Select Report dropdown) ────────────────────────────────

export const INVENTORY_REPORTS: InventoryReportConfig[] = [
    {
        value: "StockSummary",
        label: "Stock Summary",
        columns: [
            { key: "Store", name: "Store" },
            { key: "Item", name: "Item" },
            { key: "Specifications", name: "Spec" },
            { key: "ItemCategory", name: "Item Category" },
            { key: "ItemSubCategory", name: "Sub Category" },
            { key: "ItemGroup", name: "Item Group" },
            { key: "TypeName", name: "StockType" },
            { key: "Stock", name: "Stock" },
            { key: "StkOUT", name: "Consumption" },
            { key: "Unit", name: "Unit" },
        ],
        // StockSummary item ,spec ,type ,cat ,subCat ,group ,store ,showAllItems, 'from', 'to'
        buildSpUrl: (p) =>
            `StockSummary ${[
                p.itemId, p.specId, p.itemTypeId, p.categoryId, p.subCategoryId, p.itemGroupId,
                p.storeId,
            ].join(" ,")} ,${p.showZeroStock}, ${dates(p)}`,
    },
    {
        value: "StockLedgerSummary",
        label: "Stock Ledger Summary",
        columns: [
            { key: "ItemCategory", name: "Item Category" },
            { key: "SubCategoryName", name: "Sub Category Name" },
            { key: "ItemGroup", name: "Item Group" },
            { key: "Store", name: "Store" },
            { key: "Item", name: "Item" },
            { key: "Specifications", name: "Spec." },
            { key: "Unit", name: "Unit" },
            { key: "Rate", name: "Rate" },
            { key: "OpStk", name: "OpStk" },
            { key: "OpStkVal", name: "OpStk Val." },
            { key: "StkIN", name: "StockIn" },
            { key: "StkINVal", name: "StockIn Val." },
            { key: "StkOUT", name: "StockOut" },
            { key: "StkOUTVal", name: "StockOut Val." },
            { key: "Stock", name: "Current Stk" },
            { key: "StockVal", name: "ClStk Val." },
        ],
        buildSpUrl: itemFirstAndDates("GeneralStockLedger"),
    },
    {
        value: "CurrentStock",
        label: "Current Stock",
        columns: [
            { key: "Store", name: "Store" },
            { key: "ItemType", name: "Item Type" },
            { key: "StockType", name: "Stock Type" },
            { key: "ItemCategory", name: "Item Category" },
            { key: "Item", name: "Item" },
            { key: "Specifications", name: "Specifications" },
            { key: "Stock", name: "Stock" },
            { key: "Unit", name: "Unit" },
            { key: "Rate", name: "Rate" },
            { key: "Sqm", name: "Sqm" },
            { key: "Amount", name: "Amount" },
        ],
        // No dates: CurrentStock type ,cat ,group ,item ,spec ,store
        buildSpUrl: (p) => `CurrentStock ${typeFirst(p)}`,
    },
    {
        value: "BatchStockSummary",
        label: "Batch Stock Summary",
        columns: [
            { key: "Document", name: "Document" },
            { key: "DocumentNo", name: "Document No" },
            { key: "CustomerCode", name: "Customer Code" },
            { key: "Item", name: "Item" },
            { key: "Stock", name: "Stock" },
            { key: "Unit", name: "Unit" },
        ],
        // BatchStockSummary type ,cat ,group ,item ,spec ,store ,'from', 'to'
        buildSpUrl: (p) => `BatchStockSummary ${typeFirst(p)} ,${dates(p)}`,
    },
    {
        value: "OpeningStock",
        label: "Opening Stock",
        columns: [
            { key: "Store", name: "Store" },
            { key: "Item", name: "Item" },
            { key: "Specifications", name: "Specifications" },
            { key: "OpStockDate", name: "OpStockDate" },
            { key: "Stock", name: "Stock" },
            { key: "SqM", name: "Sqm" },
            { key: "TypeName", name: "TypeName" },
        ],
        // OpeningStock item ,spec ,store ,'from', 'to'
        buildSpUrl: (p) => `OpeningStock ${[p.itemId, p.specId, p.storeId].join(" ,")} ,${dates(p)}`,
    },
    {
        value: "StockValueReportItemWise",
        label: "Stock Value Report(ItemWise)",
        columns: [
            { key: "Item", name: "Item" },
            { key: "Specifications", name: "Specifications" },
            { key: "ItemCategory", name: "Category" },
            { key: "ItemSubCategory", name: "Subcategory" },
            { key: "ItemGroup", name: "ItemGroup" },
            { key: "StockType", name: "StockType" },
            { key: "Unit", name: "Unit" },
            { key: "Store", name: "Store" },
            { key: "Stock", name: "Stock" },
            { key: "Rate", name: "Rate" },
            { key: "Amount", name: "Amount" },
        ],
        buildSpUrl: itemFirstAndDates("StockValueDatewise"),
    },
    {
        value: "StockValueReportCategoryWise",
        label: "Stock Value Report(CategoryWise)",
        columns: [
            { key: "ItemCategory", name: "ItemCategory" },
            { key: "Stock", name: "Quantity" },
            { key: "StockValue", name: "Amount" },
        ],
        buildSpUrl: itemFirstAndDates("StockValueCategorywise"),
    },
    {
        value: "MaterialIssueDetails",
        label: "Material issue Details",
        columns: [
            { key: "DocumentName", name: "Document" },
            { key: "MaterialIssueNo", name: "MaterialIssue No" },
            { key: "MaterialIssueDate", name: "MaterialIssue Date" },
            { key: "tostore", name: "To Store" },
            { key: "fromstore", name: "From Store" },
            { key: "ItemName", name: "Item" },
            { key: "Spec", name: "Specifications" },
            { key: "ItemUnitName", name: "Unit" },
            { key: "RequestedQty", name: "Requested Qty" },
            { key: "IssuedQty", name: "Issued Qty" },
            { key: "status", name: "Status" },
            { key: "Approvedby", name: "Approved by" },
            { key: "ApprovedDate", name: "Approved Date" },
            { key: "Remarks", name: "Remarks" },
        ],
        // Dates only: the other filters are ignored by this report
        buildSpUrl: datesOnly("rptMaterialIssueGeneral"),
    },
    {
        value: "PhysicalStockEntries",
        label: "Physical Stock Entries",
        columns: [
            { key: "PhysicalStockDate", name: "Date" },
            { key: "PhysicalStockNo", name: "Doc. No" },
            { key: "ItemName", name: "Item" },
            { key: "Spec", name: "Spec" },
            { key: "ExistingStock", name: "Existing Stock" },
            { key: "UpdatedStock", name: "Updated Stock" },
            { key: "Status", name: "Status" },
            { key: "DoneBy", name: "Done By" },
        ],
        // Dates only: the other filters are ignored by this report
        buildSpUrl: datesOnly("RptPhysicalStockDetails"),
    },
    {
        value: "DamagedStockValueReportItemWise",
        label: "Damaged Stock Value Report(ItemWise)",
        columns: [
            { key: "Item", name: "Item" },
            { key: "Specifications", name: "Specifications" },
            { key: "ItemType", name: "ItemType" },
            { key: "ItemCategory", name: "ItemCategory" },
            { key: "ItemGroup", name: "ItemGroup" },
            { key: "StockType", name: "StockType" },
            { key: "Unit", name: "Unit" },
            { key: "Store", name: "Store" },
            { key: "Stock", name: "Stock" },
            { key: "Rate", name: "Rate" },
            { key: "Amount", name: "Amount" },
        ],
        buildSpUrl: itemFirstAndDates("DamagedStockValueDatewise"),
    },
    {
        value: "IdleStock",
        label: "Idle Stock",
        columns: [
            { key: "ItemName", name: "Item" },
            { key: "Spec", name: "Specifications" },
            { key: "CategoryName", name: "Category" },
            { key: "SubCategoryName", name: "Subcategory" },
            { key: "CurrentQuantity", name: "Quantity" },
            { key: "Storename", name: "Store" },
            { key: "LastActivityOn", name: "Last Activity On" },
            { key: "IdleDays", name: "Idle Days" },
        ],
        // GetIdleStock 'to', item   (only the To date and Item are used)
        buildSpUrl: (p) => `GetIdleStock '${p.toDate}', ${p.itemId}`,
    },
];

// ─── State ────────────────────────────────────────────────────────────────────

export interface InventoryReportState {
    inventoryReportList: InventoryReportRow[];
    inventoryReportLoading: boolean;
    inventoryReportError: string | null;

    inventoryItems: InventoryItem[];
    inventoryItemsLoading: boolean;
    inventoryItemsError: string | null;
    /** requestId of the latest item search; older responses are ignored */
    inventoryItemsRequestId: string | null;

    /** Legacy scope.entity.ItemID / ItemName (0 = all items) */
    selectedItemId: number;
    selectedItemName: string;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: InventoryReportState = {
    inventoryReportList: [],
    inventoryReportLoading: false,
    inventoryReportError: null,

    inventoryItems: [],
    inventoryItemsLoading: false,
    inventoryItemsError: null,
    inventoryItemsRequestId: null,

    selectedItemId: 0,
    selectedItemName: "",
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
export const fetchInventoryItems = createAsyncThunk<
    InventoryItem[],
    FetchInventoryItemsParams | void,
    { state: RootState; rejectValue: string }
>("inventoryReport/fetchInventoryItems", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/Item/GetItemBySearch`);
        url.searchParams.set("searchStr", params?.searchStr ?? "");

        return await apiGet<InventoryItem>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Report grid: Utils/GetReportData?spUrl=<per-report stored procedure call> */
export const fetchInventoryReport = createAsyncThunk<
    InventoryReportRow[],
    FetchInventoryReportParams,
    { state: RootState; rejectValue: string }
>("inventoryReport/fetchInventoryReport", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const config = INVENTORY_REPORTS.find((r) => r.value === params.report);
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
                subCategoryId: toId(params.subCategoryId),
                specId: toId(params.specId),
                storeId: toId(params.storeId),
                showZeroStock: params.showZeroStock ?? false,
            })
        );

        return await apiGet<InventoryReportRow>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

// ─── Slice ────────────────────────────────────────────────────────────────────

const inventoryReportSlice = createSlice({
    name: "inventoryReport",
    initialState,
    reducers: {
        clearInventoryReport(state) {
            state.inventoryReportList = [];
            state.inventoryReportLoading = false;
            state.inventoryReportError = null;
        },
        // Legacy setItem: user picked a suggestion
        setInventoryItem(state, action: PayloadAction<InventoryItem>) {
            state.selectedItemId = toId(action.payload.ItemID);
            state.selectedItemName = action.payload.ItemName;
        },
        // Legacy resetItem / Reset: field cleared
        resetInventoryItem(state) {
            state.selectedItemId = 0;
            state.selectedItemName = "";
        },
    },
    extraReducers: (builder) => {
        builder
            // Report
            .addCase(fetchInventoryReport.pending, (state) => {
                state.inventoryReportLoading = true;
                state.inventoryReportError = null;
            })
            .addCase(fetchInventoryReport.fulfilled, (state, action) => {
                state.inventoryReportLoading = false;
                state.inventoryReportList = action.payload;
            })
            .addCase(fetchInventoryReport.rejected, (state, action) => {
                state.inventoryReportLoading = false;
                state.inventoryReportError = action.payload ?? "Unknown error";
            })
            // Items
            .addCase(fetchInventoryItems.pending, (state, action) => {
                state.inventoryItemsRequestId = action.meta.requestId;
                state.inventoryItemsLoading = true;
                state.inventoryItemsError = null;
            })
            .addCase(fetchInventoryItems.fulfilled, (state, action) => {
                // Typeahead fires per keystroke: drop responses of superseded searches
                if (state.inventoryItemsRequestId !== action.meta.requestId) return;
                state.inventoryItemsLoading = false;
                state.inventoryItems = action.payload;
            })
            .addCase(fetchInventoryItems.rejected, (state, action) => {
                if (state.inventoryItemsRequestId !== action.meta.requestId) return;
                state.inventoryItemsLoading = false;
                state.inventoryItemsError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearInventoryReport, setInventoryItem, resetInventoryItem } =
    inventoryReportSlice.actions;

export default inventoryReportSlice.reducer;
