import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// One row of the Account Ledger report (RptAccLedger).
// The server also returns the opening balance (DocumentID 0) and the closing
// balance (DocumentID 10000000) as the first / last rows of Data.
export interface AccLedgerItem {
    DocumentID: number;
    DocumentName: string | null;
    AcTransId: number;
    VchrNo: string | null;
    Vchrdate: string; // DD-MM-YYYY
    Narration: string | null;
    DebitAmount: number | null;
    CreditAmount: number | null;
    BaseCurrencyCrAmount: number | null;
    BaseCurrencyDrAmount: number | null;
    Description: string | null;
    HeadID: number;
    AcHeadName: string | null;
    CompanyName: string | null;
    PrintAddress: string | null;
    VoucherID: number;
    SupInvoiceDate: string | null; // DD/MM/YYYY
    SupInvoiceNo: string | null;
    Party: string | null;
}

export interface FetchAccLedgerParams {
    accHeadId: number | string;
    fromDate: string; // YYYY-MM-DD
    toDate: string; // YYYY-MM-DD
    reportName?: string;
    companyId?: number;
    finYearId?: number;
}

// One line of a voucher (GetAccTrasationDetailByID)
export interface AccTransactionDetail {
    TransID: number;
    VoucherNo: string;
    TransDate: string; // DD-MM-YYYY
    Narration: string | null;
    VoucherID: number;
    DebitAmount: number;
    CreditAmount: number;
    HeadID: number;
    DocumentID: number;
    DocumentName: string;
    HeadCode: string | null;
    HeadName: string;
    Remark: string | null;
    CompanyID: number;
}

export interface FetchAccTransactionDetailParams {
    documentId: number;
    voucherId: number;
    companyId?: number;
    finYearId?: number;
}

// Account head dropdown item (GetAllAccHeadStartWith)
export interface AccHeadStartWithItem {
    HeadName: string;
    HeadID: number;
}

export interface FetchAccHeadStartWithParams {
    startWith?: string;
    companyId?: number;
    finYearId?: number;
}

export interface ServerResponse<T> {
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

export interface AccountLedgerState {
    accHeadStartWithList: AccHeadStartWithItem[];
    accHeadStartWithLoading: boolean;
    accHeadStartWithError: string | null;
    ledgerList: AccLedgerItem[];
    ledgerLoading: boolean;
    ledgerError: string | null;
    transactionDetails: AccTransactionDetail[];
    transactionDetailsLoading: boolean;
    transactionDetailsError: string | null;
}

const initialState: AccountLedgerState = {
    accHeadStartWithList: [],
    accHeadStartWithLoading: false,
    accHeadStartWithError: null,
    ledgerList: [],
    ledgerLoading: false,
    ledgerError: null,
    transactionDetails: [],
    transactionDetailsLoading: false,
    transactionDetailsError: null,
};

// ─── Helper ───────────────────────────────────────────────────────────────────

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

// ─── Thunks ───────────────────────────────────────────────────────────────────

export const fetchAccHeadStartWith = createAsyncThunk<
    AccHeadStartWithItem[],
    FetchAccHeadStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "accountLedger/fetchAccHeadStartWith",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

        try {
            const response = await fetch(
                `https://erp.glitzit.com/service/api//AccountHead/GetAllAccHeadStartWith?startWith=${encodeURIComponent(startWith)}`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: token,
                        "x-company-id": String(companyId),
                        "x-finyear-id": String(finYearId),
                    },
                }
            );

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // This endpoint returns a plain array (no Server wrapper)
            const json: AccHeadStartWithItem[] = await response.json();
            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const fetchAccLedger = createAsyncThunk<
    AccLedgerItem[],
    FetchAccLedgerParams,
    { state: RootState; rejectValue: string }
>(
    "accountLedger/fetchAccLedger",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;
        const reportName = params.reportName ?? "rptAccLedgerNew";

        try {
            const response = await fetch(
                `https://erp.glitzit.com/service/api/Voucher/RptAccLedger?AccHeadID=${params.accHeadId}&ReportName=${reportName}&companyId=${companyId}&finyearID=${finYearId}&fromDate=${params.fromDate}&toDate=${params.toDate}`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: token,
                        "x-company-id": String(companyId),
                        "x-finyear-id": String(finYearId),
                    },
                }
            );

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerResponse<AccLedgerItem[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch account ledger");
            }

            return json?.Server?.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const fetchAccTransactionDetailByID = createAsyncThunk<
    AccTransactionDetail[],
    FetchAccTransactionDetailParams,
    { state: RootState; rejectValue: string }
>(
    "accountLedger/fetchAccTransactionDetailByID",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const response = await fetch(
                `https://erp.glitzit.com/service/api/Voucher/GetAccTrasationDetailByID?documentID=${params.documentId}&voucherID=${params.voucherId}`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: token,
                        "x-company-id": String(companyId),
                        "x-finyear-id": String(finYearId),
                    },
                }
            );

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerResponse<AccTransactionDetail[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch transaction details");
            }

            return json?.Server?.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const accountLedgerSlice = createSlice({
    name: "accountLedger",
    initialState,
    reducers: {
        clearAccHeadStartWithList: (state) => {
            state.accHeadStartWithList = [];
            state.accHeadStartWithError = null;
        },
        clearAccLedger: (state) => {
            state.ledgerList = [];
            state.ledgerError = null;
        },
        clearAccTransactionDetails: (state) => {
            state.transactionDetails = [];
            state.transactionDetailsError = null;
        },
        clearAccountLedgerState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchAccHeadStartWith.pending, (state) => {
                state.accHeadStartWithLoading = true;
                state.accHeadStartWithError = null;
            })
            .addCase(fetchAccHeadStartWith.fulfilled, (state, action) => {
                state.accHeadStartWithLoading = false;
                state.accHeadStartWithList = action.payload;
            })
            .addCase(fetchAccHeadStartWith.rejected, (state, action) => {
                state.accHeadStartWithLoading = false;
                state.accHeadStartWithError = action.payload ?? "Unknown error";
            })
            .addCase(fetchAccLedger.pending, (state) => {
                state.ledgerLoading = true;
                state.ledgerError = null;
            })
            .addCase(fetchAccLedger.fulfilled, (state, action) => {
                state.ledgerLoading = false;
                state.ledgerList = action.payload;
            })
            .addCase(fetchAccLedger.rejected, (state, action) => {
                state.ledgerLoading = false;
                state.ledgerError = action.payload ?? "Unknown error";
            })
            .addCase(fetchAccTransactionDetailByID.pending, (state) => {
                state.transactionDetailsLoading = true;
                state.transactionDetailsError = null;
            })
            .addCase(fetchAccTransactionDetailByID.fulfilled, (state, action) => {
                state.transactionDetailsLoading = false;
                state.transactionDetails = action.payload;
            })
            .addCase(fetchAccTransactionDetailByID.rejected, (state, action) => {
                state.transactionDetailsLoading = false;
                state.transactionDetailsError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearAccHeadStartWithList,
    clearAccLedger,
    clearAccTransactionDetails,
    clearAccountLedgerState,
} = accountLedgerSlice.actions;

export default accountLedgerSlice.reducer;