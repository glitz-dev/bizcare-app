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

// GET /Store/GetAllStores?rowsPerPage=&currentPage=&searchStr=
// Server envelope response; the list lives in Server.Data
export interface StoreListItem {
    StoreID: number;
    StoreCode: string | null;
    StoreName: string;
    Active: string;                // "Active" | "Inactive"
    CompanyStore: string;          // "CompanyStore" or a single space " " when not a company store
}

// GET /Branch/GetDefaultBranch/
// Server envelope response; Server.Data is a single object (not an array)
export interface DefaultBranchCurrency {
    CurrencyID: number;
    CurrencyCode: string;
    Currency: string;
    Active: boolean;
    CompanyID: number;
    Status: boolean;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    CurrencyGuid: string;
    Symbol: string | null;
    FaClass: string | null;
    FaChar: string | null;
    Common: boolean;
}

export interface DefaultBranchTimeZone {
    TimeZoneID: number;
    TimeZoneDesc: string;
    OffsetMins: number;
    Active: boolean;
    Status: boolean;
}

export interface DefaultBranch {
    CurrencyM: DefaultBranchCurrency | null;
    TimeZoneM: DefaultBranchTimeZone | null;
    BranchID: number;
    BranchCode: string | null;
    BranchName: string;
    LogoPath: string | null;
    ShortName: string | null;
    TimeZoneID: number;
    CompanyID: number;
    FinYearID: number;
    Status: boolean;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    Address: string | null;        // contains "\n" line breaks
    PhoneNo: string | null;
    BranchGUID: string;
    MobileNo: string | null;
    GSTIN: string | null;
    CurrencyID: number;
}

// GET /Department/GetDepartmentStartWith?startWith=
// Returns a flat array (no Server envelope wrapper) — for the Department dropdown
export interface DepartmentOption {
    DepartmentName: string;
    DepartmentID: number;
}

// GET /Branch/GetBranchStartsWith/?startWith=
// Server envelope response; the list lives in Server.Data — for the Branch dropdown
export interface BranchOption {
    BranchName: string;
    BranchID: number;
}

// GET /Store/GetStore?StoreID=
// Returns a flat array (no Server envelope wrapper); the store is item [0].
// Used to populate the edit form.
export interface StoreDetail {
    StoreID: number;
    StoreName: string;
    StoreCode: string | null;
    DepartmentID: number | null;
    BranchID: number;
    SetDefault: boolean | null;    // the "Default" checkbox
    Active: boolean;
    Common: boolean;
    CompanyStore: boolean | null;  // the "Company Store" checkbox
    BranchName: string | null;
    DepartmentName: string | null;
}

// POST /Store/CreateNewStore and POST /Store/UpdateStore — request body
// (both endpoints take the same shape; StoreID is 0 when creating)
export interface SaveStorePayload {
    StoreID: number;
    StoreCode: string;
    StoreName: string;
    Active: boolean;
    Common: boolean;
    BranchID: number;
    BranchName: string;
    DepartmentID: number;
    DepartmentName: string;
    CompanyStore?: boolean | null;
    SetDefault?: boolean | null;
}

export type UpdateStorePayload = SaveStorePayload;

// POST /Store/CreateNewStore — plain-text "OK" response (no Server envelope)
// POST /Store/UpdateStore — empty response body
export interface SaveStoreResult {
    message: string | null;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchStoresParams {
    currentPage?: number;          // default 1
    rowsPerPage?: number;          // default 50
    searchStr?: string;            // default "" (returns all stores)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchDefaultBranchParams {
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// Shared by the Department and Branch StartWith dropdown lookups
export interface FetchStartWithParams {
    startWith?: string;            // default "" (returns all options)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface CheckStoreDuplicationParams {
    storeCode: string;
    storeName: string;
    storeId?: number;              // default 0 (new store)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface SaveStoreParams {
    store: SaveStorePayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchStoreByIdParams {
    storeId: number;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface UpdateStoreParams {
    store: UpdateStorePayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface DeleteStoreParams {
    storeId: number;
    modUserId?: number;            // optional override — defaults to auth state's userId
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// POST /Store/DeleteStore?ID=&ModUserID= — plain "0" response (no Server envelope).
// storeId is returned so the reducer can drop the row from storeList.
export interface DeleteStoreResult {
    storeId: number;
    message: string | null;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface StoreState {
    storeList: StoreListItem[];
    storeListLoading: boolean;
    storeListError: string | null;
    storeListCurrentPage: number;
    storeListRowsPerPage: number;
    storeListSearchStr: string;

    defaultBranch: DefaultBranch | null;
    defaultBranchLoading: boolean;
    defaultBranchError: string | null;

    departments: DepartmentOption[];
    departmentsLoading: boolean;
    departmentsError: string | null;

    branches: BranchOption[];
    branchesLoading: boolean;
    branchesError: string | null;

    storeDuplicate: boolean | null;    // null until CheckDuplication has resolved; true = already exists
    storeDuplicateLoading: boolean;
    storeDuplicateError: string | null;

    storeDetail: StoreDetail | null;
    storeDetailLoading: boolean;
    storeDetailError: string | null;

    saveStoreLoading: boolean;
    saveStoreError: string | null;
    saveStoreSuccessMessage: string | null;

    updateStoreLoading: boolean;
    updateStoreError: string | null;
    updateStoreSuccessMessage: string | null;

    deleteStoreLoading: boolean;
    deleteStoreError: string | null;
    deleteStoreSuccessMessage: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: StoreState = {
    storeList: [],
    storeListLoading: false,
    storeListError: null,
    storeListCurrentPage: 1,
    storeListRowsPerPage: 50,
    storeListSearchStr: "",

    defaultBranch: null,
    defaultBranchLoading: false,
    defaultBranchError: null,

    departments: [],
    departmentsLoading: false,
    departmentsError: null,

    branches: [],
    branchesLoading: false,
    branchesError: null,

    storeDuplicate: null,
    storeDuplicateLoading: false,
    storeDuplicateError: null,

    storeDetail: null,
    storeDetailLoading: false,
    storeDetailError: null,

    saveStoreLoading: false,
    saveStoreError: null,
    saveStoreSuccessMessage: null,

    updateStoreLoading: false,
    updateStoreError: null,
    updateStoreSuccessMessage: null,

    deleteStoreLoading: false,
    deleteStoreError: null,
    deleteStoreSuccessMessage: null,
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

// 1. GetAllStores — Server envelope response; the list lives in Server.Data
export const fetchStores = createAsyncThunk<
    { data: StoreListItem[]; currentPage: number; rowsPerPage: number; searchStr: string },
    FetchStoresParams | void,
    { state: RootState; rejectValue: string }
>(
    "store/fetchStores",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const currentPage = params?.currentPage ?? 1;
        const rowsPerPage = params?.rowsPerPage ?? 50;
        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Store/GetAllStores?rowsPerPage=${rowsPerPage}&currentPage=${currentPage}&searchStr=${encodeURIComponent(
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

            const json: ServerEnvelope<StoreListItem[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load stores");
            }

            return {
                data: json.Server.Data ?? [],
                currentPage,
                rowsPerPage,
                searchStr,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetDefaultBranch — Server envelope response; Server.Data is a single
// object — used to pre-select the Branch on the create form
export const fetchDefaultBranch = createAsyncThunk<
    DefaultBranch,
    FetchDefaultBranchParams | void,
    { state: RootState; rejectValue: string }
>(
    "store/fetchDefaultBranch",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Branch/GetDefaultBranch/`;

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

            const json: ServerEnvelope<DefaultBranch | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load default branch");
            }

            if (!json.Server.Data) throw new Error("Default branch not found");

            return json.Server.Data;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. GetDepartmentStartWith — flat array response (no envelope) — for the
// Department dropdown
export const fetchDepartments = createAsyncThunk<
    DepartmentOption[],
    FetchStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "store/fetchDepartments",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Department/GetDepartmentStartWith?startWith=${encodeURIComponent(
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

            const json: DepartmentOption[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetBranchStartsWith — Server envelope response; the list lives in
// Server.Data — for the Branch dropdown
export const fetchBranches = createAsyncThunk<
    BranchOption[],
    FetchStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "store/fetchBranches",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Branch/GetBranchStartsWith/?startWith=${encodeURIComponent(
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

            const json: ServerEnvelope<BranchOption[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load branches");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. CheckDuplication — returns a bare JSON boolean (no envelope).
// true means a store with this code/name already exists.
export const checkStoreDuplication = createAsyncThunk<
    boolean,
    CheckStoreDuplicationParams,
    { state: RootState; rejectValue: string }
>(
    "store/checkStoreDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const storeId = params.storeId ?? 0;
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Store/CheckDuplication?StoreCode=${encodeURIComponent(
                params.storeCode
            )}&StoreName=${encodeURIComponent(params.storeName)}&StoreID=${storeId}`;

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

// 6. CreateNewStore (POST) — plain-text "OK" response, not JSON, so the body
// is read with response.text(). Only the create call (StoreID 0) has been
// observed; no separate update endpoint was provided.
export const saveStore = createAsyncThunk<
    SaveStoreResult,
    SaveStoreParams,
    { state: RootState; rejectValue: string }
>(
    "store/saveStore",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Store/CreateNewStore`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.store),
            });

            const text = (await response.text()).replace(/^"|"$/g, "").trim();

            if (!response.ok) throw new Error(text || `HTTP error! status: ${response.status}`);

            return { message: text || null };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 7. GetStore — flat array response (no envelope); the store is item [0].
// Used to populate the edit form.
export const fetchStoreById = createAsyncThunk<
    StoreDetail,
    FetchStoreByIdParams,
    { state: RootState; rejectValue: string }
>(
    "store/fetchStoreById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Store/GetStore?StoreID=${params.storeId}`;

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

            const json: StoreDetail[] = await response.json();

            const store = json?.[0];
            if (!store) throw new Error("Store not found");

            return store;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 8. UpdateStore (POST) — the response body is empty, so success is judged
// by response.ok alone and any text that does come back is passed through.
export const updateStore = createAsyncThunk<
    SaveStoreResult,
    UpdateStoreParams,
    { state: RootState; rejectValue: string }
>(
    "store/updateStore",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Store/UpdateStore`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.store),
            });

            const text = (await response.text()).replace(/^"|"$/g, "").trim();

            if (!response.ok) throw new Error(text || `HTTP error! status: ${response.status}`);

            return { message: text || null };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 9. DeleteStore (POST) — the id and modifying user go in the query string and
// the response is a bare "0" (not JSON), so the body is read with response.text()
// and success is judged by response.ok.
export const deleteStore = createAsyncThunk<
    DeleteStoreResult,
    DeleteStoreParams,
    { state: RootState; rejectValue: string }
>(
    "store/deleteStore",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const modUserId = params.modUserId ?? getUserId(getState());
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Store/DeleteStore?ID=${params.storeId}&ModUserID=${modUserId}`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            const text = (await response.text()).replace(/^"|"$/g, "").trim();

            if (!response.ok) throw new Error(text || `HTTP error! status: ${response.status}`);

            return { storeId: params.storeId, message: text || null };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const storeSlice = createSlice({
    name: "store",
    initialState,
    reducers: {
        clearStoreList(state) {
            state.storeList = [];
            state.storeListError = null;
        },
        clearDefaultBranch(state) {
            state.defaultBranch = null;
            state.defaultBranchError = null;
        },
        clearDepartments(state) {
            state.departments = [];
            state.departmentsError = null;
        },
        clearBranches(state) {
            state.branches = [];
            state.branchesError = null;
        },
        clearStoreDuplicate(state) {
            state.storeDuplicate = null;
            state.storeDuplicateLoading = false;
            state.storeDuplicateError = null;
        },
        clearStoreDetail(state) {
            state.storeDetail = null;
            state.storeDetailError = null;
        },
        clearSaveStoreStatus(state) {
            state.saveStoreLoading = false;
            state.saveStoreError = null;
            state.saveStoreSuccessMessage = null;
        },
        clearUpdateStoreStatus(state) {
            state.updateStoreLoading = false;
            state.updateStoreError = null;
            state.updateStoreSuccessMessage = null;
        },
        clearDeleteStoreStatus(state) {
            state.deleteStoreLoading = false;
            state.deleteStoreError = null;
            state.deleteStoreSuccessMessage = null;
        },
        resetStore() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetAllStores
            .addCase(fetchStores.pending, (state) => {
                state.storeListLoading = true;
                state.storeListError = null;
            })
            .addCase(fetchStores.fulfilled, (state, action) => {
                state.storeListLoading = false;
                state.storeList = action.payload.data;
                state.storeListCurrentPage = action.payload.currentPage;
                state.storeListRowsPerPage = action.payload.rowsPerPage;
                state.storeListSearchStr = action.payload.searchStr;
            })
            .addCase(fetchStores.rejected, (state, action) => {
                state.storeListLoading = false;
                state.storeListError = action.payload ?? "Unknown error";
            })
            // GetDefaultBranch
            .addCase(fetchDefaultBranch.pending, (state) => {
                state.defaultBranchLoading = true;
                state.defaultBranchError = null;
            })
            .addCase(fetchDefaultBranch.fulfilled, (state, action) => {
                state.defaultBranchLoading = false;
                state.defaultBranch = action.payload;
            })
            .addCase(fetchDefaultBranch.rejected, (state, action) => {
                state.defaultBranchLoading = false;
                state.defaultBranchError = action.payload ?? "Unknown error";
            })
            // GetDepartmentStartWith
            .addCase(fetchDepartments.pending, (state) => {
                state.departmentsLoading = true;
                state.departmentsError = null;
            })
            .addCase(fetchDepartments.fulfilled, (state, action) => {
                state.departmentsLoading = false;
                state.departments = action.payload;
            })
            .addCase(fetchDepartments.rejected, (state, action) => {
                state.departmentsLoading = false;
                state.departmentsError = action.payload ?? "Unknown error";
            })
            // GetBranchStartsWith
            .addCase(fetchBranches.pending, (state) => {
                state.branchesLoading = true;
                state.branchesError = null;
            })
            .addCase(fetchBranches.fulfilled, (state, action) => {
                state.branchesLoading = false;
                state.branches = action.payload;
            })
            .addCase(fetchBranches.rejected, (state, action) => {
                state.branchesLoading = false;
                state.branchesError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkStoreDuplication.pending, (state) => {
                state.storeDuplicateLoading = true;
                state.storeDuplicateError = null;
            })
            .addCase(checkStoreDuplication.fulfilled, (state, action) => {
                state.storeDuplicateLoading = false;
                state.storeDuplicate = action.payload;
            })
            .addCase(checkStoreDuplication.rejected, (state, action) => {
                state.storeDuplicateLoading = false;
                state.storeDuplicateError = action.payload ?? "Unknown error";
            })
            // CreateNewStore
            .addCase(saveStore.pending, (state) => {
                state.saveStoreLoading = true;
                state.saveStoreError = null;
                state.saveStoreSuccessMessage = null;
            })
            .addCase(saveStore.fulfilled, (state, action) => {
                state.saveStoreLoading = false;
                state.saveStoreSuccessMessage = action.payload.message;
            })
            .addCase(saveStore.rejected, (state, action) => {
                state.saveStoreLoading = false;
                state.saveStoreError = action.payload ?? "Unknown error";
            })
            // GetStore
            .addCase(fetchStoreById.pending, (state) => {
                state.storeDetailLoading = true;
                state.storeDetailError = null;
            })
            .addCase(fetchStoreById.fulfilled, (state, action) => {
                state.storeDetailLoading = false;
                state.storeDetail = action.payload;
            })
            .addCase(fetchStoreById.rejected, (state, action) => {
                state.storeDetailLoading = false;
                state.storeDetailError = action.payload ?? "Unknown error";
            })
            // UpdateStore
            .addCase(updateStore.pending, (state) => {
                state.updateStoreLoading = true;
                state.updateStoreError = null;
                state.updateStoreSuccessMessage = null;
            })
            .addCase(updateStore.fulfilled, (state, action) => {
                state.updateStoreLoading = false;
                state.updateStoreSuccessMessage = action.payload.message;
            })
            .addCase(updateStore.rejected, (state, action) => {
                state.updateStoreLoading = false;
                state.updateStoreError = action.payload ?? "Unknown error";
            })
            // DeleteStore
            .addCase(deleteStore.pending, (state) => {
                state.deleteStoreLoading = true;
                state.deleteStoreError = null;
                state.deleteStoreSuccessMessage = null;
            })
            .addCase(deleteStore.fulfilled, (state, action) => {
                state.deleteStoreLoading = false;
                state.deleteStoreSuccessMessage = action.payload.message;
                // drop the row locally so the list updates without a refetch
                state.storeList = state.storeList.filter(
                    (s) => s.StoreID !== action.payload.storeId
                );
            })
            .addCase(deleteStore.rejected, (state, action) => {
                state.deleteStoreLoading = false;
                state.deleteStoreError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearStoreList,
    clearDefaultBranch,
    clearDepartments,
    clearBranches,
    clearStoreDuplicate,
    clearStoreDetail,
    clearSaveStoreStatus,
    clearUpdateStoreStatus,
    clearDeleteStoreStatus,
    resetStore,
} = storeSlice.actions;

export default storeSlice.reducer;
