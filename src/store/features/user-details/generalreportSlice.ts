import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// Every API in this slice returns the Server envelope
export interface ServerEnvelope<T = unknown> {
    Server: {
        Success: boolean;
        Message: string;
        MessageId: number | null;
        Data: T;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /Utils/GetTestCall
// Envelope with Data = null on success
export type TestCallResponse = ServerEnvelope<null>;

// GET /Utils/GetReportDataWithLoadedCompany?spUrl=rptUserDocumentDetails+1
// Envelope with Data = UserDocumentDetail[]
export interface UserDocumentDetail {
    UsersID: number;
    Username: string | null;           // null for system rows (UsersID 0, 1, 2, 1002 ...)
    DocumentID: number;
    UserDocumentID: number;
    DocumentTypeID: number | null;
    Approve: "YES" | "NO";
    Disapprove: "YES" | "NO";
    DocumentName: string | null;
}

export type UserDocumentDetailsResponse = ServerEnvelope<UserDocumentDetail[]>;

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchTestCallParams {
    companyId?: number;
    finYearId?: number;
}

// Generic report call. The API takes `spUrl` as "<storedProcName>+<arg1>+<arg2>",
// e.g. spName = "rptUserDocumentDetails", spArgs = [1]  ->  spUrl=rptUserDocumentDetails+1
export interface FetchReportDataParams {
    spName: string;
    spArgs?: (string | number)[];
    companyId?: number;
    finYearId?: number;
}

export interface FetchUserDocumentDetailsParams {
    spArg?: number;                    // default 1
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface GeneralReportState {
    testCallLoading: boolean;
    testCallSuccess: boolean;
    testCallMessage: string | null;
    testCallError: string | null;

    userDocumentDetails: UserDocumentDetail[];
    userDocumentDetailsLoading: boolean;
    userDocumentDetailsError: string | null;

    // Result of the most recent generic fetchReportData call
    reportData: unknown[];
    reportDataLoading: boolean;
    reportDataError: string | null;
}

const initialState: GeneralReportState = {
    testCallLoading: false,
    testCallSuccess: false,
    testCallMessage: null,
    testCallError: null,

    userDocumentDetails: [],
    userDocumentDetailsLoading: false,
    userDocumentDetailsError: null,

    reportData: [],
    reportDataLoading: false,
    reportDataError: null,
};

// ─── Helper ───────────────────────────────────────────────────────────────────

const BASE_URL = "https://erp.glitzit.com/service/api";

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

// Builds "<spName>+<arg1>+<arg2>". The "+" separators are intentionally left
// unencoded (the API reads them as spaces); each part is encoded on its own.
const buildSpUrl = (spName: string, spArgs: (string | number)[] = []): string =>
    [spName, ...spArgs].map((part) => encodeURIComponent(String(part))).join("+");

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetTestCall — Server envelope, Data is null
export const fetchTestCall = createAsyncThunk<
    TestCallResponse,
    FetchTestCallParams | void,
    { state: RootState; rejectValue: string }
>(
    "generalReport/fetchTestCall",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `${BASE_URL}/Utils/GetTestCall`;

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

            const json: TestCallResponse = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Test call failed");
            }

            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetReportDataWithLoadedCompany — generic, works for any report stored procedure
export const fetchReportData = createAsyncThunk<
    unknown[],
    FetchReportDataParams,
    { state: RootState; rejectValue: string }
>(
    "generalReport/fetchReportData",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `${BASE_URL}/Utils/GetReportDataWithLoadedCompany?spUrl=${buildSpUrl(params.spName, params.spArgs)}`;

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

            const json: ServerEnvelope<unknown[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to load report data");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. rptUserDocumentDetails — typed wrapper for GetReportDataWithLoadedCompany
export const fetchUserDocumentDetails = createAsyncThunk<
    UserDocumentDetail[],
    FetchUserDocumentDetailsParams | void,
    { state: RootState; rejectValue: string }
>(
    "generalReport/fetchUserDocumentDetails",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const spArg = params?.spArg ?? 1;
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `${BASE_URL}/Utils/GetReportDataWithLoadedCompany?spUrl=${buildSpUrl("rptUserDocumentDetails", [spArg])}`;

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

            const json: UserDocumentDetailsResponse = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to load user document details");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const generalReportSlice = createSlice({
    name: "generalReport",
    initialState,
    reducers: {
        clearTestCall(state) {
            state.testCallLoading = false;
            state.testCallSuccess = false;
            state.testCallMessage = null;
            state.testCallError = null;
        },
        clearUserDocumentDetails(state) {
            state.userDocumentDetails = [];
            state.userDocumentDetailsLoading = false;
            state.userDocumentDetailsError = null;
        },
        clearReportData(state) {
            state.reportData = [];
            state.reportDataLoading = false;
            state.reportDataError = null;
        },
        resetGeneralReport() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetTestCall
            .addCase(fetchTestCall.pending, (state) => {
                state.testCallLoading = true;
                state.testCallSuccess = false;
                state.testCallMessage = null;
                state.testCallError = null;
            })
            .addCase(fetchTestCall.fulfilled, (state, action) => {
                state.testCallLoading = false;
                state.testCallSuccess = true;
                state.testCallMessage = action.payload.Server.Message;
            })
            .addCase(fetchTestCall.rejected, (state, action) => {
                state.testCallLoading = false;
                state.testCallSuccess = false;
                state.testCallError = action.payload ?? "Unknown error";
            })
            // GetReportDataWithLoadedCompany (generic)
            .addCase(fetchReportData.pending, (state) => {
                state.reportDataLoading = true;
                state.reportDataError = null;
            })
            .addCase(fetchReportData.fulfilled, (state, action) => {
                state.reportDataLoading = false;
                state.reportData = action.payload;
            })
            .addCase(fetchReportData.rejected, (state, action) => {
                state.reportDataLoading = false;
                state.reportDataError = action.payload ?? "Unknown error";
            })
            // rptUserDocumentDetails
            .addCase(fetchUserDocumentDetails.pending, (state) => {
                state.userDocumentDetailsLoading = true;
                state.userDocumentDetailsError = null;
            })
            .addCase(fetchUserDocumentDetails.fulfilled, (state, action) => {
                state.userDocumentDetailsLoading = false;
                state.userDocumentDetails = action.payload;
            })
            .addCase(fetchUserDocumentDetails.rejected, (state, action) => {
                state.userDocumentDetailsLoading = false;
                state.userDocumentDetailsError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearTestCall,
    clearUserDocumentDetails,
    clearReportData,
    resetGeneralReport,
} = generalReportSlice.actions;

export default generalReportSlice.reducer;
