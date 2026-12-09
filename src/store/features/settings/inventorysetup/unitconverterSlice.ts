import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /UnitConverter/GetUnitConverterList
// Server envelope response; the list lives in Server.Data
export interface UnitConverterListItem {
    UnitConverterMID: number;
    FromUnitID: number;
    FromUnit: string;
    ToUnitID: number;
    ToUnit: string;
    UnitMultiplier: number;
}

interface UnitConverterListEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: UnitConverterListItem[] | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /UnitConverter/GetUnitConverterById?UnitConverterMID=
// Server envelope response; the record lives in Server.Data[0]
export interface UnitConverterDetail {
    UnitConverterMID: number;
    UnitMultiplier: number;
    FromUnitID: number;
    FromUnit: string;
    ToUnitID: number;
    ToUnit: string;
}

interface UnitConverterDetailEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: UnitConverterDetail[] | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// POST /UnitConverter/DeleteUnitConverter
// Server envelope response; Server.Data carries a numeric result
interface DeleteUnitConverterEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: number | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

export interface DeleteUnitConverterResult {
    unitConverterId: number;
    message: string | null;
}

// GET /UnitConverter/GetUnitStartWith?startWith=
// Flat array (no Server envelope) — for the From Unit / To Unit dropdowns
export interface UnitLookupItem {
    ItemUnitName: string;
    UnitID: number;
}

// POST /UnitConverter/SaveChanges — used for both create and update.
// UnitConverterMID is only sent when editing an existing converter.
export interface SaveUnitConverterPayload {
    UnitConverterMID?: number;
    FromUnit: string;
    FromUnitID: number;
    ToUnit: string;
    ToUnitID: number;
    UnitMultiplier: number;
}

// Server envelope response; the saved converter id comes back in Server.Data
interface SaveUnitConverterEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: number | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

export interface SaveUnitConverterResult {
    unitConverterId: number | null;
    message: string | null;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchUnitConverterListParams {
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchUnitConverterByIdParams {
    unitConverterId: number;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface DeleteUnitConverterParams {
    converter: UnitConverterDetail;   // full record, sent as the request body
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchUnitLookupParams {
    startWith?: string;            // default "" (returns every unit)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// GET /UnitConverter/CheckDuplication?fromUnitId=&toUnitId=&unitConverterMID=
export interface CheckUnitConverterDuplicationParams {
    fromUnitId: number;
    toUnitId: number;
    unitConverterMID?: number;     // default 0 (new converter)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface SaveUnitConverterParams {
    converter: SaveUnitConverterPayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface UnitConverterState {
    converterList: UnitConverterListItem[];
    converterListLoading: boolean;
    converterListError: string | null;

    converterDetail: UnitConverterDetail | null;
    converterDetailLoading: boolean;
    converterDetailError: string | null;

    unitLookupList: UnitLookupItem[];
    unitLookupLoading: boolean;
    unitLookupError: string | null;

    converterDuplicationLoading: boolean;
    converterDuplicationError: string | null;

    saveConverterLoading: boolean;
    saveConverterError: string | null;
    saveConverterSuccessMessage: string | null;
    lastSavedConverterId: number | null;

    deleteConverterLoading: boolean;
    deleteConverterError: string | null;
    lastDeletedConverterId: number | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: UnitConverterState = {
    converterList: [],
    converterListLoading: false,
    converterListError: null,

    converterDetail: null,
    converterDetailLoading: false,
    converterDetailError: null,

    unitLookupList: [],
    unitLookupLoading: false,
    unitLookupError: null,

    converterDuplicationLoading: false,
    converterDuplicationError: null,

    saveConverterLoading: false,
    saveConverterError: null,
    saveConverterSuccessMessage: null,
    lastSavedConverterId: null,

    deleteConverterLoading: false,
    deleteConverterError: null,
    lastDeletedConverterId: null,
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

// 1. GetUnitConverterList — Server envelope response; the list lives in Server.Data
export const fetchUnitConverterList = createAsyncThunk<
    UnitConverterListItem[],
    FetchUnitConverterListParams | void,
    { state: RootState; rejectValue: string }
>(
    "unitConverter/fetchUnitConverterList",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UnitConverter/GetUnitConverterList`;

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

            const json: UnitConverterListEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load unit converters");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 1b. GetUnitConverterById — Server envelope response; the record lives in
// Server.Data[0]; populates the edit form
export const fetchUnitConverterById = createAsyncThunk<
    UnitConverterDetail,
    FetchUnitConverterByIdParams,
    { state: RootState; rejectValue: string }
>(
    "unitConverter/fetchUnitConverterById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UnitConverter/GetUnitConverterById?UnitConverterMID=${params.unitConverterId}`;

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

            const json: UnitConverterDetailEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load unit converter");
            }

            const converter = json.Server.Data?.[0];
            if (!converter) throw new Error("Unit converter not found");

            return converter;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetUnitStartWith — flat array response (no envelope)
export const fetchUnitLookup = createAsyncThunk<
    UnitLookupItem[],
    FetchUnitLookupParams | void,
    { state: RootState; rejectValue: string }
>(
    "unitConverter/fetchUnitLookup",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UnitConverter/GetUnitStartWith?startWith=${encodeURIComponent(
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

            const json: UnitLookupItem[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. CheckDuplication — returns a bare boolean (no envelope); true means a
// converter for this from/to pair already exists
export const checkUnitConverterDuplication = createAsyncThunk<
    boolean,
    CheckUnitConverterDuplicationParams,
    { state: RootState; rejectValue: string }
>(
    "unitConverter/checkUnitConverterDuplication",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const unitConverterMID = params.unitConverterMID ?? 0;
        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UnitConverter/CheckDuplication?fromUnitId=${params.fromUnitId}&toUnitId=${params.toUnitId}&unitConverterMID=${unitConverterMID}`;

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

// 4. SaveChanges (POST) — Server envelope response; the saved converter id
// comes back in Server.Data (Server.Id is 0)
export const saveUnitConverter = createAsyncThunk<
    SaveUnitConverterResult,
    SaveUnitConverterParams,
    { state: RootState; rejectValue: string }
>(
    "unitConverter/saveUnitConverter",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UnitConverter/SaveChanges`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.converter),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: SaveUnitConverterEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to save unit converter");
            }

            return {
                unitConverterId: json.Server.Data ?? json.Server.Id ?? null,
                message: json.Server.Message,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. DeleteUnitConverter (POST) — Server envelope response; the full converter
// record is sent as the JSON body (no query params)
export const deleteUnitConverter = createAsyncThunk<
    DeleteUnitConverterResult,
    DeleteUnitConverterParams,
    { state: RootState; rejectValue: string }
>(
    "unitConverter/deleteUnitConverter",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/UnitConverter/DeleteUnitConverter`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.converter),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: DeleteUnitConverterEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to delete unit converter");
            }

            return {
                unitConverterId: params.converter.UnitConverterMID,
                message: json.Server.Message,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const unitConverterSlice = createSlice({
    name: "unitConverter",
    initialState,
    reducers: {
        clearConverterList(state) {
            state.converterList = [];
            state.converterListError = null;
        },
        clearConverterDetail(state) {
            state.converterDetail = null;
            state.converterDetailError = null;
        },
        clearConverterDuplication(state) {
            state.converterDuplicationLoading = false;
            state.converterDuplicationError = null;
        },
        clearSaveConverterStatus(state) {
            state.saveConverterLoading = false;
            state.saveConverterError = null;
            state.saveConverterSuccessMessage = null;
            state.lastSavedConverterId = null;
        },
        clearDeleteConverterStatus(state) {
            state.deleteConverterLoading = false;
            state.deleteConverterError = null;
            state.lastDeletedConverterId = null;
        },
        resetUnitConverter() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetUnitConverterList
            .addCase(fetchUnitConverterList.pending, (state) => {
                state.converterListLoading = true;
                state.converterListError = null;
            })
            .addCase(fetchUnitConverterList.fulfilled, (state, action) => {
                state.converterListLoading = false;
                state.converterList = action.payload;
            })
            .addCase(fetchUnitConverterList.rejected, (state, action) => {
                state.converterListLoading = false;
                state.converterListError = action.payload ?? "Unknown error";
            })
            // GetUnitConverterById
            .addCase(fetchUnitConverterById.pending, (state) => {
                state.converterDetailLoading = true;
                state.converterDetailError = null;
            })
            .addCase(fetchUnitConverterById.fulfilled, (state, action) => {
                state.converterDetailLoading = false;
                state.converterDetail = action.payload;
            })
            .addCase(fetchUnitConverterById.rejected, (state, action) => {
                state.converterDetailLoading = false;
                state.converterDetailError = action.payload ?? "Unknown error";
            })
            // GetUnitStartWith
            .addCase(fetchUnitLookup.pending, (state) => {
                state.unitLookupLoading = true;
                state.unitLookupError = null;
            })
            .addCase(fetchUnitLookup.fulfilled, (state, action) => {
                state.unitLookupLoading = false;
                state.unitLookupList = action.payload;
            })
            .addCase(fetchUnitLookup.rejected, (state, action) => {
                state.unitLookupLoading = false;
                state.unitLookupError = action.payload ?? "Unknown error";
            })
            // CheckDuplication
            .addCase(checkUnitConverterDuplication.pending, (state) => {
                state.converterDuplicationLoading = true;
                state.converterDuplicationError = null;
            })
            .addCase(checkUnitConverterDuplication.fulfilled, (state) => {
                state.converterDuplicationLoading = false;
            })
            .addCase(checkUnitConverterDuplication.rejected, (state, action) => {
                state.converterDuplicationLoading = false;
                state.converterDuplicationError = action.payload ?? "Unknown error";
            })
            // SaveChanges
            .addCase(saveUnitConverter.pending, (state) => {
                state.saveConverterLoading = true;
                state.saveConverterError = null;
                state.saveConverterSuccessMessage = null;
                state.lastSavedConverterId = null;
            })
            .addCase(saveUnitConverter.fulfilled, (state, action) => {
                state.saveConverterLoading = false;
                state.saveConverterSuccessMessage = action.payload.message;
                state.lastSavedConverterId = action.payload.unitConverterId;
            })
            .addCase(saveUnitConverter.rejected, (state, action) => {
                state.saveConverterLoading = false;
                state.saveConverterError = action.payload ?? "Unknown error";
            })
            // DeleteUnitConverter
            .addCase(deleteUnitConverter.pending, (state) => {
                state.deleteConverterLoading = true;
                state.deleteConverterError = null;
                state.lastDeletedConverterId = null;
            })
            .addCase(deleteUnitConverter.fulfilled, (state, action) => {
                state.deleteConverterLoading = false;
                state.lastDeletedConverterId = action.payload.unitConverterId;
            })
            .addCase(deleteUnitConverter.rejected, (state, action) => {
                state.deleteConverterLoading = false;
                state.deleteConverterError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearConverterList,
    clearConverterDetail,
    clearConverterDuplication,
    clearSaveConverterStatus,
    clearDeleteConverterStatus,
    resetUnitConverter,
} = unitConverterSlice.actions;

export default unitConverterSlice.reducer;