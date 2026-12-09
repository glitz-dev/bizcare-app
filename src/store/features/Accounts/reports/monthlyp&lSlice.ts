import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FetchCompaniesParams {
    startWith?: string;                // default "" (all companies)
}

export interface FetchAccountGroupsParams {
    startWith?: string;                // default "" (all account groups)
}

export interface CheckFinYearParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
}

export interface FetchMonthlyProfitAndLossParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
    companyId?: number;                // default 3
    acGroupId?: number;                // default 0 → all account groups
    includeInventory?: boolean;        // "Include Inventory" checkbox (default false)
    finYearId?: number;                // header only, default 22 (the SP itself takes no finyear)
}

/** Row of Company/GetCompanyStartWith. */
export interface CompanyItem {
    CompanyName: string;
    CompanyID: number;
    Code: string | null;
}

/** Row of AccountGroup/GetAccGroupStartWithForAccGrp. */
export interface AccountGroupItem {
    GroupID: number;
    GroupName: string;
}

/**
 * Row of sp_PandLMajorGroupwise_Monthly.
 *
 * Group rows carry a real AcGroupID. The summary lines (TOTAL INCOME, TOTAL EXPENSE,
 * NET PROFIT / LOSS) have AcGroupID === -1 and MajorGroupName "".
 *
 * SortOrder gives the display order:
 *   1.0  income groups  →  1.5  TOTAL INCOME
 *   2.0  expense groups →  2.5  TOTAL EXPENSE
 *   3.0  NET PROFIT / LOSS
 */
export interface MonthlyProfitAndLossRow {
    AcGroupID: number;
    AcGroupName: string | null;
    DebitCur: number;
    CreditCur: number;
    DebitClose: number;
    CreditClose: number;
    MajorGroupID: number;
    MajorGroupName: string | null;     // "INCOME" / "EXPENSE"
    CompanyName: string | null;
    BranchName: string | null;
    LinkGroupID: number;
    LinkedGroupExist: number;
    SortOrder: number;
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

export interface MonthlyProfitAndLossState {
    // Company dropdown
    companyList: CompanyItem[];
    companyLoading: boolean;
    companyError: string | null;

    // Account group dropdown
    accountGroupList: AccountGroupItem[];
    accountGroupLoading: boolean;
    accountGroupError: string | null;

    // Financial-year validation for the chosen date range
    finYearValid: boolean | null;      // null until checked
    finYearChecking: boolean;
    finYearError: string | null;

    // Report
    monthlyPnlList: MonthlyProfitAndLossRow[];     // one row per account group (server order)
    summaryRows: MonthlyProfitAndLossRow[];        // TOTAL INCOME / TOTAL EXPENSE / NET PROFIT / LOSS
    monthlyPnlLoading: boolean;
    monthlyPnlError: string | null;
}

const initialState: MonthlyProfitAndLossState = {
    companyList: [],
    companyLoading: false,
    companyError: null,

    accountGroupList: [],
    accountGroupLoading: false,
    accountGroupError: null,

    finYearValid: null,
    finYearChecking: false,
    finYearError: null,

    monthlyPnlList: [],
    summaryRows: [],
    monthlyPnlLoading: false,
    monthlyPnlError: null,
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

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type ThunkConfig = { state: RootState; rejectValue: string };

// ─── Thunks ───────────────────────────────────────────────────────────────────

/**
 * GET /Company/GetCompanyStartWith?startWith=
 * Server envelope; Data = [{ CompanyName, CompanyID, Code }]. Feeds the Company dropdown.
 */
export const fetchCompanies = createAsyncThunk<CompanyItem[], FetchCompaniesParams | undefined, ThunkConfig>(
    "monthlyProfitAndLoss/fetchCompanies",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        try {
            const startWith = params?.startWith ?? "";
            const url = `${BASE_URL}/Company/GetCompanyStartWith?startWith=${encodeURIComponent(startWith)}`;

            const json = await getJson<ServerResponse<CompanyItem[]>>(url, buildHeaders(token));
            return unwrapServer(json, "Failed to fetch companies") ?? [];
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

/**
 * GET /AccountGroup/GetAccGroupStartWithForAccGrp?startWith=
 * Server envelope; Data = [{ GroupID, GroupName }]. Feeds the Account Group dropdown;
 * the selected GroupID is passed to fetchMonthlyProfitAndLoss as `acGroupId`.
 */
export const fetchAccountGroups = createAsyncThunk<
    AccountGroupItem[],
    FetchAccountGroupsParams | undefined,
    ThunkConfig
>(
    "monthlyProfitAndLoss/fetchAccountGroups",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        try {
            const startWith = params?.startWith ?? "";
            const url =
                `${BASE_URL}/AccountGroup/GetAccGroupStartWithForAccGrp` +
                `?startWith=${encodeURIComponent(startWith)}`;

            const json = await getJson<ServerResponse<AccountGroupItem[]>>(url, buildHeaders(token));
            return unwrapServer(json, "Failed to fetch account groups") ?? [];
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

/**
 * GET /Voucher/CheckValidFinancialyear?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD
 * The API returns a bare boolean (not wrapped in `Server`); a wrapped boolean is handled too.
 * Run this before fetchMonthlyProfitAndLoss — when it resolves to false, don't load the report.
 */
export const checkFinancialYear = createAsyncThunk<boolean, CheckFinYearParams, ThunkConfig>(
    "monthlyProfitAndLoss/checkFinancialYear",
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
 *   sp_PandLMajorGroupwise_Monthly '<from>', '<to>', <companyId>, <companyId>, <includeInventory>, <acGroupId>
 *
 * Parameter order is taken from the captured request
 * (sp_PandLMajorGroupwise_Monthly '2026-04-01', '2026-11-17', 3, 3, false, 0): 3 = company
 * (sent twice, as in the trial balance), then false = Include Inventory unticked and
 * 0 = no account group filter. Since both trailing values were captured at their "off"
 * defaults, their order is inferred from the screen's field order, not confirmed — check
 * it with a call that has a group selected or Include Inventory ticked.
 *
 * The response mixes one row per account group with the summary lines (AcGroupID -1:
 * TOTAL INCOME, TOTAL EXPENSE, NET PROFIT / LOSS); they are split apart here. Each list
 * keeps the server's order — use SortOrder to interleave them for display.
 */
export const fetchMonthlyProfitAndLoss = createAsyncThunk<
    { rows: MonthlyProfitAndLossRow[]; summaryRows: MonthlyProfitAndLossRow[] },
    FetchMonthlyProfitAndLossParams,
    ThunkConfig
>(
    "monthlyProfitAndLoss/fetchMonthlyProfitAndLoss",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        const {
            fromDate,
            toDate,
            companyId = 3,
            acGroupId = 0,
            includeInventory = false,
            finYearId = 22,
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
            const sp =
                `sp_PandLMajorGroupwise_Monthly '${fromDate}', '${toDate}', ` +
                `${companyId}, ${companyId}, ${includeInventory ? "true" : "false"}, ${acGroupId}`;

            const url = `${BASE_URL}/Utils/GetReportDataWithLoadedCompany?spUrl=${encodeURIComponent(sp)}`;

            const json = await getJson<ServerResponse<MonthlyProfitAndLossRow[]>>(
                url,
                buildHeaders(token, companyId, finYearId)
            );

            const data = unwrapServer(json, "Failed to fetch monthwise profit & loss");
            const all = Array.isArray(data) ? data : [];

            return {
                rows: all.filter((r) => r.AcGroupID !== -1),
                summaryRows: all.filter((r) => r.AcGroupID === -1),
            };
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const monthlyProfitAndLossSlice = createSlice({
    name: "monthlyProfitAndLoss",
    initialState,
    reducers: {
        clearCompanyList: (state) => {
            state.companyList = [];
            state.companyError = null;
        },
        clearAccountGroupList: (state) => {
            state.accountGroupList = [];
            state.accountGroupError = null;
        },
        clearFinYearCheck: (state) => {
            state.finYearValid = null;
            state.finYearError = null;
        },
        clearMonthlyProfitAndLoss: (state) => {
            state.monthlyPnlList = [];
            state.summaryRows = [];
            state.monthlyPnlError = null;
        },
        clearMonthlyProfitAndLossState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Company dropdown
            .addCase(fetchCompanies.pending, (state) => {
                state.companyLoading = true;
                state.companyError = null;
            })
            .addCase(fetchCompanies.fulfilled, (state, action) => {
                state.companyLoading = false;
                state.companyList = action.payload;
            })
            .addCase(fetchCompanies.rejected, (state, action) => {
                state.companyLoading = false;
                state.companyError = action.payload ?? "Unknown error";
            })

            // Account group dropdown
            .addCase(fetchAccountGroups.pending, (state) => {
                state.accountGroupLoading = true;
                state.accountGroupError = null;
            })
            .addCase(fetchAccountGroups.fulfilled, (state, action) => {
                state.accountGroupLoading = false;
                state.accountGroupList = action.payload;
            })
            .addCase(fetchAccountGroups.rejected, (state, action) => {
                state.accountGroupLoading = false;
                state.accountGroupError = action.payload ?? "Unknown error";
            })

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

            // Monthly profit & loss report
            .addCase(fetchMonthlyProfitAndLoss.pending, (state) => {
                state.monthlyPnlLoading = true;
                state.monthlyPnlError = null;
            })
            .addCase(fetchMonthlyProfitAndLoss.fulfilled, (state, action) => {
                state.monthlyPnlLoading = false;
                state.monthlyPnlList = action.payload.rows;
                state.summaryRows = action.payload.summaryRows;
            })
            .addCase(fetchMonthlyProfitAndLoss.rejected, (state, action) => {
                state.monthlyPnlLoading = false;
                state.monthlyPnlError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearCompanyList,
    clearAccountGroupList,
    clearFinYearCheck,
    clearMonthlyProfitAndLoss,
    clearMonthlyProfitAndLossState,
} = monthlyProfitAndLossSlice.actions;

export default monthlyProfitAndLossSlice.reducer;
