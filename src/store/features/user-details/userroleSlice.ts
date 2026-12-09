import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// Envelope returned by write APIs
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

// GET /User/GetUserRoleRight?projectId=&userRoleId=
// Flat array response (no Server envelope) with a single item.
// userRoleId = 0 returns the blank rights tree for a new role; otherwise the tree for that role.
export interface RightOperation {
    UserRoleRightOperationId: number;
    UserRoleRightId: number;
    RightOperationId: number;      // 1 = Create, 2 = Update, 3 = View, 4 = Delete, 5 = Approve, 6 = Disapprove
    ProjectId: number;
    Status: string;                // "A" = active
    Granted: boolean;
    RightOperationName: string;
    IsUserRoleRightOperation: boolean;
    Checked: boolean;
}

export interface RoleRight {
    UserRoleRightId: number;
    UserRoleRightName: string;
    ModuleId: number;
    Status: string;
    UserRoleRightOperationList: RightOperation[];   // empty = the right itself is the only toggle
    IsUserRoleRight: boolean;
    Checked: boolean;
}

export interface RoleModule {
    ModuleId: number;
    ModuleName: string;
    ProjectId: number;
    Status: string;
    UserRoleRightList: RoleRight[];
    IsModule: boolean;
    Checked: boolean;
}

// Row of the save payload — also the shape of `UserRoleRightOperationTList` in the GET response
export interface UserRoleRightOperationT {
    UserRoleRightOperationTId: number;
    ReferenceId: number;
    ReferenceTypeId: number;
    Granted: boolean;
    UserRoleId: number;
    ProjectId: number;
    UserRoleRightId: number;
}

export interface UserRoleRightDetail {
    UserRoleId: number;
    UserRoleName: string | null;
    Description: string | null;
    ProjectId: number;
    UserSpecialPermissionList: unknown[];
    ModuleList: RoleModule[];
    UserRoleRightOperationTList: UserRoleRightOperationT[];
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchUserRoleRightParams {
    userRoleId?: number;           // default 0 (blank tree for a new role)
    projectId?: number;
    companyId?: number;
    finYearId?: number;
}

// One granted right: the right itself plus the operations granted on it.
// A right that has no operations (e.g. "Work Order") is granted with an empty `rightOperationIds`.
export interface RoleRightGrant {
    userRoleRightId: number;
    rightOperationIds: number[];
}

// POST /User/SaveChangesRoleRight
// userRoleId = 0 creates a new role.
export interface SaveUserRoleRightParams {
    userRoleId: number;
    userRoleName: string;
    description: string;
    grants: RoleRightGrant[];
}

export const REFERENCE_TYPE = {
    DocumentRight: 1,
    FormRight: 2,
    SpecialRight: 3,
    RightOperation: 4,
} as const;

export interface SaveUserRoleRightPayload {
    ProjectId: number;
    ReferenceType: typeof REFERENCE_TYPE;
    UserRoleId: number;
    UserRoleName: string;
    Description: string;
    UserRoleRightOperationTList: UserRoleRightOperationT[];
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface UserRoleState {
    roleRightLoading: boolean;
    saveRoleRightLoading: boolean;
}

const initialState: UserRoleState = {
    roleRightLoading: false,
    saveRoleRightLoading: false,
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

// Builds the SaveChangesRoleRight body. For every granted right it emits one FormRight row
// (ReferenceId = the right) followed by one RightOperation row per granted operation
// (ReferenceId = the operation id), all pointing back at the right via UserRoleRightId.
export const buildSaveUserRoleRightPayload = (
    params: SaveUserRoleRightParams,
    projectId: number
): SaveUserRoleRightPayload => {
    const row = (
        referenceId: number,
        referenceTypeId: number,
        userRoleRightId: number
    ): UserRoleRightOperationT => ({
        UserRoleRightOperationTId: 0,
        ReferenceId: referenceId,
        ReferenceTypeId: referenceTypeId,
        Granted: true,
        UserRoleId: params.userRoleId,
        ProjectId: projectId,
        UserRoleRightId: userRoleRightId,
    });

    return {
        ProjectId: projectId,
        ReferenceType: REFERENCE_TYPE,
        UserRoleId: params.userRoleId,
        UserRoleName: params.userRoleName,
        Description: params.description,
        UserRoleRightOperationTList: params.grants.flatMap((g) => [
            row(g.userRoleRightId, REFERENCE_TYPE.FormRight, g.userRoleRightId),
            ...g.rightOperationIds.map((opId) =>
                row(opId, REFERENCE_TYPE.RightOperation, g.userRoleRightId)
            ),
        ]),
    };
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetUserRoleRight — flat array response (no envelope), resolves to the single item or null
export const fetchUserRoleRight = createAsyncThunk<
    UserRoleRightDetail | null,
    FetchUserRoleRightParams | void,
    { state: RootState; rejectValue: string }
>(
    "userRole/fetchUserRoleRight",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const projectId = params?.projectId ?? getProjectId(getState());
        const userRoleId = params?.userRoleId ?? 0;
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/User/GetUserRoleRight?projectId=${projectId}&userRoleId=${userRoleId}`;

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

            const json: UserRoleRightDetail[] = await response.json();

            return json?.[0] ?? null;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. SaveChangesRoleRight — POST, response wrapped in Server envelope
export const saveUserRoleRight = createAsyncThunk<
    ServerResponse,
    SaveUserRoleRightParams,
    { state: RootState; rejectValue: string }
>(
    "userRole/saveUserRoleRight",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const projectId = getProjectId(getState());
        const companyId = getCompanyId(getState());
        const finYearId = getFinYearId(getState());

        const payload = buildSaveUserRoleRightPayload(params, projectId);

        try {
            const url = `https://erp.glitzit.com/service/api/User/SaveChangesRoleRight`;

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

            const json: ServerResponse = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to save user role");
            }

            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const userRoleSlice = createSlice({
    name: "userRole",
    initialState,
    reducers: {
        resetUserRole() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetUserRoleRight
            .addCase(fetchUserRoleRight.pending, (state) => {
                state.roleRightLoading = true;
            })
            .addCase(fetchUserRoleRight.fulfilled, (state) => {
                state.roleRightLoading = false;
            })
            .addCase(fetchUserRoleRight.rejected, (state) => {
                state.roleRightLoading = false;
            })
            // SaveChangesRoleRight
            .addCase(saveUserRoleRight.pending, (state) => {
                state.saveRoleRightLoading = true;
            })
            .addCase(saveUserRoleRight.fulfilled, (state) => {
                state.saveRoleRightLoading = false;
            })
            .addCase(saveUserRoleRight.rejected, (state) => {
                state.saveRoleRightLoading = false;
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { resetUserRole } = userRoleSlice.actions;

export default userRoleSlice.reducer;
