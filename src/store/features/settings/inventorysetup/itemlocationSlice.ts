import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /ItemLocation/GetItemLocations
// Returns a flat array (no Server envelope wrapper)
export interface ItemLocationListItem {
    LocationID: number;
    LocationName: string;          // e.g. "RACK33"
    Description: string | null;
    Active: string;                // "Active" | "Inactive"
}

interface FetchItemLocationListParams {
    companyId?: number;
    finYearId?: number;
}

// GET /ItemLocation/CheckDuplication?LocationName=&LocationID=
// Returns a bare boolean — true when a location with that name already
// exists (LocationID is passed so an existing record can be excluded on edit)
interface CheckItemLocationDuplicationParams {
    locationName: string;
    locationId?: number;           
    companyId?: number;
    finYearId?: number;
}

// POST /ItemLocation/CreateNewItemLocation
export interface ItemLocationPayload {
    LocationID: number;            // 0 when creating
    LocationName: string;
    Description: string;
    Active: boolean;
    Common: boolean;
}

interface CreateItemLocationParams {
    itemLocation: ItemLocationPayload;
    companyId?: number;
    finYearId?: number;
}

interface CreateItemLocationResult {
    message: string;               // "OK" on success
}

// GET /ItemLocation/GetItemLocation?LocationID=
// Returns the full record as a flat object (no Server envelope). The same
// shape is posted back to UpdateItemLocation, so keep every field as received.
export interface ItemLocationDetail {
    LocationID: number;
    LocationName: string;
    Description: string | null;
    CompanyID: number;
    BranchID: number | null;
    FinYearID: number;
    Status: boolean;
    UserID: number;
    EntryDate: string;             // ISO, e.g. "2026-09-30T17:17:27.49"
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    LocGuid: string;
    Common: boolean;
    Active: boolean;
}

interface FetchItemLocationByIdParams {
    locationId: number;
    companyId?: number;
    finYearId?: number;
}

// POST /ItemLocation/UpdateItemLocation — body is the full ItemLocationDetail
// record. The endpoint returns an empty body; a 2xx status means success.
interface UpdateItemLocationParams {
    itemLocation: ItemLocationDetail;
    companyId?: number;
    finYearId?: number;
}

interface UpdateItemLocationResult {
    message: string;
}

// POST /ItemLocation/DeleteItemLocation?LocationID=&ModUserID=
// No request body. ModUserID is the logged-in user performing the delete.
interface DeleteItemLocationParams {
    locationId: number;
    modUserId?: number;
    companyId?: number;
    finYearId?: number;
}

interface DeleteItemLocationResult {
    locationId: number;
    message: string;
}

interface ItemLocationState {
    itemLocationList: ItemLocationListItem[];
    itemLocationListLoading: boolean;
    itemLocationListError: string | null;

    isDuplicate: boolean | null;   // null until a check has been run
    duplicateCheckLoading: boolean;
    duplicateCheckError: string | null;

    createItemLocationLoading: boolean;
    createItemLocationError: string | null;
    createItemLocationSuccessMessage: string | null;

    itemLocationDetail: ItemLocationDetail | null;
    itemLocationDetailLoading: boolean;
    itemLocationDetailError: string | null;

    updateItemLocationLoading: boolean;
    updateItemLocationError: string | null;
    updateItemLocationSuccessMessage: string | null;

    deleteItemLocationLoading: boolean;
    deleteItemLocationError: string | null;
    deleteItemLocationSuccessMessage: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ItemLocationState = {
    itemLocationList: [],
    itemLocationListLoading: false,
    itemLocationListError: null,

    isDuplicate: null,
    duplicateCheckLoading: false,
    duplicateCheckError: null,

    createItemLocationLoading: false,
    createItemLocationError: null,
    createItemLocationSuccessMessage: null,

    itemLocationDetail: null,
    itemLocationDetailLoading: false,
    itemLocationDetailError: null,

    updateItemLocationLoading: false,
    updateItemLocationError: null,
    updateItemLocationSuccessMessage: null,

    deleteItemLocationLoading: false,
    deleteItemLocationError: null,
    deleteItemLocationSuccessMessage: null,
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

// The logged-in user's id, needed for ModUserID. The auth state shape isn't
// fixed, so try the likely field names, then localStorage, then the JWT claims.
const toUserId = (v: unknown): number | null => {
    const n = Number(v);
    return v !== null && v !== undefined && v !== "" && Number.isFinite(n) && n > 0 ? n : null;
};

const getUserId = (state: RootState): number | null => {
    const auth: any = (state as any).auth;
    const sources = [auth?.userData, auth?.user, auth?.userData?.user, auth];
    const keys = ["userId", "UserID", "userID", "UserId", "userid", "id", "Id"];

    for (const src of sources) {
        if (!src) continue;
        for (const k of keys) {
            const id = toUserId(src[k]);
            if (id) return id;
        }
    }

    for (const k of ["userId", "UserID", "userID", "UserId"]) {
        const id = toUserId(localStorage.getItem(k));
        if (id) return id;
    }

    // Fall back to the JWT payload
    try {
        const token: string | null = getCleanToken(state);
        const payload = token?.split(".")[1];
        if (payload) {
            const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
            const claimKeys = [
                "UserID", "userId", "userid", "nameid", "uid", "sub",
                "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier",
            ];
            for (const k of claimKeys) {
                const id = toUserId(claims[k]);
                if (id) return id;
            }
        }
    } catch {
        /* token isn't a decodable JWT */
    }

    return null;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

// 1. GetItemLocations — flat array response (no envelope) — for the list page
export const fetchItemLocationList = createAsyncThunk<
    ItemLocationListItem[],
    FetchItemLocationListParams | void,
    { state: RootState; rejectValue: string }
>(
    "itemLocation/fetchItemLocationList",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemLocation/GetItemLocations`;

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

            const json: ItemLocationListItem[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. CheckDuplication — bare boolean response; true means the name is taken
export const checkItemLocationDuplication = createAsyncThunk<
    boolean,
    CheckItemLocationDuplicationParams,
    { state: RootState; rejectValue: string }
>(
    "itemLocation/checkItemLocationDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());
        const locationId = params.locationId ?? 0;

        try {
            const url = `https://erp.glitzit.com/service/api/ItemLocation/CheckDuplication?LocationName=${encodeURIComponent(
                params.locationName
            )}&LocationID=${locationId}`;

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

// 3. CreateNewItemLocation (POST) — plain "OK" response on success (no envelope)
export const createItemLocation = createAsyncThunk<
    CreateItemLocationResult,
    CreateItemLocationParams,
    { state: RootState; rejectValue: string }
>(
    "itemLocation/createItemLocation",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemLocation/CreateNewItemLocation`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.itemLocation),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            // Body may be a bare `OK` or a JSON string `"OK"` — read as text
            // and strip any surrounding quotes.
            const text = (await response.text()).trim().replace(/^"|"$/g, "");

            if (text.toUpperCase() !== "OK") {
                throw new Error(text || "Failed to save item location");
            }

            return { message: text };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetItemLocation — flat object response (no envelope) — populates the edit form
export const fetchItemLocationById = createAsyncThunk<
    ItemLocationDetail,
    FetchItemLocationByIdParams,
    { state: RootState; rejectValue: string }
>(
    "itemLocation/fetchItemLocationById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemLocation/GetItemLocation?LocationID=${params.locationId}`;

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

            const json: ItemLocationDetail | null = await response.json();

            if (!json || !json.LocationID) throw new Error("Item location not found");

            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. UpdateItemLocation (POST) — full record in, empty body out
export const updateItemLocation = createAsyncThunk<
    UpdateItemLocationResult,
    UpdateItemLocationParams,
    { state: RootState; rejectValue: string }
>(
    "itemLocation/updateItemLocation",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemLocation/UpdateItemLocation`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.itemLocation),
            });

            if (!response.ok) {
                const errText = (await response.text().catch(() => "")).trim();
                throw new Error(errText || `HTTP error! status: ${response.status}`);
            }

            // Empty body on success — do not call response.json()
            const text = (await response.text()).trim().replace(/^"|"$/g, "");

            return { message: text || "OK" };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. DeleteItemLocation (POST) — id + user go in the query string, no body
export const deleteItemLocation = createAsyncThunk<
    DeleteItemLocationResult,
    DeleteItemLocationParams,
    { state: RootState; rejectValue: string }
>(
    "itemLocation/deleteItemLocation",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());
        const modUserId = params.modUserId ?? getUserId(getState());
        if (modUserId == null) return rejectWithValue("User not found. Please login again.");

        try {
            const url = `https://erp.glitzit.com/service/api/ItemLocation/DeleteItemLocation?LocationID=${params.locationId}&ModUserID=${modUserId}`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) {
                const errText = (await response.text().catch(() => "")).trim();
                throw new Error(errText || `HTTP error! status: ${response.status}`);
            }

            // Body is a bare number (e.g. `0`) — read as text, treat 2xx as success
            const text = (await response.text()).trim().replace(/^"|"$/g, "");

            return { locationId: params.locationId, message: text || "OK" };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const itemLocationSlice = createSlice({
    name: "itemLocation",
    initialState,
    reducers: {
        clearItemLocationList(state) {
            state.itemLocationList = [];
            state.itemLocationListError = null;
        },
        clearDuplicateCheck(state) {
            state.isDuplicate = null;
            state.duplicateCheckLoading = false;
            state.duplicateCheckError = null;
        },
        clearCreateItemLocationStatus(state) {
            state.createItemLocationLoading = false;
            state.createItemLocationError = null;
            state.createItemLocationSuccessMessage = null;
        },
        clearItemLocationDetail(state) {
            state.itemLocationDetail = null;
            state.itemLocationDetailLoading = false;
            state.itemLocationDetailError = null;
        },
        clearUpdateItemLocationStatus(state) {
            state.updateItemLocationLoading = false;
            state.updateItemLocationError = null;
            state.updateItemLocationSuccessMessage = null;
        },
        clearDeleteItemLocationStatus(state) {
            state.deleteItemLocationLoading = false;
            state.deleteItemLocationError = null;
            state.deleteItemLocationSuccessMessage = null;
        },
        resetItemLocation() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetItemLocations
            .addCase(fetchItemLocationList.pending, (state) => {
                state.itemLocationListLoading = true;
                state.itemLocationListError = null;
            })
            .addCase(fetchItemLocationList.fulfilled, (state, action) => {
                state.itemLocationListLoading = false;
                state.itemLocationList = action.payload;
            })
            .addCase(fetchItemLocationList.rejected, (state, action) => {
                state.itemLocationListLoading = false;
                state.itemLocationListError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkItemLocationDuplication.pending, (state) => {
                state.duplicateCheckLoading = true;
                state.duplicateCheckError = null;
                state.isDuplicate = null;
            })
            .addCase(checkItemLocationDuplication.fulfilled, (state, action) => {
                state.duplicateCheckLoading = false;
                state.isDuplicate = action.payload;
            })
            .addCase(checkItemLocationDuplication.rejected, (state, action) => {
                state.duplicateCheckLoading = false;
                state.duplicateCheckError = action.payload ?? "Unknown error";
            })
            // CreateNewItemLocation
            .addCase(createItemLocation.pending, (state) => {
                state.createItemLocationLoading = true;
                state.createItemLocationError = null;
                state.createItemLocationSuccessMessage = null;
            })
            .addCase(createItemLocation.fulfilled, (state, action) => {
                state.createItemLocationLoading = false;
                state.createItemLocationSuccessMessage = action.payload.message;
            })
            .addCase(createItemLocation.rejected, (state, action) => {
                state.createItemLocationLoading = false;
                state.createItemLocationError = action.payload ?? "Unknown error";
            })
            // GetItemLocation
            .addCase(fetchItemLocationById.pending, (state) => {
                state.itemLocationDetailLoading = true;
                state.itemLocationDetailError = null;
                state.itemLocationDetail = null;
            })
            .addCase(fetchItemLocationById.fulfilled, (state, action) => {
                state.itemLocationDetailLoading = false;
                state.itemLocationDetail = action.payload;
            })
            .addCase(fetchItemLocationById.rejected, (state, action) => {
                state.itemLocationDetailLoading = false;
                state.itemLocationDetailError = action.payload ?? "Unknown error";
            })
            // UpdateItemLocation
            .addCase(updateItemLocation.pending, (state) => {
                state.updateItemLocationLoading = true;
                state.updateItemLocationError = null;
                state.updateItemLocationSuccessMessage = null;
            })
            .addCase(updateItemLocation.fulfilled, (state, action) => {
                state.updateItemLocationLoading = false;
                state.updateItemLocationSuccessMessage = action.payload.message;
            })
            .addCase(updateItemLocation.rejected, (state, action) => {
                state.updateItemLocationLoading = false;
                state.updateItemLocationError = action.payload ?? "Unknown error";
            })
            // DeleteItemLocation
            .addCase(deleteItemLocation.pending, (state) => {
                state.deleteItemLocationLoading = true;
                state.deleteItemLocationError = null;
                state.deleteItemLocationSuccessMessage = null;
            })
            .addCase(deleteItemLocation.fulfilled, (state, action) => {
                state.deleteItemLocationLoading = false;
                state.deleteItemLocationSuccessMessage = action.payload.message;
                // drop the row locally so the table updates instantly
                state.itemLocationList = state.itemLocationList.filter(
                    (l) => l.LocationID !== action.payload.locationId
                );
            })
            .addCase(deleteItemLocation.rejected, (state, action) => {
                state.deleteItemLocationLoading = false;
                state.deleteItemLocationError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearItemLocationList,
    clearDuplicateCheck,
    clearCreateItemLocationStatus,
    clearItemLocationDetail,
    clearUpdateItemLocationStatus,
    clearDeleteItemLocationStatus,
    resetItemLocation,
} = itemLocationSlice.actions;

export default itemLocationSlice.reducer;
