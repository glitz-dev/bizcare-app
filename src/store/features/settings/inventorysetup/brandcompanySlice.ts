import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /BrandCompany/GetAllBrandCompanies
// Flat array response (no Server envelope)
export interface BrandCompanyListItem {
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

// GET /BrandCompany/CheckDuplication?BrandCompanyName=&BrandCompanyID=
// Plain boolean response (no Server envelope) — true when the name is already
// in use by a different brand company
export interface CheckBrandCompanyDuplicationParams {
    brandCompanyName: string;
    brandCompanyId?: number;       
}

// POST /BrandCompany/CreateNewBrandCompany
// Payload for creating (BrandCompanyID: 0) a brand company.
// The endpoint returns no response body — success is determined by response.ok.
export interface SaveBrandCompanyPayload {
    BrandCompanyID: number;        // 0 for a new brand company
    BrandCompanyName: string;
    Description: string;
}

export interface SaveBrandCompanyResult {
    brandCompanyName: string;
}

// GET /BrandCompany/FindBrandCompany?BrandCompanyID=
// Flat object response (no Server envelope) — the full record used to
// populate the edit form.
export interface BrandCompanyDetail {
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

// POST /BrandCompany/UpdateBrandCompany
// Payload is the full record (as returned by FindBrandCompany) with the edited
// fields applied. The endpoint returns no response body — success is
// determined by response.ok.
export interface UpdateBrandCompanyPayload {
    BrandCompanyID: number;
    BrandCompanyName: string;
    Description: string;
    CompanyID: number;
    BranchID: number | null;
    UserID: number;
    EntryDate: string;
    Status: boolean;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    BrandCompanyGuid: string;
}

// POST /BrandCompany/DeleteBrandCompany?BrandCompanyID=&ModUserID=
// Response is a plain number (observed: 0), no Server envelope.
export interface DeleteBrandCompanyResult {
    brandCompanyId: number;
    result: number;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchBrandCompaniesParams {
    companyId?: number;
    finYearId?: number;
}

export interface CheckBrandCompanyDuplicationThunkParams extends CheckBrandCompanyDuplicationParams {
    companyId?: number;
    finYearId?: number;
}

export interface SaveBrandCompanyParams {
    brandCompany: SaveBrandCompanyPayload;
    companyId?: number;
    finYearId?: number;
}

export interface FetchBrandCompanyByIdParams {
    brandCompanyId: number;
    companyId?: number;
    finYearId?: number;
}

export interface UpdateBrandCompanyParams {
    brandCompany: UpdateBrandCompanyPayload;
    companyId?: number;
    finYearId?: number;
}

export interface DeleteBrandCompanyParams {
    brandCompanyId: number;
    modUserId?: number;            // optional override — defaults to auth state's userId
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface BrandCompanyState {
    brandCompanyList: BrandCompanyListItem[];
    brandCompanyListLoading: boolean;
    brandCompanyListError: string | null;

    duplicateCheckResult: boolean | null;
    duplicateCheckLoading: boolean;
    duplicateCheckError: string | null;

    saveBrandCompanyLoading: boolean;
    saveBrandCompanyError: string | null;
    saveBrandCompanySuccess: boolean;

    brandCompanyDetail: BrandCompanyDetail | null;
    brandCompanyDetailLoading: boolean;
    brandCompanyDetailError: string | null;

    updateBrandCompanyLoading: boolean;
    updateBrandCompanyError: string | null;
    updateBrandCompanySuccess: boolean;

    deleteBrandCompanyLoading: boolean;
    deleteBrandCompanyError: string | null;
    lastDeletedBrandCompanyId: number | null;
}

const initialState: BrandCompanyState = {
    brandCompanyList: [],
    brandCompanyListLoading: false,
    brandCompanyListError: null,

    duplicateCheckResult: null,
    duplicateCheckLoading: false,
    duplicateCheckError: null,

    saveBrandCompanyLoading: false,
    saveBrandCompanyError: null,
    saveBrandCompanySuccess: false,

    brandCompanyDetail: null,
    brandCompanyDetailLoading: false,
    brandCompanyDetailError: null,

    updateBrandCompanyLoading: false,
    updateBrandCompanyError: null,
    updateBrandCompanySuccess: false,

    deleteBrandCompanyLoading: false,
    deleteBrandCompanyError: null,
    lastDeletedBrandCompanyId: null,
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

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetAllBrandCompanies — flat array response (no envelope)
export const fetchBrandCompanies = createAsyncThunk<
    BrandCompanyListItem[],
    FetchBrandCompaniesParams | void,
    { state: RootState; rejectValue: string }
>(
    "brandCompany/fetchBrandCompanies",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/BrandCompany/GetAllBrandCompanies`;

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

            const json: BrandCompanyListItem[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. CheckDuplication — plain boolean response (no envelope). true means the
// name is already taken by a different brand company.
export const checkBrandCompanyDuplication = createAsyncThunk<
    boolean,
    CheckBrandCompanyDuplicationThunkParams,
    { state: RootState; rejectValue: string }
>(
    "brandCompany/checkBrandCompanyDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const brandCompanyId = params.brandCompanyId ?? 0;
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/BrandCompany/CheckDuplication?BrandCompanyName=${encodeURIComponent(
                params.brandCompanyName
            )}&BrandCompanyID=${brandCompanyId}`;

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

// 3. CreateNewBrandCompany (POST) — creates the brand company (BrandCompanyID: 0).
// The endpoint returns no response body, so success is determined by
// response.ok alone.
export const saveBrandCompany = createAsyncThunk<
    SaveBrandCompanyResult,
    SaveBrandCompanyParams,
    { state: RootState; rejectValue: string }
>(
    "brandCompany/saveBrandCompany",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/BrandCompany/CreateNewBrandCompany`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.brandCompany),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // No response body is returned on success — nothing further to parse.
            return { brandCompanyName: params.brandCompany.BrandCompanyName };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. FindBrandCompany?BrandCompanyID= — flat object response (no envelope).
// Populates the edit form with the full record.
export const fetchBrandCompanyById = createAsyncThunk<
    BrandCompanyDetail,
    FetchBrandCompanyByIdParams,
    { state: RootState; rejectValue: string }
>(
    "brandCompany/fetchBrandCompanyById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/BrandCompany/FindBrandCompany?BrandCompanyID=${params.brandCompanyId}`;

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

            const json: BrandCompanyDetail = await response.json();
            if (!json) throw new Error("Brand company not found");

            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. UpdateBrandCompany (POST) — updates an existing brand company. The
// endpoint returns no response body, so success is determined by response.ok
// alone.
export const updateBrandCompany = createAsyncThunk<
    { brandCompanyId: number },
    UpdateBrandCompanyParams,
    { state: RootState; rejectValue: string }
>(
    "brandCompany/updateBrandCompany",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/BrandCompany/UpdateBrandCompany`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.brandCompany),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // No response body is returned on success — nothing further to parse.
            return { brandCompanyId: params.brandCompany.BrandCompanyID };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. DeleteBrandCompany (POST) — response is a plain number (observed: 0), no
// Server envelope.
export const deleteBrandCompany = createAsyncThunk<
    DeleteBrandCompanyResult,
    DeleteBrandCompanyParams,
    { state: RootState; rejectValue: string }
>(
    "brandCompany/deleteBrandCompany",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const modUserId = params.modUserId ?? getUserId(getState());
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/BrandCompany/DeleteBrandCompany?BrandCompanyID=${params.brandCompanyId}&ModUserID=${modUserId}`;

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

            return { brandCompanyId: params.brandCompanyId, result: Number.isNaN(result) ? 0 : result };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const brandCompanySlice = createSlice({
    name: "brandCompany",
    initialState,
    reducers: {
        clearBrandCompanyList(state) {
            state.brandCompanyList = [];
            state.brandCompanyListLoading = false;
            state.brandCompanyListError = null;
        },
        clearDuplicateCheck(state) {
            state.duplicateCheckResult = null;
            state.duplicateCheckLoading = false;
            state.duplicateCheckError = null;
        },
        clearSaveBrandCompanyStatus(state) {
            state.saveBrandCompanyLoading = false;
            state.saveBrandCompanyError = null;
            state.saveBrandCompanySuccess = false;
        },
        clearBrandCompanyDetail(state) {
            state.brandCompanyDetail = null;
            state.brandCompanyDetailLoading = false;
            state.brandCompanyDetailError = null;
        },
        clearUpdateBrandCompanyStatus(state) {
            state.updateBrandCompanyLoading = false;
            state.updateBrandCompanyError = null;
            state.updateBrandCompanySuccess = false;
        },
        clearDeleteBrandCompanyStatus(state) {
            state.deleteBrandCompanyLoading = false;
            state.deleteBrandCompanyError = null;
            state.lastDeletedBrandCompanyId = null;
        },
        resetBrandCompany() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetAllBrandCompanies
            .addCase(fetchBrandCompanies.pending, (state) => {
                state.brandCompanyListLoading = true;
                state.brandCompanyListError = null;
            })
            .addCase(fetchBrandCompanies.fulfilled, (state, action) => {
                state.brandCompanyListLoading = false;
                state.brandCompanyList = action.payload;
            })
            .addCase(fetchBrandCompanies.rejected, (state, action) => {
                state.brandCompanyListLoading = false;
                state.brandCompanyListError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkBrandCompanyDuplication.pending, (state) => {
                state.duplicateCheckLoading = true;
                state.duplicateCheckError = null;
            })
            .addCase(checkBrandCompanyDuplication.fulfilled, (state, action) => {
                state.duplicateCheckLoading = false;
                state.duplicateCheckResult = action.payload;
            })
            .addCase(checkBrandCompanyDuplication.rejected, (state, action) => {
                state.duplicateCheckLoading = false;
                state.duplicateCheckError = action.payload ?? "Unknown error";
            })
            // CreateNewBrandCompany
            .addCase(saveBrandCompany.pending, (state) => {
                state.saveBrandCompanyLoading = true;
                state.saveBrandCompanyError = null;
                state.saveBrandCompanySuccess = false;
            })
            .addCase(saveBrandCompany.fulfilled, (state) => {
                state.saveBrandCompanyLoading = false;
                state.saveBrandCompanySuccess = true;
            })
            .addCase(saveBrandCompany.rejected, (state, action) => {
                state.saveBrandCompanyLoading = false;
                state.saveBrandCompanyError = action.payload ?? "Unknown error";
            })
            // FindBrandCompany (by id)
            .addCase(fetchBrandCompanyById.pending, (state) => {
                state.brandCompanyDetailLoading = true;
                state.brandCompanyDetailError = null;
            })
            .addCase(fetchBrandCompanyById.fulfilled, (state, action) => {
                state.brandCompanyDetailLoading = false;
                state.brandCompanyDetail = action.payload;
            })
            .addCase(fetchBrandCompanyById.rejected, (state, action) => {
                state.brandCompanyDetailLoading = false;
                state.brandCompanyDetailError = action.payload ?? "Unknown error";
            })
            // UpdateBrandCompany
            .addCase(updateBrandCompany.pending, (state) => {
                state.updateBrandCompanyLoading = true;
                state.updateBrandCompanyError = null;
                state.updateBrandCompanySuccess = false;
            })
            .addCase(updateBrandCompany.fulfilled, (state) => {
                state.updateBrandCompanyLoading = false;
                state.updateBrandCompanySuccess = true;
            })
            .addCase(updateBrandCompany.rejected, (state, action) => {
                state.updateBrandCompanyLoading = false;
                state.updateBrandCompanyError = action.payload ?? "Unknown error";
            })
            // DeleteBrandCompany
            .addCase(deleteBrandCompany.pending, (state) => {
                state.deleteBrandCompanyLoading = true;
                state.deleteBrandCompanyError = null;
            })
            .addCase(deleteBrandCompany.fulfilled, (state, action) => {
                state.deleteBrandCompanyLoading = false;
                state.lastDeletedBrandCompanyId = action.payload.brandCompanyId;
            })
            .addCase(deleteBrandCompany.rejected, (state, action) => {
                state.deleteBrandCompanyLoading = false;
                state.deleteBrandCompanyError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearBrandCompanyList,
    clearDuplicateCheck,
    clearSaveBrandCompanyStatus,
    clearBrandCompanyDetail,
    clearUpdateBrandCompanyStatus,
    clearDeleteBrandCompanyStatus,
    resetBrandCompany,
} = brandCompanySlice.actions;

export default brandCompanySlice.reducer;
