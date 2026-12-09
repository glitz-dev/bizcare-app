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

// GET /ItemGroup/GetItemGroupList?currentPage=&rowsPerPage=&searchStr=
// Server envelope response; the list lives in Server.Data
export interface ItemGroupListItem {
    ItemGroupID: number;
    ItemGroupName: string;
    Default: boolean | null;       // can be null
    IsInventory: boolean | null;   // can be null
    Active: string;                // "Active" | "Inactive"
    TotalRowCount: number;         // total rows matching the search (for server-side paging)
}

// GET /ItemGroup/GetItemGroupById?itemgroupId=
// Server envelope response; Server.Data is the single record (an object, not an array).
// Note: Active is a boolean here (the list endpoint returns "Active" | "Inactive")
export interface ItemGroupDetail {
    ItemGroupID: number;
    ItemGroupName: string;
    CompanyID: number;
    BranchID: number;
    FinYearID: number;
    Status: boolean;
    UserID: number;
    EntryDate: string | null;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    Default: boolean | null;
    IsInventory: boolean | null;
    ItemGroupGUID: string;
    Common: boolean;
    Active: boolean;
}

// POST /ItemGroup/SaveChanges — request body
// Create: just the fields below. Update: the full record from GetItemGroupById with the
// edited fields overridden (the API takes the whole record, including ItemGroupID).
export interface SaveItemGroupPayload extends Partial<ItemGroupDetail> {
    ItemGroupName: string;
    Default: boolean;
    IsInventory: boolean;
    Active: boolean;
    Common: boolean;
}

// POST /ItemGroup/SaveChanges — Server envelope response;
// Server.Data is the saved ItemGroupID (e.g. 84)
export interface SaveItemGroupResult {
    itemGroupId: number | null;
    message: string | null;
}

// POST /ItemGroup/DeleteItemGroup?id=&ModUserID= — no request body
export interface DeleteItemGroupResult {
    itemGroupId: number;           // the id that was deleted (used to drop it from the list)
    message: string | null;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchItemGroupsParams {
    currentPage?: number;          // default 1
    rowsPerPage?: number;          // default 25
    searchStr?: string;            // default "" (returns all item groups)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface SaveItemGroupParams {
    itemGroup: SaveItemGroupPayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchItemGroupByIdParams {
    id: number;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface DeleteItemGroupParams {
    id: number;
    modUserId?: number;            // optional override — defaults to auth state's user id
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ItemGroupState {
    itemGroupList: ItemGroupListItem[];
    itemGroupListLoading: boolean;
    itemGroupListError: string | null;
    itemGroupListCurrentPage: number;
    itemGroupListRowsPerPage: number;
    itemGroupListSearchStr: string;
    itemGroupListTotalCount: number;

    saveItemGroupLoading: boolean;
    saveItemGroupError: string | null;
    saveItemGroupSuccessMessage: string | null;
    savedItemGroupId: number | null;

    selectedItemGroup: ItemGroupDetail | null;   // result of GetItemGroupById
    selectedItemGroupLoading: boolean;
    selectedItemGroupError: string | null;

    deleteItemGroupLoading: boolean;
    deleteItemGroupError: string | null;
    deleteItemGroupSuccessMessage: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ItemGroupState = {
    itemGroupList: [],
    itemGroupListLoading: false,
    itemGroupListError: null,
    itemGroupListCurrentPage: 1,
    itemGroupListRowsPerPage: 25,
    itemGroupListSearchStr: "",
    itemGroupListTotalCount: 0,

    saveItemGroupLoading: false,
    saveItemGroupError: null,
    saveItemGroupSuccessMessage: null,
    savedItemGroupId: null,

    selectedItemGroup: null,
    selectedItemGroupLoading: false,
    selectedItemGroupError: null,

    deleteItemGroupLoading: false,
    deleteItemGroupError: null,
    deleteItemGroupSuccessMessage: null,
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

const getUserId = (state: RootState): number => {
    const authState = state as RootState;
    const userId =
        (authState.auth as any)?.userData?.userId ??
        (authState.auth as any)?.userData?.UserID ??
        localStorage.getItem("userId");
    return userId ? Number(userId) : 1;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetItemGroupList — Server envelope response; the list lives in Server.Data
export const fetchItemGroups = createAsyncThunk<
    {
        data: ItemGroupListItem[];
        currentPage: number;
        rowsPerPage: number;
        searchStr: string;
        totalCount: number;
    },
    FetchItemGroupsParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemGroup/fetchItemGroups",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const currentPage = params?.currentPage ?? 1;
        const rowsPerPage = params?.rowsPerPage ?? 25;
        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemGroup/GetItemGroupList?currentPage=${currentPage}&rowsPerPage=${rowsPerPage}&searchStr=${encodeURIComponent(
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

            const json: ServerEnvelope<ItemGroupListItem[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item groups");
            }

            const data = json.Server.Data ?? [];

            return {
                data,
                currentPage,
                rowsPerPage,
                searchStr,
                totalCount: data[0]?.TotalRowCount ?? 0,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. SaveChanges (POST) — Server envelope response; Server.Data is the saved ItemGroupID
export const saveItemGroup = createAsyncThunk<
    SaveItemGroupResult,
    SaveItemGroupParams,
    { state: RootState; rejectValue: string }
>(
    "itemGroup/saveItemGroup",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemGroup/SaveChanges`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.itemGroup),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerEnvelope<number | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to save item group");
            }

            return {
                itemGroupId: json.Server.Data ?? null,
                message: json.Server.Message ?? null,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. GetItemGroupById — Server envelope response; Server.Data is a single object
export const fetchItemGroupById = createAsyncThunk<
    ItemGroupDetail,
    FetchItemGroupByIdParams,
    { state: RootState; rejectValue: string }
>(
    "itemGroup/fetchItemGroupById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemGroup/GetItemGroupById?itemgroupId=${params.id}`;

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

            const json: ServerEnvelope<ItemGroupDetail | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item group");
            }

            if (!json.Server.Data) throw new Error("Item group not found");

            return json.Server.Data;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. DeleteItemGroup (POST, id + ModUserID in the query string, no body) — Server envelope response
export const deleteItemGroup = createAsyncThunk<
    DeleteItemGroupResult,
    DeleteItemGroupParams,
    { state: RootState; rejectValue: string }
>(
    "itemGroup/deleteItemGroup",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());
        const modUserId = params.modUserId ?? getUserId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemGroup/DeleteItemGroup?id=${params.id}&ModUserID=${modUserId}`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // This endpoint can answer with a bare value (e.g. 0) instead of the Server envelope,
            // so read it as text and only enforce Success when an envelope is actually present
            const text = await response.text();
            let json: Partial<ServerEnvelope<unknown>> | null = null;
            try {
                json = text ? JSON.parse(text) : null;
            } catch {
                json = null;
            }

            if (json && typeof json === "object" && json.Server && json.Server.Success === false) {
                throw new Error(json.Server.Message || "Failed to delete item group");
            }

            return {
                itemGroupId: params.id,
                message: (json && typeof json === "object" && json.Server?.Message) || null,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const itemGroupSlice = createSlice({
    name: "itemGroup",
    initialState,
    reducers: {
        clearItemGroupList(state) {
            state.itemGroupList = [];
            state.itemGroupListError = null;
            state.itemGroupListTotalCount = 0;
        },
        clearSaveItemGroupStatus(state) {
            state.saveItemGroupLoading = false;
            state.saveItemGroupError = null;
            state.saveItemGroupSuccessMessage = null;
            state.savedItemGroupId = null;
        },
        clearSelectedItemGroup(state) {
            state.selectedItemGroup = null;
            state.selectedItemGroupLoading = false;
            state.selectedItemGroupError = null;
        },
        clearDeleteItemGroupStatus(state) {
            state.deleteItemGroupLoading = false;
            state.deleteItemGroupError = null;
            state.deleteItemGroupSuccessMessage = null;
        },
        resetItemGroup() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetItemGroupList
            .addCase(fetchItemGroups.pending, (state) => {
                state.itemGroupListLoading = true;
                state.itemGroupListError = null;
            })
            .addCase(fetchItemGroups.fulfilled, (state, action) => {
                state.itemGroupListLoading = false;
                state.itemGroupList = action.payload.data;
                state.itemGroupListCurrentPage = action.payload.currentPage;
                state.itemGroupListRowsPerPage = action.payload.rowsPerPage;
                state.itemGroupListSearchStr = action.payload.searchStr;
                state.itemGroupListTotalCount = action.payload.totalCount;
            })
            .addCase(fetchItemGroups.rejected, (state, action) => {
                state.itemGroupListLoading = false;
                state.itemGroupListError = action.payload ?? "Unknown error";
            })
            // SaveChanges
            .addCase(saveItemGroup.pending, (state) => {
                state.saveItemGroupLoading = true;
                state.saveItemGroupError = null;
                state.saveItemGroupSuccessMessage = null;
                state.savedItemGroupId = null;
            })
            .addCase(saveItemGroup.fulfilled, (state, action) => {
                state.saveItemGroupLoading = false;
                state.saveItemGroupSuccessMessage = action.payload.message;
                state.savedItemGroupId = action.payload.itemGroupId;
            })
            .addCase(saveItemGroup.rejected, (state, action) => {
                state.saveItemGroupLoading = false;
                state.saveItemGroupError = action.payload ?? "Unknown error";
            })
            // GetItemGroupById
            .addCase(fetchItemGroupById.pending, (state) => {
                state.selectedItemGroupLoading = true;
                state.selectedItemGroupError = null;
                state.selectedItemGroup = null;
            })
            .addCase(fetchItemGroupById.fulfilled, (state, action) => {
                state.selectedItemGroupLoading = false;
                state.selectedItemGroup = action.payload;
            })
            .addCase(fetchItemGroupById.rejected, (state, action) => {
                state.selectedItemGroupLoading = false;
                state.selectedItemGroupError = action.payload ?? "Unknown error";
            })
            // DeleteItemGroup
            .addCase(deleteItemGroup.pending, (state) => {
                state.deleteItemGroupLoading = true;
                state.deleteItemGroupError = null;
                state.deleteItemGroupSuccessMessage = null;
            })
            .addCase(deleteItemGroup.fulfilled, (state, action) => {
                state.deleteItemGroupLoading = false;
                state.deleteItemGroupSuccessMessage = action.payload.message;
                // Instant UI removal — drop the deleted row from the list
                const before = state.itemGroupList.length;
                state.itemGroupList = state.itemGroupList.filter(
                    (g) => g.ItemGroupID !== action.payload.itemGroupId
                );
                if (state.itemGroupList.length < before) {
                    state.itemGroupListTotalCount = Math.max(0, state.itemGroupListTotalCount - 1);
                }
            })
            .addCase(deleteItemGroup.rejected, (state, action) => {
                state.deleteItemGroupLoading = false;
                state.deleteItemGroupError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearItemGroupList,
    clearSaveItemGroupStatus,
    clearSelectedItemGroup,
    clearDeleteItemGroupStatus,
    resetItemGroup,
} = itemGroupSlice.actions;

export default itemGroupSlice.reducer;
