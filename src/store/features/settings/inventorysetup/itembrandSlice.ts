import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /ItemBrand/GetAllBrands
// Flat array response (no Server envelope)
export interface ItemBrandListItem {
    BrandID: number;
    BrandName: string;
    BrandDescription: string | null;
}

// GET /BrandCompany/GetBrandCompanyStartWith?startWith=
// Flat array response (no Server envelope) — options for the Brand Company dropdown
export interface BrandCompanyOption {
    BrandCompanyName: string;
    BrandCompanyID: number;
}

// GET /ItemBrand/CheckDuplication?BrandName=&BrandID=
// Plain boolean response (no Server envelope) — true when the name is already
// in use by a different item brand
export interface CheckItemBrandDuplicationParams {
    brandName: string;
    brandId?: number;              
}

// POST /ItemBrand/CreateNewItemBrand
// Payload for creating (BrandID: 0) an item brand.
// The endpoint returns a plain "OK" — success is determined by response.ok.
export interface SaveItemBrandPayload {
    BrandID: number;               // 0 for a new item brand
    BrandName: string;
    BrandCompanyID: number;
    BrandCompanyName: string;
    BrandDescription: string;
}

export interface SaveItemBrandResult {
    brandName: string;
}

// GET /ItemBrand/GetitemBrand?BrandID=
// Flat object response (no Server envelope) — the full record used to
// populate the edit form. Includes the nested brand company (BrandCompanyM).
export interface ItemBrandBrandCompany {
    BrandCompanyID: number;
    BrandCompanyName: string;
    Description: string | null;
    CompanyID: number;
    BranchID: number | null;
    UserID: number;
    EntryDate: string;
    Status: boolean;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    BrandCompanyGuid: string;
}

export interface ItemBrandDetail {
    BrandCompanyM: ItemBrandBrandCompany;
    BrandID: number;
    BrandName: string;
    BrandCompanyID: number;
    BrandDescription: string | null;
    CompanyID: number;
    BranchID: number | null;
    FinYearID: number;
    Status: boolean;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    BrandGuid: string;
}

// POST /ItemBrand/UpdateItemBrand
// Payload is the full record (as returned by GetitemBrand) plus a top-level
// BrandCompanyName, with the edited fields applied and ModifiedUserID /
// ModifiedDate set. The endpoint returns no response body — success is
// determined by response.ok.
export interface UpdateItemBrandPayload extends ItemBrandDetail {
    BrandCompanyName: string;
}

// POST /ItemBrand/DeleteItemBrand?BrandID=&ModUserID=
// Response is a plain number (observed: 0), no Server envelope.
export interface DeleteItemBrandResult {
    brandId: number;
    result: number;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchItemBrandsParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchBrandCompaniesStartWithParams {
    startWith?: string;            // default "" (returns all)
    companyId?: number;
    finYearId?: number;
}

export interface CheckItemBrandDuplicationThunkParams extends CheckItemBrandDuplicationParams {
    companyId?: number;
    finYearId?: number;
}

export interface SaveItemBrandParams {
    itemBrand: SaveItemBrandPayload;
    companyId?: number;
    finYearId?: number;
}

export interface FetchItemBrandByIdParams {
    brandId: number;
    companyId?: number;
    finYearId?: number;
}

export interface UpdateItemBrandParams {
    // ModifiedUserID / ModifiedDate are filled in by the thunk
    itemBrand: Omit<UpdateItemBrandPayload, "ModifiedUserID" | "ModifiedDate">;
    modUserId?: number;            // optional override — defaults to auth state's userId
    companyId?: number;
    finYearId?: number;
}

export interface DeleteItemBrandParams {
    brandId: number;
    modUserId?: number;            // optional override — defaults to auth state's userId
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ItemBrandState {
    itemBrandList: ItemBrandListItem[];
    itemBrandListLoading: boolean;
    itemBrandListError: string | null;

    brandCompanyOptions: BrandCompanyOption[];
    brandCompanyOptionsLoading: boolean;
    brandCompanyOptionsError: string | null;

    duplicateCheckResult: boolean | null;
    duplicateCheckLoading: boolean;
    duplicateCheckError: string | null;

    saveItemBrandLoading: boolean;
    saveItemBrandError: string | null;
    saveItemBrandSuccess: boolean;

    itemBrandDetail: ItemBrandDetail | null;
    itemBrandDetailLoading: boolean;
    itemBrandDetailError: string | null;

    updateItemBrandLoading: boolean;
    updateItemBrandError: string | null;
    updateItemBrandSuccess: boolean;

    deleteItemBrandLoading: boolean;
    deleteItemBrandError: string | null;
    lastDeletedItemBrandId: number | null;
}

const initialState: ItemBrandState = {
    itemBrandList: [],
    itemBrandListLoading: false,
    itemBrandListError: null,

    brandCompanyOptions: [],
    brandCompanyOptionsLoading: false,
    brandCompanyOptionsError: null,

    duplicateCheckResult: null,
    duplicateCheckLoading: false,
    duplicateCheckError: null,

    saveItemBrandLoading: false,
    saveItemBrandError: null,
    saveItemBrandSuccess: false,

    itemBrandDetail: null,
    itemBrandDetailLoading: false,
    itemBrandDetailError: null,

    updateItemBrandLoading: false,
    updateItemBrandError: null,
    updateItemBrandSuccess: false,

    deleteItemBrandLoading: false,
    deleteItemBrandError: null,
    lastDeletedItemBrandId: null,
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

const getUserId = (state: RootState): number => {
    const authState = state as RootState;
    const userId =
        (authState.auth as any)?.userData?.userId ??
        (authState.auth as any)?.userData?.UserID ??
        localStorage.getItem("userId");
    return userId ? Number(userId) : 1;
};

// Local-time ISO string without timezone suffix, e.g. 2026-09-28T17:55:46.403
const toLocalIso = (d: Date = new Date()): string => {
    const p = (n: number, len = 2) => String(n).padStart(len, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(
        d.getMinutes()
    )}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetAllBrands — flat array response (no envelope)
export const fetchItemBrands = createAsyncThunk<
    ItemBrandListItem[],
    FetchItemBrandsParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemBrand/fetchItemBrands",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemBrand/GetAllBrands`;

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

            const json: ItemBrandListItem[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetBrandCompanyStartWith — flat array response (no envelope). Empty
// startWith returns every brand company.
export const fetchBrandCompaniesStartWith = createAsyncThunk<
    BrandCompanyOption[],
    FetchBrandCompaniesStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemBrand/fetchBrandCompaniesStartWith",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/BrandCompany/GetBrandCompanyStartWith?startWith=${encodeURIComponent(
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

            const json: BrandCompanyOption[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. CheckDuplication — plain boolean response (no envelope). true means the
// name is already taken by a different item brand.
export const checkItemBrandDuplication = createAsyncThunk<
    boolean,
    CheckItemBrandDuplicationThunkParams,
    { state: RootState; rejectValue: string }
>(
    "itemBrand/checkItemBrandDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const brandId = params.brandId ?? 0;
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemBrand/CheckDuplication?BrandName=${encodeURIComponent(
                params.brandName
            )}&BrandID=${brandId}`;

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

            const json: boolean = await response.json();

            return json === true;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. CreateNewItemBrand (POST) — creates the item brand (BrandID: 0). The
// endpoint returns a plain "OK", so success is determined by response.ok alone.
export const saveItemBrand = createAsyncThunk<
    SaveItemBrandResult,
    SaveItemBrandParams,
    { state: RootState; rejectValue: string }
>(
    "itemBrand/saveItemBrand",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemBrand/CreateNewItemBrand`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.itemBrand),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // Response body is just "OK" — nothing further to parse.
            return { brandName: params.itemBrand.BrandName };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. GetitemBrand?BrandID= — flat object response (no envelope). Populates
// the edit form with the full record.
export const fetchItemBrandById = createAsyncThunk<
    ItemBrandDetail,
    FetchItemBrandByIdParams,
    { state: RootState; rejectValue: string }
>(
    "itemBrand/fetchItemBrandById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemBrand/GetitemBrand?BrandID=${params.brandId}`;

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

            const json: ItemBrandDetail = await response.json();
            if (!json) throw new Error("Item brand not found");

            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const updateItemBrand = createAsyncThunk<
    { brandId: number },
    UpdateItemBrandParams,
    { state: RootState; rejectValue: string }
>(
    "itemBrand/updateItemBrand",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const modUserId = params.modUserId ?? getUserId(getState());
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemBrand/UpdateItemBrand`;

            const body: UpdateItemBrandPayload = {
                ...params.itemBrand,
                ModifiedUserID: modUserId,
                ModifiedDate: toLocalIso(),
            };

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(body),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // No response body is returned on success — nothing further to parse.
            return { brandId: params.itemBrand.BrandID };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 7. DeleteItemBrand (POST) — response is a plain number (observed: 0), no
// Server envelope.
export const deleteItemBrand = createAsyncThunk<
    DeleteItemBrandResult,
    DeleteItemBrandParams,
    { state: RootState; rejectValue: string }
>(
    "itemBrand/deleteItemBrand",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const modUserId = params.modUserId ?? getUserId(getState());
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemBrand/DeleteItemBrand?BrandID=${params.brandId}&ModUserID=${modUserId}`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const rawText = (await response.text()).trim();
            const result = rawText ? Number(rawText) : 0;

            return { brandId: params.brandId, result: Number.isNaN(result) ? 0 : result };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const itemBrandSlice = createSlice({
    name: "itemBrand",
    initialState,
    reducers: {
        clearItemBrandList(state) {
            state.itemBrandList = [];
            state.itemBrandListLoading = false;
            state.itemBrandListError = null;
        },
        clearDuplicateCheck(state) {
            state.duplicateCheckResult = null;
            state.duplicateCheckLoading = false;
            state.duplicateCheckError = null;
        },
        clearSaveItemBrandStatus(state) {
            state.saveItemBrandLoading = false;
            state.saveItemBrandError = null;
            state.saveItemBrandSuccess = false;
        },
        clearItemBrandDetail(state) {
            state.itemBrandDetail = null;
            state.itemBrandDetailLoading = false;
            state.itemBrandDetailError = null;
        },
        clearUpdateItemBrandStatus(state) {
            state.updateItemBrandLoading = false;
            state.updateItemBrandError = null;
            state.updateItemBrandSuccess = false;
        },
        clearDeleteItemBrandStatus(state) {
            state.deleteItemBrandLoading = false;
            state.deleteItemBrandError = null;
            state.lastDeletedItemBrandId = null;
        },
        resetItemBrand() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetAllBrands
            .addCase(fetchItemBrands.pending, (state) => {
                state.itemBrandListLoading = true;
                state.itemBrandListError = null;
            })
            .addCase(fetchItemBrands.fulfilled, (state, action) => {
                state.itemBrandListLoading = false;
                state.itemBrandList = action.payload;
            })
            .addCase(fetchItemBrands.rejected, (state, action) => {
                state.itemBrandListLoading = false;
                state.itemBrandListError = action.payload ?? "Unknown error";
            })
            // GetBrandCompanyStartWith
            .addCase(fetchBrandCompaniesStartWith.pending, (state) => {
                state.brandCompanyOptionsLoading = true;
                state.brandCompanyOptionsError = null;
            })
            .addCase(fetchBrandCompaniesStartWith.fulfilled, (state, action) => {
                state.brandCompanyOptionsLoading = false;
                state.brandCompanyOptions = action.payload;
            })
            .addCase(fetchBrandCompaniesStartWith.rejected, (state, action) => {
                state.brandCompanyOptionsLoading = false;
                state.brandCompanyOptionsError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkItemBrandDuplication.pending, (state) => {
                state.duplicateCheckLoading = true;
                state.duplicateCheckError = null;
            })
            .addCase(checkItemBrandDuplication.fulfilled, (state, action) => {
                state.duplicateCheckLoading = false;
                state.duplicateCheckResult = action.payload;
            })
            .addCase(checkItemBrandDuplication.rejected, (state, action) => {
                state.duplicateCheckLoading = false;
                state.duplicateCheckError = action.payload ?? "Unknown error";
            })
            // CreateNewItemBrand
            .addCase(saveItemBrand.pending, (state) => {
                state.saveItemBrandLoading = true;
                state.saveItemBrandError = null;
                state.saveItemBrandSuccess = false;
            })
            .addCase(saveItemBrand.fulfilled, (state) => {
                state.saveItemBrandLoading = false;
                state.saveItemBrandSuccess = true;
            })
            .addCase(saveItemBrand.rejected, (state, action) => {
                state.saveItemBrandLoading = false;
                state.saveItemBrandError = action.payload ?? "Unknown error";
            })
            // GetitemBrand (by id)
            .addCase(fetchItemBrandById.pending, (state) => {
                state.itemBrandDetailLoading = true;
                state.itemBrandDetailError = null;
            })
            .addCase(fetchItemBrandById.fulfilled, (state, action) => {
                state.itemBrandDetailLoading = false;
                state.itemBrandDetail = action.payload;
            })
            .addCase(fetchItemBrandById.rejected, (state, action) => {
                state.itemBrandDetailLoading = false;
                state.itemBrandDetailError = action.payload ?? "Unknown error";
            })
            // UpdateItemBrand
            .addCase(updateItemBrand.pending, (state) => {
                state.updateItemBrandLoading = true;
                state.updateItemBrandError = null;
                state.updateItemBrandSuccess = false;
            })
            .addCase(updateItemBrand.fulfilled, (state) => {
                state.updateItemBrandLoading = false;
                state.updateItemBrandSuccess = true;
            })
            .addCase(updateItemBrand.rejected, (state, action) => {
                state.updateItemBrandLoading = false;
                state.updateItemBrandError = action.payload ?? "Unknown error";
            })
            // DeleteItemBrand
            .addCase(deleteItemBrand.pending, (state) => {
                state.deleteItemBrandLoading = true;
                state.deleteItemBrandError = null;
            })
            .addCase(deleteItemBrand.fulfilled, (state, action) => {
                state.deleteItemBrandLoading = false;
                state.lastDeletedItemBrandId = action.payload.brandId;
            })
            .addCase(deleteItemBrand.rejected, (state, action) => {
                state.deleteItemBrandLoading = false;
                state.deleteItemBrandError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearItemBrandList,
    clearDuplicateCheck,
    clearSaveItemBrandStatus,
    clearItemBrandDetail,
    clearUpdateItemBrandStatus,
    clearDeleteItemBrandStatus,
    resetItemBrand,
} = itemBrandSlice.actions;

export default itemBrandSlice.reducer;