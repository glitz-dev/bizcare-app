import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET DocumentM/GetDocumentStartWith?DocumentType=PROCESS ORDER&StartWith=
export interface ProcessOrderDocument {
    DocumentID: number;
    DocumentName: string;
    SetDefault: boolean;
    PrintModName: string | null;
    Declaration: string | null;
    ShortName: string;
    CreditHeadID: number;
    Automation: boolean;
    CreditAccount: string;
    DebitHeadID: number;
    DebitAccount: string;
    Prefix: string;
    Suffix: string | null;
    StartingNo: number;
    BackgroundColor: string;
    PanelColor: string;
    TaxMasterID: number;
    IsGST: boolean;
    IsVAT: boolean;
    EnableAddCharges: boolean;
    EnableDedCharges: boolean;
    GroupCode: string | null;
    CurrencyID: number;
    Currency: string;
    ExchRate: number;
    DocumentTypeID: number;
}

export interface FetchProcessOrderDocumentsParams {
    documentType?: string; // defaults to "PROCESS ORDER"
    startWith?: string; // empty string returns all documents of the type
    companyId?: number;
    finYearId?: number;
}

export interface BaseFetchParams {
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ProcessOrderState {
    // DocumentM/GetDocumentStartWith
    documents: ProcessOrderDocument[];
    documentsLoading: boolean;
    documentsError: string | null;

    // CommonUtility/GetConversionFactorForSqMtrToSqFt
    sqMtrToSqFt: number | null;
    sqMtrToSqFtLoading: boolean;
    sqMtrToSqFtError: string | null;

    // CommonUtility/GetConversionFactorForSqFtToSqMtr
    sqFtToSqMtr: number | null;
    sqFtToSqMtrLoading: boolean;
    sqFtToSqMtrError: string | null;

    // CommonUtility/GetPaintItem
    paintItem: number | null;
    paintItemLoading: boolean;
    paintItemError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ProcessOrderState = {
    documents: [],
    documentsLoading: false,
    documentsError: null,

    sqMtrToSqFt: null,
    sqMtrToSqFtLoading: false,
    sqMtrToSqFtError: null,

    sqFtToSqMtr: null,
    sqFtToSqMtrLoading: false,
    sqFtToSqMtrError: null,

    paintItem: null,
    paintItemLoading: false,
    paintItemError: null,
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

/**
 * GET helper: these endpoints return the payload directly
 * (an array or a bare number), not the { Server: { Data } } envelope.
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

    return (await response.json()) as T;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

/** Document dropdown / next number: DocumentM/GetDocumentStartWith */
export const fetchProcessOrderDocuments = createAsyncThunk<
    ProcessOrderDocument[],
    FetchProcessOrderDocumentsParams | void,
    { state: RootState; rejectValue: string }
>("processOrder/fetchDocuments", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/DocumentM/GetDocumentStartWith`);
        url.searchParams.set("DocumentType", params?.documentType ?? "PROCESS ORDER");
        url.searchParams.set("StartWith", params?.startWith ?? "");

        const data = await apiGet<ProcessOrderDocument[]>(url, token, companyId, finYearId);
        return Array.isArray(data) ? data : [];
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** CommonUtility/GetConversionFactorForSqMtrToSqFt */
export const fetchSqMtrToSqFt = createAsyncThunk<
    number,
    BaseFetchParams | void,
    { state: RootState; rejectValue: string }
>("processOrder/fetchSqMtrToSqFt", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/CommonUtility/GetConversionFactorForSqMtrToSqFt`);
        return await apiGet<number>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** CommonUtility/GetConversionFactorForSqFtToSqMtr */
export const fetchSqFtToSqMtr = createAsyncThunk<
    number,
    BaseFetchParams | void,
    { state: RootState; rejectValue: string }
>("processOrder/fetchSqFtToSqMtr", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/CommonUtility/GetConversionFactorForSqFtToSqMtr`);
        return await apiGet<number>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

/** CommonUtility/GetPaintItem */
export const fetchPaintItem = createAsyncThunk<
    number,
    BaseFetchParams | void,
    { state: RootState; rejectValue: string }
>("processOrder/fetchPaintItem", async (params, { rejectWithValue, getState }) => {
    const state = getState();
    const token = getCleanToken(state);
    if (!token) return rejectWithValue("No authentication token found. Please login again.");

    const companyId = getCompanyId(state, params?.companyId);
    const finYearId = getFinYearId(state, params?.finYearId);

    try {
        const url = new URL(`${BASE_URL}/CommonUtility/GetPaintItem`);
        return await apiGet<number>(url, token, companyId, finYearId);
    } catch (err: unknown) {
        return rejectWithValue(err instanceof Error ? err.message : "Network error");
    }
});

// ─── Slice ────────────────────────────────────────────────────────────────────

const processOrderSlice = createSlice({
    name: "processOrder",
    initialState,
    reducers: {
        clearProcessOrderData() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // Documents
            .addCase(fetchProcessOrderDocuments.pending, (state) => {
                state.documentsLoading = true;
                state.documentsError = null;
            })
            .addCase(fetchProcessOrderDocuments.fulfilled, (state, action) => {
                state.documentsLoading = false;
                state.documents = action.payload;
            })
            .addCase(fetchProcessOrderDocuments.rejected, (state, action) => {
                state.documentsLoading = false;
                state.documentsError = action.payload ?? "Unknown error";
            })
            // Sq.Mtr → Sq.Ft
            .addCase(fetchSqMtrToSqFt.pending, (state) => {
                state.sqMtrToSqFtLoading = true;
                state.sqMtrToSqFtError = null;
            })
            .addCase(fetchSqMtrToSqFt.fulfilled, (state, action) => {
                state.sqMtrToSqFtLoading = false;
                state.sqMtrToSqFt = action.payload;
            })
            .addCase(fetchSqMtrToSqFt.rejected, (state, action) => {
                state.sqMtrToSqFtLoading = false;
                state.sqMtrToSqFtError = action.payload ?? "Unknown error";
            })
            // Sq.Ft → Sq.Mtr
            .addCase(fetchSqFtToSqMtr.pending, (state) => {
                state.sqFtToSqMtrLoading = true;
                state.sqFtToSqMtrError = null;
            })
            .addCase(fetchSqFtToSqMtr.fulfilled, (state, action) => {
                state.sqFtToSqMtrLoading = false;
                state.sqFtToSqMtr = action.payload;
            })
            .addCase(fetchSqFtToSqMtr.rejected, (state, action) => {
                state.sqFtToSqMtrLoading = false;
                state.sqFtToSqMtrError = action.payload ?? "Unknown error";
            })
            // Paint item
            .addCase(fetchPaintItem.pending, (state) => {
                state.paintItemLoading = true;
                state.paintItemError = null;
            })
            .addCase(fetchPaintItem.fulfilled, (state, action) => {
                state.paintItemLoading = false;
                state.paintItem = action.payload;
            })
            .addCase(fetchPaintItem.rejected, (state, action) => {
                state.paintItemLoading = false;
                state.paintItemError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearProcessOrderData } = processOrderSlice.actions;

export default processOrderSlice.reducer;
