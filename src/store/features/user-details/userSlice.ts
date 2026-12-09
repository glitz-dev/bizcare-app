import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /User/GetAllUser?projectId=&userId=
// Flat array response (no Server envelope). userId = 0 returns every user.
export interface UserRoleMapping {
    UserRoleMappingId: number;
    UserId: number;
    UserRoleId: number;
    ProjectId: number;
    Status: string;                // "A" = active, "D" = inactive
}

export interface UserListItem {
    LstUserRoleMapping: UserRoleMapping[];
    UserID: number;
    UserName: string;
    Password: string;              // hashed value returned by the API
    FirstName: string;
    LastName: string;
    EmailId: string;
    CreatedDate: string;
    CreatedBy: number;
    UserGuId: string;
    CompanyID: number;
    BranchID: number;
    Status: string;                // "A" = active, "D" = inactive
    ProjectID: number;
    ModifiedBy: number | null;
    ModifiedDate: string | null;
    ChangePassword: boolean | null;
}

// GET /User/GetUserRole?projectId=
// Flat array response (no Server envelope) — options for the User Roles list
export interface UserRole {
    UserRoleId: number;
    UserRoleName: string;
    Description: string;
    ProjectId: number;
    Status: string;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchUsersParams {
    projectId?: number;
    userId?: number;               // default 0 (all users)
    companyId?: number;
    finYearId?: number;
}

export interface FetchUserRolesParams {
    projectId?: number;
    companyId?: number;
    finYearId?: number;
}

// GET /User/GetUserById?userId=
// Flat array response (no Server envelope) — one item, same shape as UserListItem
export interface FetchUserByIdParams {
    userId: number;
    companyId?: number;
    finYearId?: number;
}

// POST /User/SaveChangesUser
// userId = 0 creates a new user; otherwise it is sent as `UserID` to update that user
// (the API keeps `UserId: 0` in both cases).
export interface SaveUserParams {
    userId: number;
    userName: string;
    firstName: string;
    lastName: string;
    emailId: string;
    password: string;
    passwordConfirm: string;
    status: "A" | "D";
    userRoleIds: number[];
    changePassword: boolean;
}

// Response is wrapped in a Server envelope
export interface SaveUserResponse {
    Server: {
        Success: boolean;
        Message: string;
        MessageId: number | null;
        Data: unknown;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface UserState {
    userList: UserListItem[];
    userListLoading: boolean;
    userListError: string | null;

    userRoleList: UserRole[];
    userRoleListLoading: boolean;
    userRoleListError: string | null;

    selectedUserLoading: boolean;

    saveUserLoading: boolean;
}

const initialState: UserState = {
    userList: [],
    userListLoading: false,
    userListError: null,

    userRoleList: [],
    userRoleListLoading: false,
    userRoleListError: null,

    selectedUserLoading: false,

    saveUserLoading: false,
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

// 1. GetAllUser — flat array response (no envelope)
export const fetchUsers = createAsyncThunk<
    UserListItem[],
    FetchUsersParams | void,
    { state: RootState; rejectValue: string }
>(
    "user/fetchUsers",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const projectId = params?.projectId ?? getProjectId(getState());
        const userId = params?.userId ?? 0;
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/User/GetAllUser?projectId=${projectId}&userId=${userId}`;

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

            const json: UserListItem[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetUserRole — flat array response (no envelope)
export const fetchUserRoles = createAsyncThunk<
    UserRole[],
    FetchUserRolesParams | void,
    { state: RootState; rejectValue: string }
>(
    "user/fetchUserRoles",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const projectId = params?.projectId ?? getProjectId(getState());
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/User/GetUserRole?projectId=${projectId}`;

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

            const json: UserRole[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. GetUserById — flat array response (no envelope), resolves to the single user or null
export const fetchUserById = createAsyncThunk<
    UserListItem | null,
    FetchUserByIdParams,
    { state: RootState; rejectValue: string }
>(
    "user/fetchUserById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/User/GetUserById?userId=${params.userId}`;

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

            const json: UserListItem[] = await response.json();

            return json?.[0] ?? null;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. SaveChangesUser — POST, response wrapped in Server envelope
export const saveUser = createAsyncThunk<
    SaveUserResponse,
    SaveUserParams,
    { state: RootState; rejectValue: string }
>(
    "user/saveUser",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const projectId = getProjectId(getState());
        const companyId = getCompanyId(getState());
        const finYearId = getFinYearId(getState());

        const statusLst = [
            { Status: "A", DisplayText: "Active" },
            { Status: "D", DisplayText: "InActive" },
        ];
        const roleMapping = params.userRoleIds.map((id) => ({ UserRoleId: id }));

        const payload = {
            ProjectId: projectId,
            CompanyId: companyId,
            UserId: 0,
            ...(params.userId ? { UserID: params.userId } : {}),
            UserName: params.userName,
            FirstName: params.firstName,
            LastName: params.lastName,
            EmailId: params.emailId,
            Password: params.password,
            PasswordConfirm: params.passwordConfirm,
            ChangePassword: params.changePassword,
            Status: params.status,
            StatusText: params.status === "A" ? "Active" : "InActive",
            StatusLst: statusLst,
            LstUserRoleMapping: roleMapping,
            UserRoleMappingList: roleMapping,
        };

        try {
            const url = `https://erp.glitzit.com/service/api/User/SaveChangesUser`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: SaveUserResponse = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to save user");
            }

            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const userSlice = createSlice({
    name: "user",
    initialState,
    reducers: {
        clearUserList(state) {
            state.userList = [];
            state.userListLoading = false;
            state.userListError = null;
        },
        clearUserRoleList(state) {
            state.userRoleList = [];
            state.userRoleListLoading = false;
            state.userRoleListError = null;
        },
        resetUser() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetAllUser
            .addCase(fetchUsers.pending, (state) => {
                state.userListLoading = true;
                state.userListError = null;
            })
            .addCase(fetchUsers.fulfilled, (state, action) => {
                state.userListLoading = false;
                state.userList = action.payload;
            })
            .addCase(fetchUsers.rejected, (state, action) => {
                state.userListLoading = false;
                state.userListError = action.payload ?? "Unknown error";
            })
            // GetUserRole
            .addCase(fetchUserRoles.pending, (state) => {
                state.userRoleListLoading = true;
                state.userRoleListError = null;
            })
            .addCase(fetchUserRoles.fulfilled, (state, action) => {
                state.userRoleListLoading = false;
                state.userRoleList = action.payload;
            })
            .addCase(fetchUserRoles.rejected, (state, action) => {
                state.userRoleListLoading = false;
                state.userRoleListError = action.payload ?? "Unknown error";
            })
            // GetUserById
            .addCase(fetchUserById.pending, (state) => {
                state.selectedUserLoading = true;
            })
            .addCase(fetchUserById.fulfilled, (state) => {
                state.selectedUserLoading = false;
            })
            .addCase(fetchUserById.rejected, (state) => {
                state.selectedUserLoading = false;
            })
            // SaveChangesUser
            .addCase(saveUser.pending, (state) => {
                state.saveUserLoading = true;
            })
            .addCase(saveUser.fulfilled, (state) => {
                state.saveUserLoading = false;
            })
            .addCase(saveUser.rejected, (state) => {
                state.saveUserLoading = false;
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearUserList,
    clearUserRoleList,
    resetUser,
} = userSlice.actions;

export default userSlice.reducer;
