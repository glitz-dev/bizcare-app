import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /StockType/GetAllStockTypes
// Returns a flat array (no Server envelope wrapper)
export interface StockTypeListItem {
    TypeID: number;
    TypeName: string;              // e.g. "GOOD STOCK"
    TypeDescription: string | null;
    Active: string;                // "Active" | "Inactive"
}

interface FetchStockTypeListParams {
    companyId?: number;
    finYearId?: number;
}

// GET /StockType/CheckDuplication?TypeName=&TypeID=
// Returns a bare boolean — true when a stock type with that name already
// exists (TypeID is passed so an existing record can be excluded on edit)
interface CheckStockTypeDuplicationParams {
    typeName: string;
    typeId?: number;               // 0 (default) when creating
    companyId?: number;
    finYearId?: number;
}

// POST /StockType/CreateNewStockType
export interface StockTypePayload {
    TypeID: number;                // 0 when creating
    TypeName: string;
    TypeDescription: string;
    Active: boolean;
    Common: boolean;
}

interface CreateStockTypeParams {
    stockType: StockTypePayload;
    companyId?: number;
    finYearId?: number;
}

interface CreateStockTypeResult {
    message: string;               // "OK" on success
}

// GET /StockType/GetStockType?Id=
// Returns the full record as a flat object (no Server envelope). The same
// shape is posted back to UpdateStockType, so keep every field as received.
export interface StockTypeDetail {
    TypeID: number;
    TypeName: string;
    TypeDescription: string | null;
    CompanyID: number;
    BranchID: number | null;
    FinYearID: number;
    Status: boolean;
    Default: boolean | null;
    UserID: number;
    EntryDate: string;             // ISO, e.g. "2026-09-30T12:49:38.563"
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    TypeGuid: string;
    Common: boolean;
    Active: boolean;
}

interface FetchStockTypeByIdParams {
    typeId: number;
    companyId?: number;
    finYearId?: number;
}

// POST /StockType/UpdateStockType — body is the full StockTypeDetail record.
// The endpoint returns an empty body; a 2xx status means success.
interface UpdateStockTypeParams {
    stockType: StockTypeDetail;
    companyId?: number;
    finYearId?: number;
}

interface UpdateStockTypeResult {
    message: string;
}

// POST /StockType/DeleteStockType?ID=&ModUserID=
// No request body. ModUserID is the logged-in user performing the delete.
interface DeleteStockTypeParams {
    typeId: number;
    modUserId?: number;
    companyId?: number;
    finYearId?: number;
}

interface DeleteStockTypeResult {
    typeId: number;
    message: string;
}

interface StockTypeState {
    stockTypeList: StockTypeListItem[];
    stockTypeListLoading: boolean;
    stockTypeListError: string | null;

    isDuplicate: boolean | null;   // null until a check has been run
    duplicateCheckLoading: boolean;
    duplicateCheckError: string | null;

    createStockTypeLoading: boolean;
    createStockTypeError: string | null;
    createStockTypeSuccessMessage: string | null;

    stockTypeDetail: StockTypeDetail | null;
    stockTypeDetailLoading: boolean;
    stockTypeDetailError: string | null;

    updateStockTypeLoading: boolean;
    updateStockTypeError: string | null;
    updateStockTypeSuccessMessage: string | null;

    deleteStockTypeLoading: boolean;
    deleteStockTypeError: string | null;
    deleteStockTypeSuccessMessage: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: StockTypeState = {
    stockTypeList: [],
    stockTypeListLoading: false,
    stockTypeListError: null,

    isDuplicate: null,
    duplicateCheckLoading: false,
    duplicateCheckError: null,

    createStockTypeLoading: false,
    createStockTypeError: null,
    createStockTypeSuccessMessage: null,

    stockTypeDetail: null,
    stockTypeDetailLoading: false,
    stockTypeDetailError: null,

    updateStockTypeLoading: false,
    updateStockTypeError: null,
    updateStockTypeSuccessMessage: null,

    deleteStockTypeLoading: false,
    deleteStockTypeError: null,
    deleteStockTypeSuccessMessage: null,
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

// The logged-in user's id, needed for ModUserID. The auth state shape isn't
// fixed, so try the likely field names, then localStorage, then the JWT claims.
const toUserId = (v: unknown): number | null => {
    const n = Number(v);
    return v !== null && v !== undefined && v !== "" && Number.isFinite(n) && n > 0 ? n : null;
};

const getUserId = (state: RootState): number | null => {
    const auth: any = (state as any).auth;
    const sources = [auth?.userData, auth?.user, auth?.userData?.user, auth];
    const keys = ["userId", "UserID", "userID", "UserId", "userid", "id", "Id"];

    for (const src of sources) {
        if (!src) continue;
        for (const k of keys) {
            const id = toUserId(src[k]);
            if (id) return id;
        }
    }

    for (const k of ["userId", "UserID", "userID", "UserId"]) {
        const id = toUserId(localStorage.getItem(k));
        if (id) return id;
    }

    // Fall back to the JWT payload
    try {
        const token: string | null = getCleanToken(state);
        const payload = token?.split(".")[1];
        if (payload) {
            const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
            const claimKeys = [
                "UserID", "userId", "userid", "nameid", "uid", "sub",
                "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier",
            ];
            for (const k of claimKeys) {
                const id = toUserId(claims[k]);
                if (id) return id;
            }
        }
    } catch {
        /* token isn't a decodable JWT */
    }

    return null;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetAllStockTypes — flat array response (no envelope) — for the list page
export const fetchStockTypeList = createAsyncThunk<
    StockTypeListItem[],
    FetchStockTypeListParams | void,
    { state: RootState; rejectValue: string }
>(
    "stockType/fetchStockTypeList",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/StockType/GetAllStockTypes`;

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

            const json: StockTypeListItem[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. CheckDuplication — bare boolean response; true means the name is taken
export const checkStockTypeDuplication = createAsyncThunk<
    boolean,
    CheckStockTypeDuplicationParams,
    { state: RootState; rejectValue: string }
>(
    "stockType/checkStockTypeDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());
        const typeId = params.typeId ?? 0;

        try {
            const url = `https://erp.glitzit.com/service/api/StockType/CheckDuplication?TypeName=${encodeURIComponent(
                params.typeName
            )}&TypeID=${typeId}`;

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

// 3. CreateNewStockType (POST) — plain "OK" response on success (no envelope)
export const createStockType = createAsyncThunk<
    CreateStockTypeResult,
    CreateStockTypeParams,
    { state: RootState; rejectValue: string }
>(
    "stockType/createStockType",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/StockType/CreateNewStockType`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.stockType),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // Body may be a bare `OK` or a JSON string `"OK"` — read as text
            // and strip any surrounding quotes.
            const text = (await response.text()).trim().replace(/^"|"$/g, "");

            if (text.toUpperCase() !== "OK") {
                throw new Error(text || "Failed to save stock type");
            }

            return { message: text };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetStockType — flat object response (no envelope) — populates the edit form
export const fetchStockTypeById = createAsyncThunk<
    StockTypeDetail,
    FetchStockTypeByIdParams,
    { state: RootState; rejectValue: string }
>(
    "stockType/fetchStockTypeById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/StockType/GetStockType?Id=${params.typeId}`;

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

            const json: StockTypeDetail | null = await response.json();

            if (!json || !json.TypeID) throw new Error("Stock type not found");

            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. UpdateStockType (POST) — full record in, empty body out
export const updateStockType = createAsyncThunk<
    UpdateStockTypeResult,
    UpdateStockTypeParams,
    { state: RootState; rejectValue: string }
>(
    "stockType/updateStockType",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/StockType/UpdateStockType`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.stockType),
            });

            if (!response.ok) {
                const errText = (await response.text().catch(() => "")).trim();
                throw new Error(errText || `HTTP error! status: ${response.status}`);
            }

            // Empty body on success — do not call response.json()
            const text = (await response.text()).trim().replace(/^"|"$/g, "");

            return { message: text || "OK" };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. DeleteStockType (POST) — id + user go in the query string, no body
export const deleteStockType = createAsyncThunk<
    DeleteStockTypeResult,
    DeleteStockTypeParams,
    { state: RootState; rejectValue: string }
>(
    "stockType/deleteStockType",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());
        const modUserId = params.modUserId ?? getUserId(getState());
        if (modUserId == null) return rejectWithValue("User not found. Please login again.");

        try {
            const url = `https://erp.glitzit.com/service/api/StockType/DeleteStockType?ID=${params.typeId}&ModUserID=${modUserId}`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) {
                const errText = (await response.text().catch(() => "")).trim();
                throw new Error(errText || `HTTP error! status: ${response.status}`);
            }

            // Body is a bare number (e.g. `0`) — read as text, treat 2xx as success
            const text = (await response.text()).trim().replace(/^"|"$/g, "");

            return { typeId: params.typeId, message: text || "OK" };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const stockTypeSlice = createSlice({
    name: "stockType",
    initialState,
    reducers: {
        clearStockTypeList(state) {
            state.stockTypeList = [];
            state.stockTypeListError = null;
        },
        clearDuplicateCheck(state) {
            state.isDuplicate = null;
            state.duplicateCheckLoading = false;
            state.duplicateCheckError = null;
        },
        clearCreateStockTypeStatus(state) {
            state.createStockTypeLoading = false;
            state.createStockTypeError = null;
            state.createStockTypeSuccessMessage = null;
        },
        clearStockTypeDetail(state) {
            state.stockTypeDetail = null;
            state.stockTypeDetailLoading = false;
            state.stockTypeDetailError = null;
        },
        clearUpdateStockTypeStatus(state) {
            state.updateStockTypeLoading = false;
            state.updateStockTypeError = null;
            state.updateStockTypeSuccessMessage = null;
        },
        clearDeleteStockTypeStatus(state) {
            state.deleteStockTypeLoading = false;
            state.deleteStockTypeError = null;
            state.deleteStockTypeSuccessMessage = null;
        },
        resetStockType() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetAllStockTypes
            .addCase(fetchStockTypeList.pending, (state) => {
                state.stockTypeListLoading = true;
                state.stockTypeListError = null;
            })
            .addCase(fetchStockTypeList.fulfilled, (state, action) => {
                state.stockTypeListLoading = false;
                state.stockTypeList = action.payload;
            })
            .addCase(fetchStockTypeList.rejected, (state, action) => {
                state.stockTypeListLoading = false;
                state.stockTypeListError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkStockTypeDuplication.pending, (state) => {
                state.duplicateCheckLoading = true;
                state.duplicateCheckError = null;
                state.isDuplicate = null;
            })
            .addCase(checkStockTypeDuplication.fulfilled, (state, action) => {
                state.duplicateCheckLoading = false;
                state.isDuplicate = action.payload;
            })
            .addCase(checkStockTypeDuplication.rejected, (state, action) => {
                state.duplicateCheckLoading = false;
                state.duplicateCheckError = action.payload ?? "Unknown error";
            })
            // CreateNewStockType
            .addCase(createStockType.pending, (state) => {
                state.createStockTypeLoading = true;
                state.createStockTypeError = null;
                state.createStockTypeSuccessMessage = null;
            })
            .addCase(createStockType.fulfilled, (state, action) => {
                state.createStockTypeLoading = false;
                state.createStockTypeSuccessMessage = action.payload.message;
            })
            .addCase(createStockType.rejected, (state, action) => {
                state.createStockTypeLoading = false;
                state.createStockTypeError = action.payload ?? "Unknown error";
            })
            // GetStockType
            .addCase(fetchStockTypeById.pending, (state) => {
                state.stockTypeDetailLoading = true;
                state.stockTypeDetailError = null;
                state.stockTypeDetail = null;
            })
            .addCase(fetchStockTypeById.fulfilled, (state, action) => {
                state.stockTypeDetailLoading = false;
                state.stockTypeDetail = action.payload;
            })
            .addCase(fetchStockTypeById.rejected, (state, action) => {
                state.stockTypeDetailLoading = false;
                state.stockTypeDetailError = action.payload ?? "Unknown error";
            })
            // UpdateStockType
            .addCase(updateStockType.pending, (state) => {
                state.updateStockTypeLoading = true;
                state.updateStockTypeError = null;
                state.updateStockTypeSuccessMessage = null;
            })
            .addCase(updateStockType.fulfilled, (state, action) => {
                state.updateStockTypeLoading = false;
                state.updateStockTypeSuccessMessage = action.payload.message;
            })
            .addCase(updateStockType.rejected, (state, action) => {
                state.updateStockTypeLoading = false;
                state.updateStockTypeError = action.payload ?? "Unknown error";
            })
            // DeleteStockType
            .addCase(deleteStockType.pending, (state) => {
                state.deleteStockTypeLoading = true;
                state.deleteStockTypeError = null;
                state.deleteStockTypeSuccessMessage = null;
            })
            .addCase(deleteStockType.fulfilled, (state, action) => {
                state.deleteStockTypeLoading = false;
                state.deleteStockTypeSuccessMessage = action.payload.message;
                // drop the row locally so the table updates instantly
                state.stockTypeList = state.stockTypeList.filter(
                    (s) => s.TypeID !== action.payload.typeId
                );
            })
            .addCase(deleteStockType.rejected, (state, action) => {
                state.deleteStockTypeLoading = false;
                state.deleteStockTypeError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearStockTypeList,
    clearDuplicateCheck,
    clearCreateStockTypeStatus,
    clearStockTypeDetail,
    clearUpdateStockTypeStatus,
    clearDeleteStockTypeStatus,
    resetStockType,
} = stockTypeSlice.actions;

export default stockTypeSlice.reducer;
