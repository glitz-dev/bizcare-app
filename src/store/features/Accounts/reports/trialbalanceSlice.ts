import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CheckFinYearParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
}

export interface FetchTrialBalanceParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
    isHeadwise?: boolean;              // false → sp_TB_Groupwise, true → sp_TB_Headwise (default false)
    companyId?: number;                // default 3
    finYearId?: number;                // default 22
    acGroupId?: number;                // default 0
}

interface TrialBalanceBase {
    SORDER: number;
    MajorGroupID: number;
    MajorGroupName: string | null;
    AcGroupID: number;
    GroupName: string | null;
    DebitOP: number | null;
    CreditOP: number | null;
    DebitCur: number | null;
    CreditCur: number | null;
    DebitClose: number | null;
    CreditClose: number | null;
    Company: string | null;
    Branch: string | null;
}

/** Row of sp_TB_Groupwise. */
export interface TrialBalanceGroupItem extends TrialBalanceBase {
    LinkGroupID: number;
    LinkGroup: string | null;
}

/** Row of sp_TB_Headwise. */
export interface TrialBalanceHeadItem extends TrialBalanceBase {
    HeadID: number;
    HeadName: string | null;
}

export type TrialBalanceRow = TrialBalanceGroupItem | TrialBalanceHeadItem;

export type TrialBalanceMode = "groupwise" | "headwise";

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

export interface TrialBalanceState {
    // Financial-year validation for the chosen date range
    finYearValid: boolean | null;      // null until checked
    finYearChecking: boolean;
    finYearError: string | null;

    // Report
    trialBalanceList: TrialBalanceRow[];       // one row per group / head
    grandTotalRow: TrialBalanceRow | null;     // the "GRAND TOTAL" line
    reportMode: TrialBalanceMode | null;       // which report the rows belong to
    trialBalanceLoading: boolean;
    trialBalanceError: string | null;
}

const initialState: TrialBalanceState = {
    finYearValid: null,
    finYearChecking: false,
    finYearError: null,

    trialBalanceList: [],
    grandTotalRow: null,
    reportMode: null,
    trialBalanceLoading: false,
    trialBalanceError: null,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const BASE_URL = "https://cocotuft.glitzit.com/service/api";

const NO_TOKEN = "No authentication token found. Please login again.";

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

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Network error");

const getJson = async <T>(url: string, headers: Record<string, string>): Promise<T> => {
    const response = await fetch(url, { method: "GET", headers });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return response.json();
};

/** Returns `Server.Data`, or throws the server's message when `Success` is false. */
const unwrapServer = <T>(json: ServerResponse<T>, fallback: string): T => {
    if (!json?.Server?.Success) throw new Error(json?.Server?.Message ?? fallback);
    return json.Server.Data;
};

// The grand-total line has AcGroupID === -1; its label is in GroupName (groupwise)
// or HeadName (headwise).
const isGrandTotal = (row: TrialBalanceRow) => {
    const label = "HeadName" in row ? row.HeadName : row.GroupName;
    return row.AcGroupID === -1 && (label ?? "").trim().toUpperCase() === "GRAND TOTAL";
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type ThunkConfig = { state: RootState; rejectValue: string };

// ─── Thunks ───────────────────────────────────────────────────────────────────

/**
 * GET /Voucher/CheckValidFinancialyear?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD
 * The API returns a bare boolean (not wrapped in `Server`); a wrapped boolean is handled too.
 * Run this before fetchTrialBalance — when it resolves to false, don't load the report.
 */
export const checkFinancialYear = createAsyncThunk<boolean, CheckFinYearParams, ThunkConfig>(
    "trialBalance/checkFinancialYear",
    async ({ fromDate, toDate }, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        try {
            const url =
                `${BASE_URL}/Voucher/CheckValidFinancialyear` +
                `?fromDate=${encodeURIComponent(fromDate)}` +
                `&toDate=${encodeURIComponent(toDate)}`;

            const json = await getJson<boolean | ServerResponse<boolean>>(url, buildHeaders(token));

            if (typeof json === "boolean") return json;
            return Boolean(unwrapServer(json, "Failed to validate financial year"));
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

/**
 * GET /Utils/GetReportDataWithLoadedCompany?spUrl=<stored procedure call>
 *
 * Groupwise:  sp_TB_Groupwise '<from>', '<to>',<finYearId>, <companyId>, <companyId>, <acGroupId>, 0, true
 * Headwise:   sp_TB_Headwise  '<from>', '<to>',<finYearId>, <companyId>, <companyId>, <acGroupId>, 0, true, false
 *
 * Parameter order is taken from the captured requests
 * (sp_TB_Groupwise '2026-04-01', '2026-11-17',22, 3, 3, 0, 0, true): 22 = financial year,
 * 3 = company (sent twice), 0 = account group, then 0 / true (and false for headwise)
 * unchanged — the meaning of those trailing values is not confirmed.
 *
 * The response mixes one row per group/head with a GRAND TOTAL row (AcGroupID -1);
 * they are split apart here.
 */
export const fetchTrialBalance = createAsyncThunk<
    { rows: TrialBalanceRow[]; grandTotalRow: TrialBalanceRow | null; mode: TrialBalanceMode },
    FetchTrialBalanceParams,
    ThunkConfig
>(
    "trialBalance/fetchTrialBalance",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        const {
            fromDate,
            toDate,
            isHeadwise = false,
            companyId = 3,
            finYearId = 22,
            acGroupId = 0,
        } = params;

        // These values are placed inside the stored-procedure string, so only plain
        // dates and integers are allowed through.
        if (!DATE_RE.test(fromDate) || !DATE_RE.test(toDate)) {
            return rejectWithValue("Invalid date range.");
        }
        if (![companyId, acGroupId, finYearId].every(Number.isInteger)) {
            return rejectWithValue("Invalid company, account group or financial year.");
        }

        try {
            const common =
                `'${fromDate}', '${toDate}',${finYearId}, ` +
                `${companyId}, ${companyId}, ${acGroupId}, 0, true`;
            const sp = isHeadwise
                ? `sp_TB_Headwise ${common}, false`
                : `sp_TB_Groupwise ${common} `;

            const url = `${BASE_URL}/Utils/GetReportDataWithLoadedCompany?spUrl=${encodeURIComponent(sp)}`;

            const json = await getJson<ServerResponse<TrialBalanceRow[]>>(
                url,
                buildHeaders(token, companyId, finYearId)
            );

            const data = unwrapServer(json, "Failed to fetch trial balance") ?? [];

            const grandTotalRow = data.find(isGrandTotal) ?? null;
            const rows = data.filter((r) => r.AcGroupID !== -1);

            return {
                rows,
                grandTotalRow,
                mode: isHeadwise ? ("headwise" as const) : ("groupwise" as const),
            };
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const trialBalanceSlice = createSlice({
    name: "trialBalance",
    initialState,
    reducers: {
        clearFinYearCheck: (state) => {
            state.finYearValid = null;
            state.finYearError = null;
        },
        clearTrialBalance: (state) => {
            state.trialBalanceList = [];
            state.grandTotalRow = null;
            state.reportMode = null;
            state.trialBalanceError = null;
        },
        clearTrialBalanceState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Financial-year check
            .addCase(checkFinancialYear.pending, (state) => {
                state.finYearChecking = true;
                state.finYearError = null;
                state.finYearValid = null;
            })
            .addCase(checkFinancialYear.fulfilled, (state, action) => {
                state.finYearChecking = false;
                state.finYearValid = action.payload;
            })
            .addCase(checkFinancialYear.rejected, (state, action) => {
                state.finYearChecking = false;
                state.finYearError = action.payload ?? "Unknown error";
            })

            // Trial balance report
            .addCase(fetchTrialBalance.pending, (state) => {
                state.trialBalanceLoading = true;
                state.trialBalanceError = null;
            })
            .addCase(fetchTrialBalance.fulfilled, (state, action) => {
                state.trialBalanceLoading = false;
                state.trialBalanceList = action.payload.rows;
                state.grandTotalRow = action.payload.grandTotalRow;
                state.reportMode = action.payload.mode;
            })
            .addCase(fetchTrialBalance.rejected, (state, action) => {
                state.trialBalanceLoading = false;
                state.trialBalanceError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearFinYearCheck,
    clearTrialBalance,
    clearTrialBalanceState,
} = trialBalanceSlice.actions;

export default trialBalanceSlice.reducer;
