import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET ItemCategory/GetItemCategorysStartWith?startWith=
export interface BarcodeItemCategory {
    CategoryName: string;
    CategoryID: number;
}

// GET ItemType/GetItemTypeStartWith?startWith=
export interface BarcodeItemType {
    ItemType: string;
    ItemTypeID: number;
}

// GET BarcodePrint/GetBarcodeDetails?branchId&categoryId&companyId&itemTypeId
export interface BarcodeDetail {
    Selected: number; // 0 | 1
    BatchID: number;
    ItemId: number;
    ItemCode: string | null;
    ItemName: string;
    BatchNo: string | null;
    BarCode: string | null;
    ItemUnitName: string | null;
    Mrp: number | null;
    SalesRate: number | null;
    CompanyID: number;
    BranchID: number | null;
    FinYearID: number | null;
    NewBarcode: string;
    PurchaseRate: number | null;
}

export interface FetchBarcodeDetailsParams {
    branchId?: number;
    categoryId: number;
    itemTypeId: number;
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface BarcodePrintState {
    // Item Categories Start-With Search State
    itemCategories: BarcodeItemCategory[];
    itemCategoriesLoading: boolean;
    itemCategoriesError: string | null;

    // Item Types Start-With Search State
    itemTypes: BarcodeItemType[];
    itemTypesLoading: boolean;
    itemTypesError: string | null;

    // Barcode Details State
    barcodeDetails: BarcodeDetail[];
    barcodeDetailsLoading: boolean;
    barcodeDetailsError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: BarcodePrintState = {
    itemCategories: [],
    itemCategoriesLoading: false,
    itemCategoriesError: null,

    itemTypes: [],
    itemTypesLoading: false,
    itemTypesError: null,

    barcodeDetails: [],
    barcodeDetailsLoading: false,
    barcodeDetailsError: null,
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

export const fetchItemCategoriesStartWith = createAsyncThunk<
    BarcodeItemCategory[],
    { startWith?: string; companyId?: number; finYearId?: number } | void,
    { state: RootState; rejectValue: string }
>(
    "barcodePrint/fetchItemCategoriesStartWith",
    async (params, { rejectWithValue, getState }) => {
        const state = getState();
        const token = getCleanToken(state);
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = getCompanyId(state, params?.companyId);
        const finYearId = getFinYearId(state, params?.finYearId);

        try {
            const url = new URL(
                "https://erp.glitzit.com/service/api//ItemCategory/GetItemCategorysStartWith"
            );
            url.searchParams.set("startWith", startWith);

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

            // Flat array response (no Server envelope)
            const data: BarcodeItemCategory[] = await response.json();
            return data;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const fetchItemTypesStartWith = createAsyncThunk<
    BarcodeItemType[],
    { startWith?: string; companyId?: number; finYearId?: number } | void,
    { state: RootState; rejectValue: string }
>(
    "barcodePrint/fetchItemTypesStartWith",
    async (params, { rejectWithValue, getState }) => {
        const state = getState();
        const token = getCleanToken(state);
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = getCompanyId(state, params?.companyId);
        const finYearId = getFinYearId(state, params?.finYearId);

        try {
            const url = new URL(
                "https://erp.glitzit.com/service/api//ItemType/GetItemTypeStartWith"
            );
            url.searchParams.set("startWith", startWith);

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

            // Flat array response (no Server envelope)
            const data: BarcodeItemType[] = await response.json();
            return data;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const fetchBarcodeDetails = createAsyncThunk<
    BarcodeDetail[],
    FetchBarcodeDetailsParams,
    { state: RootState; rejectValue: string }
>(
    "barcodePrint/fetchBarcodeDetails",
    async (params, { rejectWithValue, getState }) => {
        const state = getState();
        const token = getCleanToken(state);
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = getCompanyId(state, params.companyId);
        const finYearId = getFinYearId(state, params.finYearId);
        const branchId = params.branchId ?? 0;

        try {
            const url = new URL(
                "https://erp.glitzit.com/service/api/BarcodePrint/GetBarcodeDetails"
            );
            url.searchParams.set("branchId", String(branchId));
            url.searchParams.set("categoryId", String(params.categoryId));
            url.searchParams.set("companyId", String(companyId));
            url.searchParams.set("itemTypeId", String(params.itemTypeId));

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

            // Flat array response (no Server envelope)
            const data: BarcodeDetail[] = await response.json();
            return data;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const barcodePrintSlice = createSlice({
    name: "barcodePrint",
    initialState,
    reducers: {
        clearItemCategories(state) {
            state.itemCategories = [];
            state.itemCategoriesLoading = false;
            state.itemCategoriesError = null;
        },
        clearItemTypes(state) {
            state.itemTypes = [];
            state.itemTypesLoading = false;
            state.itemTypesError = null;
        },
        clearBarcodeDetails(state) {
            state.barcodeDetails = [];
            state.barcodeDetailsLoading = false;
            state.barcodeDetailsError = null;
        },
        // Row-level helpers for the barcode grid (Selected / NewBarcode columns)
        toggleBarcodeSelected(state, action: PayloadAction<number>) {
            const row = state.barcodeDetails.find((r) => r.BatchID === action.payload);
            if (row) row.Selected = row.Selected === 1 ? 0 : 1;
        },
        toggleAllBarcodeSelected(state, action: PayloadAction<boolean>) {
            state.barcodeDetails.forEach((r) => {
                r.Selected = action.payload ? 1 : 0;
            });
        },
        setNewBarcode(state, action: PayloadAction<{ batchId: number; value: string }>) {
            const row = state.barcodeDetails.find((r) => r.BatchID === action.payload.batchId);
            if (row) row.NewBarcode = action.payload.value;
        },
    },
    extraReducers: (builder) => {
        builder
            // Item Categories Start-With Search
            .addCase(fetchItemCategoriesStartWith.pending, (state) => {
                state.itemCategoriesLoading = true;
                state.itemCategoriesError = null;
            })
            .addCase(fetchItemCategoriesStartWith.fulfilled, (state, action) => {
                state.itemCategoriesLoading = false;
                state.itemCategories = action.payload;
            })
            .addCase(fetchItemCategoriesStartWith.rejected, (state, action) => {
                state.itemCategoriesLoading = false;
                state.itemCategoriesError = action.payload ?? "Unknown error";
            })

            // Item Types Start-With Search
            .addCase(fetchItemTypesStartWith.pending, (state) => {
                state.itemTypesLoading = true;
                state.itemTypesError = null;
            })
            .addCase(fetchItemTypesStartWith.fulfilled, (state, action) => {
                state.itemTypesLoading = false;
                state.itemTypes = action.payload;
            })
            .addCase(fetchItemTypesStartWith.rejected, (state, action) => {
                state.itemTypesLoading = false;
                state.itemTypesError = action.payload ?? "Unknown error";
            })

            // Barcode Details
            .addCase(fetchBarcodeDetails.pending, (state) => {
                state.barcodeDetailsLoading = true;
                state.barcodeDetailsError = null;
            })
            .addCase(fetchBarcodeDetails.fulfilled, (state, action) => {
                state.barcodeDetailsLoading = false;
                state.barcodeDetails = action.payload;
            })
            .addCase(fetchBarcodeDetails.rejected, (state, action) => {
                state.barcodeDetailsLoading = false;
                state.barcodeDetailsError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearItemCategories,
    clearItemTypes,
    clearBarcodeDetails,
    toggleBarcodeSelected,
    toggleAllBarcodeSelected,
    setNewBarcode,
} = barcodePrintSlice.actions;

export default barcodePrintSlice.reducer;