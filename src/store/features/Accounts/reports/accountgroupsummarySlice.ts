import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CompanyItem {
    CompanyID: number;
    CompanyName: string;
    Code: string;
}

export interface AccountGroupItem {
    GroupID: number;
    GroupName: string;
}

export interface FetchLookupParams {
    startWith?: string;                // default "" (returns the full list)
    companyId?: number;                // header only — default 1
    finYearId?: number;                // header only — default 2
}

export interface CheckFinYearParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
}

export interface FetchSummaryParams {
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
    companyId: number;                 // selected company (CompanyID)
    acGroupId?: number;                // selected account group (GroupID) — default 0
    finYearId?: number;                // default 22
}

export interface GroupSummaryRow {
    SORDER: number;
    MajorGroupID: number;
    MajorGroupName: string | null;
    AcGroupID: number;
    GroupName: string;
    LinkGroupID: number;
    LinkGroup: string | null;
    DebitOP: number | null;
    CreditOP: number | null;
    DebitCur: number | null;
    CreditCur: number | null;
    DebitClose: number | null;
    CreditClose: number | null;
    Company: string | null;
    Branch: string | null;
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

export interface AccountGroupSummaryState {
    // Company dropdown
    companyList: CompanyItem[];
    companyLoading: boolean;
    companyError: string | null;

    // Account group dropdown
    groupList: AccountGroupItem[];
    groupLoading: boolean;
    groupError: string | null;

    // Financial-year validation for the chosen date range
    finYearValid: boolean | null;      // null until checked
    finYearChecking: boolean;
    finYearError: string | null;

    // Report
    rows: GroupSummaryRow[];           // one row per account group
    grandTotalRow: GroupSummaryRow | null;
    summaryLoading: boolean;
    summaryError: string | null;
}

const initialState: AccountGroupSummaryState = {
    companyList: [],
    companyLoading: false,
    companyError: null,

    groupList: [],
    groupLoading: false,
    groupError: null,

    finYearValid: null,
    finYearChecking: false,
    finYearError: null,

    rows: [],
    grandTotalRow: null,
    summaryLoading: false,
    summaryError: null,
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

// Summary rows carry AcGroupID === -1 for the grand-total line.
const isGrandTotal = (row: GroupSummaryRow) =>
    row.AcGroupID === -1 && (row.GroupName ?? "").trim().toUpperCase() === "GRAND TOTAL";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type ThunkConfig = { state: RootState; rejectValue: string };

// ─── Thunks ───────────────────────────────────────────────────────────────────

/** Builds a "list for a dropdown" thunk — both lookups share the same request shape. */
const createLookupThunk = <T>(typePrefix: string, path: string, failMessage: string) =>
    createAsyncThunk<T[], FetchLookupParams | void, ThunkConfig>(
        typePrefix,
        async (params, { rejectWithValue, getState }) => {
            const token = getCleanToken(getState());
            if (!token) return rejectWithValue(NO_TOKEN);

            const companyId = params?.companyId ?? 1;
            const finYearId = params?.finYearId ?? 2;
            const startWith = params?.startWith ?? "";

            try {
                // encodeURIComponent (not URLSearchParams) so spaces become %20, not "+".
                const url = `${BASE_URL}${path}?startWith=${encodeURIComponent(startWith)}`;
                const json = await getJson<ServerResponse<T[]> | T[]>(
                    url,
                    buildHeaders(token, companyId, finYearId)
                );
                // Wrapped in `Server`; a bare array is accepted too in case the backend changes.
                return Array.isArray(json) ? json : unwrapServer(json, failMessage) ?? [];
            } catch (err: unknown) {
                return rejectWithValue(errorMessage(err));
            }
        }
    );

/**
 * GET /Company/GetCompanyStartWith?startWith=
 * → Server.Data: [{ CompanyName, CompanyID, Code }]
 */
export const fetchCompanies = createLookupThunk<CompanyItem>(
    "accountGroupSummary/fetchCompanies",
    "/Company/GetCompanyStartWith",
    "Failed to fetch companies"
);

/**
 * GET /AccountGroup/GetAccGroupStartWithForAccGrp?startWith=
 * → Server.Data: [{ GroupID, GroupName }]
 */
export const fetchAccountGroups = createLookupThunk<AccountGroupItem>(
    "accountGroupSummary/fetchAccountGroups",
    "/AccountGroup/GetAccGroupStartWithForAccGrp",
    "Failed to fetch account groups"
);

/**
 * GET /Voucher/CheckValidFinancialyear?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD
 * The API returns a bare boolean (not wrapped in `Server`); a wrapped boolean is handled too.
 * Run this before fetchAccountGroupSummary — when it resolves to false, don't load the report.
 */
export const checkFinancialYear = createAsyncThunk<boolean, CheckFinYearParams, ThunkConfig>(
    "accountGroupSummary/checkFinancialYear",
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
 * GET /Utils/GetReportDataWithLoadedCompany
 *     ?spUrl=sp_TB_Groupwise '<from>', '<to>',<finYearId>, <companyId>, <companyId>, <acGroupId>, 0, true
 * The response mixes one row per account group with a GRAND TOTAL row (AcGroupID -1);
 * they are split apart here.
 *
 * Parameter order is taken from the captured request
 * (sp_TB_Groupwise '2026-04-01', '2026-11-16',22, 3, 3, 1, 0, true):
 * 22 = financial year, 3 = company (sent twice), 1 = account group, then 0 and true unchanged.
 */
export const fetchAccountGroupSummary = createAsyncThunk<
    { rows: GroupSummaryRow[]; grandTotalRow: GroupSummaryRow | null },
    FetchSummaryParams,
    ThunkConfig
>(
    "accountGroupSummary/fetchAccountGroupSummary",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue(NO_TOKEN);

        const { fromDate, toDate, companyId, acGroupId = 0, finYearId = 22 } = params;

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
                `sp_TB_Groupwise '${fromDate}', '${toDate}',${finYearId}, ` +
                `${companyId}, ${companyId}, ${acGroupId}, 0, true `;
            const url = `${BASE_URL}/Utils/GetReportDataWithLoadedCompany?spUrl=${encodeURIComponent(sp)}`;

            const json = await getJson<ServerResponse<GroupSummaryRow[]>>(
                url,
                buildHeaders(token, companyId, finYearId)
            );

            const data = unwrapServer(json, "Failed to fetch account group summary") ?? [];

            const grandTotalRow = data.find(isGrandTotal) ?? null;
            const rows = data.filter((r) => r.AcGroupID !== -1);

            return { rows, grandTotalRow };
        } catch (err: unknown) {
            return rejectWithValue(errorMessage(err));
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const accountGroupSummarySlice = createSlice({
    name: "accountGroupSummary",
    initialState,
    reducers: {
        clearFinYearCheck: (state) => {
            state.finYearValid = null;
            state.finYearError = null;
        },
        clearSummary: (state) => {
            state.rows = [];
            state.grandTotalRow = null;
            state.summaryError = null;
        },
        clearAccountGroupSummaryState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Companies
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

            // Summary report
            .addCase(fetchAccountGroupSummary.pending, (state) => {
                state.summaryLoading = true;
                state.summaryError = null;
            })
            .addCase(fetchAccountGroupSummary.fulfilled, (state, action) => {
                state.summaryLoading = false;
                state.rows = action.payload.rows;
                state.grandTotalRow = action.payload.grandTotalRow;
            })
            .addCase(fetchAccountGroupSummary.rejected, (state, action) => {
                state.summaryLoading = false;
                state.summaryError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearFinYearCheck,
    clearSummary,
    clearAccountGroupSummaryState,
} = accountGroupSummarySlice.actions;

export default accountGroupSummarySlice.reducer;