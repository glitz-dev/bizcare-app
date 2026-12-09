import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /PriceEditor/GetBatchPriceDetails?companyId=&branchId=&categoryId=&rowCount=&itemId=&barcode=
// Wrapped in the Server envelope — rows live in Server.Data
export interface BatchPriceDetail {
    RowSateChanged: number;
    BatchID: number;
    ItemID: number;
    ItemCode: string | null;
    ItemName: string;
    BatchNo: string | null;
    BarCode: string | null;
    Mrp: number | null;
    Hsn: string | null;
    SalesRate: number | null;
    WholeSaleRate: number | null;
    CompanyID: number | null;
    BranchID: number | null;
    FinYearID: number | null;
    SalesRateTax: number | null;
    WholeSaleRateTax: number | null;
    PurchaseRate: number | null;
    SalesMarginAmount: number | null;
    SalesMarginPercentage: number | null;
    TaxValue: number | null;
    TaxMasterName: string | null;
    SGST: number | null;
    CGST: number | null;
    IGST: number | null;
    UTGST: number | null;
    CESS: number | null;
    VAT: number | null;
}

// GET /ItemCategory/GetItemCategorysStartWith?startWith=
// Flat array response (no Server envelope)
export interface PriceEditorCategoryOption {
    CategoryName: string;
    CategoryID: number;
}

// GET /Item/GetAllItemCodeStartWith?BranchID=&CompanyID=&startWith=
// GET /Item/GetAllItemStartWith?BranchID=&CompanyID=&startWith=
// Both wrapped in the Server envelope — same row shape
export interface PriceEditorItemOption {
    ItemCode: string | null;
    ItemID: number;
    Description: string | null;
    ItemName: string;
}

// POST /Item/UpdatePriceDetails
// Payload is an array of the edited batch rows (same shape as GetBatchPriceDetails,
// RowSateChanged sent as a boolean) with the new rates applied.
export interface UpdatePriceDetailPayload extends Omit<BatchPriceDetail, "RowSateChanged"> {
    RowSateChanged: boolean;
}

// Response is a flat object (no Server envelope) — success is IsSuccess
export interface UpdatePriceDetailsResponse {
    IsSuccess: boolean;
    InvoiceNoChanged: boolean;
    InvoiceNo: string | null;
    Message: string | null;
    InvoiceId: number;
    itemID: number;
    doucmentID: number;
}

export interface UpdatePriceDetailsResult {
    count: number;
}

interface ServerEnvelope<T> {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: T;
    };
    Id: number;
    Info: string | null;
    Approve: boolean | null;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchBatchPriceDetailsParams {
    companyId?: number;
    branchId?: number;             // default 0 (all branches)
    categoryId?: number;           // default 0 (all categories)
    rowCount?: number;             // default 0 (no limit)
    itemId?: number;               // default 0 (all items)
    barcode?: string;              // default "" (no filter)
    finYearId?: number;
}

export interface FetchPriceEditorCategoriesParams {
    startWith?: string;            // default "" (returns all)
    companyId?: number;
    finYearId?: number;
}

export interface FetchPriceEditorItemsParams {
    startWith?: string;            // default "" (returns first set)
    branchId?: number;             // default 0
    companyId?: number;
    finYearId?: number;
}

export interface UpdatePriceDetailsParams {
    items: UpdatePriceDetailPayload[];
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface PriceEditorState {
    batchPriceList: BatchPriceDetail[];
    batchPriceListLoading: boolean;
    batchPriceListError: string | null;

    categoryOptions: PriceEditorCategoryOption[];
    categoryOptionsLoading: boolean;
    categoryOptionsError: string | null;

    itemCodeOptions: PriceEditorItemOption[];
    itemCodeOptionsLoading: boolean;
    itemCodeOptionsError: string | null;

    itemNameOptions: PriceEditorItemOption[];
    itemNameOptionsLoading: boolean;
    itemNameOptionsError: string | null;

    updatePriceLoading: boolean;
    updatePriceError: string | null;
    updatePriceSuccess: boolean;
}

const initialState: PriceEditorState = {
    batchPriceList: [],
    batchPriceListLoading: false,
    batchPriceListError: null,

    categoryOptions: [],
    categoryOptionsLoading: false,
    categoryOptionsError: null,

    itemCodeOptions: [],
    itemCodeOptionsLoading: false,
    itemCodeOptionsError: null,

    itemNameOptions: [],
    itemNameOptionsLoading: false,
    itemNameOptionsError: null,

    updatePriceLoading: false,
    updatePriceError: null,
    updatePriceSuccess: false,
};

// ─── Helper ───────────────────────────────────────────────────────────────────

const getCleanToken = (state: RootState): string | null => {
    const authState = state as RootState;
    let token = (authState.auth as any)?.userData?.token || localStorage.getItem("token");
    if (!token) return null;
    token = token.replace(/^Bearer\s+/i, "").trim();
    return token;
};

const getCompanyId = (state: RootState): number => {
    const authState = state as RootState;
    const companyId =
        (authState.auth as any)?.userData?.companyId ??
        (authState.auth as any)?.userData?.CompanyID ??
        localStorage.getItem("companyId");
    return companyId ? Number(companyId) : 1;
};

const getFinYearId = (state: RootState): number => {
    const authState = state as RootState;
    const finYearId =
        (authState.auth as any)?.userData?.finYearId ??
        (authState.auth as any)?.userData?.FinYearID ??
        localStorage.getItem("finYearId");
    return finYearId ? Number(finYearId) : 2;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetBatchPriceDetails — Server envelope, rows in Server.Data
export const fetchBatchPriceDetails = createAsyncThunk<
    BatchPriceDetail[],
    FetchBatchPriceDetailsParams | void,
    { state: RootState; rejectValue: string }
>(
    "priceEditor/fetchBatchPriceDetails",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());
        const branchId = params?.branchId ?? 0;
        const categoryId = params?.categoryId ?? 0;
        const rowCount = params?.rowCount ?? 0;
        const itemId = params?.itemId ?? 0;
        const barcode = params?.barcode ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/PriceEditor/GetBatchPriceDetails?companyId=${companyId}&branchId=${branchId}&categoryId=${categoryId}&rowCount=${rowCount}&itemId=${itemId}&barcode=${encodeURIComponent(
                barcode
            )}`;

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

            const json: ServerEnvelope<BatchPriceDetail[]> = await response.json();
            if (!json?.Server?.Success) throw new Error(json?.Server?.Message || "Failed to fetch batch price details");

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetItemCategorysStartWith — flat array response (no envelope). Empty
// startWith returns every category.
export const fetchPriceEditorCategories = createAsyncThunk<
    PriceEditorCategoryOption[],
    FetchPriceEditorCategoriesParams | void,
    { state: RootState; rejectValue: string }
>(
    "priceEditor/fetchPriceEditorCategories",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemCategory/GetItemCategorysStartWith?startWith=${encodeURIComponent(
                startWith
            )}`;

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

            const json: PriceEditorCategoryOption[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. GetAllItemCodeStartWith — Server envelope, rows in Server.Data
export const fetchPriceEditorItemCodes = createAsyncThunk<
    PriceEditorItemOption[],
    FetchPriceEditorItemsParams | void,
    { state: RootState; rejectValue: string }
>(
    "priceEditor/fetchPriceEditorItemCodes",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const branchId = params?.branchId ?? 0;
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetAllItemCodeStartWith?BranchID=${branchId}&CompanyID=${companyId}&startWith=${encodeURIComponent(
                startWith
            )}`;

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

            const json: ServerEnvelope<PriceEditorItemOption[]> = await response.json();
            if (!json?.Server?.Success) throw new Error(json?.Server?.Message || "Failed to fetch item codes");

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetAllItemStartWith — Server envelope, rows in Server.Data
export const fetchPriceEditorItemNames = createAsyncThunk<
    PriceEditorItemOption[],
    FetchPriceEditorItemsParams | void,
    { state: RootState; rejectValue: string }
>(
    "priceEditor/fetchPriceEditorItemNames",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const branchId = params?.branchId ?? 0;
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetAllItemStartWith?BranchID=${branchId}&CompanyID=${companyId}&startWith=${encodeURIComponent(
                startWith
            )}`;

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

            const json: ServerEnvelope<PriceEditorItemOption[]> = await response.json();
            if (!json?.Server?.Success) throw new Error(json?.Server?.Message || "Failed to fetch items");

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. UpdatePriceDetails (POST) — body is the array of edited rows. Response is
// a flat object (no Server envelope); success is determined by IsSuccess.
export const updatePriceDetails = createAsyncThunk<
    UpdatePriceDetailsResult,
    UpdatePriceDetailsParams,
    { state: RootState; rejectValue: string }
>(
    "priceEditor/updatePriceDetails",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/UpdatePriceDetails`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.items),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: UpdatePriceDetailsResponse = await response.json();
            if (!json?.IsSuccess) throw new Error(json?.Message || "Failed to update prices");

            return { count: params.items.length };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const priceEditorSlice = createSlice({
    name: "priceEditor",
    initialState,
    reducers: {
        clearBatchPriceList(state) {
            state.batchPriceList = [];
            state.batchPriceListLoading = false;
            state.batchPriceListError = null;
        },
        clearCategoryOptions(state) {
            state.categoryOptions = [];
            state.categoryOptionsLoading = false;
            state.categoryOptionsError = null;
        },
        clearItemCodeOptions(state) {
            state.itemCodeOptions = [];
            state.itemCodeOptionsLoading = false;
            state.itemCodeOptionsError = null;
        },
        clearItemNameOptions(state) {
            state.itemNameOptions = [];
            state.itemNameOptionsLoading = false;
            state.itemNameOptionsError = null;
        },
        clearUpdatePriceStatus(state) {
            state.updatePriceLoading = false;
            state.updatePriceError = null;
            state.updatePriceSuccess = false;
        },
        resetPriceEditor() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetBatchPriceDetails
            .addCase(fetchBatchPriceDetails.pending, (state) => {
                state.batchPriceListLoading = true;
                state.batchPriceListError = null;
            })
            .addCase(fetchBatchPriceDetails.fulfilled, (state, action) => {
                state.batchPriceListLoading = false;
                state.batchPriceList = action.payload;
            })
            .addCase(fetchBatchPriceDetails.rejected, (state, action) => {
                state.batchPriceListLoading = false;
                state.batchPriceListError = action.payload ?? "Unknown error";
            })
            // GetItemCategorysStartWith
            .addCase(fetchPriceEditorCategories.pending, (state) => {
                state.categoryOptionsLoading = true;
                state.categoryOptionsError = null;
            })
            .addCase(fetchPriceEditorCategories.fulfilled, (state, action) => {
                state.categoryOptionsLoading = false;
                state.categoryOptions = action.payload;
            })
            .addCase(fetchPriceEditorCategories.rejected, (state, action) => {
                state.categoryOptionsLoading = false;
                state.categoryOptionsError = action.payload ?? "Unknown error";
            })
            // GetAllItemCodeStartWith
            .addCase(fetchPriceEditorItemCodes.pending, (state) => {
                state.itemCodeOptionsLoading = true;
                state.itemCodeOptionsError = null;
            })
            .addCase(fetchPriceEditorItemCodes.fulfilled, (state, action) => {
                state.itemCodeOptionsLoading = false;
                state.itemCodeOptions = action.payload;
            })
            .addCase(fetchPriceEditorItemCodes.rejected, (state, action) => {
                state.itemCodeOptionsLoading = false;
                state.itemCodeOptionsError = action.payload ?? "Unknown error";
            })
            // GetAllItemStartWith
            .addCase(fetchPriceEditorItemNames.pending, (state) => {
                state.itemNameOptionsLoading = true;
                state.itemNameOptionsError = null;
            })
            .addCase(fetchPriceEditorItemNames.fulfilled, (state, action) => {
                state.itemNameOptionsLoading = false;
                state.itemNameOptions = action.payload;
            })
            .addCase(fetchPriceEditorItemNames.rejected, (state, action) => {
                state.itemNameOptionsLoading = false;
                state.itemNameOptionsError = action.payload ?? "Unknown error";
            })
            // UpdatePriceDetails
            .addCase(updatePriceDetails.pending, (state) => {
                state.updatePriceLoading = true;
                state.updatePriceError = null;
                state.updatePriceSuccess = false;
            })
            .addCase(updatePriceDetails.fulfilled, (state) => {
                state.updatePriceLoading = false;
                state.updatePriceSuccess = true;
            })
            .addCase(updatePriceDetails.rejected, (state, action) => {
                state.updatePriceLoading = false;
                state.updatePriceError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearBatchPriceList,
    clearCategoryOptions,
    clearItemCodeOptions,
    clearItemNameOptions,
    clearUpdatePriceStatus,
    resetPriceEditor,
} = priceEditorSlice.actions;

export default priceEditorSlice.reducer;