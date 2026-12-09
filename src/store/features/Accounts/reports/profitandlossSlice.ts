import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UnclosedFinancialYear {
    FinYearName: string;               // "2026-2027"
    FinYearID: number;                 // 22
    FromDate: string;                  // "2026-04-01T00:00:00"
    ToDate: string;                    // "2027-03-31T23:59:52.933"
}

export interface FetchUnclosedFinYearParams {
    companyId?: number;                // default 3
    finYearId?: number;                // default 22 (header only; the API returns the real one)
}

export interface FetchProfitAndLossParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
    showStockValue?: boolean;          // default false
    companyId?: number;                // default 3
    branchId?: number;                 // default 3
    groupId?: number;                  // default 0 (all groups)
    finYearId?: number;                // default: loaded unclosed fin year, else 22
}

/** Row of GetPLMajor_OR_Link_Groupwise. */
export interface ProfitAndLossItem {
    AcGroupID: number;
    AcGroupName: string | null;
    NetBalance: number | null;         // can be negative (e.g. STOCK DIFFERENTIAL)
    MajorGroupID: number;              // 3 = INCOME, 4 = EXPENSE (as seen in captured data)
    MajorGroupName: string | null;
    CompanyName: string | null;
    BranchName: string | null;
    LinkGroupID: number;
    LinkedGroupExist: number;          // 1 = group has linked groups (drill-down possible)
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

export interface ProfitAndLossState {
    // Currently open (unclosed) financial year
    unclosedFinYear: UnclosedFinancialYear | null;
    unclosedFinYearLoading: boolean;
    unclosedFinYearError: string | null;

    // Report
    profitAndLossList: ProfitAndLossItem[];
    profitAndLossLoading: boolean;
    profitAndLossError: string | null;
}

const initialState: ProfitAndLossState = {
    unclosedFinYear: null,
    unclosedFinYearLoading: false,
    unclosedFinYearError: null,

    profitAndLossList: [],
    profitAndLossLoading: false,
    profitAndLossError: null,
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

const buildHeaders = (token: string, companyId = 3, finYearId = 22) => ({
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
 * GET /CommonUtility/GetUnclosedFinancialYear
 * Returns the open financial year (name, id, from/to dates). Use FromDate / ToDate
 * (first 10 chars = "YYYY-MM-DD") as the default report range and FinYearID for the
 * x-finyear-id header.
 */
export const fetchUnclosedFinancialYear = createAsyncThunk<
    UnclosedFinancialYear,
    FetchUnclosedFinYearParams | void,
    ThunkConfig
>(
    "profitAndLoss/fetchUnclosedFinancialYear",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        const { companyId = 3, finYearId = 22 } = params ?? {};

        try {
            const json = await getJson<ServerResponse<UnclosedFinancialYear | null>>(
                `${BASE_URL}/CommonUtility/GetUnclosedFinancialYear`,
                buildHeaders(token, companyId, finYearId)
            );

            const data = unwrapServer(json, "Failed to fetch financial year");
            if (!data) return rejectWithValue("No open financial year found.");
            return data;
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

/**
 * GET /Voucher/GetPLMajor_OR_Link_Groupwise
 *     ?ShowStockValue=false&branchId=3&companyId=3&fromDate=YYYY-MM-DD&groupId=0&toDate=YYYY-MM-DD
 *
 * Returns one row per account group with its NetBalance, tagged with its major group
 * (INCOME / EXPENSE).
 */
export const fetchProfitAndLoss = createAsyncThunk<
    ProfitAndLossItem[],
    FetchProfitAndLossParams,
    ThunkConfig
>(
    "profitAndLoss/fetchProfitAndLoss",
    async (params, { rejectWithValue, getState }) => {
        const state = getState();
        const token = getCleanToken(state);
        if (!token) return rejectWithValue(NO_TOKEN);

        const loadedFinYearId = (state as unknown as { profitAndLoss?: ProfitAndLossState })
            .profitAndLoss?.unclosedFinYear?.FinYearID;

        const {
            fromDate,
            toDate,
            showStockValue = false,
            companyId = 3,
            branchId = 3,
            groupId = 0,
            finYearId = loadedFinYearId ?? 22,
        } = params;

        if (!DATE_RE.test(fromDate) || !DATE_RE.test(toDate)) {
            return rejectWithValue("Invalid date range.");
        }
        if (![companyId, branchId, groupId, finYearId].every(Number.isInteger)) {
            return rejectWithValue("Invalid company, branch, group or financial year.");
        }

        try {
            const query = new URLSearchParams({
                ShowStockValue: String(showStockValue),
                branchId: String(branchId),
                companyId: String(companyId),
                fromDate,
                groupId: String(groupId),
                toDate,
            });

            const json = await getJson<ServerResponse<ProfitAndLossItem[]>>(
                `${BASE_URL}/Voucher/GetPLMajor_OR_Link_Groupwise?${query.toString()}`,
                buildHeaders(token, companyId, finYearId)
            );

            return unwrapServer(json, "Failed to fetch profit and loss") ?? [];
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const profitAndLossSlice = createSlice({
    name: "profitAndLoss",
    initialState,
    reducers: {
        clearProfitAndLoss: (state) => {
            state.profitAndLossList = [];
            state.profitAndLossError = null;
        },
        clearProfitAndLossState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Unclosed financial year
            .addCase(fetchUnclosedFinancialYear.pending, (state) => {
                state.unclosedFinYearLoading = true;
                state.unclosedFinYearError = null;
            })
            .addCase(fetchUnclosedFinancialYear.fulfilled, (state, action) => {
                state.unclosedFinYearLoading = false;
                state.unclosedFinYear = action.payload;
            })
            .addCase(fetchUnclosedFinancialYear.rejected, (state, action) => {
                state.unclosedFinYearLoading = false;
                state.unclosedFinYearError = action.payload ?? "Unknown error";
            })

            // Profit & loss report
            .addCase(fetchProfitAndLoss.pending, (state) => {
                state.profitAndLossLoading = true;
                state.profitAndLossError = null;
            })
            .addCase(fetchProfitAndLoss.fulfilled, (state, action) => {
                state.profitAndLossLoading = false;
                state.profitAndLossList = action.payload;
            })
            .addCase(fetchProfitAndLoss.rejected, (state, action) => {
                state.profitAndLossLoading = false;
                state.profitAndLossError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearProfitAndLoss, clearProfitAndLossState } = profitAndLossSlice.actions;

export default profitAndLossSlice.reducer;