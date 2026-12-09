import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /ItemUnit/GetAllUnits
// Flat array response (no Server envelope)
export interface ItemUnitListItem {
    UnitID: number;
    ItemUnitName: string;
    ItemUnitDescription: string | null;   // null or "" when empty
    Active: string;                        // "Active" | "Inactive"
}

// POST /ItemUnit/CreateNewItemUnit
// UnitID is 0 when creating a new unit
export interface SaveItemUnitPayload {
    UnitID: number;
    ItemUnitName: string;
    ItemUnitDescription: string;
    GSTUnitCode: string;
    GSTUnitName: string;
    Active: boolean;
    Common: boolean;
}

export interface SaveItemUnitResult {
    message: string | null;
}

// GET /ItemUnit/GetItemUnit?UnitID=
// Flat object response (no Server envelope). Also the exact payload shape sent
// back to POST /ItemUnit/UpdateItemUnit — the full record is sent, not just the
// edited fields.
export interface ItemUnitDetail {
    UnitID: number;
    ItemUnitName: string;
    ItemUnitDescription: string | null;
    CompanyID: number;
    BranchID: number | null;
    FinYearID: number;
    Status: boolean;
    Default: boolean | null;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    UnitGuid: string;
    UnitCategory: string | null;
    GSTUnitName: string | null;
    GSTUnitCode: string | null;
    Common: boolean;
    Active: boolean;
}

// POST /ItemUnit/UpdateItemUnit — empty body on success
export interface UpdateItemUnitResult {
    unitId: number;
}

// POST /ItemUnit/DeleteItemUnit?UnitID=&ModUserID=
export interface DeleteItemUnitResult {
    unitId: number;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchAllUnitsParams {
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// GET /ItemUnit/CheckDuplication?ItemUnitName=&UnitID=
export interface CheckItemUnitDuplicationParams {
    itemUnitName: string;
    unitId?: number;               // default 0 (new unit)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface SaveItemUnitParams {
    unit: SaveItemUnitPayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchItemUnitByIdParams {
    unitId: number;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface UpdateItemUnitParams {
    unit: ItemUnitDetail;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface DeleteItemUnitParams {
    unitId: number;
    modUserId?: number;            // optional override — defaults to auth state's userId
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ItemUnitState {
    unitList: ItemUnitListItem[];
    unitListLoading: boolean;
    unitListError: string | null;

    unitDuplicationLoading: boolean;
    unitDuplicationError: string | null;

    saveUnitLoading: boolean;
    saveUnitError: string | null;
    saveUnitSuccessMessage: string | null;

    unitDetail: ItemUnitDetail | null;
    unitDetailLoading: boolean;
    unitDetailError: string | null;

    updateUnitLoading: boolean;
    updateUnitError: string | null;
    lastUpdatedUnitId: number | null;

    deleteUnitLoading: boolean;
    deleteUnitError: string | null;
    lastDeletedUnitId: number | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ItemUnitState = {
    unitList: [],
    unitListLoading: false,
    unitListError: null,

    unitDuplicationLoading: false,
    unitDuplicationError: null,

    saveUnitLoading: false,
    saveUnitError: null,
    saveUnitSuccessMessage: null,

    unitDetail: null,
    unitDetailLoading: false,
    unitDetailError: null,

    updateUnitLoading: false,
    updateUnitError: null,
    lastUpdatedUnitId: null,

    deleteUnitLoading: false,
    deleteUnitError: null,
    lastDeletedUnitId: null,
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

// 1. GetAllUnits — flat array response (no envelope)
export const fetchAllUnits = createAsyncThunk<
    ItemUnitListItem[],
    FetchAllUnitsParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemUnit/fetchAllUnits",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemUnit/GetAllUnits`;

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

            const json: ItemUnitListItem[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. CheckDuplication — returns a bare boolean (no envelope); true means the
// unit name already exists
export const checkItemUnitDuplication = createAsyncThunk<
    boolean,
    CheckItemUnitDuplicationParams,
    { state: RootState; rejectValue: string }
>(
    "itemUnit/checkItemUnitDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const unitId = params.unitId ?? 0;
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemUnit/CheckDuplication?ItemUnitName=${encodeURIComponent(
                params.itemUnitName
            )}&UnitID=${unitId}`;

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

// 3. CreateNewItemUnit (POST) — the success body is "OK" (no Server envelope),
// so the raw text is read and only treated as a failure if it turns out to be
// an envelope with Success = false
export const saveItemUnit = createAsyncThunk<
    SaveItemUnitResult,
    SaveItemUnitParams,
    { state: RootState; rejectValue: string }
>(
    "itemUnit/saveItemUnit",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemUnit/CreateNewItemUnit`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.unit),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const raw = await response.text();

            let parsed: any = null;
            try {
                parsed = JSON.parse(raw);
            } catch {
                parsed = null;
            }

            if (parsed?.Server && !parsed.Server.Success) {
                throw new Error(parsed.Server.Message || "Failed to save item unit");
            }

            const message =
                typeof parsed === "string"
                    ? parsed
                    : parsed?.Server?.Message ?? (raw.trim() || null);

            return { message };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetItemUnit — flat object response (no envelope); populates the edit form
export const fetchItemUnitById = createAsyncThunk<
    ItemUnitDetail,
    FetchItemUnitByIdParams,
    { state: RootState; rejectValue: string }
>(
    "itemUnit/fetchItemUnitById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemUnit/GetItemUnit?UnitID=${params.unitId}`;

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

            const json: ItemUnitDetail | null = await response.json();

            if (!json) throw new Error("Item unit not found");

            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. UpdateItemUnit (POST) — the full ItemUnitDetail record is sent back; the
// response has no body, so success is just response.ok
export const updateItemUnit = createAsyncThunk<
    UpdateItemUnitResult,
    UpdateItemUnitParams,
    { state: RootState; rejectValue: string }
>(
    "itemUnit/updateItemUnit",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemUnit/UpdateItemUnit`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.unit),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            return { unitId: params.unit.UnitID };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. DeleteItemUnit (POST, no body) — takes ?UnitID=&ModUserID=; the response
// is a bare number, so success is just response.ok
export const deleteItemUnit = createAsyncThunk<
    DeleteItemUnitResult,
    DeleteItemUnitParams,
    { state: RootState; rejectValue: string }
>(
    "itemUnit/deleteItemUnit",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const modUserId = params.modUserId ?? getUserId(getState());
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemUnit/DeleteItemUnit?UnitID=${params.unitId}&ModUserID=${modUserId}`;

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

            return { unitId: params.unitId };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const itemUnitSlice = createSlice({
    name: "itemUnit",
    initialState,
    reducers: {
        clearUnitList(state) {
            state.unitList = [];
            state.unitListError = null;
        },
        clearUnitDuplication(state) {
            state.unitDuplicationLoading = false;
            state.unitDuplicationError = null;
        },
        clearSaveUnitStatus(state) {
            state.saveUnitLoading = false;
            state.saveUnitError = null;
            state.saveUnitSuccessMessage = null;
        },
        clearUnitDetail(state) {
            state.unitDetail = null;
            state.unitDetailError = null;
        },
        clearUpdateUnitStatus(state) {
            state.updateUnitLoading = false;
            state.updateUnitError = null;
            state.lastUpdatedUnitId = null;
        },
        clearDeleteUnitStatus(state) {
            state.deleteUnitLoading = false;
            state.deleteUnitError = null;
            state.lastDeletedUnitId = null;
        },
        resetItemUnit() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetAllUnits
            .addCase(fetchAllUnits.pending, (state) => {
                state.unitListLoading = true;
                state.unitListError = null;
            })
            .addCase(fetchAllUnits.fulfilled, (state, action) => {
                state.unitListLoading = false;
                state.unitList = action.payload;
            })
            .addCase(fetchAllUnits.rejected, (state, action) => {
                state.unitListLoading = false;
                state.unitListError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkItemUnitDuplication.pending, (state) => {
                state.unitDuplicationLoading = true;
                state.unitDuplicationError = null;
            })
            .addCase(checkItemUnitDuplication.fulfilled, (state) => {
                state.unitDuplicationLoading = false;
            })
            .addCase(checkItemUnitDuplication.rejected, (state, action) => {
                state.unitDuplicationLoading = false;
                state.unitDuplicationError = action.payload ?? "Unknown error";
            })
            // CreateNewItemUnit
            .addCase(saveItemUnit.pending, (state) => {
                state.saveUnitLoading = true;
                state.saveUnitError = null;
                state.saveUnitSuccessMessage = null;
            })
            .addCase(saveItemUnit.fulfilled, (state, action) => {
                state.saveUnitLoading = false;
                state.saveUnitSuccessMessage = action.payload.message;
            })
            .addCase(saveItemUnit.rejected, (state, action) => {
                state.saveUnitLoading = false;
                state.saveUnitError = action.payload ?? "Unknown error";
            })
            // GetItemUnit
            .addCase(fetchItemUnitById.pending, (state) => {
                state.unitDetailLoading = true;
                state.unitDetailError = null;
            })
            .addCase(fetchItemUnitById.fulfilled, (state, action) => {
                state.unitDetailLoading = false;
                state.unitDetail = action.payload;
            })
            .addCase(fetchItemUnitById.rejected, (state, action) => {
                state.unitDetailLoading = false;
                state.unitDetailError = action.payload ?? "Unknown error";
            })
            // UpdateItemUnit
            .addCase(updateItemUnit.pending, (state) => {
                state.updateUnitLoading = true;
                state.updateUnitError = null;
                state.lastUpdatedUnitId = null;
            })
            .addCase(updateItemUnit.fulfilled, (state, action) => {
                state.updateUnitLoading = false;
                state.lastUpdatedUnitId = action.payload.unitId;
            })
            .addCase(updateItemUnit.rejected, (state, action) => {
                state.updateUnitLoading = false;
                state.updateUnitError = action.payload ?? "Unknown error";
            })
            // DeleteItemUnit
            .addCase(deleteItemUnit.pending, (state) => {
                state.deleteUnitLoading = true;
                state.deleteUnitError = null;
                state.lastDeletedUnitId = null;
            })
            .addCase(deleteItemUnit.fulfilled, (state, action) => {
                state.deleteUnitLoading = false;
                state.lastDeletedUnitId = action.payload.unitId;
            })
            .addCase(deleteItemUnit.rejected, (state, action) => {
                state.deleteUnitLoading = false;
                state.deleteUnitError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearUnitList,
    clearUnitDuplication,
    clearSaveUnitStatus,
    clearUnitDetail,
    clearUpdateUnitStatus,
    clearDeleteUnitStatus,
    resetItemUnit,
} = itemUnitSlice.actions;

export default itemUnitSlice.reducer;