import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface VoucherTransactionItem {
    TransID: number;
    VoucherNo: string;
    CompanyID: number;
    TransDate: string;                 // "27/10/2026"
    Narration: string | null;
    VoucherID: number;
    DebitAmount: number | null;
    CreditAmount: number | null;
    HeadID: number;
    DocumentID: number;
    DocumentName: string;
    HeadCode: string | null;
    HeadName: string | null;
}

export interface FetchAllTransactionDetailParams {
    from: string;                      // "2000-11-12"
    to: string;                        // "2026-11-12"
    currentPage?: number;              // default 1
    documentID?: number;               // default 0
    headID?: number;                   // default 0
    rowsPerPage?: number;              // default 25
    searchStr?: string;                // default ""
    voucherID?: number;                // default 0
    companyId?: number;                // header only — default 1
    finYearId?: number;                // header only — default 2
}

export interface VoucherDetailItem {
    TransID: number;
    VoucherNo: string;
    TransDate: string;                 // "27-10-2026"
    Narration: string | null;
    VoucherID: number;
    DebitAmount: number | null;
    CreditAmount: number | null;
    HeadID: number;
    DocumentID: number;
    DocumentName: string;
    HeadCode: string | null;
    HeadName: string | null;
    Remark: string | null;
    CompanyID: number;
}

export interface FetchVoucherDetailByIDParams {
    documentID: number;
    voucherID: number;
    companyId?: number;                // header only — default 1
    finYearId?: number;                // header only — default 2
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

export interface VoucherViewState {
    transactionList: VoucherTransactionItem[];
    transactionLoading: boolean;
    transactionError: string | null;
    detailList: VoucherDetailItem[];
    detailLoading: boolean;
    detailError: string | null;
}

const initialState: VoucherViewState = {
    transactionList: [],
    transactionLoading: false,
    transactionError: null,
    detailList: [],
    detailLoading: false,
    detailError: null,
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

// ─── Thunk ────────────────────────────────────────────────────────────────────

export const fetchAllTransactionDetail = createAsyncThunk<
    VoucherTransactionItem[],
    FetchAllTransactionDetailParams,
    { state: RootState; rejectValue: string }
>(
    "voucherView/fetchAllTransactionDetail",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;
        const currentPage = params.currentPage ?? 1;
        const documentID = params.documentID ?? 0;
        const headID = params.headID ?? 0;
        const rowsPerPage = params.rowsPerPage ?? 25;
        const searchStr = params.searchStr ?? "";
        const voucherID = params.voucherID ?? 0;

        try {
            const query = new URLSearchParams({
                From: params.from,
                To: params.to,
                currentPage: String(currentPage),
                documentID: String(documentID),
                headID: String(headID),
                rowsPerPage: String(rowsPerPage),
                searchStr,
                voucherID: String(voucherID),
            });

            const url = `https://erp.glitzit.com/service/api/Voucher/GetAllTrasationDetail?${query.toString()}`;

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

            const json: ServerResponse<VoucherTransactionItem[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch transaction details");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const fetchVoucherDetailByID = createAsyncThunk<
    VoucherDetailItem[],
    FetchVoucherDetailByIDParams,
    { state: RootState; rejectValue: string }
>(
    "voucherView/fetchVoucherDetailByID",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const query = new URLSearchParams({
                documentID: String(params.documentID),
                voucherID: String(params.voucherID),
            });

            const url = `https://erp.glitzit.com/service/api/Voucher/GetAccTrasationDetailByID?${query.toString()}`;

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

            const json: ServerResponse<VoucherDetailItem[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch voucher detail");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const voucherViewSlice = createSlice({
    name: "voucherView",
    initialState,
    reducers: {
        clearTransactionList: (state) => {
            state.transactionList = [];
            state.transactionError = null;
        },
        clearVoucherDetail: (state) => {
            state.detailList = [];
            state.detailError = null;
            state.detailLoading = false;
        },
        clearVoucherViewState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchAllTransactionDetail.pending, (state) => {
                state.transactionLoading = true;
                state.transactionError = null;
            })
            .addCase(fetchAllTransactionDetail.fulfilled, (state, action) => {
                state.transactionLoading = false;
                state.transactionList = action.payload;
            })
            .addCase(fetchAllTransactionDetail.rejected, (state, action) => {
                state.transactionLoading = false;
                state.transactionError = action.payload ?? "Unknown error";
            })
            .addCase(fetchVoucherDetailByID.pending, (state) => {
                state.detailLoading = true;
                state.detailError = null;
                state.detailList = [];
            })
            .addCase(fetchVoucherDetailByID.fulfilled, (state, action) => {
                state.detailLoading = false;
                state.detailList = action.payload;
            })
            .addCase(fetchVoucherDetailByID.rejected, (state, action) => {
                state.detailLoading = false;
                state.detailError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearTransactionList, clearVoucherDetail, clearVoucherViewState } = voucherViewSlice.actions;

export default voucherViewSlice.reducer;
