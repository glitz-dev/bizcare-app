import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /Currency/GetCurrencyStartwith/?startWith=...
// Returns an envelope-wrapped array
export interface CurrencyStartWithItem {
    Currency: string;
    CurrencyID: number;
    FaClass: string | null;
    FaChar: string | null;
    CurrencyCode: string;
}

// GET /Company/GetTimeZoneStartWith/?startWith=...
// Returns a plain array (no envelope)
export interface TimeZoneStartWithItem {
    TimeZoneDesc: string;
    TimeZoneID: number;
}

// GET /Branch/CheckDuplication?BranchCode=...&BranchName=...&BranchID=...
// Returns a plain boolean (true = duplicate exists)

// POST /Branch/CreateNewBranch
// Returns plain text "OK" on success (no JSON envelope)
export interface CreateBranchPayload {
    BranchID: number;              // 0 for new branch
    BranchCode: string;
    BranchName: string;
    ShortName: string;
    PhoneNo: string;
    Address: string;
    Currency: string;
    CurrencyID: number;
    TimeZoneDesc: string;
    TimeZoneID: number;
    GSTIN: string;
    LogoPath: string;
    TaxApplicable: boolean;
}

// GET /Branch/GetAllBranch
// Returns a plain array (no envelope)
export interface BranchListItem {
    BranchID: number;
    BranchName: string;
    BranchCode: string;
    TimeZoneID: number;
    Address: string | null;
    ShortName: string | null;
    CurrencyID: number;
    PhoneNo: string | null;
    LogoPath: string | null;
}

// GET /Branch/GetBranch?BranchID=...
// Returns a plain array (no envelope) holding the single matching branch
export interface BranchCurrencyM {
    CurrencyID: number;
    CurrencyCode: string;
    Currency: string;
    Active: boolean;
    CompanyID: number;
    Status: boolean;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    CurrencyGuid: string;
    Symbol: string;
    FaClass: string | null;
    FaChar: string | null;
    Common: boolean;
}

export interface BranchTimeZoneM {
    TimeZoneID: number;
    TimeZoneDesc: string;
    OffsetMins: number;
    Active: boolean;
    Status: boolean;
}

export interface BranchDetails {
    CurrencyM: BranchCurrencyM | null;
    TimeZoneM: BranchTimeZoneM | null;
    BranchID: number;
    BranchCode: string;
    BranchName: string;
    LogoPath: string | null;
    ShortName: string | null;
    TimeZoneID: number;
    CompanyID: number;
    FinYearID: number;
    Status: boolean;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    Address: string | null;
    PhoneNo: string | null;
    BranchGUID: string;
    MobileNo: string | null;
    GSTIN: string | null;
    CurrencyID: number;
}

// POST /Branch/UpdateBranch
// Sends the full branch record back (everything GetBranch returned, with the edited
// fields changed) plus the Currency / TimeZoneDesc labels. Returns an empty body on success.
export interface UpdateBranchPayload extends BranchDetails {
    Currency: string;
    TimeZoneDesc: string;
}

// POST /Branch/DeleteBranch?BranchID=...&ModUserID=...
// No request body. Responds with "0" on success.

export interface ApiResponseWrapper<T> {
    Server: {
        Success: boolean;
        Message: string;
        MessageId: string | null;
        Data: T;
        Id: number;
        Info: string | null;
        Approve: boolean | null;
    };
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchCurrencyStartWithParams {
    startWith?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchTimeZoneStartWithParams {
    startWith?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface CheckBranchDuplicationParams {
    branchCode: string;
    branchName: string;
    branchId?: number;             // default 0
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface CreateNewBranchParams {
    payload: CreateBranchPayload;
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchAllBranchesParams {
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchBranchParams {
    branchId: number;
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface UpdateBranchParams {
    payload: UpdateBranchPayload;
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface DeleteBranchParams {
    branchId: number;
    modUserId?: number;            // default 1
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface BranchState {
    currencyList: CurrencyStartWithItem[];
    currencyLoading: boolean;
    currencyError: string | null;

    timeZoneList: TimeZoneStartWithItem[];
    timeZoneLoading: boolean;
    timeZoneError: string | null;

    isDuplicateBranch: boolean | null;
    duplicateCheckLoading: boolean;
    duplicateCheckError: string | null;

    createBranchLoading: boolean;
    createBranchError: string | null;
    createBranchSuccess: boolean;

    branchList: BranchListItem[];
    branchListLoading: boolean;
    branchListError: string | null;

    branchDetails: BranchDetails | null;
    branchDetailsLoading: boolean;
    branchDetailsError: string | null;

    updateBranchLoading: boolean;
    updateBranchError: string | null;
    updateBranchSuccess: boolean;

    deleteBranchLoading: boolean;
    deleteBranchError: string | null;
    deleteBranchSuccess: boolean;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: BranchState = {
    currencyList: [],
    currencyLoading: false,
    currencyError: null,

    timeZoneList: [],
    timeZoneLoading: false,
    timeZoneError: null,

    isDuplicateBranch: null,
    duplicateCheckLoading: false,
    duplicateCheckError: null,

    createBranchLoading: false,
    createBranchError: null,
    createBranchSuccess: false,

    branchList: [],
    branchListLoading: false,
    branchListError: null,

    branchDetails: null,
    branchDetailsLoading: false,
    branchDetailsError: null,

    updateBranchLoading: false,
    updateBranchError: null,
    updateBranchSuccess: false,

    deleteBranchLoading: false,
    deleteBranchError: null,
    deleteBranchSuccess: false,
};

// ─── Helper ───────────────────────────────────────────────────────────────────

const getCleanToken = (state: RootState): string | null => {
    const authState = state as RootState;
    let token = (authState.auth as any)?.userData?.token || localStorage.getItem("token");
    if (!token) return null;
    token = token.replace(/^Bearer\s+/i, "").trim();
    return token;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetCurrencyStartwith — envelope-wrapped response
export const fetchCurrencyStartWith = createAsyncThunk<
    CurrencyStartWithItem[],
    FetchCurrencyStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "branch/fetchCurrencyStartWith",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/Currency/GetCurrencyStartwith/?startWith=${encodeURIComponent(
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

            const json: ApiResponseWrapper<CurrencyStartWithItem[]> = await response.json();

            if (json.Server?.Success) {
                return json.Server.Data ?? [];
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch currencies.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetTimeZoneStartWith — plain array response
export const fetchTimeZoneStartWith = createAsyncThunk<
    TimeZoneStartWithItem[],
    FetchTimeZoneStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "branch/fetchTimeZoneStartWith",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/Company/GetTimeZoneStartWith/?startWith=${encodeURIComponent(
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

            const data: TimeZoneStartWithItem[] = await response.json();
            return data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. CheckDuplication — plain boolean response
export const checkBranchDuplication = createAsyncThunk<
    boolean,
    CheckBranchDuplicationParams,
    { state: RootState; rejectValue: string }
>(
    "branch/checkBranchDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;
        const branchId = params.branchId ?? 0;

        try {
            const url = `https://erp.glitzit.com/service/api/Branch/CheckDuplication?BranchCode=${encodeURIComponent(
                params.branchCode
            )}&BranchName=${encodeURIComponent(params.branchName)}&BranchID=${branchId}`;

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

            const text = (await response.text()).trim().toLowerCase();
            return text === "true";
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. CreateNewBranch — plain text "OK" response (no envelope)
export const createNewBranch = createAsyncThunk<
    void,
    CreateNewBranchParams,
    { state: RootState; rejectValue: string }
>(
    "branch/createNewBranch",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const url = `https://erp.glitzit.com/service/api/Branch/CreateNewBranch`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.payload),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const text = (await response.text()).trim();
            if (text.toUpperCase() !== "OK") {
                return rejectWithValue(text || "Failed to create branch.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. GetAllBranch — plain array response
export const fetchAllBranches = createAsyncThunk<
    BranchListItem[],
    FetchAllBranchesParams | void,
    { state: RootState; rejectValue: string }
>(
    "branch/fetchAllBranches",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;

        try {
            const url = `https://erp.glitzit.com/service/api/Branch/GetAllBranch`;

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

            const data: BranchListItem[] = await response.json();
            return data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. GetBranch — plain array response with a single branch
export const fetchGetBranch = createAsyncThunk<
    BranchDetails,
    FetchBranchParams,
    { state: RootState; rejectValue: string }
>(
    "branch/fetchGetBranch",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const url = `https://erp.glitzit.com/service/api/Branch/GetBranch?BranchID=${params.branchId}`;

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

            const data: BranchDetails[] = await response.json();
            const branch = Array.isArray(data) ? data[0] : undefined;
            if (!branch) return rejectWithValue("Branch not found.");
            return branch;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 7. UpdateBranch — empty response body on success (no envelope)
export const updateBranch = createAsyncThunk<
    void,
    UpdateBranchParams,
    { state: RootState; rejectValue: string }
>(
    "branch/updateBranch",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const url = `https://erp.glitzit.com/service/api/Branch/UpdateBranch`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.payload),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // The endpoint returns an empty body on success; tolerate "OK" / "true" too.
            const text = (await response.text()).trim().replace(/^"|"$/g, "");
            const normalised = text.toLowerCase();
            if (text && normalised !== "ok" && normalised !== "true") {
                return rejectWithValue(text || "Failed to update branch.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 8. DeleteBranch — POST with query params, no body; responds "0" on success
export const deleteBranch = createAsyncThunk<
    void,
    DeleteBranchParams,
    { state: RootState; rejectValue: string }
>(
    "branch/deleteBranch",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;
        const modUserId = params.modUserId ?? 1;

        try {
            const url = `https://erp.glitzit.com/service/api/Branch/DeleteBranch?BranchID=${params.branchId}&ModUserID=${modUserId}`;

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

            // "0" means success; tolerate an empty body / "OK" / "true" too.
            const text = (await response.text()).trim().replace(/^"|"$/g, "");
            const normalised = text.toLowerCase();
            if (text && text !== "0" && normalised !== "ok" && normalised !== "true") {
                return rejectWithValue(text || "Failed to delete branch.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

const branchSlice = createSlice({
    name: "branch",
    initialState,
    reducers: {
        clearCurrencyStartWith(state) {
            state.currencyList = [];
            state.currencyError = null;
        },
        clearTimeZoneStartWith(state) {
            state.timeZoneList = [];
            state.timeZoneError = null;
        },
        clearDuplicateCheck(state) {
            state.isDuplicateBranch = null;
            state.duplicateCheckError = null;
        },
        clearCreateBranchStatus(state) {
            state.createBranchError = null;
            state.createBranchSuccess = false;
        },
        clearBranchList(state) {
            state.branchList = [];
            state.branchListError = null;
        },
        clearGetBranch(state) {
            state.branchDetails = null;
            state.branchDetailsError = null;
        },
        clearUpdateBranchStatus(state) {
            state.updateBranchError = null;
            state.updateBranchSuccess = false;
        },
        clearDeleteBranchStatus(state) {
            state.deleteBranchError = null;
            state.deleteBranchSuccess = false;
        },
        resetBranch() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetCurrencyStartwith
            .addCase(fetchCurrencyStartWith.pending, (state) => {
                state.currencyLoading = true;
                state.currencyError = null;
            })
            .addCase(fetchCurrencyStartWith.fulfilled, (state, action) => {
                state.currencyLoading = false;
                state.currencyList = action.payload;
            })
            .addCase(fetchCurrencyStartWith.rejected, (state, action) => {
                state.currencyLoading = false;
                state.currencyError = action.payload ?? "Unknown error";
            })

            // GetTimeZoneStartWith
            .addCase(fetchTimeZoneStartWith.pending, (state) => {
                state.timeZoneLoading = true;
                state.timeZoneError = null;
            })
            .addCase(fetchTimeZoneStartWith.fulfilled, (state, action) => {
                state.timeZoneLoading = false;
                state.timeZoneList = action.payload;
            })
            .addCase(fetchTimeZoneStartWith.rejected, (state, action) => {
                state.timeZoneLoading = false;
                state.timeZoneError = action.payload ?? "Unknown error";
            })

            // CheckDuplication
            .addCase(checkBranchDuplication.pending, (state) => {
                state.duplicateCheckLoading = true;
                state.duplicateCheckError = null;
            })
            .addCase(checkBranchDuplication.fulfilled, (state, action) => {
                state.duplicateCheckLoading = false;
                state.isDuplicateBranch = action.payload;
            })
            .addCase(checkBranchDuplication.rejected, (state, action) => {
                state.duplicateCheckLoading = false;
                state.duplicateCheckError = action.payload ?? "Unknown error";
            })

            // CreateNewBranch
            .addCase(createNewBranch.pending, (state) => {
                state.createBranchLoading = true;
                state.createBranchError = null;
                state.createBranchSuccess = false;
            })
            .addCase(createNewBranch.fulfilled, (state) => {
                state.createBranchLoading = false;
                state.createBranchSuccess = true;
            })
            .addCase(createNewBranch.rejected, (state, action) => {
                state.createBranchLoading = false;
                state.createBranchError = action.payload ?? "Unknown error";
            })

            // GetAllBranch
            .addCase(fetchAllBranches.pending, (state) => {
                state.branchListLoading = true;
                state.branchListError = null;
            })
            .addCase(fetchAllBranches.fulfilled, (state, action) => {
                state.branchListLoading = false;
                state.branchList = action.payload;
            })
            .addCase(fetchAllBranches.rejected, (state, action) => {
                state.branchListLoading = false;
                state.branchListError = action.payload ?? "Unknown error";
            })

            // GetBranch
            .addCase(fetchGetBranch.pending, (state) => {
                state.branchDetailsLoading = true;
                state.branchDetailsError = null;
            })
            .addCase(fetchGetBranch.fulfilled, (state, action) => {
                state.branchDetailsLoading = false;
                state.branchDetails = action.payload;
            })
            .addCase(fetchGetBranch.rejected, (state, action) => {
                state.branchDetailsLoading = false;
                state.branchDetailsError = action.payload ?? "Unknown error";
            })

            // UpdateBranch
            .addCase(updateBranch.pending, (state) => {
                state.updateBranchLoading = true;
                state.updateBranchError = null;
                state.updateBranchSuccess = false;
            })
            .addCase(updateBranch.fulfilled, (state) => {
                state.updateBranchLoading = false;
                state.updateBranchSuccess = true;
            })
            .addCase(updateBranch.rejected, (state, action) => {
                state.updateBranchLoading = false;
                state.updateBranchError = action.payload ?? "Unknown error";
            })

            // DeleteBranch
            .addCase(deleteBranch.pending, (state) => {
                state.deleteBranchLoading = true;
                state.deleteBranchError = null;
                state.deleteBranchSuccess = false;
            })
            .addCase(deleteBranch.fulfilled, (state) => {
                state.deleteBranchLoading = false;
                state.deleteBranchSuccess = true;
            })
            .addCase(deleteBranch.rejected, (state, action) => {
                state.deleteBranchLoading = false;
                state.deleteBranchError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearCurrencyStartWith,
    clearTimeZoneStartWith,
    clearDuplicateCheck,
    clearCreateBranchStatus,
    clearBranchList,
    clearGetBranch,
    clearUpdateBranchStatus,
    clearDeleteBranchStatus,
    resetBranch,
} = branchSlice.actions;

export default branchSlice.reducer;
