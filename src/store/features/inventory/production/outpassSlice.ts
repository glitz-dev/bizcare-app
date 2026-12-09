import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET Store/GetDefaultStore (returns the array directly)
export interface DefaultStore {
    StoreID: number;
    StoreName: string;
}

// GET CommonUtility/GetUserTableColumn?tableCode=OutPass_Tbl
export interface UserTableColumn {
    TableColumnID: number;
    ColumnName: string;
    Show: boolean;
    Width: string; // e.g. "300px"
    ColumnDisplayName: string;
}

// GET UserDocument/GetUserFormWiseDocumentDetails
export interface UserFormWiseDocument {
    DocumentID: number;
    UserDocumentID: number;
    DocumentTypeID: number;
    Approve: boolean;
    Disapprove: boolean;
}

export interface BaseFetchParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchOutpassTableColumnsParams extends BaseFetchParams {
    tableCode?: string; // defaults to "OutPass_Tbl"
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface OutpassState {
    // Store/GetDefaultStore
    defaultStore: DefaultStore[];
    defaultStoreLoading: boolean;
    defaultStoreError: string | null;

    // CommonUtility/GetUserTableColumn
    tableColumns: UserTableColumn[];
    tableColumnsLoading: boolean;
    tableColumnsError: string | null;

    // UserDocument/GetUserFormWiseDocumentDetails
    userDocuments: UserFormWiseDocument[];
    userDocumentsLoading: boolean;
    userDocumentsError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: OutpassState = {
    defaultStore: [],
    defaultStoreLoading: false,
    defaultStoreError: null,

    tableColumns: [],
    tableColumnsLoading: false,
    tableColumnsError: null,

    userDocuments: [],
    userDocumentsLoading: false,
    userDocumentsError: null,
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

/** Shared fetch: returns the parsed JSON as-is */
const apiFetch = async (
    url: URL,
    token: string,
    companyId: number,
    finYearId: number
): Promise<any> => {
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

    return response.json();
};

/** For endpoints that return the payload directly (array / number) */
const apiGetRaw = async <T>(
    url: URL,
    token: string,
    companyId: number,
    finYearId: number
): Promise<T> => (await apiFetch(url, token, companyId, finYearId)) as T;

/** For endpoints wrapped in { Server: { Success, Message, Data } } */
const apiGetData = async <T>(
    url: URL,
    token: string,
    companyId: number,
    finYearId: number
): Promise<T[]> => {
    const json = await apiFetch(url, token, companyId, finYearId);

    if (!json?.Server?.Success) {
        throw new Error(json?.Server?.Message ?? "API returned failure");
    }

    return (json.Server.Data ?? []) as T[];
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

/** Supply From default: Store/GetDefaultStore */
export const fetchDefaultStore = createAsyncThunk<
    DefaultStore[],
    BaseFetchParams | void,
    { state: RootState; rejectValue: string }
>("outpass/fetchDefaultStore", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/Store/GetDefaultStore`);
        const data = await apiGetRaw<DefaultStore[]>(url, token, companyId, finYearId);
        return Array.isArray(data) ? data : [];
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Item grid column config: CommonUtility/GetUserTableColumn?tableCode= */
export const fetchOutpassTableColumns = createAsyncThunk<
    UserTableColumn[],
    FetchOutpassTableColumnsParams | void,
    { state: RootState; rejectValue: string }
>("outpass/fetchTableColumns", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/CommonUtility/GetUserTableColumn`);
        url.searchParams.set("tableCode", params?.tableCode ?? "OutPass_Tbl");

        return await apiGetData<UserTableColumn>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** Approve / disapprove rights per document: UserDocument/GetUserFormWiseDocumentDetails */
export const fetchUserFormWiseDocumentDetails = createAsyncThunk<
    UserFormWiseDocument[],
    BaseFetchParams | void,
    { state: RootState; rejectValue: string }
>("outpass/fetchUserFormWiseDocumentDetails", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/UserDocument/GetUserFormWiseDocumentDetails`);

        return await apiGetData<UserFormWiseDocument>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

// ─── Slice ────────────────────────────────────────────────────────────────────

const outpassSlice = createSlice({
    name: "outpass",
    initialState,
    reducers: {
        clearOutpassData() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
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
            // Table columns
            .addCase(fetchOutpassTableColumns.pending, (state) => {
                state.tableColumnsLoading = true;
                state.tableColumnsError = null;
            })
            .addCase(fetchOutpassTableColumns.fulfilled, (state, action) => {
                state.tableColumnsLoading = false;
                state.tableColumns = action.payload;
            })
            .addCase(fetchOutpassTableColumns.rejected, (state, action) => {
                state.tableColumnsLoading = false;
                state.tableColumnsError = action.payload ?? "Unknown error";
            })
            // User form-wise documents
            .addCase(fetchUserFormWiseDocumentDetails.pending, (state) => {
                state.userDocumentsLoading = true;
                state.userDocumentsError = null;
            })
            .addCase(fetchUserFormWiseDocumentDetails.fulfilled, (state, action) => {
                state.userDocumentsLoading = false;
                state.userDocuments = action.payload;
            })
            .addCase(fetchUserFormWiseDocumentDetails.rejected, (state, action) => {
                state.userDocumentsLoading = false;
                state.userDocumentsError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearOutpassData } = outpassSlice.actions;

export default outpassSlice.reducer;
