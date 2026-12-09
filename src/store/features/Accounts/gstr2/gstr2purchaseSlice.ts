import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET Utils/GetReportDataWithLoadedCompany?spUrl=<SP>'<from>', '<to>' ,<approved>
// <SP> is one of: GSTR2_Purchase | GSTR2_Journal | GSTR2_DebitNoteCreditNote
export interface Gstr2PurchaseItem {
    Company: string;
    DocumentName: string;
    GSTIN_UINofRecipient: string | null;
    Supplier: string;
    InvoiceNumber: string;
    InvoiceDate: string; // DD/MM/YYYY
    SupInvoiceNo: string | null;
    SupInvoiceDate: string; // DD/MM/YYYY
    InvoiceValue: number;
    PlaceOfSupply: string;
    ReverseCharge: string;
    InvoiceType: string;
    Rate: number;
    TaxableValue: number;
    IntegratedTaxPaid: number;
    CentralTaxPaid: number;
    State_UTTaxPaid: number;
    CessPaid: number;
    Status: string;
    AssetPurchase: string;
}

// Journal / DebitNote-CreditNote response shapes are not defined yet
export type Gstr2ReportRow = Gstr2PurchaseItem | Record<string, any>;

// Select Report option → stored procedure name used in spUrl
export const GSTR2_REPORT_SP: Record<string, string> = {
    "GSTR2_PURCHASE": "GSTR2_Purchase",
    "GSTR2_JOURNAL": "GSTR2_Journal",
    "GSTR2_DebitNote CreditNote": "GSTR2_DebitNoteCreditNote",
};

export interface FetchGstr2PurchaseParams {
    report: string; // key of GSTR2_REPORT_SP
    fromDate: string; // yyyy-mm-dd
    toDate: string; // yyyy-mm-dd
    approved?: boolean;
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface Gstr2PurchaseState {
    gstr2PurchaseList: Gstr2ReportRow[];
    gstr2PurchaseLoading: boolean;
    gstr2PurchaseError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: Gstr2PurchaseState = {
    gstr2PurchaseList: [],
    gstr2PurchaseLoading: false,
    gstr2PurchaseError: null,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getCleanToken = (state: RootState): string | null => {
    let token = state.auth.userData?.token || localStorage.getItem("token");
    if (!token) return null;
    token = token.replace(/^Bearer\s+/i, "").trim();
    return token;
};

const getCompanyId = (state: RootState, override?: number): number => {
    return override ?? (state.auth.userData as any)?.companyId ?? 1;
};

const getFinYearId = (state: RootState, override?: number): number => {
    return override ?? (state.auth.userData as any)?.finYearId ?? 2;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

export const fetchGstr2Purchase = createAsyncThunk<
    Gstr2ReportRow[],
    FetchGstr2PurchaseParams,
    { state: RootState; rejectValue: string }
>(
    "gstr2Purchase/fetchGstr2Purchase",
    async (params, { rejectWithValue, getState }) => {
        const state = getState();
        const token = getCleanToken(state);
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const spName = GSTR2_REPORT_SP[params.report];
        if (!spName) return rejectWithValue("Unknown report selected.");

        const companyId = getCompanyId(state, params.companyId);
        const finYearId = getFinYearId(state, params.finYearId);
        const approved = params.approved ? 1 : 0;

        try {
            const url = new URL(
                "https://erp.glitzit.com/service/api/Utils/GetReportDataWithLoadedCompany"
            );
            // Encodes to: <SP>%27<from>%27,+%27<to>%27+,<approved>
            url.searchParams.set(
                "spUrl",
                `${spName}'${params.fromDate}', '${params.toDate}' ,${approved}`
            );

            const response = await fetch(url.toString(), {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message ?? "API returned failure");
            }

            return (json.Server.Data ?? []) as Gstr2ReportRow[];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const gstr2PurchaseSlice = createSlice({
    name: "gstr2Purchase",
    initialState,
    reducers: {
        clearGstr2Purchase(state) {
            state.gstr2PurchaseList = [];
            state.gstr2PurchaseLoading = false;
            state.gstr2PurchaseError = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchGstr2Purchase.pending, (state) => {
                state.gstr2PurchaseLoading = true;
                state.gstr2PurchaseError = null;
            })
            .addCase(fetchGstr2Purchase.fulfilled, (state, action) => {
                state.gstr2PurchaseLoading = false;
                state.gstr2PurchaseList = action.payload;
            })
            .addCase(fetchGstr2Purchase.rejected, (state, action) => {
                state.gstr2PurchaseLoading = false;
                state.gstr2PurchaseError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { clearGstr2Purchase } = gstr2PurchaseSlice.actions;

export default gstr2PurchaseSlice.reducer;
