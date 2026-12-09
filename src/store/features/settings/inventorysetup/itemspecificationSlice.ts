import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// Shared Server envelope used by the endpoints in this slice
interface ServerEnvelope<T> {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: T;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /ItemSpecifications/GetItemSpecificationList?currentPage=&rowsPerPage=&searchStr=
// Server envelope response; the list lives in Server.Data.
// Note: the API currently returns every specification regardless of currentPage / rowsPerPage
export interface ItemSpecificationListItem {
    SpecID: number;
    Spec: string;                  // can carry leading / trailing spaces
    Active: string;                // "Active" | "Inactive"
}

// GET /Item/GetItemCodeBySearch?searchStr=
// Server envelope response; Server.Data is the matching item codes
export interface ItemCodeOption {
    ItemID: number;
    ItemCode: string;
}

// GET /Item/GetAllInventoryItems?searchStr=
// Server envelope response; Server.Data is the matching inventory items
export interface InventoryItemOption {
    ItemID: number;
    ItemName: string;
    ItemCode: string | null;       // can be null
    Description: string | null;    // can be null
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchItemSpecificationsParams {
    currentPage?: number;          // default 1
    rowsPerPage?: number;          // default 25
    searchStr?: string;            // default "" (returns all specifications)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface SearchItemsParams {
    searchStr?: string;            // default "" (returns the first matches)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ItemSpecificationState {
    itemSpecificationList: ItemSpecificationListItem[];
    itemSpecificationListLoading: boolean;
    itemSpecificationListError: string | null;
    itemSpecificationListCurrentPage: number;
    itemSpecificationListRowsPerPage: number;
    itemSpecificationListSearchStr: string;
    itemSpecificationListTotalCount: number;

    itemCodes: ItemCodeOption[];            // result of GetItemCodeBySearch
    itemCodesLoading: boolean;
    itemCodesError: string | null;
    itemCodesRequestId: string | null;      // latest request — older responses are ignored

    inventoryItems: InventoryItemOption[];  // result of GetAllInventoryItems
    inventoryItemsLoading: boolean;
    inventoryItemsError: string | null;
    inventoryItemsRequestId: string | null; // latest request — older responses are ignored
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ItemSpecificationState = {
    itemSpecificationList: [],
    itemSpecificationListLoading: false,
    itemSpecificationListError: null,
    itemSpecificationListCurrentPage: 1,
    itemSpecificationListRowsPerPage: 25,
    itemSpecificationListSearchStr: "",
    itemSpecificationListTotalCount: 0,

    itemCodes: [],
    itemCodesLoading: false,
    itemCodesError: null,
    itemCodesRequestId: null,

    inventoryItems: [],
    inventoryItemsLoading: false,
    inventoryItemsError: null,
    inventoryItemsRequestId: null,
};

// ─── Helper ───────────────────────────────────────────────────────────────────

const getCleanToken = (state: RootState): string | null => {
    const authState = state as RootState;
    let token = (authState.auth as any)?.userData?.token || localStorage.getItem("token");
    if (!token) return null;
    token = token.replace(/^Bearer\s+/i, "").trim();
    return token;
};

const getCompanyId = (state: RootState): number => {
    const authState = state as RootState;
    const companyId =
        (authState.auth as any)?.userData?.companyId ??
        (authState.auth as any)?.userData?.CompanyID ??
        localStorage.getItem("companyId");
    return companyId ? Number(companyId) : 1;
};

const getFinYearId = (state: RootState): number => {
    const authState = state as RootState;
    const finYearId =
        (authState.auth as any)?.userData?.finYearId ??
        (authState.auth as any)?.userData?.FinYearID ??
        localStorage.getItem("finYearId");
    return finYearId ? Number(finYearId) : 2;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetItemSpecificationList — Server envelope response; the list lives in Server.Data
export const fetchItemSpecifications = createAsyncThunk<
    {
        data: ItemSpecificationListItem[];
        currentPage: number;
        rowsPerPage: number;
        searchStr: string;
        totalCount: number;
    },
    FetchItemSpecificationsParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemSpecification/fetchItemSpecifications",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const currentPage = params?.currentPage ?? 1;
        const rowsPerPage = params?.rowsPerPage ?? 25;
        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemSpecifications/GetItemSpecificationList?currentPage=${currentPage}&rowsPerPage=${rowsPerPage}&searchStr=${encodeURIComponent(
                searchStr
            )}`;

            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerEnvelope<ItemSpecificationListItem[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item specifications");
            }

            const data = json.Server.Data ?? [];

            return {
                data,
                currentPage,
                rowsPerPage,
                searchStr,
                // the API returns the full list, so the count is the list length
                totalCount: data.length,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetItemCodeBySearch — Server envelope response; Server.Data is the matching item codes
export const fetchItemCodes = createAsyncThunk<
    ItemCodeOption[],
    SearchItemsParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemSpecification/fetchItemCodes",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetItemCodeBySearch?searchStr=${encodeURIComponent(
                searchStr
            )}`;

            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerEnvelope<ItemCodeOption[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item codes");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. GetAllInventoryItems — Server envelope response; Server.Data is the matching items
export const fetchInventoryItems = createAsyncThunk<
    InventoryItemOption[],
    SearchItemsParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemSpecification/fetchInventoryItems",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetAllInventoryItems?searchStr=${encodeURIComponent(
                searchStr
            )}`;

            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerEnvelope<InventoryItemOption[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load items");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const itemSpecificationSlice = createSlice({
    name: "itemSpecification",
    initialState,
    reducers: {
        clearItemSpecificationList(state) {
            state.itemSpecificationList = [];
            state.itemSpecificationListError = null;
            state.itemSpecificationListTotalCount = 0;
        },
        clearItemOptions(state) {
            state.itemCodes = [];
            state.itemCodesLoading = false;
            state.itemCodesError = null;
            state.itemCodesRequestId = null;
            state.inventoryItems = [];
            state.inventoryItemsLoading = false;
            state.inventoryItemsError = null;
            state.inventoryItemsRequestId = null;
        },
        resetItemSpecification() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetItemSpecificationList
            .addCase(fetchItemSpecifications.pending, (state) => {
                state.itemSpecificationListLoading = true;
                state.itemSpecificationListError = null;
            })
            .addCase(fetchItemSpecifications.fulfilled, (state, action) => {
                state.itemSpecificationListLoading = false;
                state.itemSpecificationList = action.payload.data;
                state.itemSpecificationListCurrentPage = action.payload.currentPage;
                state.itemSpecificationListRowsPerPage = action.payload.rowsPerPage;
                state.itemSpecificationListSearchStr = action.payload.searchStr;
                state.itemSpecificationListTotalCount = action.payload.totalCount;
            })
            .addCase(fetchItemSpecifications.rejected, (state, action) => {
                state.itemSpecificationListLoading = false;
                state.itemSpecificationListError = action.payload ?? "Unknown error";
            })
            // GetItemCodeBySearch
            .addCase(fetchItemCodes.pending, (state, action) => {
                state.itemCodesLoading = true;
                state.itemCodesError = null;
                state.itemCodesRequestId = action.meta.requestId;
            })
            .addCase(fetchItemCodes.fulfilled, (state, action) => {
                if (state.itemCodesRequestId !== action.meta.requestId) return;
                state.itemCodesLoading = false;
                state.itemCodes = action.payload;
            })
            .addCase(fetchItemCodes.rejected, (state, action) => {
                if (state.itemCodesRequestId !== action.meta.requestId) return;
                state.itemCodesLoading = false;
                state.itemCodesError = action.payload ?? "Unknown error";
            })
            // GetAllInventoryItems
            .addCase(fetchInventoryItems.pending, (state, action) => {
                state.inventoryItemsLoading = true;
                state.inventoryItemsError = null;
                state.inventoryItemsRequestId = action.meta.requestId;
            })
            .addCase(fetchInventoryItems.fulfilled, (state, action) => {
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

export const {
    clearItemSpecificationList,
    clearItemOptions,
    resetItemSpecification,
} = itemSpecificationSlice.actions;

export default itemSpecificationSlice.reducer;
