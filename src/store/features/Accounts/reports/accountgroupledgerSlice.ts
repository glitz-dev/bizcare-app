import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AccountGroupItem {
    GroupID: number;
    GroupName: string;
}

export interface FetchAccountGroupsParams {
    startWith?: string;                // default "" (returns the full list)
    companyId?: number;                // header only — default 1
    finYearId?: number;                // header only — default 2
}

export interface CheckFinYearParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
    companyId?: number;
    finYearId?: number;
}

// Positional args of sp_TB_Headwise after the two dates: 22, 3, 3, 6, 0, true
export type TrialBalanceSpArgs = [number, number, number, number, number, boolean];

export interface FetchTrialBalanceParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
    spArgs?: TrialBalanceSpArgs;       // default [22, 3, 3, 6, 0, true]
    companyId?: number;
    finYearId?: number;
}

export interface TrialBalanceRow {
    SORDER: number;
    MajorGroupID: number;
    MajorGroupName: string;
    AcGroupID: number;
    GroupName: string;
    HeadID: number;
    HeadName: string;
    DebitOP: number;
    CreditOP: number;
    DebitCur: number;
    CreditCur: number;
    DebitClose: number;
    CreditClose: number;
    Company: string;
    Branch: string;
}

interface ServerResponse<T> {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: T;
        Id: number;
        Info: string | null;
        Approve: boolean | null;
    };
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface AccountGroupLedgerState {
    groupList: AccountGroupItem[];
    groupLoading: boolean;
    groupError: string | null;

    // Financial year validation
    isFinYearValid: boolean | null;    // null = not checked yet
    finYearLoading: boolean;
    finYearError: string | null;

    // Trial balance (head-wise)
    trialBalanceRows: TrialBalanceRow[];
    trialBalanceGrandTotal: TrialBalanceRow | null;
    trialBalanceLoading: boolean;
    trialBalanceError: string | null;
}

const initialState: AccountGroupLedgerState = {
    groupList: [],
    groupLoading: false,
    groupError: null,

    isFinYearValid: null,
    finYearLoading: false,
    finYearError: null,

    trialBalanceRows: [],
    trialBalanceGrandTotal: null,
    trialBalanceLoading: false,
    trialBalanceError: null,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const BASE_URL = "https://cocotuft.glitzit.com/service/api";

interface AuthState {
    userData?: {
        token?: string | null;
    };
}

const getCleanToken = (state: RootState): string | null => {
    const authState = (state as unknown as { auth?: AuthState }).auth;
    let token = authState?.userData?.token || localStorage.getItem("token");
    if (!token) return null;
    token = token.replace(/^Bearer\s+/i, "").trim();
    return token;
};

const buildHeaders = (token: string, companyId = 1, finYearId = 2) => ({
    "Content-Type": "application/json",
    Authorization: token,
    "x-company-id": String(companyId),
    "x-finyear-id": String(finYearId),
});

// ─── Thunks ───────────────────────────────────────────────────────────────────

export const fetchAccountGroups = createAsyncThunk<
    AccountGroupItem[],
    FetchAccountGroupsParams | void,
    { state: RootState; rejectValue: string }
>(
    "accountGroupLedger/fetchAccountGroups",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

        try {
            // encodeURIComponent (not URLSearchParams) so spaces become %20, not "+".
            const url = `${BASE_URL}/AccountGroup/GetAccGroupStartWithForAccGrpSummary?startWith=${encodeURIComponent(startWith)}`;

            const response = await fetch(url, {
                method: "GET",
                headers: buildHeaders(token, companyId, finYearId),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerResponse<AccountGroupItem[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch account groups");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

/**
 * GET /Voucher/CheckValidFinancialyear?fromDate=...&toDate=...
 * The API returns a bare `true`/`false` (not wrapped in `Server`), but a
 * wrapped response is handled too in case the backend changes.
 */
export const checkValidFinancialYear = createAsyncThunk<
    boolean,
    CheckFinYearParams,
    { state: RootState; rejectValue: string }
>(
    "accountGroupLedger/checkValidFinancialYear",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const { fromDate, toDate, companyId = 1, finYearId = 2 } = params;

        try {
            const url =
                `${BASE_URL}/Voucher/CheckValidFinancialyear` +
                `?fromDate=${encodeURIComponent(fromDate)}&toDate=${encodeURIComponent(toDate)}`;

            const response = await fetch(url, {
                method: "GET",
                headers: buildHeaders(token, companyId, finYearId),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: boolean | ServerResponse<boolean> = await response.json();

            if (typeof json === "boolean") return json;

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to validate financial year");
            }
            return Boolean(json.Server.Data);
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

/**
 * GET /Utils/GetReportDataWithLoadedCompany?spUrl=sp_TB_Headwise '<from>', '<to>', 22, 3, 3, 6, 0, true
 * The whole stored-procedure call is passed as one encoded `spUrl` value.
 */
export const fetchTrialBalanceHeadwise = createAsyncThunk<
    { rows: TrialBalanceRow[]; grandTotal: TrialBalanceRow | null },
    FetchTrialBalanceParams,
    { state: RootState; rejectValue: string }
>(
    "accountGroupLedger/fetchTrialBalanceHeadwise",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const {
            fromDate,
            toDate,
            spArgs = [22, 3, 3, 6, 0, true],
            companyId = 1,
            finYearId = 2,
        } = params;

        try {
            const spCall = `sp_TB_Headwise '${fromDate}', '${toDate}', ${spArgs.join(", ")}`;
            const url = `${BASE_URL}/Utils/GetReportDataWithLoadedCompany?spUrl=${encodeURIComponent(spCall)}`;

            const response = await fetch(url, {
                method: "GET",
                headers: buildHeaders(token, companyId, finYearId),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerResponse<TrialBalanceRow[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch trial balance");
            }

            const data = json.Server.Data ?? [];
            // The "GRAND TOTAL" row comes back with HeadID === -1; keep it separate.
            const rows = data.filter((r) => r.HeadID !== -1);
            const grandTotal = data.find((r) => r.HeadID === -1) ?? null;

            return { rows, grandTotal };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const accountGroupLedgerSlice = createSlice({
    name: "accountGroupLedger",
    initialState,
    reducers: {
        clearGroupList: (state) => {
            state.groupList = [];
            state.groupError = null;
        },
        clearFinYearCheck: (state) => {
            state.isFinYearValid = null;
            state.finYearError = null;
        },
        clearTrialBalance: (state) => {
            state.trialBalanceRows = [];
            state.trialBalanceGrandTotal = null;
            state.trialBalanceError = null;
        },
        clearAccountGroupLedgerState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Account groups
            .addCase(fetchAccountGroups.pending, (state) => {
                state.groupLoading = true;
                state.groupError = null;
            })
            .addCase(fetchAccountGroups.fulfilled, (state, action) => {
                state.groupLoading = false;
                state.groupList = action.payload;
            })
            .addCase(fetchAccountGroups.rejected, (state, action) => {
                state.groupLoading = false;
                state.groupError = action.payload ?? "Unknown error";
            })

            // Financial year check
            .addCase(checkValidFinancialYear.pending, (state) => {
                state.finYearLoading = true;
                state.finYearError = null;
                state.isFinYearValid = null;
            })
            .addCase(checkValidFinancialYear.fulfilled, (state, action) => {
                state.finYearLoading = false;
                state.isFinYearValid = action.payload;
            })
            .addCase(checkValidFinancialYear.rejected, (state, action) => {
                state.finYearLoading = false;
                state.isFinYearValid = null;
                state.finYearError = action.payload ?? "Unknown error";
            })

            // Trial balance
            .addCase(fetchTrialBalanceHeadwise.pending, (state) => {
                state.trialBalanceLoading = true;
                state.trialBalanceError = null;
            })
            .addCase(fetchTrialBalanceHeadwise.fulfilled, (state, action) => {
                state.trialBalanceLoading = false;
                state.trialBalanceRows = action.payload.rows;
                state.trialBalanceGrandTotal = action.payload.grandTotal;
            })
            .addCase(fetchTrialBalanceHeadwise.rejected, (state, action) => {
                state.trialBalanceLoading = false;
                state.trialBalanceError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearGroupList,
    clearFinYearCheck,
    clearTrialBalance,
    clearAccountGroupLedgerState,
} = accountGroupLedgerSlice.actions;

export default accountGroupLedgerSlice.reducer;
