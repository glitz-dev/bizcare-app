import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CheckFinYearParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
}

export interface FetchCompaniesParams {
    startWith?: string;                // default "" (all companies)
}

export interface FetchProfitabilityParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
    companyId?: number;                // default 3
    includeInventory?: boolean;        // "Include Inventory" checkbox (default false)
    showQuarterly?: boolean;           // "Show Quarterly" checkbox (default false)
    finYearId?: number;                // header only, default 22 (the SP itself takes no finyear)
}

/** Row of Company/GetCompanyStartWith. */
export interface CompanyItem {
    CompanyName: string;
    CompanyID: number;
    Code: string | null;
}

/**
 * Row of sp_MonthwiseProfitablity — one row per month (or per quarter when
 * quarterly is on, e.g. "Q1 [Apr-Jun]").
 *
 * Besides `Period` and `profit_loss`, the columns are dynamic: one per account group,
 * keyed by the lower-cased group name with a suffix — `_E` for expense groups and `_I`
 * for income groups (e.g. "administration expenses_E", "sales_I",
 * "stock differential_I"). Which groups appear depends on the company's data.
 */
export interface ProfitabilityRow {
    Period: string;
    profit_loss: number | null;
    [groupKey: string]: string | number | null;
}

export type ProfitabilityMode = "monthly" | "quarterly";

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

export interface ProfitabilityReportState {
    // Company dropdown
    companyList: CompanyItem[];
    companyLoading: boolean;
    companyError: string | null;

    // Financial-year validation for the chosen date range
    finYearValid: boolean | null;      // null until checked
    finYearChecking: boolean;
    finYearError: string | null;

    // Report
    profitabilityList: ProfitabilityRow[];     // one row per month / quarter
    reportMode: ProfitabilityMode | null;      // which report the rows belong to
    profitabilityLoading: boolean;
    profitabilityError: string | null;
}

const initialState: ProfitabilityReportState = {
    companyList: [],
    companyLoading: false,
    companyError: null,

    finYearValid: null,
    finYearChecking: false,
    finYearError: null,

    profitabilityList: [],
    reportMode: null,
    profitabilityLoading: false,
    profitabilityError: null,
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
    "profitabilityReport/fetchCompanies",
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
 * GET /Voucher/CheckValidFinancialyear?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD
 * The API returns a bare boolean (not wrapped in `Server`); a wrapped boolean is handled too.
 * Run this before fetchProfitability — when it resolves to false, don't load the report.
 */
export const checkFinancialYear = createAsyncThunk<boolean, CheckFinYearParams, ThunkConfig>(
    "profitabilityReport/checkFinancialYear",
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
 *   sp_MonthwiseProfitablity '<from>', '<to>',<companyId>, <includeInventory>, <showQuarterly>
 *
 * Parameter order is taken from the captured requests:
 *   '2026-04-01', '2026-11-17',3, 0,     0      → monthly
 *   '2026-04-01', '2026-11-17',3, true,  0      → monthly, Include Inventory ticked
 *   '2026-04-01', '2026-11-17',3, false, true   → quarterly (Show Quarterly ticked)
 * so 3 = company, then the Include Inventory and Show Quarterly flags. (The procedure name
 * really is spelled "Profitablity" on the server.) The legacy screen sent 0 for an unticked
 * flag in one call and false in another; true/false literals are used here for both flags,
 * assuming the server parses them the same in either position.
 *
 * Server envelope; Data = one row per month, or per quarter when showQuarterly is true.
 */
export const fetchProfitability = createAsyncThunk<
    { rows: ProfitabilityRow[]; mode: ProfitabilityMode },
    FetchProfitabilityParams,
    ThunkConfig
>(
    "profitabilityReport/fetchProfitability",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        const {
            fromDate,
            toDate,
            companyId = 3,
            includeInventory = false,
            showQuarterly = false,
            finYearId = 22,
        } = params;

        // These values are placed inside the stored-procedure string, so only plain
        // dates and integers are allowed through.
        if (!DATE_RE.test(fromDate) || !DATE_RE.test(toDate)) {
            return rejectWithValue("Invalid date range.");
        }
        if (![companyId, finYearId].every(Number.isInteger)) {
            return rejectWithValue("Invalid company or financial year.");
        }

        try {
            const sp =
                `sp_MonthwiseProfitablity '${fromDate}', '${toDate}',${companyId}, ` +
                `${includeInventory ? "true" : "false"}, ${showQuarterly ? "true" : "false"}`;

            const url = `${BASE_URL}/Utils/GetReportDataWithLoadedCompany?spUrl=${encodeURIComponent(sp)}`;

            const json = await getJson<ServerResponse<ProfitabilityRow[]>>(
                url,
                buildHeaders(token, companyId, finYearId)
            );

            const data = unwrapServer(json, "Failed to fetch monthwise profitability");

            return {
                rows: Array.isArray(data) ? data : [],
                mode: showQuarterly ? ("quarterly" as const) : ("monthly" as const),
            };
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const profitabilityReportSlice = createSlice({
    name: "profitabilityReport",
    initialState,
    reducers: {
        clearCompanyList: (state) => {
            state.companyList = [];
            state.companyError = null;
        },
        clearFinYearCheck: (state) => {
            state.finYearValid = null;
            state.finYearError = null;
        },
        clearProfitability: (state) => {
            state.profitabilityList = [];
            state.reportMode = null;
            state.profitabilityError = null;
        },
        clearProfitabilityState: () => initialState,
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

            // Monthwise profitability report
            .addCase(fetchProfitability.pending, (state) => {
                state.profitabilityLoading = true;
                state.profitabilityError = null;
            })
            .addCase(fetchProfitability.fulfilled, (state, action) => {
                state.profitabilityLoading = false;
                state.profitabilityList = action.payload.rows;
                state.reportMode = action.payload.mode;
            })
            .addCase(fetchProfitability.rejected, (state, action) => {
                state.profitabilityLoading = false;
                state.profitabilityError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearCompanyList,
    clearFinYearCheck,
    clearProfitability,
    clearProfitabilityState,
} = profitabilityReportSlice.actions;

export default profitabilityReportSlice.reducer;
