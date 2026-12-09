import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// Shared Server envelope used by most endpoints in this slice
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

// GET /ItemSubCategory/GetItemSubCategorys?rowsPerPage=&currentPage=&searchStr=
// Server envelope response; the list lives in Server.Data
export interface ItemSubCategoryListItem {
    SubCategoryID: number;
    SubCategoryName: string;
    SubCatDescription: string | null;
    CategoryID: number;
    CategoryName: string;
    Active: string;                // "Active" | "Inactive"
    TotalRowCount: number;         // total rows matching the search (for server-side paging)
}

// GET /ItemCategory/GetItemCategorysStartWith/?startWith=
// Returns a flat array (no Server envelope wrapper) — for the Category dropdown
export interface ItemCategoryOption {
    CategoryName: string;
    CategoryID: number;
}

// POST /ItemSubCategory/SaveChanges — request body
// (SubCategoryID is 0 when creating)
export interface SaveItemSubCategoryPayload {
    SubCategoryID: number;
    SubCategoryName: string;
    SubCatDescription: string;
    CategoryID: number;
    CategoryName: string;
    Active: boolean;
    Common: boolean;
}

// POST /ItemSubCategory/SaveChanges — Server envelope response;
// Server.Data is the saved SubCategoryID (e.g. 1023)
export interface SaveItemSubCategoryResult {
    subCategoryId: number | null;
    message: string | null;
}

// GET /ItemSubCategory/GetItemSubCategory?id=
// Server envelope response; Server.Data is an array holding the single matching record.
// Note: Active is a boolean here (the list endpoint returns "Active" | "Inactive")
export interface ItemSubCategoryDetail {
    SubCategoryID: number;
    SubCategoryName: string;
    SubCatDescription: string | null;
    CategoryID: number;
    CategoryName: string;
    Common: boolean;
    Active: boolean;
}

// POST /ItemSubCategory/DeleteItemSubCategory?id=&ModUserID=
export interface DeleteItemSubCategoryResult {
    id: number;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchItemSubCategoriesParams {
    currentPage?: number;          // default 1
    rowsPerPage?: number;          // default 50
    searchStr?: string;            // default "" (returns all sub categories)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchItemCategoryOptionsParams {
    startWith?: string;            // default "" (returns all categories)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface CheckItemSubCategoryDuplicationParams {
    subCategoryName: string;
    subCategoryId?: number;        // default 0 (new sub category)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface SaveItemSubCategoryParams {
    subCategory: SaveItemSubCategoryPayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchItemSubCategoryByIdParams {
    id: number;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface DeleteItemSubCategoryParams {
    id: number;
    modUserId?: number;            // optional override — defaults to auth state's user id
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ItemSubCategoryState {
    itemSubCategoryList: ItemSubCategoryListItem[];
    itemSubCategoryListLoading: boolean;
    itemSubCategoryListError: string | null;
    itemSubCategoryListCurrentPage: number;
    itemSubCategoryListRowsPerPage: number;
    itemSubCategoryListSearchStr: string;
    itemSubCategoryListTotalCount: number;

    categoryOptions: ItemCategoryOption[];
    categoryOptionsLoading: boolean;
    categoryOptionsError: string | null;

    itemSubCategoryDuplicate: boolean | null;    // null until CheckDuplication has resolved; true = already exists
    itemSubCategoryDuplicateLoading: boolean;
    itemSubCategoryDuplicateError: string | null;

    saveItemSubCategoryLoading: boolean;
    saveItemSubCategoryError: string | null;
    saveItemSubCategorySuccessMessage: string | null;
    savedSubCategoryId: number | null;

    selectedItemSubCategory: ItemSubCategoryDetail | null;   // result of GetItemSubCategory
    selectedItemSubCategoryLoading: boolean;
    selectedItemSubCategoryError: string | null;

    deleteItemSubCategoryLoading: boolean;
    deleteItemSubCategoryError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ItemSubCategoryState = {
    itemSubCategoryList: [],
    itemSubCategoryListLoading: false,
    itemSubCategoryListError: null,
    itemSubCategoryListCurrentPage: 1,
    itemSubCategoryListRowsPerPage: 50,
    itemSubCategoryListSearchStr: "",
    itemSubCategoryListTotalCount: 0,

    categoryOptions: [],
    categoryOptionsLoading: false,
    categoryOptionsError: null,

    itemSubCategoryDuplicate: null,
    itemSubCategoryDuplicateLoading: false,
    itemSubCategoryDuplicateError: null,

    saveItemSubCategoryLoading: false,
    saveItemSubCategoryError: null,
    saveItemSubCategorySuccessMessage: null,
    savedSubCategoryId: null,

    selectedItemSubCategory: null,
    selectedItemSubCategoryLoading: false,
    selectedItemSubCategoryError: null,

    deleteItemSubCategoryLoading: false,
    deleteItemSubCategoryError: null,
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

const getModUserId = (state: RootState): number => {
    const authState = state as RootState;
    const userId =
        (authState.auth as any)?.userData?.userId ??
        (authState.auth as any)?.userData?.UserID ??
        localStorage.getItem("userId");
    return userId ? Number(userId) : 1;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetItemSubCategorys — Server envelope response; the list lives in Server.Data
export const fetchItemSubCategories = createAsyncThunk<
    {
        data: ItemSubCategoryListItem[];
        currentPage: number;
        rowsPerPage: number;
        searchStr: string;
        totalCount: number;
    },
    FetchItemSubCategoriesParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemSubCategory/fetchItemSubCategories",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const currentPage = params?.currentPage ?? 1;
        const rowsPerPage = params?.rowsPerPage ?? 50;
        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemSubCategory/GetItemSubCategorys?rowsPerPage=${rowsPerPage}&currentPage=${currentPage}&searchStr=${encodeURIComponent(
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

            const json: ServerEnvelope<ItemSubCategoryListItem[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item sub categories");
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

// 2. GetItemCategorysStartWith — flat array response (no envelope) — for the
// Category dropdown
export const fetchItemCategoryOptions = createAsyncThunk<
    ItemCategoryOption[],
    FetchItemCategoryOptionsParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemSubCategory/fetchItemCategoryOptions",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemCategory/GetItemCategorysStartWith/?startWith=${encodeURIComponent(
                startWith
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

            const json: ItemCategoryOption[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. CheckDuplication — returns a bare JSON boolean (no envelope).
// true means a sub category with this name already exists.
export const checkItemSubCategoryDuplication = createAsyncThunk<
    boolean,
    CheckItemSubCategoryDuplicationParams,
    { state: RootState; rejectValue: string }
>(
    "itemSubCategory/checkItemSubCategoryDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const subCategoryId = params.subCategoryId ?? 0;
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemSubCategory/CheckDuplication?SubCategoryID=${subCategoryId}&SubCategoryName=${encodeURIComponent(
                params.subCategoryName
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

            const json: boolean = await response.json();

            return json === true;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. SaveChanges (POST) — Server envelope response; Server.Data is the saved SubCategoryID
export const saveItemSubCategory = createAsyncThunk<
    SaveItemSubCategoryResult,
    SaveItemSubCategoryParams,
    { state: RootState; rejectValue: string }
>(
    "itemSubCategory/saveItemSubCategory",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemSubCategory/SaveChanges`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.subCategory),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerEnvelope<number | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to save item sub category");
            }

            return {
                subCategoryId: json.Server.Data ?? null,
                message: json.Server.Message ?? null,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. GetItemSubCategory (by id) — Server envelope response; Server.Data is an array
// with the single matching record
export const fetchItemSubCategoryById = createAsyncThunk<
    ItemSubCategoryDetail,
    FetchItemSubCategoryByIdParams,
    { state: RootState; rejectValue: string }
>(
    "itemSubCategory/fetchItemSubCategoryById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemSubCategory/GetItemSubCategory?id=${params.id}`;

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

            const json: ServerEnvelope<ItemSubCategoryDetail[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item sub category");
            }

            const record = json.Server.Data?.[0];
            if (!record) throw new Error("Item sub category not found");

            return record;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. DeleteItemSubCategory (POST, no body) — id and ModUserID go in the query string.
// A successful call returns a bare number (0) rather than a Server envelope; if the
// API ever returns an envelope, Server.Success is honoured.
export const deleteItemSubCategory = createAsyncThunk<
    DeleteItemSubCategoryResult,
    DeleteItemSubCategoryParams,
    { state: RootState; rejectValue: string }
>(
    "itemSubCategory/deleteItemSubCategory",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const modUserId = params.modUserId ?? getModUserId(getState());
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemSubCategory/DeleteItemSubCategory?id=${params.id}&ModUserID=${modUserId}`;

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

            const text = await response.text();
            let json: unknown = null;
            try {
                json = text ? JSON.parse(text) : null;
            } catch {
                json = null;
            }

            const envelope = (json as ServerEnvelope<unknown> | null)?.Server;
            if (envelope && !envelope.Success) {
                throw new Error(envelope.Message || "Failed to delete item sub category");
            }

            return { id: params.id };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const itemSubCategorySlice = createSlice({
    name: "itemSubCategory",
    initialState,
    reducers: {
        clearItemSubCategoryList(state) {
            state.itemSubCategoryList = [];
            state.itemSubCategoryListError = null;
            state.itemSubCategoryListTotalCount = 0;
        },
        clearCategoryOptions(state) {
            state.categoryOptions = [];
            state.categoryOptionsError = null;
        },
        clearItemSubCategoryDuplicate(state) {
            state.itemSubCategoryDuplicate = null;
            state.itemSubCategoryDuplicateLoading = false;
            state.itemSubCategoryDuplicateError = null;
        },
        clearSaveItemSubCategoryStatus(state) {
            state.saveItemSubCategoryLoading = false;
            state.saveItemSubCategoryError = null;
            state.saveItemSubCategorySuccessMessage = null;
            state.savedSubCategoryId = null;
        },
        clearSelectedItemSubCategory(state) {
            state.selectedItemSubCategory = null;
            state.selectedItemSubCategoryLoading = false;
            state.selectedItemSubCategoryError = null;
        },
        clearDeleteItemSubCategoryStatus(state) {
            state.deleteItemSubCategoryLoading = false;
            state.deleteItemSubCategoryError = null;
        },
        resetItemSubCategory() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetItemSubCategorys
            .addCase(fetchItemSubCategories.pending, (state) => {
                state.itemSubCategoryListLoading = true;
                state.itemSubCategoryListError = null;
            })
            .addCase(fetchItemSubCategories.fulfilled, (state, action) => {
                state.itemSubCategoryListLoading = false;
                state.itemSubCategoryList = action.payload.data;
                state.itemSubCategoryListCurrentPage = action.payload.currentPage;
                state.itemSubCategoryListRowsPerPage = action.payload.rowsPerPage;
                state.itemSubCategoryListSearchStr = action.payload.searchStr;
                state.itemSubCategoryListTotalCount = action.payload.totalCount;
            })
            .addCase(fetchItemSubCategories.rejected, (state, action) => {
                state.itemSubCategoryListLoading = false;
                state.itemSubCategoryListError = action.payload ?? "Unknown error";
            })
            // GetItemCategorysStartWith
            .addCase(fetchItemCategoryOptions.pending, (state) => {
                state.categoryOptionsLoading = true;
                state.categoryOptionsError = null;
            })
            .addCase(fetchItemCategoryOptions.fulfilled, (state, action) => {
                state.categoryOptionsLoading = false;
                state.categoryOptions = action.payload;
            })
            .addCase(fetchItemCategoryOptions.rejected, (state, action) => {
                state.categoryOptionsLoading = false;
                state.categoryOptionsError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkItemSubCategoryDuplication.pending, (state) => {
                state.itemSubCategoryDuplicateLoading = true;
                state.itemSubCategoryDuplicateError = null;
            })
            .addCase(checkItemSubCategoryDuplication.fulfilled, (state, action) => {
                state.itemSubCategoryDuplicateLoading = false;
                state.itemSubCategoryDuplicate = action.payload;
            })
            .addCase(checkItemSubCategoryDuplication.rejected, (state, action) => {
                state.itemSubCategoryDuplicateLoading = false;
                state.itemSubCategoryDuplicateError = action.payload ?? "Unknown error";
            })
            // SaveChanges
            .addCase(saveItemSubCategory.pending, (state) => {
                state.saveItemSubCategoryLoading = true;
                state.saveItemSubCategoryError = null;
                state.saveItemSubCategorySuccessMessage = null;
                state.savedSubCategoryId = null;
            })
            .addCase(saveItemSubCategory.fulfilled, (state, action) => {
                state.saveItemSubCategoryLoading = false;
                state.saveItemSubCategorySuccessMessage = action.payload.message;
                state.savedSubCategoryId = action.payload.subCategoryId;
            })
            .addCase(saveItemSubCategory.rejected, (state, action) => {
                state.saveItemSubCategoryLoading = false;
                state.saveItemSubCategoryError = action.payload ?? "Unknown error";
            })
            // GetItemSubCategory (by id)
            .addCase(fetchItemSubCategoryById.pending, (state) => {
                state.selectedItemSubCategoryLoading = true;
                state.selectedItemSubCategoryError = null;
                state.selectedItemSubCategory = null;
            })
            .addCase(fetchItemSubCategoryById.fulfilled, (state, action) => {
                state.selectedItemSubCategoryLoading = false;
                state.selectedItemSubCategory = action.payload;
            })
            .addCase(fetchItemSubCategoryById.rejected, (state, action) => {
                state.selectedItemSubCategoryLoading = false;
                state.selectedItemSubCategoryError = action.payload ?? "Unknown error";
            })
            // DeleteItemSubCategory
            .addCase(deleteItemSubCategory.pending, (state) => {
                state.deleteItemSubCategoryLoading = true;
                state.deleteItemSubCategoryError = null;
            })
            .addCase(deleteItemSubCategory.fulfilled, (state, action) => {
                state.deleteItemSubCategoryLoading = false;
                state.itemSubCategoryList = state.itemSubCategoryList.filter(
                    (s) => s.SubCategoryID !== action.payload.id
                );
            })
            .addCase(deleteItemSubCategory.rejected, (state, action) => {
                state.deleteItemSubCategoryLoading = false;
                state.deleteItemSubCategoryError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearItemSubCategoryList,
    clearCategoryOptions,
    clearItemSubCategoryDuplicate,
    clearSaveItemSubCategoryStatus,
    clearSelectedItemSubCategory,
    clearDeleteItemSubCategoryStatus,
    resetItemSubCategory,
} = itemSubCategorySlice.actions;

export default itemSubCategorySlice.reducer;
