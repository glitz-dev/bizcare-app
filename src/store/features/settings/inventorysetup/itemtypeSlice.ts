import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /ItemType/GetAllItemTypes
// Flat array response (no Server envelope)
export interface ItemTypeListItem {
    ItemTypeID: number;
    ItemType: string;
    ItemTypeDescription: string | null;
    Active: string;                // "Active" | "Inactive"
}

// GET /ItemType/CheckDuplication?ItemTypeName=&ItemTypeID=
// Plain boolean response (no Server envelope) — true when the name is already
// in use by a different item type
export interface CheckItemTypeDuplicationParams {
    itemTypeName: string;
    itemTypeId?: number;           // default 0 (new item type)
}

// POST /ItemType/CreateNewItemType
// Payload for creating (ItemTypeID: 0) an item type.
// Response is a plain "OK" string (no Server envelope, no JSON body).
export interface SaveItemTypePayload {
    ItemTypeID: number;            // 0 for a new item type
    ItemType: string;
    ItemTypeDescription: string;
    Active: boolean;
    Common: boolean;
}

export interface SaveItemTypeResult {
    message: string;
}

// GET /ItemType/GetItemType?Id=
// Flat object response (no Server envelope) — the full record used to
// populate the edit form. Note Active/Status/Common are booleans here,
// unlike the "Active"/"Inactive" string on ItemTypeListItem.
export interface ItemTypeDetail {
    ItemTypeID: number;
    ItemType: string;
    ItemTypeDescription: string | null;
    CompanyID: number;
    BranchID: number | null;
    FinYearID: number;
    Status: boolean;
    Default: boolean | null;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    ItemTypeGuid: string;
    Common: boolean;
    Active: boolean;
}

// POST /ItemType/UpdateItemType
// Payload is the full record (as returned by GetItemType) with the edited
// fields applied. The endpoint returns no response body — success is
// determined by response.ok.
export interface UpdateItemTypePayload {
    ItemTypeID: number;
    ItemType: string;
    ItemTypeDescription: string;
    CompanyID: number;
    BranchID: number | null;
    FinYearID: number;
    Status: boolean;
    Default: boolean | null;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    ItemTypeGuid: string;
    Common: boolean;
    Active: boolean;
}

// POST /ItemType/DeleteItemType?ID=&ModUserID=
// Response is a plain number (observed: 0), no Server envelope.
export interface DeleteItemTypeResult {
    itemTypeId: number;
    result: number;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface SaveItemTypeParams {
    itemType: SaveItemTypePayload;
    companyId?: number;
    finYearId?: number;
}

export interface FetchItemTypesListParams {
    companyId?: number;
    finYearId?: number;
}

export interface CheckItemTypeDuplicationThunkParams extends CheckItemTypeDuplicationParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchItemTypeByIdParams {
    itemTypeId: number;
    companyId?: number;
    finYearId?: number;
}

export interface UpdateItemTypeParams {
    itemType: UpdateItemTypePayload;
    companyId?: number;
    finYearId?: number;
}

export interface DeleteItemTypeParams {
    itemTypeId: number;
    modUserId?: number;            // optional override — defaults to auth state's userId
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ItemTypeState {
    itemTypeList: ItemTypeListItem[];
    itemTypeListLoading: boolean;
    itemTypeListError: string | null;

    duplicateCheckResult: boolean | null;
    duplicateCheckLoading: boolean;
    duplicateCheckError: string | null;

    saveItemTypeLoading: boolean;
    saveItemTypeError: string | null;
    saveItemTypeSuccessMessage: string | null;

    itemTypeDetail: ItemTypeDetail | null;
    itemTypeDetailLoading: boolean;
    itemTypeDetailError: string | null;

    updateItemTypeLoading: boolean;
    updateItemTypeError: string | null;
    updateItemTypeSuccess: boolean;

    deleteItemTypeLoading: boolean;
    deleteItemTypeError: string | null;
    lastDeletedItemTypeId: number | null;
}

const initialState: ItemTypeState = {
    itemTypeList: [],
    itemTypeListLoading: false,
    itemTypeListError: null,

    duplicateCheckResult: null,
    duplicateCheckLoading: false,
    duplicateCheckError: null,

    saveItemTypeLoading: false,
    saveItemTypeError: null,
    saveItemTypeSuccessMessage: null,

    itemTypeDetail: null,
    itemTypeDetailLoading: false,
    itemTypeDetailError: null,

    updateItemTypeLoading: false,
    updateItemTypeError: null,
    updateItemTypeSuccess: false,

    deleteItemTypeLoading: false,
    deleteItemTypeError: null,
    lastDeletedItemTypeId: null,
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

// 1. GetAllItemTypes — flat array response (no envelope)
export const fetchItemTypes = createAsyncThunk<
    ItemTypeListItem[],
    FetchItemTypesListParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemType/fetchItemTypes",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemType/GetAllItemTypes`;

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

            const json: ItemTypeListItem[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. CheckDuplication — plain boolean response (no envelope). true means the
// name is already taken by a different item type.
export const checkItemTypeDuplication = createAsyncThunk<
    boolean,
    CheckItemTypeDuplicationThunkParams,
    { state: RootState; rejectValue: string }
>(
    "itemType/checkItemTypeDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const itemTypeId = params.itemTypeId ?? 0;
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemType/CheckDuplication?ItemTypeName=${encodeURIComponent(
                params.itemTypeName
            )}&ItemTypeID=${itemTypeId}`;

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

// 3. CreateNewItemType (POST) — creates the item type (ItemTypeID: 0).
// Response is a plain "OK" string, not a JSON envelope.
export const saveItemType = createAsyncThunk<
    SaveItemTypeResult,
    SaveItemTypeParams,
    { state: RootState; rejectValue: string }
>(
    "itemType/saveItemType",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemType/CreateNewItemType`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.itemType),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // The API returns a plain "OK" string rather than a JSON envelope,
            // so read it as text and only fall back to JSON-parsing if needed.
            const rawText = (await response.text()).trim();
            let message = rawText;
            try {
                const parsed = JSON.parse(rawText);
                if (typeof parsed === "string") message = parsed;
            } catch {
                // not JSON — keep the raw text as-is
            }

            if (message.toUpperCase() !== "OK") {
                throw new Error(message || "Failed to save item type");
            }

            return { message };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetItemType?Id= — flat object response (no envelope). Populates the edit
// form with the full record.
export const fetchItemTypeById = createAsyncThunk<
    ItemTypeDetail,
    FetchItemTypeByIdParams,
    { state: RootState; rejectValue: string }
>(
    "itemType/fetchItemTypeById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemType/GetItemType?Id=${params.itemTypeId}`;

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

            const json: ItemTypeDetail = await response.json();
            if (!json) throw new Error("Item type not found");

            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. UpdateItemType (POST) — updates an existing item type. The endpoint
// returns no response body, so success is determined by response.ok alone.
export const updateItemType = createAsyncThunk<
    { itemTypeId: number },
    UpdateItemTypeParams,
    { state: RootState; rejectValue: string }
>(
    "itemType/updateItemType",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemType/UpdateItemType`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.itemType),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // No response body is returned on success — nothing further to parse.
            return { itemTypeId: params.itemType.ItemTypeID };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. DeleteItemType (POST) — response is a plain number (observed: 0), no
// Server envelope.
export const deleteItemType = createAsyncThunk<
    DeleteItemTypeResult,
    DeleteItemTypeParams,
    { state: RootState; rejectValue: string }
>(
    "itemType/deleteItemType",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const modUserId = params.modUserId ?? getUserId(getState());
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemType/DeleteItemType?ID=${params.itemTypeId}&ModUserID=${modUserId}`;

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

            const rawText = (await response.text()).trim();
            const result = rawText ? Number(rawText) : 0;

            return { itemTypeId: params.itemTypeId, result: Number.isNaN(result) ? 0 : result };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const itemTypeSlice = createSlice({
    name: "itemType",
    initialState,
    reducers: {
        clearItemTypeList(state) {
            state.itemTypeList = [];
            state.itemTypeListLoading = false;
            state.itemTypeListError = null;
        },
        clearDuplicateCheck(state) {
            state.duplicateCheckResult = null;
            state.duplicateCheckLoading = false;
            state.duplicateCheckError = null;
        },
        clearSaveItemTypeStatus(state) {
            state.saveItemTypeLoading = false;
            state.saveItemTypeError = null;
            state.saveItemTypeSuccessMessage = null;
        },
        clearItemTypeDetail(state) {
            state.itemTypeDetail = null;
            state.itemTypeDetailLoading = false;
            state.itemTypeDetailError = null;
        },
        clearUpdateItemTypeStatus(state) {
            state.updateItemTypeLoading = false;
            state.updateItemTypeError = null;
            state.updateItemTypeSuccess = false;
        },
        clearDeleteItemTypeStatus(state) {
            state.deleteItemTypeLoading = false;
            state.deleteItemTypeError = null;
            state.lastDeletedItemTypeId = null;
        },
        resetItemType() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetAllItemTypes
            .addCase(fetchItemTypes.pending, (state) => {
                state.itemTypeListLoading = true;
                state.itemTypeListError = null;
            })
            .addCase(fetchItemTypes.fulfilled, (state, action) => {
                state.itemTypeListLoading = false;
                state.itemTypeList = action.payload;
            })
            .addCase(fetchItemTypes.rejected, (state, action) => {
                state.itemTypeListLoading = false;
                state.itemTypeListError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkItemTypeDuplication.pending, (state) => {
                state.duplicateCheckLoading = true;
                state.duplicateCheckError = null;
            })
            .addCase(checkItemTypeDuplication.fulfilled, (state, action) => {
                state.duplicateCheckLoading = false;
                state.duplicateCheckResult = action.payload;
            })
            .addCase(checkItemTypeDuplication.rejected, (state, action) => {
                state.duplicateCheckLoading = false;
                state.duplicateCheckError = action.payload ?? "Unknown error";
            })
            // CreateNewItemType
            .addCase(saveItemType.pending, (state) => {
                state.saveItemTypeLoading = true;
                state.saveItemTypeError = null;
                state.saveItemTypeSuccessMessage = null;
            })
            .addCase(saveItemType.fulfilled, (state, action) => {
                state.saveItemTypeLoading = false;
                state.saveItemTypeSuccessMessage = action.payload.message;
            })
            .addCase(saveItemType.rejected, (state, action) => {
                state.saveItemTypeLoading = false;
                state.saveItemTypeError = action.payload ?? "Unknown error";
            })
            // GetItemType (by id)
            .addCase(fetchItemTypeById.pending, (state) => {
                state.itemTypeDetailLoading = true;
                state.itemTypeDetailError = null;
            })
            .addCase(fetchItemTypeById.fulfilled, (state, action) => {
                state.itemTypeDetailLoading = false;
                state.itemTypeDetail = action.payload;
            })
            .addCase(fetchItemTypeById.rejected, (state, action) => {
                state.itemTypeDetailLoading = false;
                state.itemTypeDetailError = action.payload ?? "Unknown error";
            })
            // UpdateItemType
            .addCase(updateItemType.pending, (state) => {
                state.updateItemTypeLoading = true;
                state.updateItemTypeError = null;
                state.updateItemTypeSuccess = false;
            })
            .addCase(updateItemType.fulfilled, (state) => {
                state.updateItemTypeLoading = false;
                state.updateItemTypeSuccess = true;
            })
            .addCase(updateItemType.rejected, (state, action) => {
                state.updateItemTypeLoading = false;
                state.updateItemTypeError = action.payload ?? "Unknown error";
            })
            // DeleteItemType
            .addCase(deleteItemType.pending, (state) => {
                state.deleteItemTypeLoading = true;
                state.deleteItemTypeError = null;
            })
            .addCase(deleteItemType.fulfilled, (state, action) => {
                state.deleteItemTypeLoading = false;
                state.lastDeletedItemTypeId = action.payload.itemTypeId;
            })
            .addCase(deleteItemType.rejected, (state, action) => {
                state.deleteItemTypeLoading = false;
                state.deleteItemTypeError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearItemTypeList,
    clearDuplicateCheck,
    clearSaveItemTypeStatus,
    clearItemTypeDetail,
    clearUpdateItemTypeStatus,
    clearDeleteItemTypeStatus,
    resetItemType,
} = itemTypeSlice.actions;

export default itemTypeSlice.reducer;
