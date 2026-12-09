import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DaybookItem {
    TransDate: string;                 // "02-02-2026"
    VoucherNo: string;
    Description: string | null;
    BaseCurrencyDrAmount: number | null;
    BaseCurrencyCrAmount: number | null;
    DocumentName: string;
    FromDate: string;                  // "14-11-2000"
    ToDate: string;                    // "14-11-2026"
    CompanyName: string;
}

export interface FetchDaybookParams {
    fromDate: string;                  // "2000-11-14"
    toDate: string;                    // "2026-11-14"
    reportName?: string;               // default "rptDayBook"
    branchId?: number;                 // default 1
    companyId?: number;                // query + header — default 1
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

export interface DaybookState {
    daybookList: DaybookItem[];
    daybookLoading: boolean;
    daybookError: string | null;
}

const initialState: DaybookState = {
    daybookList: [],
    daybookLoading: false,
    daybookError: null,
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

export const fetchDaybook = createAsyncThunk<
    DaybookItem[],
    FetchDaybookParams,
    { state: RootState; rejectValue: string }
>(
    "daybook/fetchDaybook",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;
        const branchId = params.branchId ?? 1;
        const reportName = params.reportName ?? "rptDayBook";

        try {
            const query = new URLSearchParams({
                ReportName: reportName,
                branchId: String(branchId),
                companyId: String(companyId),
                fromDate: params.fromDate,
                toDate: params.toDate,
            });

            const url = `https://erp.glitzit.com/service/api/Voucher/RptDaybook?${query.toString()}`;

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

            const json: ServerResponse<DaybookItem[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message ?? "Failed to fetch day book");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const daybookSlice = createSlice({
    name: "daybook",
    initialState,
    reducers: {
        clearDaybookList: (state) => {
            state.daybookList = [];
            state.daybookError = null;
        },
        clearDaybookState: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchDaybook.pending, (state) => {
                state.daybookLoading = true;
                state.daybookError = null;
            })
            .addCase(fetchDaybook.fulfilled, (state, action) => {
                state.daybookLoading = false;
                state.daybookList = action.payload;
            })
            .addCase(fetchDaybook.rejected, (state, action) => {
                state.daybookLoading = false;
                state.daybookError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearDaybookList, clearDaybookState } = daybookSlice.actions;

export default daybookSlice.reducer;
