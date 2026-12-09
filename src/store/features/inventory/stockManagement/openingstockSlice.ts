import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET ItemType/GetItemTypeStartWith?startWith=<text>
export interface OpeningStockItemType {
    ItemType: string;
    ItemTypeID: number;
}

// GET ItemCategory/GetItemCategorysStartWith/?startWith=<text>
export interface OpeningStockCategory {
    CategoryName: string;
    CategoryID: number;
}

// GET ItemGroup/GetItemGroupStartWith?startWith=<text>
// NOTE: the API returns "ItemGroupId" (lowercase d) here.
export interface OpeningStockItemGroup {
    ItemGroupName: string;
    ItemGroupId: number;
}

// GET Store/GetStoreStartWith?startWith=<text>
export interface OpeningStockStore {
    StoreName: string;
    StoreID: number;
    CompanyStore: boolean | null;
}

// GET Store/GetDefaultStore
export interface OpeningStockDefaultStore {
    StoreName: string;
    StoreID: number;
}

// GET Item/GetItemDetailsForOpeningStock?itemCategoryID=&itemGroupID=&itemTypeID=&searchStr=
// Response body was empty in the sample, so the shape follows the item master
// fields; any extra keys the API returns are still kept via the index signature.
export interface OpeningStockItem {
    ItemID: number;
    ItemCode: string | null;
    ItemName: string;
    Hsn?: string | null;
    PurchaseRate?: number | null;
    Description?: string | null;
    CategoryID?: number | null;
    CategoryName?: string | null;
    ItemGroupID?: number | null;
    ItemGroupName?: string | null;
    SubCategoryID?: number | null;
    SubCategoryName?: string | null;
    ItemTypeID?: number | null;
    ItemType?: string | null;
    StockTypeID?: number | null;
    PurchaseUnitID?: number | null;
    PurchaseUnit?: string | null;
    SalesUnitID?: number | null;
    SalesUnit?: string | null;
    PurchaseUnitMultiplier?: number | null;
    UnitMultiplier?: number | null;
    HeadID?: number | null;
    [key: string]: any;
}

interface BaseParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchStartWithParams extends BaseParams {
    startWith?: string; // empty string returns the full list
}

export interface FetchOpeningStockItemsParams extends BaseParams {
    itemCategoryId?: number | string; // 0 / empty = all
    itemGroupId?: number | string; // 0 / empty = all
    itemTypeId?: number | string; // 0 / empty = all
    searchStr?: string;
}

// GET OpeningStock/GetOpeningStockDetails?StoreID=&ItemTypeID=&ItemGroupID=&ItemID=&CategoryID=&StockTypeID=&rowsPerPage=&currentPage=&SearchFor=
// NOTE: this API returns "ItemId" (lowercase d), unlike ItemID elsewhere.
export interface OpeningStockDetail {
    ItemId: number;
    ItemName: string;
    ItemCode: string | null;
    BatchId: number | null;
    BatchNo: string | null;
    Barcode: string | null;
    StockTypeID: number | null;
    UnitMultiplier: number | null;
    PurchaseUnitID: number | null;
    PurchaseUnit: string | null;
    OpStock: number | null;
    OpeningStkID: number | null;
    StoreID: number | null;
    SalesRate: number | null;
    PurchaseRate: number | null;
    SpecID: number | null;
    Spec: string | null;
    TotalRowCount: number;
}

export interface FetchOpeningStockDetailsParams extends BaseParams {
    storeId?: number | string; // 0 / empty = all
    itemTypeId?: number | string;
    itemGroupId?: number | string;
    itemId?: number | string;
    categoryId?: number | string;
    stockTypeId?: number | string; // omitted from the request when empty
    rowsPerPage?: number; // default 25
    currentPage?: number; // default 1
    searchFor?: string;
}

export interface OpeningStockDetailsResult {
    rows: OpeningStockDetail[];
    totalRowCount: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface OpeningStockState {
    productItemTypeId: number | null;
    productItemTypeLoading: boolean;
    productItemTypeError: string | null;

    defaultStore: OpeningStockDefaultStore | null;
    defaultStoreLoading: boolean;
    defaultStoreError: string | null;

    itemTypes: OpeningStockItemType[];
    itemTypesLoading: boolean;
    itemTypesError: string | null;

    categories: OpeningStockCategory[];
    categoriesLoading: boolean;
    categoriesError: string | null;

    itemGroups: OpeningStockItemGroup[];
    itemGroupsLoading: boolean;
    itemGroupsError: string | null;

    stores: OpeningStockStore[];
    storesLoading: boolean;
    storesError: string | null;

    items: OpeningStockItem[];
    itemsLoading: boolean;
    itemsError: string | null;

    openingStockList: OpeningStockDetail[];
    openingStockTotalRows: number;
    openingStockLoading: boolean;
    openingStockError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: OpeningStockState = {
    productItemTypeId: null,
    productItemTypeLoading: false,
    productItemTypeError: null,

    defaultStore: null,
    defaultStoreLoading: false,
    defaultStoreError: null,

    itemTypes: [],
    itemTypesLoading: false,
    itemTypesError: null,

    categories: [],
    categoriesLoading: false,
    categoriesError: null,

    itemGroups: [],
    itemGroupsLoading: false,
    itemGroupsError: null,

    stores: [],
    storesLoading: false,
    storesError: null,

    items: [],
    itemsLoading: false,
    itemsError: null,

    openingStockList: [],
    openingStockTotalRows: 0,
    openingStockLoading: false,
    openingStockError: null,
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

/** Any ID that is empty, NaN or <= 0 becomes 0 (= "all") */
const toId = (value?: number | string | null): number => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * GET helper. These endpoints are inconsistent: some return the
 * { Server: { Success, Message, Data } } envelope (GetStoreStartWith, item
 * details) while others return the payload directly (item type, category,
 * group, default store, product item type). Handle both.
 */
const apiGet = async <T>(
    url: URL,
    token: string,
    companyId: number,
    finYearId: number
): Promise<T> => {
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

    // Some endpoints may return an empty body
    const text = await response.text();
    if (!text) return null as T;

    const json = JSON.parse(text);

    if (json?.Server) {
        if (!json.Server.Success) {
            throw new Error(json.Server.Message ?? "API returned failure");
        }
        return json.Server.Data as T;
    }

    return json as T;
};

/** List variant: always resolves to an array */
const apiGetList = async <T>(
    url: URL,
    token: string,
    companyId: number,
    finYearId: number
): Promise<T[]> => {
    const data = await apiGet<T[] | null>(url, token, companyId, finYearId);
    return Array.isArray(data) ? data : [];
};

type ThunkConfig = { state: RootState; rejectValue: string };

// ─── Thunks ───────────────────────────────────────────────────────────────────

/** CommonUtility/GetProudctItemType (sic) — returns a single ID, e.g. 1 */
export const fetchProductItemType = createAsyncThunk<
    number | null,
    BaseParams | void,
    ThunkConfig
>("openingStock/fetchProductItemType", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/CommonUtility/GetProudctItemType`);
        const data = await apiGet<number | string | null>(url, token, companyId, finYearId);
        const id = Number(data);
        return data === null || !Number.isFinite(id) ? null : id;
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Store/GetDefaultStore — returns an array, first entry is the default */
export const fetchDefaultStore = createAsyncThunk<
    OpeningStockDefaultStore | null,
    BaseParams | void,
    ThunkConfig
>("openingStock/fetchDefaultStore", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/Store/GetDefaultStore`);
        const list = await apiGetList<OpeningStockDefaultStore>(url, token, companyId, finYearId);
        return list[0] ?? null;
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Item Type dropdown: ItemType/GetItemTypeStartWith?startWith= */
export const fetchOpeningStockItemTypes = createAsyncThunk<
    OpeningStockItemType[],
    FetchStartWithParams | void,
    ThunkConfig
>("openingStock/fetchItemTypes", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/ItemType/GetItemTypeStartWith`);
        url.searchParams.set("startWith", params?.startWith ?? "");

        return await apiGetList<OpeningStockItemType>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Category dropdown: ItemCategory/GetItemCategorysStartWith/?startWith= */
export const fetchOpeningStockCategories = createAsyncThunk<
    OpeningStockCategory[],
    FetchStartWithParams | void,
    ThunkConfig
>("openingStock/fetchCategories", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        // Trailing slash before the query string is intentional (matches the API route)
        const url = new URL(`${BASE_URL}/ItemCategory/GetItemCategorysStartWith/`);
        url.searchParams.set("startWith", params?.startWith ?? "");

        return await apiGetList<OpeningStockCategory>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Item Group dropdown: ItemGroup/GetItemGroupStartWith?startWith= */
export const fetchOpeningStockItemGroups = createAsyncThunk<
    OpeningStockItemGroup[],
    FetchStartWithParams | void,
    ThunkConfig
>("openingStock/fetchItemGroups", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/ItemGroup/GetItemGroupStartWith`);
        url.searchParams.set("startWith", params?.startWith ?? "");

        return await apiGetList<OpeningStockItemGroup>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Store dropdown: Store/GetStoreStartWith?startWith= */
export const fetchOpeningStockStores = createAsyncThunk<
    OpeningStockStore[],
    FetchStartWithParams | void,
    ThunkConfig
>("openingStock/fetchStores", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/Store/GetStoreStartWith`);
        url.searchParams.set("startWith", params?.startWith ?? "");

        return await apiGetList<OpeningStockStore>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Opening stock grid: Item/GetItemDetailsForOpeningStock?itemCategoryID=&itemGroupID=&itemTypeID=&searchStr= */
export const fetchOpeningStockItems = createAsyncThunk<
    OpeningStockItem[],
    FetchOpeningStockItemsParams | void,
    ThunkConfig
>("openingStock/fetchItems", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/Item/GetItemDetailsForOpeningStock`);
        url.searchParams.set("itemCategoryID", String(toId(params?.itemCategoryId)));
        url.searchParams.set("itemGroupID", String(toId(params?.itemGroupId)));
        url.searchParams.set("itemTypeID", String(toId(params?.itemTypeId)));
        url.searchParams.set("searchStr", params?.searchStr ?? "");

        return await apiGetList<OpeningStockItem>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Opening stock table (paginated): OpeningStock/GetOpeningStockDetails */
export const fetchOpeningStockDetails = createAsyncThunk<
    OpeningStockDetailsResult,
    FetchOpeningStockDetailsParams | void,
    ThunkConfig
>("openingStock/fetchDetails", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/OpeningStock/GetOpeningStockDetails`);
        url.searchParams.set("StoreID", String(toId(params?.storeId)));
        url.searchParams.set("ItemTypeID", String(toId(params?.itemTypeId)));
        url.searchParams.set("ItemGroupID", String(toId(params?.itemGroupId)));
        url.searchParams.set("ItemID", String(toId(params?.itemId)));
        url.searchParams.set("CategoryID", String(toId(params?.categoryId)));
        // Only send StockTypeID when a real value is given (never the string "undefined")
        const stockTypeId = toId(params?.stockTypeId);
        if (stockTypeId > 0) url.searchParams.set("StockTypeID", String(stockTypeId));
        url.searchParams.set("rowsPerPage", String(params?.rowsPerPage ?? 25));
        url.searchParams.set("currentPage", String(params?.currentPage ?? 1));
        url.searchParams.set("SearchFor", params?.searchFor ?? "");

        const rows = await apiGetList<OpeningStockDetail>(url, token, companyId, finYearId);
        return { rows, totalRowCount: rows[0]?.TotalRowCount ?? 0 };
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

// ─── Slice ────────────────────────────────────────────────────────────────────

const openingStockSlice = createSlice({
    name: "openingStock",
    initialState,
    reducers: {
        clearOpeningStockItems(state) {
            state.items = [];
            state.itemsLoading = false;
            state.itemsError = null;
        },
        clearOpeningStockDetails(state) {
            state.openingStockList = [];
            state.openingStockTotalRows = 0;
            state.openingStockLoading = false;
            state.openingStockError = null;
        },
    },
    extraReducers: (builder) => {
        builder
            // Product item type
            .addCase(fetchProductItemType.pending, (state) => {
                state.productItemTypeLoading = true;
                state.productItemTypeError = null;
            })
            .addCase(fetchProductItemType.fulfilled, (state, action) => {
                state.productItemTypeLoading = false;
                state.productItemTypeId = action.payload;
            })
            .addCase(fetchProductItemType.rejected, (state, action) => {
                state.productItemTypeLoading = false;
                state.productItemTypeError = action.payload ?? "Unknown error";
            })
            // Default store
            .addCase(fetchDefaultStore.pending, (state) => {
                state.defaultStoreLoading = true;
                state.defaultStoreError = null;
            })
            .addCase(fetchDefaultStore.fulfilled, (state, action) => {
                state.defaultStoreLoading = false;
                state.defaultStore = action.payload;
            })
            .addCase(fetchDefaultStore.rejected, (state, action) => {
                state.defaultStoreLoading = false;
                state.defaultStoreError = action.payload ?? "Unknown error";
            })
            // Item types
            .addCase(fetchOpeningStockItemTypes.pending, (state) => {
                state.itemTypesLoading = true;
                state.itemTypesError = null;
            })
            .addCase(fetchOpeningStockItemTypes.fulfilled, (state, action) => {
                state.itemTypesLoading = false;
                state.itemTypes = action.payload;
            })
            .addCase(fetchOpeningStockItemTypes.rejected, (state, action) => {
                state.itemTypesLoading = false;
                state.itemTypesError = action.payload ?? "Unknown error";
            })
            // Categories
            .addCase(fetchOpeningStockCategories.pending, (state) => {
                state.categoriesLoading = true;
                state.categoriesError = null;
            })
            .addCase(fetchOpeningStockCategories.fulfilled, (state, action) => {
                state.categoriesLoading = false;
                state.categories = action.payload;
            })
            .addCase(fetchOpeningStockCategories.rejected, (state, action) => {
                state.categoriesLoading = false;
                state.categoriesError = action.payload ?? "Unknown error";
            })
            // Item groups
            .addCase(fetchOpeningStockItemGroups.pending, (state) => {
                state.itemGroupsLoading = true;
                state.itemGroupsError = null;
            })
            .addCase(fetchOpeningStockItemGroups.fulfilled, (state, action) => {
                state.itemGroupsLoading = false;
                state.itemGroups = action.payload;
            })
            .addCase(fetchOpeningStockItemGroups.rejected, (state, action) => {
                state.itemGroupsLoading = false;
                state.itemGroupsError = action.payload ?? "Unknown error";
            })
            // Stores
            .addCase(fetchOpeningStockStores.pending, (state) => {
                state.storesLoading = true;
                state.storesError = null;
            })
            .addCase(fetchOpeningStockStores.fulfilled, (state, action) => {
                state.storesLoading = false;
                state.stores = action.payload;
            })
            .addCase(fetchOpeningStockStores.rejected, (state, action) => {
                state.storesLoading = false;
                state.storesError = action.payload ?? "Unknown error";
            })
            // Items
            .addCase(fetchOpeningStockItems.pending, (state) => {
                state.itemsLoading = true;
                state.itemsError = null;
            })
            .addCase(fetchOpeningStockItems.fulfilled, (state, action) => {
                state.itemsLoading = false;
                state.items = action.payload;
            })
            .addCase(fetchOpeningStockItems.rejected, (state, action) => {
                state.itemsLoading = false;
                state.itemsError = action.payload ?? "Unknown error";
            })
            // Opening stock details
            .addCase(fetchOpeningStockDetails.pending, (state) => {
                state.openingStockLoading = true;
                state.openingStockError = null;
            })
            .addCase(fetchOpeningStockDetails.fulfilled, (state, action) => {
                state.openingStockLoading = false;
                state.openingStockList = action.payload.rows;
                state.openingStockTotalRows = action.payload.totalRowCount;
            })
            .addCase(fetchOpeningStockDetails.rejected, (state, action) => {
                state.openingStockLoading = false;
                state.openingStockError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearOpeningStockItems, clearOpeningStockDetails } = openingStockSlice.actions;

export default openingStockSlice.reducer;
