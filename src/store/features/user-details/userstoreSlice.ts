import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// Server envelope returned by most endpoints
export interface ServerResponse<T = unknown> {
    Server: {
        Success: boolean;
        Message: string;
        MessageId: number | null;
        Data: T | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /UserStore/GetAllUserStoreDetails — users that have stores assigned
// Username can be null for system rows (e.g. UsersID 0 / 1)
export interface UserStoreDetailItem {
    UsersID: number;
    Username: string | null;
}

// GET /Store/GetCompanyStore — flat array response (no Server envelope)
export interface CompanyStoreItem {
    StoreID: number;
    StoreName: string;
}

// GET /User/GetAllUser?ProjectId=&SearchStr=
export interface UserItem {
    userId: number;
    username: string;
    status: string;
}

// POST /UserStore/SaveChanges — body is an array of these
export interface SaveUserStoreItem {
    StoreID: number;
    UsersId: number;
}

// GET /UserStore/GetUserStoreDetails?id=<UsersID> — one row per store assigned to the user
export interface UserStoreAssignment {
    UsersID: number;
    Username: string | null;
    StoreID: number;
    UserStoreID: number;
    AccessAllJobWorkers: boolean;
}

// POST /UserStore/UpdateChanges — body is an array of these
export interface UpdateUserStoreItem {
    StoreID: number;
    UsersId: number;
    AccessAllJobWorkers: boolean;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchUserStoreDetailsParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchCompanyStoresParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchAllUsersParams {
    projectId?: number;
    searchStr?: string;
    companyId?: number;
    finYearId?: number;
}

export interface SaveUserStoreParams {
    items: SaveUserStoreItem[];
    companyId?: number;
    finYearId?: number;
}

export interface FetchUserStoreAssignmentsParams {
    id: number; // UsersID
    companyId?: number;
    finYearId?: number;
}

export interface UpdateUserStoreParams {
    items: UpdateUserStoreItem[];
    companyId?: number;
    finYearId?: number;
}

export interface DeleteUserStoreParams {
    id: number; // UsersID of the row being deleted
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface UserStoreState {
    detailsLoading: boolean;
    storesLoading: boolean;
    usersLoading: boolean;
    saveLoading: boolean;
    assignmentsLoading: boolean;
    updateLoading: boolean;
    deleteLoading: boolean;
}

const initialState: UserStoreState = {
    detailsLoading: false,
    storesLoading: false,
    usersLoading: false,
    saveLoading: false,
    assignmentsLoading: false,
    updateLoading: false,
    deleteLoading: false,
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

const getProjectId = (state: RootState): number => {
    const authState = state as RootState;
    const projectId =
        (authState.auth as any)?.userData?.projectId ??
        (authState.auth as any)?.userData?.ProjectID ??
        localStorage.getItem("projectId");
    return projectId ? Number(projectId) : 1;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetAllUserStoreDetails — Server envelope, resolves to the users that have stores assigned
export const fetchUserStoreDetails = createAsyncThunk<
    UserStoreDetailItem[],
    FetchUserStoreDetailsParams | void,
    { state: RootState; rejectValue: string }
>(
    "userStore/fetchUserStoreDetails",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserStore/GetAllUserStoreDetails`;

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

            const json: ServerResponse<UserStoreDetailItem[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to load user stores");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetCompanyStore — flat array response (no envelope), resolves to the company's stores
export const fetchCompanyStores = createAsyncThunk<
    CompanyStoreItem[],
    FetchCompanyStoresParams | void,
    { state: RootState; rejectValue: string }
>(
    "userStore/fetchCompanyStores",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Store/GetCompanyStore`;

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

            const json: CompanyStoreItem[] = await response.json();

            return Array.isArray(json) ? json : [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. GetAllUser — Server envelope, resolves to the user list
export const fetchAllUsers = createAsyncThunk<
    UserItem[],
    FetchAllUsersParams | void,
    { state: RootState; rejectValue: string }
>(
    "userStore/fetchAllUsers",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());
        const projectId = params?.projectId ?? getProjectId(getState());
        const searchStr = params?.searchStr ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/User/GetAllUser?ProjectId=${projectId}&SearchStr=${encodeURIComponent(searchStr)}`;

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

            const json: ServerResponse<UserItem[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to load users");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. SaveChanges — POST array of { StoreID, UsersId }, resolves to the server message
export const saveUserStore = createAsyncThunk<
    string,
    SaveUserStoreParams,
    { state: RootState; rejectValue: string }
>(
    "userStore/saveUserStore",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserStore/SaveChanges`;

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

            const json: ServerResponse = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to save user store");
            }

            return json.Server.Message || "Success";
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. GetUserStoreDetails — Server envelope, resolves to the stores assigned to one user
export const fetchUserStoreAssignments = createAsyncThunk<
    UserStoreAssignment[],
    FetchUserStoreAssignmentsParams,
    { state: RootState; rejectValue: string }
>(
    "userStore/fetchUserStoreAssignments",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserStore/GetUserStoreDetails?id=${encodeURIComponent(String(params.id))}`;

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

            const json: ServerResponse<UserStoreAssignment[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to load user store details");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. UpdateChanges — POST array of { StoreID, UsersId, AccessAllJobWorkers }, resolves to the server message
export const updateUserStore = createAsyncThunk<
    string,
    UpdateUserStoreParams,
    { state: RootState; rejectValue: string }
>(
    "userStore/updateUserStore",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserStore/UpdateChanges`;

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

            const json: ServerResponse = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to update user store");
            }

            return json.Server.Message || "Success";
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 7. DeleteUserStore — POST with id as query param, resolves to the server message
export const deleteUserStore = createAsyncThunk<
    string,
    DeleteUserStoreParams,
    { state: RootState; rejectValue: string }
>(
    "userStore/deleteUserStore",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserStore/DeleteUserStore?id=${encodeURIComponent(String(params.id))}`;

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

            const json: ServerResponse = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to delete user store");
            }

            return json.Server.Message || "Success";
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const userStoreSlice = createSlice({
    name: "userStore",
    initialState,
    reducers: {
        resetUserStore() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetAllUserStoreDetails
            .addCase(fetchUserStoreDetails.pending, (state) => {
                state.detailsLoading = true;
            })
            .addCase(fetchUserStoreDetails.fulfilled, (state) => {
                state.detailsLoading = false;
            })
            .addCase(fetchUserStoreDetails.rejected, (state) => {
                state.detailsLoading = false;
            })
            // GetCompanyStore
            .addCase(fetchCompanyStores.pending, (state) => {
                state.storesLoading = true;
            })
            .addCase(fetchCompanyStores.fulfilled, (state) => {
                state.storesLoading = false;
            })
            .addCase(fetchCompanyStores.rejected, (state) => {
                state.storesLoading = false;
            })
            // GetAllUser
            .addCase(fetchAllUsers.pending, (state) => {
                state.usersLoading = true;
            })
            .addCase(fetchAllUsers.fulfilled, (state) => {
                state.usersLoading = false;
            })
            .addCase(fetchAllUsers.rejected, (state) => {
                state.usersLoading = false;
            })
            // SaveChanges
            .addCase(saveUserStore.pending, (state) => {
                state.saveLoading = true;
            })
            .addCase(saveUserStore.fulfilled, (state) => {
                state.saveLoading = false;
            })
            .addCase(saveUserStore.rejected, (state) => {
                state.saveLoading = false;
            })
            // GetUserStoreDetails
            .addCase(fetchUserStoreAssignments.pending, (state) => {
                state.assignmentsLoading = true;
            })
            .addCase(fetchUserStoreAssignments.fulfilled, (state) => {
                state.assignmentsLoading = false;
            })
            .addCase(fetchUserStoreAssignments.rejected, (state) => {
                state.assignmentsLoading = false;
            })
            // UpdateChanges
            .addCase(updateUserStore.pending, (state) => {
                state.updateLoading = true;
            })
            .addCase(updateUserStore.fulfilled, (state) => {
                state.updateLoading = false;
            })
            .addCase(updateUserStore.rejected, (state) => {
                state.updateLoading = false;
            })
            // DeleteUserStore
            .addCase(deleteUserStore.pending, (state) => {
                state.deleteLoading = true;
            })
            .addCase(deleteUserStore.fulfilled, (state) => {
                state.deleteLoading = false;
            })
            .addCase(deleteUserStore.rejected, (state) => {
                state.deleteLoading = false;
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { resetUserStore } = userStoreSlice.actions;

export default userStoreSlice.reducer;
