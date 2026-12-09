import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CashHeadItem {
    HeadID: number;
    HeadName: string;
    GroupID: number;
}

export interface FetchCashHeadsParams {
    startWith?: string;                // default "" (returns the full list)
    companyId?: number;                // header only — default 1
    finYearId?: number;                // header only — default 2
}

export interface FetchBookParams {
    acHeadId: number;                  // selected account head (HeadID)
    fromDate: string;                  // "YYYY-MM-DD"
    toDate: string;                    // "YYYY-MM-DD"
    acGroupId?: number;                // default 0
    showAllTrans?: boolean;            // default false
    companyId?: number;                // query param — default 3
    finYearId?: number;                // query param — default 22
}

export interface BookRow {
    sorder: number;
    MajorGroupID: number;
    MajorGroupName: string;
    AcGroupID: number;
    GroupName: string;
    HeadID: number;
    HeadName: string;
    DocumentTypeID: number;
    DocumentTypeName: string;
    DocumentID: number;
    DocumentName: string;
    DebitOp: number | null;
    CreditOp: number | null;
    DebitCur: number | null;
    CreditCur: number | null;
    DebitClose: number | null;
    CreditClose: number | null;
    DebitFC: number | null;
    CreditFC: number | null;
    ExRate: number | null;
    Description: string | null;
    VoucherID: number;
    VoucherNo: string | null;
    VoucherDate: string | null;
    Narration: string | null;
    CompanyID: number;
    Company: string | null;
    CompanyAddress: string | null;
    BranchID: number;
    Branch: string | null;
    BranchAddress: string | null;
    VhrDate: string | null;
    SupInvoiceNo: string | null;
    SupInvoiceDate: string | null;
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

export interface CashDayBankBooksState {
    // Account head dropdown (cash group heads)
    headList: CashHeadItem[];
    headLoading: boolean;
    headError: string | null;

    // Account head dropdown (bank group heads)
    bankHeadList: CashHeadItem[];
    bankHeadLoading: boolean;
    bankHeadError: string | null;

    // Book entries (detailed ledger)
    openingRow: BookRow | null;        // "OPENING BALANCE"
    transactions: BookRow[];           // actual voucher rows
    totalRow: BookRow | null;          // "TRANSACTIONS TOTAL"
    closingRow: BookRow | null;        // "CLOSING BALANCE"
    bookLoading: boolean;
    bookError: string | null;
}

const initialState: CashDayBankBooksState = {
    headList: [],
    headLoading: false,
    headError: null,

    bankHeadList: [],
    bankHeadLoading: false,
    bankHeadError: null,

    openingRow: null,
    transactions: [],
    totalRow: null,
    closingRow: null,
    bookLoading: false,
    bookError: null,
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

// Summary rows carry VoucherID === -1; they are told apart by their Description.
const SUMMARY = {
    opening: "OPENING BALANCE",
    total: "TRANSACTIONS TOTAL",
    closing: "CLOSING BALANCE",
} as const;

const isSummary = (row: BookRow, label: string) =>
    row.VoucherID === -1 && (row.Description ?? "").trim().toUpperCase() === label;

// ─── Thunks ───────────────────────────────────────────────────────────────────

/**
 * GET /AccountHead/GetAllCashGroupHeads?startWith=
 * The API returns a bare array (not wrapped in `Server`), but a wrapped
 * response is handled too in case the backend changes.
 */
export const fetchCashHeads = createAsyncThunk<
    CashHeadItem[],
    FetchCashHeadsParams | void,
    { state: RootState; rejectValue: string }
>(
    "cashDayBankBooks/fetchCashHeads",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

        try {
            // encodeURIComponent (not URLSearchParams) so spaces become %20, not "+".
            const url = `${BASE_URL}/AccountHead/GetAllCashGroupHeads?startWith=${encodeURIComponent(startWith)}`;

            const response = await fetch(url, {
                method: "GET",
                headers: buildHeaders(token, companyId, finYearId),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: CashHeadItem[] | ServerResponse<CashHeadItem[]> = await response.json();

            if (Array.isArray(json)) return json;

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch account heads");
            }
            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

/**
 * GET /AccountHead/GetAllBankGroupHeads?startWith=
 * Same response shape as GetAllCashGroupHeads (bare array of { HeadID, HeadName, GroupID }).
 */
export const fetchBankHeads = createAsyncThunk<
    CashHeadItem[],
    FetchCashHeadsParams | void,
    { state: RootState; rejectValue: string }
>(
    "cashDayBankBooks/fetchBankHeads",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

        try {
            const url = `${BASE_URL}/AccountHead/GetAllBankGroupHeads?startWith=${encodeURIComponent(startWith)}`;

            const response = await fetch(url, {
                method: "GET",
                headers: buildHeaders(token, companyId, finYearId),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: CashHeadItem[] | ServerResponse<CashHeadItem[]> = await response.json();

            if (Array.isArray(json)) return json;

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch bank heads");
            }
            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

/**
 * GET /Voucher/GetDetailedLedgerDetails
 *     ?acGroupID=0&acHeadID=1382&companyId=3&finyearId=22
 *     &fromDate=YYYY-MM-DD&showAllTrans=false&toDate=YYYY-MM-DD
 * The response mixes voucher rows with three summary rows (opening balance,
 * transactions total, closing balance); they are split apart here.
 */
export const fetchBookEntries = createAsyncThunk<
    {
        openingRow: BookRow | null;
        transactions: BookRow[];
        totalRow: BookRow | null;
        closingRow: BookRow | null;
    },
    FetchBookParams,
    { state: RootState; rejectValue: string }
>(
    "cashDayBankBooks/fetchBookEntries",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const {
            acHeadId,
            fromDate,
            toDate,
            acGroupId = 0,
            showAllTrans = false,
            companyId = 3,
            finYearId = 22,
        } = params;

        try {
            const query =
                `acGroupID=${acGroupId}` +
                `&acHeadID=${acHeadId}` +
                `&companyId=${companyId}` +
                `&finyearId=${finYearId}` +
                `&fromDate=${encodeURIComponent(fromDate)}` +
                `&showAllTrans=${showAllTrans}` +
                `&toDate=${encodeURIComponent(toDate)}`;
            const url = `${BASE_URL}/Voucher/GetDetailedLedgerDetails?${query}`;

            const response = await fetch(url, {
                method: "GET",
                headers: buildHeaders(token),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerResponse<BookRow[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch book entries");
            }

            const data = json.Server.Data ?? [];

            const openingRow = data.find((r) => isSummary(r, SUMMARY.opening)) ?? null;
            const totalRow = data.find((r) => isSummary(r, SUMMARY.total)) ?? null;
            const closingRow = data.find((r) => isSummary(r, SUMMARY.closing)) ?? null;
            const transactions = data.filter((r) => r.VoucherID !== -1);

            return { openingRow, transactions, totalRow, closingRow };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const cashDayBankBooksSlice = createSlice({
    name: "cashDayBankBooks",
    initialState,
    reducers: {
        clearHeadList: (state) => {
            state.headList = [];
            state.headError = null;
        },
        clearBookEntries: (state) => {
            state.openingRow = null;
            state.transactions = [];
            state.totalRow = null;
            state.closingRow = null;
            state.bookError = null;
        },
        clearCashDayBankBooksState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Account heads
            .addCase(fetchCashHeads.pending, (state) => {
                state.headLoading = true;
                state.headError = null;
            })
            .addCase(fetchCashHeads.fulfilled, (state, action) => {
                state.headLoading = false;
                state.headList = action.payload;
            })
            .addCase(fetchCashHeads.rejected, (state, action) => {
                state.headLoading = false;
                state.headError = action.payload ?? "Unknown error";
            })

            // Bank account heads
            .addCase(fetchBankHeads.pending, (state) => {
                state.bankHeadLoading = true;
                state.bankHeadError = null;
            })
            .addCase(fetchBankHeads.fulfilled, (state, action) => {
                state.bankHeadLoading = false;
                state.bankHeadList = action.payload;
            })
            .addCase(fetchBankHeads.rejected, (state, action) => {
                state.bankHeadLoading = false;
                state.bankHeadError = action.payload ?? "Unknown error";
            })

            // Book entries
            .addCase(fetchBookEntries.pending, (state) => {
                state.bookLoading = true;
                state.bookError = null;
            })
            .addCase(fetchBookEntries.fulfilled, (state, action) => {
                state.bookLoading = false;
                state.openingRow = action.payload.openingRow;
                state.transactions = action.payload.transactions;
                state.totalRow = action.payload.totalRow;
                state.closingRow = action.payload.closingRow;
            })
            .addCase(fetchBookEntries.rejected, (state, action) => {
                state.bookLoading = false;
                state.bookError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearHeadList,
    clearBookEntries,
    clearCashDayBankBooksState,
} = cashDayBankBooksSlice.actions;

export default cashDayBankBooksSlice.reducer;
