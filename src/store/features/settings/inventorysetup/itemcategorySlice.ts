import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// Shared Server envelope used by the list, get, save and update endpoints in this slice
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

// GET /ItemCategory/GetItemCategorys?rowsPerPage=&currentPage=&searchStr=
// Server envelope response; the list lives in Server.Data
export interface ItemCategoryListItem {
    CategoryID: number;
    CategoryName: string;
    CategoryDescription: string | null;
    Active: string;                // "Active" | "Inactive"
    TotalRowCount: number;         // total rows matching the search (for server-side paging)
}

// GET /ItemCategory/GetItemCategory?id=
// Server envelope response; the record is Server.Data[0]
export interface ItemCategoryDetail {
    CategoryID: number;
    CategoryName: string;
    CategoryDescription: string | null;
    Default: boolean | null;
    Common: boolean | null;
    Active: boolean | null;
    ShowStkInAccount: boolean | null;
}

// POST /ItemCategory/SaveChanges — request body
// (CategoryID is 0 when creating)
export interface SaveItemCategoryPayload {
    CategoryID: number;
    CategoryName: string;
    CategoryDescription: string;
    Active: boolean;
    Common: boolean;
}

// POST /ItemCategory/UpdateChanges — request body
export interface UpdateItemCategoryPayload {
    CategoryID: number;
    CategoryName: string;
    CategoryDescription: string;
    Default: boolean | null;
    Common: boolean;
    Active: boolean;
    ShowStkInAccount: boolean;
}

// POST /ItemCategory/SaveChanges and /ItemCategory/UpdateChanges — Server envelope
// response; Server.Data is the saved/updated CategoryID (e.g. 1028)
export interface SaveItemCategoryResult {
    categoryId: number | null;
    message: string | null;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchItemCategoriesParams {
    currentPage?: number;          // default 1
    rowsPerPage?: number;          // default 50
    searchStr?: string;            // default "" (returns all categories)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchItemCategoryByIdParams {
    id: number;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface CheckItemCategoryDuplicationParams {
    categoryName: string;
    categoryId?: number;           // default 0 (new category)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface SaveItemCategoryParams {
    category: SaveItemCategoryPayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface UpdateItemCategoryParams {
    category: UpdateItemCategoryPayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface DeleteItemCategoryParams {
    id: number;
    modUserId?: number;            // optional override — defaults to auth state's user id
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ItemCategoryState {
    itemCategoryList: ItemCategoryListItem[];
    itemCategoryListLoading: boolean;
    itemCategoryListError: string | null;
    itemCategoryListCurrentPage: number;
    itemCategoryListRowsPerPage: number;
    itemCategoryListSearchStr: string;
    itemCategoryListTotalCount: number;

    itemCategoryDetail: ItemCategoryDetail | null;
    itemCategoryDetailLoading: boolean;
    itemCategoryDetailError: string | null;

    itemCategoryDuplicate: boolean | null;    // null until CheckDuplication has resolved; true = already exists
    itemCategoryDuplicateLoading: boolean;
    itemCategoryDuplicateError: string | null;

    // Shared by SaveChanges (create) and UpdateChanges (edit)
    saveItemCategoryLoading: boolean;
    saveItemCategoryError: string | null;
    saveItemCategorySuccessMessage: string | null;
    savedCategoryId: number | null;

    deleteItemCategoryLoading: boolean;
    deleteItemCategoryError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ItemCategoryState = {
    itemCategoryList: [],
    itemCategoryListLoading: false,
    itemCategoryListError: null,
    itemCategoryListCurrentPage: 1,
    itemCategoryListRowsPerPage: 50,
    itemCategoryListSearchStr: "",
    itemCategoryListTotalCount: 0,

    itemCategoryDetail: null,
    itemCategoryDetailLoading: false,
    itemCategoryDetailError: null,

    itemCategoryDuplicate: null,
    itemCategoryDuplicateLoading: false,
    itemCategoryDuplicateError: null,

    saveItemCategoryLoading: false,
    saveItemCategoryError: null,
    saveItemCategorySuccessMessage: null,
    savedCategoryId: null,

    deleteItemCategoryLoading: false,
    deleteItemCategoryError: null,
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
        (authState.auth as any)?.userData?.userID ??
        localStorage.getItem("userId");
    return userId ? Number(userId) : 1;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetItemCategorys — Server envelope response; the list lives in Server.Data
export const fetchItemCategories = createAsyncThunk<
    {
        data: ItemCategoryListItem[];
        currentPage: number;
        rowsPerPage: number;
        searchStr: string;
        totalCount: number;
    },
    FetchItemCategoriesParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemCategory/fetchItemCategories",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const currentPage = params?.currentPage ?? 1;
        const rowsPerPage = params?.rowsPerPage ?? 50;
        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemCategory/GetItemCategorys?rowsPerPage=${rowsPerPage}&currentPage=${currentPage}&searchStr=${encodeURIComponent(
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

            const json: ServerEnvelope<ItemCategoryListItem[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item categories");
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

// 2. GetItemCategory?id= — Server envelope response; the record is Server.Data[0]
export const fetchItemCategoryById = createAsyncThunk<
    ItemCategoryDetail,
    FetchItemCategoryByIdParams,
    { state: RootState; rejectValue: string }
>(
    "itemCategory/fetchItemCategoryById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemCategory/GetItemCategory?id=${params.id}`;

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

            const json: ServerEnvelope<ItemCategoryDetail[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item category");
            }

            const record = json.Server.Data?.[0];
            if (!record) throw new Error("Item category not found");

            return record;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. CheckDuplication — returns a bare JSON boolean (no envelope).
// true means a category with this name already exists.
export const checkItemCategoryDuplication = createAsyncThunk<
    boolean,
    CheckItemCategoryDuplicationParams,
    { state: RootState; rejectValue: string }
>(
    "itemCategory/checkItemCategoryDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const categoryId = params.categoryId ?? 0;
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemCategory/CheckDuplication?CategoryID=${categoryId}&CategoryName=${encodeURIComponent(
                params.categoryName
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

// 4. SaveChanges (POST) — Server envelope response; Server.Data is the saved CategoryID
export const saveItemCategory = createAsyncThunk<
    SaveItemCategoryResult,
    SaveItemCategoryParams,
    { state: RootState; rejectValue: string }
>(
    "itemCategory/saveItemCategory",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemCategory/SaveChanges`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.category),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerEnvelope<number | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to save item category");
            }

            return {
                categoryId: json.Server.Data ?? null,
                message: json.Server.Message ?? null,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. UpdateChanges (POST) — Server envelope response; Server.Data is the updated CategoryID
export const updateItemCategory = createAsyncThunk<
    SaveItemCategoryResult,
    UpdateItemCategoryParams,
    { state: RootState; rejectValue: string }
>(
    "itemCategory/updateItemCategory",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemCategory/UpdateChanges`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.category),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerEnvelope<number | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to update item category");
            }

            return {
                categoryId: json.Server.Data ?? null,
                message: json.Server.Message ?? null,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. DeleteItemCategory?id=&ModUserID= (POST, no body) — non-envelope response ("0" on success).
// Returns the deleted CategoryID so the reducer can drop the row from the list.
export const deleteItemCategory = createAsyncThunk<
    number,
    DeleteItemCategoryParams,
    { state: RootState; rejectValue: string }
>(
    "itemCategory/deleteItemCategory",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const modUserId = params.modUserId ?? getUserId(getState());
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemCategory/DeleteItemCategory?id=${params.id}&ModUserID=${modUserId}`;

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

            // Body is a bare value ("0"), not a Server envelope — read as text.
            // If the backend ever returns an envelope with Success=false, surface its message.
            const text = await response.text();
            try {
                const json = JSON.parse(text);
                if (json?.Server && json.Server.Success === false) {
                    throw new Error(json.Server.Message || "Failed to delete item category");
                }
            } catch (parseErr) {
                if (parseErr instanceof SyntaxError) {
                    // non-JSON body — treat HTTP 200 as success
                } else {
                    throw parseErr;
                }
            }

            return params.id;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const itemCategorySlice = createSlice({
    name: "itemCategory",
    initialState,
    reducers: {
        clearItemCategoryList(state) {
            state.itemCategoryList = [];
            state.itemCategoryListError = null;
            state.itemCategoryListTotalCount = 0;
        },
        clearItemCategoryDetail(state) {
            state.itemCategoryDetail = null;
            state.itemCategoryDetailLoading = false;
            state.itemCategoryDetailError = null;
        },
        clearItemCategoryDuplicate(state) {
            state.itemCategoryDuplicate = null;
            state.itemCategoryDuplicateLoading = false;
            state.itemCategoryDuplicateError = null;
        },
        clearSaveItemCategoryStatus(state) {
            state.saveItemCategoryLoading = false;
            state.saveItemCategoryError = null;
            state.saveItemCategorySuccessMessage = null;
            state.savedCategoryId = null;
        },
        resetItemCategory() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetItemCategorys
            .addCase(fetchItemCategories.pending, (state) => {
                state.itemCategoryListLoading = true;
                state.itemCategoryListError = null;
            })
            .addCase(fetchItemCategories.fulfilled, (state, action) => {
                state.itemCategoryListLoading = false;
                state.itemCategoryList = action.payload.data;
                state.itemCategoryListCurrentPage = action.payload.currentPage;
                state.itemCategoryListRowsPerPage = action.payload.rowsPerPage;
                state.itemCategoryListSearchStr = action.payload.searchStr;
                state.itemCategoryListTotalCount = action.payload.totalCount;
            })
            .addCase(fetchItemCategories.rejected, (state, action) => {
                state.itemCategoryListLoading = false;
                state.itemCategoryListError = action.payload ?? "Unknown error";
            })
            // GetItemCategory (by id)
            .addCase(fetchItemCategoryById.pending, (state) => {
                state.itemCategoryDetailLoading = true;
                state.itemCategoryDetailError = null;
                state.itemCategoryDetail = null;
            })
            .addCase(fetchItemCategoryById.fulfilled, (state, action) => {
                state.itemCategoryDetailLoading = false;
                state.itemCategoryDetail = action.payload;
            })
            .addCase(fetchItemCategoryById.rejected, (state, action) => {
                state.itemCategoryDetailLoading = false;
                state.itemCategoryDetailError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkItemCategoryDuplication.pending, (state) => {
                state.itemCategoryDuplicateLoading = true;
                state.itemCategoryDuplicateError = null;
            })
            .addCase(checkItemCategoryDuplication.fulfilled, (state, action) => {
                state.itemCategoryDuplicateLoading = false;
                state.itemCategoryDuplicate = action.payload;
            })
            .addCase(checkItemCategoryDuplication.rejected, (state, action) => {
                state.itemCategoryDuplicateLoading = false;
                state.itemCategoryDuplicateError = action.payload ?? "Unknown error";
            })
            // SaveChanges
            .addCase(saveItemCategory.pending, (state) => {
                state.saveItemCategoryLoading = true;
                state.saveItemCategoryError = null;
                state.saveItemCategorySuccessMessage = null;
                state.savedCategoryId = null;
            })
            .addCase(saveItemCategory.fulfilled, (state, action) => {
                state.saveItemCategoryLoading = false;
                state.saveItemCategorySuccessMessage = action.payload.message;
                state.savedCategoryId = action.payload.categoryId;
            })
            .addCase(saveItemCategory.rejected, (state, action) => {
                state.saveItemCategoryLoading = false;
                state.saveItemCategoryError = action.payload ?? "Unknown error";
            })
            // UpdateChanges (shares the save loading/error state)
            .addCase(updateItemCategory.pending, (state) => {
                state.saveItemCategoryLoading = true;
                state.saveItemCategoryError = null;
                state.saveItemCategorySuccessMessage = null;
                state.savedCategoryId = null;
            })
            .addCase(updateItemCategory.fulfilled, (state, action) => {
                state.saveItemCategoryLoading = false;
                state.saveItemCategorySuccessMessage = action.payload.message;
                state.savedCategoryId = action.payload.categoryId;
            })
            .addCase(updateItemCategory.rejected, (state, action) => {
                state.saveItemCategoryLoading = false;
                state.saveItemCategoryError = action.payload ?? "Unknown error";
            })
            // DeleteItemCategory — drop the row locally for an instant UI update
            .addCase(deleteItemCategory.pending, (state) => {
                state.deleteItemCategoryLoading = true;
                state.deleteItemCategoryError = null;
            })
            .addCase(deleteItemCategory.fulfilled, (state, action) => {
                state.deleteItemCategoryLoading = false;
                state.itemCategoryList = state.itemCategoryList.filter(
                    (c) => c.CategoryID !== action.payload
                );
                state.itemCategoryListTotalCount = Math.max(0, state.itemCategoryListTotalCount - 1);
            })
            .addCase(deleteItemCategory.rejected, (state, action) => {
                state.deleteItemCategoryLoading = false;
                state.deleteItemCategoryError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearItemCategoryList,
    clearItemCategoryDetail,
    clearItemCategoryDuplicate,
    clearSaveItemCategoryStatus,
    resetItemCategory,
} = itemCategorySlice.actions;

export default itemCategorySlice.reducer;
