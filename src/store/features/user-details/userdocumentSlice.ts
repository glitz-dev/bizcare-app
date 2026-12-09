import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /User/GetUserDocument
// Server envelope; Data.Table = document types, Data.Table1 = documents under those types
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

export interface DocumentTypeItem {
    DocumentTypeID: number;
    DocumentTypeName: string;
}

export interface DocumentItem {
    DocumentID: number;
    DocumentName: string;
    DocumentTypeID: number;
}

export interface UserDocumentData {
    Table: DocumentTypeItem[];
    Table1: DocumentItem[];
}

// What the thunk resolves to (consumed by the component via unwrap())
export interface UserDocumentList {
    documentTypes: DocumentTypeItem[];
    documents: DocumentItem[];
}

// GET /User/GetAllUser?ProjectId=&SearchStr=
export interface UserItem {
    userId: number;
    username: string;
    status: string;
}

// POST /UserDocument/SaveChanges — body is an array of these
export interface SaveUserDocumentItem {
    DocumentID: number;
    UsersId: number;
    Approve: boolean;
    Disapprove: boolean;
}

// GET /UserDocument/GetAllUserDocumentDetails — users that have documents assigned
export interface UserDocumentDetailItem {
    UsersID: number;
    Username: string;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchUserDocumentParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchUserDocumentDetailsParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchAllUsersParams {
    projectId?: number;
    searchStr?: string;
    companyId?: number;
    finYearId?: number;
}

export interface SaveUserDocumentParams {
    items: SaveUserDocumentItem[];
    companyId?: number;
    finYearId?: number;
}

export interface DeleteUserDocumentParams {
    id: number; // UsersID of the row being deleted
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface UserDocumentState {
    documentsLoading: boolean;
    usersLoading: boolean;
    saveLoading: boolean;
    detailsLoading: boolean;
    deleteLoading: boolean;
}

const initialState: UserDocumentState = {
    documentsLoading: false,
    usersLoading: false,
    saveLoading: false,
    detailsLoading: false,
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

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetUserDocument — Server envelope, resolves to document types + documents
export const fetchUserDocuments = createAsyncThunk<
    UserDocumentList,
    FetchUserDocumentParams | void,
    { state: RootState; rejectValue: string }
>(
    "userDocument/fetchUserDocuments",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/User/GetUserDocument`;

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

            const json: ServerResponse<UserDocumentData> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to load user documents");
            }

            return {
                documentTypes: json.Server.Data?.Table ?? [],
                documents: json.Server.Data?.Table1 ?? [],
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetAllUser — Server envelope, resolves to the user list
export const fetchAllUsers = createAsyncThunk<
    UserItem[],
    FetchAllUsersParams | void,
    { state: RootState; rejectValue: string }
>(
    "userDocument/fetchAllUsers",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());
        const projectId = params?.projectId ?? 1;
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

// 3. SaveChanges — POST array of document approvals, resolves to the server message
export const saveUserDocuments = createAsyncThunk<
    string,
    SaveUserDocumentParams,
    { state: RootState; rejectValue: string }
>(
    "userDocument/saveUserDocuments",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserDocument/SaveChanges`;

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
                return rejectWithValue(json?.Server?.Message || "Failed to save changes");
            }

            return json.Server.Message || "Success";
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetAllUserDocumentDetails — Server envelope, resolves to the list of users
export const fetchUserDocumentDetails = createAsyncThunk<
    UserDocumentDetailItem[],
    FetchUserDocumentDetailsParams | void,
    { state: RootState; rejectValue: string }
>(
    "userDocument/fetchUserDocumentDetails",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserDocument/GetAllUserDocumentDetails`;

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

            const json: ServerResponse<UserDocumentDetailItem[]> = await response.json();

            if (!json?.Server?.Success) {
                return rejectWithValue(json?.Server?.Message || "Failed to load user document details");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. DeleteUserDocument — POST with id as query param, resolves to the server message
export const deleteUserDocument = createAsyncThunk<
    string,
    DeleteUserDocumentParams,
    { state: RootState; rejectValue: string }
>(
    "userDocument/deleteUserDocument",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UserDocument/DeleteUserDocument?id=${encodeURIComponent(String(params.id))}`;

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
                return rejectWithValue(json?.Server?.Message || "Failed to delete user document");
            }

            return json.Server.Message || "Success";
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const userDocumentSlice = createSlice({
    name: "userDocument",
    initialState,
    reducers: {
        resetUserDocument() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetUserDocument
            .addCase(fetchUserDocuments.pending, (state) => {
                state.documentsLoading = true;
            })
            .addCase(fetchUserDocuments.fulfilled, (state) => {
                state.documentsLoading = false;
            })
            .addCase(fetchUserDocuments.rejected, (state) => {
                state.documentsLoading = false;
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
            .addCase(saveUserDocuments.pending, (state) => {
                state.saveLoading = true;
            })
            .addCase(saveUserDocuments.fulfilled, (state) => {
                state.saveLoading = false;
            })
            .addCase(saveUserDocuments.rejected, (state) => {
                state.saveLoading = false;
            })
            // GetAllUserDocumentDetails
            .addCase(fetchUserDocumentDetails.pending, (state) => {
                state.detailsLoading = true;
            })
            .addCase(fetchUserDocumentDetails.fulfilled, (state) => {
                state.detailsLoading = false;
            })
            .addCase(fetchUserDocumentDetails.rejected, (state) => {
                state.detailsLoading = false;
            })
            // DeleteUserDocument
            .addCase(deleteUserDocument.pending, (state) => {
                state.deleteLoading = true;
            })
            .addCase(deleteUserDocument.fulfilled, (state) => {
                state.deleteLoading = false;
            })
            .addCase(deleteUserDocument.rejected, (state) => {
                state.deleteLoading = false;
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const { resetUserDocument } = userDocumentSlice.actions;

export default userDocumentSlice.reducer;
