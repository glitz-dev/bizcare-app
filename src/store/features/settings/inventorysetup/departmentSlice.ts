import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// Shared Server envelope used by every endpoint in this slice
interface ServerEnvelope<T> {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: T;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /Department/GetDepartment?rowsPerPage=&currentPage=&searchStr=
// Server envelope response; the list lives in Server.Data
export interface DepartmentListItem {
    DepartmentID: number;
    DepartmentCode: string | null;
    DepartmentName: string;
    StoreName: string | null;
    Active: string;                // "Active" | "Inactive"
    TotalRowCount: number;         // total rows matching the search (for server-side paging)
}

// GET /Store/GetStoreStartWith?startWith=
// Server envelope response; the list lives in Server.Data — for the Store dropdown
export interface StoreOption {
    StoreName: string;
    StoreID: number;
    CompanyStore: boolean | null;
}

// POST /Department/SaveChanges — request body
export interface SaveDepartmentPayload {
    DepartmentCode: string;
    DepartmentName: string;
    StoreID: number;
    StoreName: string;
    Active: boolean;
    Common: boolean;
    Default?: boolean | null;
}

// POST /Department/SaveChanges and POST /Department/UpdateChanges —
// Server envelope response; Server.Data is the saved DepartmentID (e.g. 13)
export interface SaveDepartmentResult {
    departmentId: number | null;
    message: string | null;
}

// GET /Department/GetDepartmentStart?id=
// Server envelope response; Server.Data is an array and the department is item [0].
// Used to populate the edit form.
export interface DepartmentDetail {
    DepartmentID: number;
    DepartmentName: string;
    DepartmentCode: string | null;
    StoreID: number | null;
    StoreName: string | null;
    Default: boolean | null;       // the "Default" checkbox
    Common: boolean;
    Active: boolean;
}

// POST /Department/UpdateChanges — request body (same as save, plus DepartmentID)
export interface UpdateDepartmentPayload extends SaveDepartmentPayload {
    DepartmentID: number;
}

// POST /Department/DeleteDepartment — NOT in the provided API list: this endpoint
// is assumed by analogy with Store/DeleteStore and must be confirmed.
// departmentId is returned so the reducer can drop the row from departmentList.
export interface DeleteDepartmentResult {
    departmentId: number;
    message: string | null;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchDepartmentsParams {
    currentPage?: number;          // default 1
    rowsPerPage?: number;          // default 50
    searchStr?: string;            // default "" (returns all departments)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchStoreOptionsParams {
    startWith?: string;            // default "" (returns all stores)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface SaveDepartmentParams {
    department: SaveDepartmentPayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchDepartmentByIdParams {
    departmentId: number;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface UpdateDepartmentParams {
    department: UpdateDepartmentPayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface DeleteDepartmentParams {
    departmentId: number;
    modUserId?: number;            // optional override — defaults to auth state's userId
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface DepartmentState {
    departmentList: DepartmentListItem[];
    departmentListLoading: boolean;
    departmentListError: string | null;
    departmentListCurrentPage: number;
    departmentListRowsPerPage: number;
    departmentListSearchStr: string;
    departmentListTotalCount: number;

    storeOptions: StoreOption[];
    storeOptionsLoading: boolean;
    storeOptionsError: string | null;

    saveDepartmentLoading: boolean;
    saveDepartmentError: string | null;
    saveDepartmentSuccessMessage: string | null;
    savedDepartmentId: number | null;

    departmentDetail: DepartmentDetail | null;
    departmentDetailLoading: boolean;
    departmentDetailError: string | null;

    updateDepartmentLoading: boolean;
    updateDepartmentError: string | null;
    updateDepartmentSuccessMessage: string | null;

    deleteDepartmentLoading: boolean;
    deleteDepartmentError: string | null;
    deleteDepartmentSuccessMessage: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: DepartmentState = {
    departmentList: [],
    departmentListLoading: false,
    departmentListError: null,
    departmentListCurrentPage: 1,
    departmentListRowsPerPage: 50,
    departmentListSearchStr: "",
    departmentListTotalCount: 0,

    storeOptions: [],
    storeOptionsLoading: false,
    storeOptionsError: null,

    saveDepartmentLoading: false,
    saveDepartmentError: null,
    saveDepartmentSuccessMessage: null,
    savedDepartmentId: null,

    departmentDetail: null,
    departmentDetailLoading: false,
    departmentDetailError: null,

    updateDepartmentLoading: false,
    updateDepartmentError: null,
    updateDepartmentSuccessMessage: null,

    deleteDepartmentLoading: false,
    deleteDepartmentError: null,
    deleteDepartmentSuccessMessage: null,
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

// 1. GetDepartment — Server envelope response; the list lives in Server.Data
export const fetchDepartments = createAsyncThunk<
    {
        data: DepartmentListItem[];
        currentPage: number;
        rowsPerPage: number;
        searchStr: string;
        totalCount: number;
    },
    FetchDepartmentsParams | void,
    { state: RootState; rejectValue: string }
>(
    "department/fetchDepartments",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const currentPage = params?.currentPage ?? 1;
        const rowsPerPage = params?.rowsPerPage ?? 50;
        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Department/GetDepartment?rowsPerPage=${rowsPerPage}&currentPage=${currentPage}&searchStr=${encodeURIComponent(
                searchStr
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

            const json: ServerEnvelope<DepartmentListItem[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load departments");
            }

            const data = json.Server.Data ?? [];

            return {
                data,
                currentPage,
                rowsPerPage,
                searchStr,
                totalCount: data[0]?.TotalRowCount ?? 0,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetStoreStartWith — Server envelope response; the list lives in
// Server.Data — for the Store dropdown
export const fetchStoreOptions = createAsyncThunk<
    StoreOption[],
    FetchStoreOptionsParams | void,
    { state: RootState; rejectValue: string }
>(
    "department/fetchStoreOptions",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Store/GetStoreStartWith?startWith=${encodeURIComponent(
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

            const json: ServerEnvelope<StoreOption[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load stores");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. SaveChanges (POST) — Server envelope response; Server.Data is the saved DepartmentID
export const saveDepartment = createAsyncThunk<
    SaveDepartmentResult,
    SaveDepartmentParams,
    { state: RootState; rejectValue: string }
>(
    "department/saveDepartment",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Department/SaveChanges`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.department),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerEnvelope<number | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to save department");
            }

            return {
                departmentId: json.Server.Data ?? null,
                message: json.Server.Message ?? null,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetDepartmentStart — Server envelope response; Server.Data is an array and
// the department is item [0]. Used to populate the edit form.
export const fetchDepartmentById = createAsyncThunk<
    DepartmentDetail,
    FetchDepartmentByIdParams,
    { state: RootState; rejectValue: string }
>(
    "department/fetchDepartmentById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Department/GetDepartmentStart?id=${params.departmentId}`;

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

            const json: ServerEnvelope<DepartmentDetail[] | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load department");
            }

            const department = json.Server.Data?.[0];
            if (!department) throw new Error("Department not found");

            return department;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. UpdateChanges (POST) — Server envelope response; Server.Data is the DepartmentID
export const updateDepartment = createAsyncThunk<
    SaveDepartmentResult,
    UpdateDepartmentParams,
    { state: RootState; rejectValue: string }
>(
    "department/updateDepartment",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Department/UpdateChanges`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.department),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerEnvelope<number | null> = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to update department");
            }

            return {
                departmentId: json.Server.Data ?? null,
                message: json.Server.Message ?? null,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. DeleteDepartment (POST) — ASSUMED endpoint, not provided: modelled on
// Store/DeleteStore (id and modifying user in the query string). Confirm the
// real URL and response shape. The body is read as text so both a bare value and
// a Server envelope are handled; success is judged by response.ok and, when an
// envelope comes back, Server.Success.
export const deleteDepartment = createAsyncThunk<
    DeleteDepartmentResult,
    DeleteDepartmentParams,
    { state: RootState; rejectValue: string }
>(
    "department/deleteDepartment",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const modUserId = params.modUserId ?? getUserId(getState());
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Department/DeleteDepartment?ID=${params.departmentId}&ModUserID=${modUserId}`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            const raw = (await response.text()).trim();

            if (!response.ok) throw new Error(raw || `HTTP error! status: ${response.status}`);

            let message: string | null = raw.replace(/^"|"$/g, "") || null;

            // If the API answers with a Server envelope, honour its Success flag
            let parsed: ServerEnvelope<unknown> | null = null;
            try {
                parsed = JSON.parse(raw);
            } catch {
                parsed = null; // bare value such as 0 — not an envelope
            }
            if (parsed?.Server) {
                if (!parsed.Server.Success) {
                    throw new Error(parsed.Server.Message || "Failed to delete department");
                }
                message = parsed.Server.Message ?? null;
            }

            return { departmentId: params.departmentId, message };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const departmentSlice = createSlice({
    name: "department",
    initialState,
    reducers: {
        clearDepartmentList(state) {
            state.departmentList = [];
            state.departmentListError = null;
            state.departmentListTotalCount = 0;
        },
        clearStoreOptions(state) {
            state.storeOptions = [];
            state.storeOptionsError = null;
        },
        clearSaveDepartmentStatus(state) {
            state.saveDepartmentLoading = false;
            state.saveDepartmentError = null;
            state.saveDepartmentSuccessMessage = null;
            state.savedDepartmentId = null;
        },
        clearDepartmentDetail(state) {
            state.departmentDetail = null;
            state.departmentDetailError = null;
        },
        clearUpdateDepartmentStatus(state) {
            state.updateDepartmentLoading = false;
            state.updateDepartmentError = null;
            state.updateDepartmentSuccessMessage = null;
        },
        clearDeleteDepartmentStatus(state) {
            state.deleteDepartmentLoading = false;
            state.deleteDepartmentError = null;
            state.deleteDepartmentSuccessMessage = null;
        },
        resetDepartment() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetDepartment
            .addCase(fetchDepartments.pending, (state) => {
                state.departmentListLoading = true;
                state.departmentListError = null;
            })
            .addCase(fetchDepartments.fulfilled, (state, action) => {
                state.departmentListLoading = false;
                state.departmentList = action.payload.data;
                state.departmentListCurrentPage = action.payload.currentPage;
                state.departmentListRowsPerPage = action.payload.rowsPerPage;
                state.departmentListSearchStr = action.payload.searchStr;
                state.departmentListTotalCount = action.payload.totalCount;
            })
            .addCase(fetchDepartments.rejected, (state, action) => {
                state.departmentListLoading = false;
                state.departmentListError = action.payload ?? "Unknown error";
            })
            // GetStoreStartWith
            .addCase(fetchStoreOptions.pending, (state) => {
                state.storeOptionsLoading = true;
                state.storeOptionsError = null;
            })
            .addCase(fetchStoreOptions.fulfilled, (state, action) => {
                state.storeOptionsLoading = false;
                state.storeOptions = action.payload;
            })
            .addCase(fetchStoreOptions.rejected, (state, action) => {
                state.storeOptionsLoading = false;
                state.storeOptionsError = action.payload ?? "Unknown error";
            })
            // SaveChanges
            .addCase(saveDepartment.pending, (state) => {
                state.saveDepartmentLoading = true;
                state.saveDepartmentError = null;
                state.saveDepartmentSuccessMessage = null;
                state.savedDepartmentId = null;
            })
            .addCase(saveDepartment.fulfilled, (state, action) => {
                state.saveDepartmentLoading = false;
                state.saveDepartmentSuccessMessage = action.payload.message;
                state.savedDepartmentId = action.payload.departmentId;
            })
            .addCase(saveDepartment.rejected, (state, action) => {
                state.saveDepartmentLoading = false;
                state.saveDepartmentError = action.payload ?? "Unknown error";
            })
            // GetDepartmentStart
            .addCase(fetchDepartmentById.pending, (state) => {
                state.departmentDetailLoading = true;
                state.departmentDetailError = null;
            })
            .addCase(fetchDepartmentById.fulfilled, (state, action) => {
                state.departmentDetailLoading = false;
                state.departmentDetail = action.payload;
            })
            .addCase(fetchDepartmentById.rejected, (state, action) => {
                state.departmentDetailLoading = false;
                state.departmentDetailError = action.payload ?? "Unknown error";
            })
            // UpdateChanges
            .addCase(updateDepartment.pending, (state) => {
                state.updateDepartmentLoading = true;
                state.updateDepartmentError = null;
                state.updateDepartmentSuccessMessage = null;
            })
            .addCase(updateDepartment.fulfilled, (state, action) => {
                state.updateDepartmentLoading = false;
                state.updateDepartmentSuccessMessage = action.payload.message;
            })
            .addCase(updateDepartment.rejected, (state, action) => {
                state.updateDepartmentLoading = false;
                state.updateDepartmentError = action.payload ?? "Unknown error";
            })
            // DeleteDepartment
            .addCase(deleteDepartment.pending, (state) => {
                state.deleteDepartmentLoading = true;
                state.deleteDepartmentError = null;
                state.deleteDepartmentSuccessMessage = null;
            })
            .addCase(deleteDepartment.fulfilled, (state, action) => {
                state.deleteDepartmentLoading = false;
                state.deleteDepartmentSuccessMessage = action.payload.message;
                // drop the row locally so the list updates without a refetch
                state.departmentList = state.departmentList.filter(
                    (d) => d.DepartmentID !== action.payload.departmentId
                );
            })
            .addCase(deleteDepartment.rejected, (state, action) => {
                state.deleteDepartmentLoading = false;
                state.deleteDepartmentError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearDepartmentList,
    clearStoreOptions,
    clearSaveDepartmentStatus,
    clearDepartmentDetail,
    clearUpdateDepartmentStatus,
    clearDeleteDepartmentStatus,
    resetDepartment,
} = departmentSlice.actions;

export default departmentSlice.reducer;
