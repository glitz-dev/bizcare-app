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

// GET /UserPartyCategory/GetAllUserPartyCategoryDetails — users that have party categories assigned
// Username can be null for system rows (e.g. UsersID 1)
export interface UserPartyCategoryDetailItem {
    UsersID: number;
    Username: string | null;
}

// GET /PartyCategories/GetPartyCategorys — flat array response (no Server envelope)
export interface PartyCategoryItem {
    ID: number;
    PartyCategory: string;
}

// GET /User/GetAllUser?ProjectId=&SearchStr=
export interface UserItem {
    userId: number;
    username: string;
    status: string;
}

// POST /UserPartyCategory/SaveChanges — body is an array of these
export interface SaveUserPartyCategoryItem {
    PartyCategoryID: number;
    UsersId: number;
}

// GET /UserPartyCategory/GetUserPartyCategoryDetails?id=<UsersID> — one row per saved assignment.
// The same PartyCategoryID can appear more than once (repeated saves), so de-duplicate before use.
export interface UserPartyCategoryAssignment {
    UsersID: number;
    Username: string | null;
    PartyCategoryID: number;
    UserPartyCategoryID: number;
}

// POST /UserPartyCategory/UpdateChanges — body is an array of these
export interface UpdateUserPartyCategoryItem {
    PartyCategoryID: number;
    UsersId: number;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchUserPartyCategoryDetailsParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchPartyCategoriesParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchAllUsersParams {
    projectId?: number;
    searchStr?: string;
    companyId?: number;
    finYearId?: number;
}

export interface SaveUserPartyCategoryParams {
    items: SaveUserPartyCategoryItem[];
    companyId?: number;
    finYearId?: number;
}

export interface FetchUserPartyCategoryAssignmentsParams {
    id: number; // UsersID
    companyId?: number;
    finYearId?: number;
}

export interface UpdateUserPartyCategoryParams {
    items: UpdateUserPartyCategoryItem[];
    companyId?: number;
    finYearId?: number;
}

export interface DeleteUserPartyCategoryParams {
    id: number; // UsersID of the row being deleted
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface UserPartyCategoryState {
    detailsLoading: boolean;
    categoriesLoading: boolean;
    usersLoading: boolean;
    saveLoading: boolean;
    assignmentsLoading: boolean;
    updateLoading: boolean;
    deleteLoading: boolean;
}

const initialState: UserPartyCategoryState = {
    detailsLoading: false,
    categoriesLoading: false,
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

// 1. GetAllUserPartyCategoryDetails — Server envelope, resolves to the users that have party categories assigned
export const fetchUserPartyCategoryDetails = createAsyncThunk<
    UserPartyCategoryDetailItem[],
    FetchUserPartyCategoryDetailsParams | void,
    { state: RootState; rejectValue: string }
>(
    "userPartyCategory/fetchUserPartyCategoryDetails",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserPartyCategory/GetAllUserPartyCategoryDetails`;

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

            const json: ServerResponse<UserPartyCategoryDetailItem[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to load user party categories");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetPartyCategorys — flat array response (no envelope), resolves to all party categories
export const fetchPartyCategories = createAsyncThunk<
    PartyCategoryItem[],
    FetchPartyCategoriesParams | void,
    { state: RootState; rejectValue: string }
>(
    "userPartyCategory/fetchPartyCategories",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/PartyCategories/GetPartyCategorys`;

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

            const json: PartyCategoryItem[] = await response.json();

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
    "userPartyCategory/fetchAllUsers",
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

// 4. SaveChanges — POST array of { PartyCategoryID, UsersId }, resolves to the server message
export const saveUserPartyCategory = createAsyncThunk<
    string,
    SaveUserPartyCategoryParams,
    { state: RootState; rejectValue: string }
>(
    "userPartyCategory/saveUserPartyCategory",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserPartyCategory/SaveChanges`;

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
                return rejectWithValue(json?.Server?.Message || "Failed to save user party category");
            }

            return json.Server.Message || "Success";
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. GetUserPartyCategoryDetails — Server envelope, resolves to the party categories assigned to one user
export const fetchUserPartyCategoryAssignments = createAsyncThunk<
    UserPartyCategoryAssignment[],
    FetchUserPartyCategoryAssignmentsParams,
    { state: RootState; rejectValue: string }
>(
    "userPartyCategory/fetchUserPartyCategoryAssignments",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserPartyCategory/GetUserPartyCategoryDetails?id=${encodeURIComponent(String(params.id))}`;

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

            const json: ServerResponse<UserPartyCategoryAssignment[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to load user party category details");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. UpdateChanges — POST array of { PartyCategoryID, UsersId }, resolves to the server message
export const updateUserPartyCategory = createAsyncThunk<
    string,
    UpdateUserPartyCategoryParams,
    { state: RootState; rejectValue: string }
>(
    "userPartyCategory/updateUserPartyCategory",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserPartyCategory/UpdateChanges`;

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
                return rejectWithValue(json?.Server?.Message || "Failed to update user party category");
            }

            return json.Server.Message || "Success";
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 7. DeleteUserPartyCategory — POST with id as query param, resolves to the server message
export const deleteUserPartyCategory = createAsyncThunk<
    string,
    DeleteUserPartyCategoryParams,
    { state: RootState; rejectValue: string }
>(
    "userPartyCategory/deleteUserPartyCategory",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserPartyCategory/DeleteUserPartyCategory?id=${encodeURIComponent(String(params.id))}`;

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
                return rejectWithValue(json?.Server?.Message || "Failed to delete user party category");
            }

            return json.Server.Message || "Success";
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const userPartyCategorySlice = createSlice({
    name: "userPartyCategory",
    initialState,
    reducers: {
        resetUserPartyCategory() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetAllUserPartyCategoryDetails
            .addCase(fetchUserPartyCategoryDetails.pending, (state) => {
                state.detailsLoading = true;
            })
            .addCase(fetchUserPartyCategoryDetails.fulfilled, (state) => {
                state.detailsLoading = false;
            })
            .addCase(fetchUserPartyCategoryDetails.rejected, (state) => {
                state.detailsLoading = false;
            })
            // GetPartyCategorys
            .addCase(fetchPartyCategories.pending, (state) => {
                state.categoriesLoading = true;
            })
            .addCase(fetchPartyCategories.fulfilled, (state) => {
                state.categoriesLoading = false;
            })
            .addCase(fetchPartyCategories.rejected, (state) => {
                state.categoriesLoading = false;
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
            .addCase(saveUserPartyCategory.pending, (state) => {
                state.saveLoading = true;
            })
            .addCase(saveUserPartyCategory.fulfilled, (state) => {
                state.saveLoading = false;
            })
            .addCase(saveUserPartyCategory.rejected, (state) => {
                state.saveLoading = false;
            })
            // GetUserPartyCategoryDetails
            .addCase(fetchUserPartyCategoryAssignments.pending, (state) => {
                state.assignmentsLoading = true;
            })
            .addCase(fetchUserPartyCategoryAssignments.fulfilled, (state) => {
                state.assignmentsLoading = false;
            })
            .addCase(fetchUserPartyCategoryAssignments.rejected, (state) => {
                state.assignmentsLoading = false;
            })
            // UpdateChanges
            .addCase(updateUserPartyCategory.pending, (state) => {
                state.updateLoading = true;
            })
            .addCase(updateUserPartyCategory.fulfilled, (state) => {
                state.updateLoading = false;
            })
            .addCase(updateUserPartyCategory.rejected, (state) => {
                state.updateLoading = false;
            })
            // DeleteUserPartyCategory
            .addCase(deleteUserPartyCategory.pending, (state) => {
                state.deleteLoading = true;
            })
            .addCase(deleteUserPartyCategory.fulfilled, (state) => {
                state.deleteLoading = false;
            })
            .addCase(deleteUserPartyCategory.rejected, (state) => {
                state.deleteLoading = false;
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { resetUserPartyCategory } = userPartyCategorySlice.actions;

export default userPartyCategorySlice.reducer;
