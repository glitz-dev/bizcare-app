import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

/** Query params shared by both balance sheet endpoints. */
export interface FetchBalanceSheetParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
    showStockValue?: boolean;          // default false
    companyId?: number;                // default 3
    branchId?: number;                 // default 3
    groupId?: number;                  // default 0 (all groups)
    finYearId?: number;                // header only — default 22
}

interface BalanceSheetBase {
    OrderID: number;                   // 1 = normal group rows, 3 = the NET LOSS / profit line
    AcGroupID: number;
    AcGroupName: string | null;
    NetBalance: number | null;         // signed: assets mostly +, liabilities mostly − (credit)
    MajorGroupID: number;              // 1 = ASSETS, 2 = LIABILITIES (as seen in captured data)
    MajorGroupName: string | null;
    CompanyName: string | null;
    BranchName: string | null;
}

/** Row of GetBLMajor_OR_Link_Groupwise (summary, one row per major/link group). */
export interface BalanceSheetMajorItem extends BalanceSheetBase {
    LinkGroupID: number;
    LinkedGroupExist: number;          // 1 = group has linked groups (drill-down possible)
}

/** Row of GetBLGroupwise (detailed, one row per account group). */
export type BalanceSheetGroupItem = BalanceSheetBase;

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

export interface BalanceSheetState {
    // GetBLMajor_OR_Link_Groupwise
    balanceSheetMajorList: BalanceSheetMajorItem[];
    balanceSheetMajorLoading: boolean;
    balanceSheetMajorError: string | null;

    // GetBLGroupwise
    balanceSheetGroupList: BalanceSheetGroupItem[];
    balanceSheetGroupLoading: boolean;
    balanceSheetGroupError: string | null;
}

const initialState: BalanceSheetState = {
    balanceSheetMajorList: [],
    balanceSheetMajorLoading: false,
    balanceSheetMajorError: null,

    balanceSheetGroupList: [],
    balanceSheetGroupLoading: false,
    balanceSheetGroupError: null,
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

/**
 * Validates params and calls one of the balance sheet endpoints.
 * Both endpoints take the same query string:
 *   ?ShowStockValue=false&branchId=3&companyId=3&fromDate=YYYY-MM-DD&groupId=0&toDate=YYYY-MM-DD
 * Throws on invalid input / HTTP error / `Success: false`.
 */
const requestBalanceSheet = async <T>(
    endpoint: string,
    params: FetchBalanceSheetParams,
    token: string,
    failureMessage: string
): Promise<T[]> => {
    const {
        fromDate,
        toDate,
        showStockValue = false,
        companyId = 3,
        branchId = 3,
        groupId = 0,
        finYearId = 22,
    } = params;

    if (!DATE_RE.test(fromDate) || !DATE_RE.test(toDate)) {
        throw new Error("Invalid date range.");
    }
    if (![companyId, branchId, groupId, finYearId].every(Number.isInteger)) {
        throw new Error("Invalid company, branch, group or financial year.");
    }

    const query = new URLSearchParams({
        ShowStockValue: String(showStockValue),
        branchId: String(branchId),
        companyId: String(companyId),
        fromDate,
        groupId: String(groupId),
        toDate,
    });

    const json = await getJson<ServerResponse<T[]>>(
        `${BASE_URL}/Voucher/${endpoint}?${query.toString()}`,
        buildHeaders(token, companyId, finYearId)
    );

    return unwrapServer(json, failureMessage) ?? [];
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

/**
 * GET /Voucher/GetBLMajor_OR_Link_Groupwise
 * Summary balance sheet: one row per major / link group (ASSETS, LIABILITIES), with
 * LinkedGroupExist flagging groups that can be drilled into. Includes the NET LOSS
 * line (OrderID 3).
 */
export const fetchBalanceSheetMajor = createAsyncThunk<
    BalanceSheetMajorItem[],
    FetchBalanceSheetParams,
    ThunkConfig
>(
    "balanceSheet/fetchBalanceSheetMajor",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        try {
            return await requestBalanceSheet<BalanceSheetMajorItem>(
                "GetBLMajor_OR_Link_Groupwise",
                params,
                token,
                "Failed to fetch balance sheet"
            );
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

/**
 * GET /Voucher/GetBLGroupwise
 * Detailed balance sheet: one row per account group (Building, Cash-in-hand, Share
 * capital …), plus the NET LOSS line (OrderID 3).
 */
export const fetchBalanceSheetGroupwise = createAsyncThunk<
    BalanceSheetGroupItem[],
    FetchBalanceSheetParams,
    ThunkConfig
>(
    "balanceSheet/fetchBalanceSheetGroupwise",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        try {
            return await requestBalanceSheet<BalanceSheetGroupItem>(
                "GetBLGroupwise",
                params,
                token,
                "Failed to fetch groupwise balance sheet"
            );
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const balanceSheetSlice = createSlice({
    name: "balanceSheet",
    initialState,
    reducers: {
        clearBalanceSheetMajor: (state) => {
            state.balanceSheetMajorList = [];
            state.balanceSheetMajorError = null;
        },
        clearBalanceSheetGroup: (state) => {
            state.balanceSheetGroupList = [];
            state.balanceSheetGroupError = null;
        },
        clearBalanceSheetState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Major / link groupwise
            .addCase(fetchBalanceSheetMajor.pending, (state) => {
                state.balanceSheetMajorLoading = true;
                state.balanceSheetMajorError = null;
            })
            .addCase(fetchBalanceSheetMajor.fulfilled, (state, action) => {
                state.balanceSheetMajorLoading = false;
                state.balanceSheetMajorList = action.payload;
            })
            .addCase(fetchBalanceSheetMajor.rejected, (state, action) => {
                state.balanceSheetMajorLoading = false;
                state.balanceSheetMajorError = action.payload ?? "Unknown error";
            })

            // Groupwise (detailed)
            .addCase(fetchBalanceSheetGroupwise.pending, (state) => {
                state.balanceSheetGroupLoading = true;
                state.balanceSheetGroupError = null;
            })
            .addCase(fetchBalanceSheetGroupwise.fulfilled, (state, action) => {
                state.balanceSheetGroupLoading = false;
                state.balanceSheetGroupList = action.payload;
            })
            .addCase(fetchBalanceSheetGroupwise.rejected, (state, action) => {
                state.balanceSheetGroupLoading = false;
                state.balanceSheetGroupError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearBalanceSheetMajor, clearBalanceSheetGroup, clearBalanceSheetState } =
    balanceSheetSlice.actions;

export default balanceSheetSlice.reducer;
