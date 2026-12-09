import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /Item/GetItemList?currentPage=&rowsPerPage=&searchStr=
// Server envelope response; the list lives in Server.Data
export interface ItemListItem {
    ItemID: number;
    ItemCode: string | null;
    ItemName: string;
    ItemType: string;              // "Finished Goods" | "Raw Materials" | "Services"
    StockType: string;             // e.g. "GOOD STOCK"
    ItemUnitName: string | null;
    CategoryName: string | null;
    SubCategoryName: string | null;
    ItemGroupName: string | null;
    Hsn: string | null;            // may contain leading whitespace, e.g. "      34013019"
    TaxCategoryName: string | null;
    GSTCategoryName: string | null;
    GSTCategoryMID: number;
    ProformaName: string | null;
    Active: string;                // "Active" | "Inactive"
}

interface ItemListEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: ItemListItem[] | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /Item/GetGStEnable
// Server envelope response; Server.Data is a single-item array whose
// OptionValue is 1 when GST is enabled for the company
export interface GstEnableOption {
    OptionValue: number;
}

interface GstEnableEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: GstEnableOption[] | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /StockType/GetDefaultStockTypes
// Returns a flat array (no Server envelope wrapper) — for the Stock Type dropdown
export interface StockTypeOption {
    TypeName: string;              // e.g. "GOOD STOCK"
    TypeID: number;
}

// GET /Item/GetItemQualityAll?itemId=
// Server envelope response; the list lives in Server.Data. The success shape
// hasn't been observed yet (the endpoint currently fails server-side with
// "Invalid object name 'QualityM'."), so rows are typed loosely until it is.
export type ItemQualityItem = Record<string, unknown>;

interface ItemQualityEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: ItemQualityItem[] | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /Item/GetVendorsAll?currentPage=&itemId=&rowsPerPage=&searchStr=
// Server envelope response; the list lives in Server.Data. TotalRowCount is
// repeated on every row and holds the total number of matching vendors.
export interface ItemVendorItem {
    PartyID: number;
    PartyCode: string | null;
    PartyName: string;
    PartyAddress: string | null;   // may contain "\r\n" line breaks
    PhoneNo: string | null;
    PartyGroupName: string | null;
    TotalRowCount: number;
}

interface ItemVendorListEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: ItemVendorItem[] | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /Item/GetItemById?itemId=
// Server envelope response; the item lives in Server.Data[0]. This is the
// full item record (superset of ItemListItem) used to populate the edit form.
export interface ItemDetail {
    ItemID: number;
    ItemCode: string | null;
    ItemName: string;
    Description: string | null;
    SupplierID: number | null;
    TaxID: number | null;
    ServiceTaxID: number | null;
    CSTID: number | null;
    DiscountPer: number | null;
    IsWghScaleItem: boolean | null;
    MultipleBatch: boolean | null;
    IsNonStockItem: boolean | null;
    ItemTypeID: number;
    CategoryID: number;
    SubCategoryID: number;
    BrandID: number;
    LocationID: number;
    BinID: number | null;
    TaxCategoryID: number;
    PurchaseUnitID: number;
    UnitMultiplier: number;
    SalesRate: number;
    PurchaseUnitMultiplier: number;
    BasicCost: number;
    SalesUnitID: number;
    StyleID: number | null;
    MaterialUsedID: number | null;
    StockTypeID: number;
    Hsn: string | null;
    CostingMethod: string | null;
    RouteID: number | null;
    CanBeSold: boolean;
    CanBePurchased: boolean;
    Weight: number | null;
    Volume: number | null;
    ManufacturingLeadTime: number | null;
    CustomerLeadTime: number | null;
    IsItemBoM: boolean | null;
    ReorderLevel: number | null;
    MinLevel: number | null;
    MaxLevel: number | null;
    ProformaName: string | null;
    DescriptionForCustomers: string | null;
    DescriptionForVendors: string | null;
    DescriptionForDO: string | null;
    DescriptionForIT: string | null;
    Manufacture: boolean | null;
    EditItemName: string | null;
    Buy: boolean | null;
    MakeToOrder: boolean;
    PackageTypeID: number | null;
    QuantityPerPackage: number | null;
    CompanyID: number;
    BranchID: number | null;
    ItemGuid: string;
    Status: boolean;
    IsServiceItem: boolean;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    HeadID: number;
    StockUnitID: number;
    StockUnit: string | null;
    ItemGroupID: number;
    ItemGroup: string | null;
    KeyID: number | null;
    Active: boolean;
    ItemQualityList: ItemQualityItem[];
    ItemVendorList: ItemVendorItem[];
    IsScalable: boolean | null;
    BinName: string | null;
    BrandName: string | null;
    CategoryName: string | null;
    ItemGroupName: string | null;
    ItemType: string | null;
    LocationName: string | null;
    PackageTypeName: string | null;
    PurchaseUnit: string | null;
    SalesUnit: string | null;
    ShapeName: string | null;
    StyleName: string | null;
    SubCategoryName: string | null;
    TaxCategory: string | null;
    MaterialName: string | null;
    StockUnitName: string | null;
    ServiceAccHeadName: string | null;
    Common: boolean;
    GSTCategoryMID: number;
    GstCategoryDesc: string | null;
    Mrp: number;
    WholeSaleRate: number;
    SalesMarginAmount: number;
    SalesMarginPercentage: number;
    BatchID: number;
    VatID: number;
}

interface ItemDetailEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: ItemDetail[] | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// Dropdown lookups — each endpoint returns a flat array (no Server envelope)
// GET /ItemType/GetItemTypeStartWith/?startWith=
export interface ItemTypeOption {
    ItemType: string;              // "Finished Goods" | "Raw Materials" | "Services"
    ItemTypeID: number;
}

// GET /ItemCategory/GetItemCategorysStartWith/?startWith=
export interface ItemCategoryOption {
    CategoryName: string;
    CategoryID: number;
}

// GET /ItemSubCategory/GetItemSubCategoryStartWith/?startWith=
export interface ItemSubCategoryOption {
    SubCategoryName: string;
    SubCategoryID: number;
}

// GET /ItemGroup/GetItemGroupStartWith/?startWith=
export interface ItemGroupOption {
    ItemGroupName: string;
    ItemGroupId: number;           // note: "Id", not "ID", on this endpoint
}

// GET /ItemBrand/GetItemBrandStartWith/?startWith=
export interface ItemBrandOption {
    BrandName: string;
    BrandID: number;
}

// GET /ItemLocation/GetItemLocationStartWith/?startWith=
export interface ItemLocationOption {
    LocationName: string;          // e.g. "RACK1 BIN1"
    LocationID: number;
}

// GET /CommonUtility/GetGSTCategory?TaxMasterName=&startWith=
// Server envelope response; the list lives in Server.Data. GSTCategoryMID is NOT
// unique — the same category repeats once per tax rate (e.g. MID 12 appears with
// 5%, 12% and 0%). GSTCategoryTID is the unique row key.
export interface GstCategoryOption {
    GSTCategoryMID: number;
    GSTCategoryName: string;
    HSN: string;                   // may contain leading whitespace, e.g. "      34013019"
    WEFDate: string;               // ISO datetime, no timezone
    GSTCategoryTID: number;        // unique per row
    TaxCategoryId: number;
    TaxCategoryName: string;       // e.g. "Tax Schedule - 18%"
    TaxValue: number;
    GstCategoryDesc: string;       // "<name> -- <HSN> -- <tax name>" — dropdown label
}

interface GstCategoryEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: GstCategoryOption[] | null;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

// GET /ItemUnit/GetItemUnitBySearch/?searchStr=
// Flat array (no Server envelope)
export interface ItemUnitOption {
    Unit: string;
    ItemUnitName: string;
    UnitID: number;
}

// GET /AccountHead/GetAllAccHeadStartWith?startWith=
// Flat array (no Server envelope). The first row is a blank placeholder
// (HeadName "", HeadID 1342).
export interface AccountHeadOption {
    HeadName: string;
    HeadID: number;
}

// POST /Item/SaveChanges
// Payload for creating (ItemID: 0) or updating (ItemID > 0) an item.
// BasicCost and SalesRate are sent as strings by the UI.
export interface SaveItemPayload {
    ItemID: number;                // 0 for a new item, the existing item's id to update it
    ItemCode: string;
    ItemName: string;
    ProformaName: string;
    Active: boolean;
    Common: boolean;
    CanBeSold: boolean;
    CanBePurchased: boolean;
    IsScalable: boolean;
    IsServiceItem: boolean;

    ItemTypeID: number;
    ItemType: string;              // e.g. "Raw Materials"
    StockTypeID: number;
    TypeName: string;              // stock type name, e.g. "GOOD STOCK"

    BrandID: number;
    BrandName: string;
    CategoryID: number;
    CategoryName: string;
    SubCategoryID: number;
    SubCategoryName: string;
    ItemGroupID: number;
    ItemGroupName: string;
    LocationID: number;
    LocationName: string;

    GSTCategoryMID: number;
    GSTCategoryName: string;
    GstCategoryDesc: string;
    Hsn: string;
    TaxCategoryID: number;
    TaxCategory: string;
    HeadID: number;
    ServiceAccHeadName: string;

    BasicCost: string;
    SalesRate: string;

    StockUnitID: number;
    StockUnitName: string;
    PurchaseUnitID: number;
    PurchaseUnit: string;
    PurchaseUnitMultiplier: number;
    SalesUnitID: number;
    SalesUnit: string;
    UnitMultiplier: number;

    ItemQualityList: ItemQualityItem[] | null;
    ItemRouteBomList: unknown[];
    ItemVendorList: ItemVendorItem[];
}

// Server envelope response; Server.Id is expected to carry the saved ItemId
interface SaveItemEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: unknown;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

export interface SaveItemResult {
    itemId: number;
    message: string | null;
}

// POST /Item/DeleteItem?id=
// No request body. Server envelope response; Success is false with
// Message "DeleteFailed" when the item can't be deleted.
interface DeleteItemEnvelope {
    Server: {
        Success: boolean;
        Message: string | null;
        MessageId: string | null;
        Data: unknown;
        Id: number;
        Info: unknown;
        Approve: unknown;
    };
}

export interface DeleteItemResult {
    itemId: number;
    message: string | null;
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchItemsParams {
    currentPage?: number;          // default 1
    rowsPerPage?: number;          // default 25
    searchStr?: string;            // default "" (returns all items)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface SaveItemParams {
    item: SaveItemPayload;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface DeleteItemParams {
    itemId: number;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchGstEnableParams {
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchStockTypesParams {
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchItemByIdParams {
    itemId: number;
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchItemQualityParams {
    itemId?: number;               // default 0 (new item)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchItemVendorsParams {
    currentPage?: number;          // default 1
    rowsPerPage?: number;          // default 25
    itemId?: number;               // default 0 (new item)
    searchStr?: string;            // default "" (returns all vendors)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// Shared by all the StartWith dropdown lookups
export interface FetchStartWithParams {
    startWith?: string;            // default "" (returns all options)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchGstCategoriesParams {
    taxMasterName?: string;        // default ""
    startWith?: string;            // default "" (returns all categories)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

export interface FetchItemUnitsParams {
    searchStr?: string;            // default "" (returns all units)
    companyId?: number;            // optional override — defaults to auth state's companyId
    finYearId?: number;            // optional override — defaults to auth state's finYearId
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ItemState {
    itemList: ItemListItem[];
    itemListLoading: boolean;
    itemListError: string | null;
    itemListCurrentPage: number;
    itemListRowsPerPage: number;
    itemListSearchStr: string;

    itemDetail: ItemDetail | null;
    itemDetailLoading: boolean;
    itemDetailError: string | null;

    gstEnabled: boolean | null;    // null until GetGStEnable has resolved
    gstEnabledLoading: boolean;
    gstEnabledError: string | null;

    stockTypes: StockTypeOption[];
    stockTypesLoading: boolean;
    stockTypesError: string | null;

    itemQualityList: ItemQualityItem[];
    itemQualityListLoading: boolean;
    itemQualityListError: string | null;

    itemVendorList: ItemVendorItem[];
    itemVendorListLoading: boolean;
    itemVendorListError: string | null;
    itemVendorListCurrentPage: number;
    itemVendorListRowsPerPage: number;
    itemVendorListSearchStr: string;
    itemVendorListTotalCount: number;

    itemTypes: ItemTypeOption[];
    itemTypesLoading: boolean;
    itemTypesError: string | null;

    itemCategories: ItemCategoryOption[];
    itemCategoriesLoading: boolean;
    itemCategoriesError: string | null;

    itemSubCategories: ItemSubCategoryOption[];
    itemSubCategoriesLoading: boolean;
    itemSubCategoriesError: string | null;

    itemGroups: ItemGroupOption[];
    itemGroupsLoading: boolean;
    itemGroupsError: string | null;

    itemBrands: ItemBrandOption[];
    itemBrandsLoading: boolean;
    itemBrandsError: string | null;

    itemLocations: ItemLocationOption[];
    itemLocationsLoading: boolean;
    itemLocationsError: string | null;

    gstCategories: GstCategoryOption[];
    gstCategoriesLoading: boolean;
    gstCategoriesError: string | null;

    itemUnits: ItemUnitOption[];
    itemUnitsLoading: boolean;
    itemUnitsError: string | null;

    accountHeads: AccountHeadOption[];
    accountHeadsLoading: boolean;
    accountHeadsError: string | null;

    saveItemLoading: boolean;
    saveItemError: string | null;
    saveItemSuccessMessage: string | null;
    lastSavedItemId: number | null;

    deleteItemLoading: boolean;
    deleteItemError: string | null;
    deleteItemSuccessMessage: string | null;
    lastDeletedItemId: number | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ItemState = {
    itemList: [],
    itemListLoading: false,
    itemListError: null,
    itemListCurrentPage: 1,
    itemListRowsPerPage: 25,
    itemListSearchStr: "",

    itemDetail: null,
    itemDetailLoading: false,
    itemDetailError: null,

    gstEnabled: null,
    gstEnabledLoading: false,
    gstEnabledError: null,

    stockTypes: [],
    stockTypesLoading: false,
    stockTypesError: null,

    itemQualityList: [],
    itemQualityListLoading: false,
    itemQualityListError: null,

    itemVendorList: [],
    itemVendorListLoading: false,
    itemVendorListError: null,
    itemVendorListCurrentPage: 1,
    itemVendorListRowsPerPage: 25,
    itemVendorListSearchStr: "",
    itemVendorListTotalCount: 0,

    itemTypes: [],
    itemTypesLoading: false,
    itemTypesError: null,

    itemCategories: [],
    itemCategoriesLoading: false,
    itemCategoriesError: null,

    itemSubCategories: [],
    itemSubCategoriesLoading: false,
    itemSubCategoriesError: null,

    itemGroups: [],
    itemGroupsLoading: false,
    itemGroupsError: null,

    itemBrands: [],
    itemBrandsLoading: false,
    itemBrandsError: null,

    itemLocations: [],
    itemLocationsLoading: false,
    itemLocationsError: null,

    gstCategories: [],
    gstCategoriesLoading: false,
    gstCategoriesError: null,

    itemUnits: [],
    itemUnitsLoading: false,
    itemUnitsError: null,

    accountHeads: [],
    accountHeadsLoading: false,
    accountHeadsError: null,

    saveItemLoading: false,
    saveItemError: null,
    saveItemSuccessMessage: null,
    lastSavedItemId: null,

    deleteItemLoading: false,
    deleteItemError: null,
    deleteItemSuccessMessage: null,
    lastDeletedItemId: null,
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

// 1. GetGStEnable — Server envelope response; Server.Data[0].OptionValue === 1
// means GST is enabled
export const fetchGstEnable = createAsyncThunk<
    boolean,
    FetchGstEnableParams | void,
    { state: RootState; rejectValue: string }
>(
    "item/fetchGstEnable",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetGStEnable`;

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

            const json: GstEnableEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load GST setting");
            }

            return json.Server.Data?.[0]?.OptionValue === 1;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetItemList — Server envelope response; the list lives in Server.Data
export const fetchItems = createAsyncThunk<
    { data: ItemListItem[]; currentPage: number; rowsPerPage: number; searchStr: string },
    FetchItemsParams | void,
    { state: RootState; rejectValue: string }
>(
    "item/fetchItems",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const currentPage = params?.currentPage ?? 1;
        const rowsPerPage = params?.rowsPerPage ?? 25;
        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetItemList?currentPage=${currentPage}&rowsPerPage=${rowsPerPage}&searchStr=${encodeURIComponent(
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

            const json: ItemListEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load items");
            }

            return {
                data: json.Server.Data ?? [],
                currentPage,
                rowsPerPage,
                searchStr,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2b. GetItemById — Server envelope response; the item lives in Server.Data[0]
export const fetchItemById = createAsyncThunk<
    ItemDetail,
    FetchItemByIdParams,
    { state: RootState; rejectValue: string }
>(
    "item/fetchItemById",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetItemById?itemId=${params.itemId}`;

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

            const json: ItemDetailEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item");
            }

            const item = json.Server.Data?.[0];
            if (!item) throw new Error("Item not found");

            return item;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. GetDefaultStockTypes — flat array response (no envelope) — for the
// Stock Type dropdown
export const fetchStockTypes = createAsyncThunk<
    StockTypeOption[],
    FetchStockTypesParams | void,
    { state: RootState; rejectValue: string }
>(
    "item/fetchStockTypes",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/StockType/GetDefaultStockTypes`;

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

            const json: StockTypeOption[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetItemQualityAll — Server envelope response; the list lives in Server.Data
export const fetchItemQuality = createAsyncThunk<
    ItemQualityItem[],
    FetchItemQualityParams | void,
    { state: RootState; rejectValue: string }
>(
    "item/fetchItemQuality",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const itemId = params?.itemId ?? 0;
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetItemQualityAll?itemId=${itemId}`;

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

            const json: ItemQualityEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load item quality");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. GetVendorsAll — Server envelope response; the list lives in Server.Data
export const fetchItemVendors = createAsyncThunk<
    {
        data: ItemVendorItem[];
        totalCount: number;
        currentPage: number;
        rowsPerPage: number;
        searchStr: string;
    },
    FetchItemVendorsParams | void,
    { state: RootState; rejectValue: string }
>(
    "item/fetchItemVendors",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const currentPage = params?.currentPage ?? 1;
        const rowsPerPage = params?.rowsPerPage ?? 25;
        const itemId = params?.itemId ?? 0;
        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetVendorsAll?currentPage=${currentPage}&itemId=${itemId}&rowsPerPage=${rowsPerPage}&searchStr=${encodeURIComponent(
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

            const json: ItemVendorListEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load vendors");
            }

            const data = json.Server.Data ?? [];

            return {
                data,
                totalCount: data[0]?.TotalRowCount ?? 0,
                currentPage,
                rowsPerPage,
                searchStr,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6–11. Dropdown lookups — all six endpoints share the same shape: a GET with
// ?startWith= that returns a flat array (no envelope), so they're built from
// one small factory instead of six copies of the same fetch.
const createStartWithThunk = <T>(typePrefix: string, path: string) =>
    createAsyncThunk<
        T[],
        FetchStartWithParams | void,
        { state: RootState; rejectValue: string }
    >(typePrefix, async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/${path}/?startWith=${encodeURIComponent(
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

            const json: T[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    });

export const fetchItemTypes = createStartWithThunk<ItemTypeOption>(
    "item/fetchItemTypes",
    "ItemType/GetItemTypeStartWith"
);
export const fetchItemCategories = createStartWithThunk<ItemCategoryOption>(
    "item/fetchItemCategories",
    "ItemCategory/GetItemCategorysStartWith"
);
export const fetchItemSubCategories = createStartWithThunk<ItemSubCategoryOption>(
    "item/fetchItemSubCategories",
    "ItemSubCategory/GetItemSubCategoryStartWith"
);
export const fetchItemGroups = createStartWithThunk<ItemGroupOption>(
    "item/fetchItemGroups",
    "ItemGroup/GetItemGroupStartWith"
);
export const fetchItemBrands = createStartWithThunk<ItemBrandOption>(
    "item/fetchItemBrands",
    "ItemBrand/GetItemBrandStartWith"
);
export const fetchItemLocations = createStartWithThunk<ItemLocationOption>(
    "item/fetchItemLocations",
    "ItemLocation/GetItemLocationStartWith"
);

// 12. GetGSTCategory — Server envelope response; the list lives in Server.Data
export const fetchGstCategories = createAsyncThunk<
    GstCategoryOption[],
    FetchGstCategoriesParams | void,
    { state: RootState; rejectValue: string }
>(
    "item/fetchGstCategories",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const taxMasterName = params?.taxMasterName ?? "";
        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/CommonUtility/GetGSTCategory?TaxMasterName=${encodeURIComponent(
                taxMasterName
            )}&startWith=${encodeURIComponent(startWith)}`;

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

            const json: GstCategoryEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to load GST categories");
            }

            return json.Server.Data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 13. GetItemUnitBySearch — flat array response (no envelope); takes ?searchStr=
export const fetchItemUnits = createAsyncThunk<
    ItemUnitOption[],
    FetchItemUnitsParams | void,
    { state: RootState; rejectValue: string }
>(
    "item/fetchItemUnits",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const searchStr = params?.searchStr ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/ItemUnit/GetItemUnitBySearch/?searchStr=${encodeURIComponent(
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

            const json: ItemUnitOption[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 14. GetAllAccHeadStartWith — flat array response (no envelope). Written out
// (not via createStartWithThunk) because this path has no "/" before "?".
export const fetchAccountHeads = createAsyncThunk<
    AccountHeadOption[],
    FetchStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "item/fetchAccountHeads",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? getCompanyId(getState());
        const finYearId = params?.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/AccountHead/GetAllAccHeadStartWith?startWith=${encodeURIComponent(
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

            const json: AccountHeadOption[] = await response.json();

            return json ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 15. SaveChanges (POST) — Server envelope response. Creates the item when
// ItemId is 0, otherwise updates it.
export const saveItem = createAsyncThunk<
    SaveItemResult,
    SaveItemParams,
    { state: RootState; rejectValue: string }
>(
    "item/saveItem",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/SaveChanges`;

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
                body: JSON.stringify(params.item),
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: SaveItemEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to save item");
            }

            // On update, ItemID is already known and Server.Id comes back as 0, so
            // keep it; on create, ItemID is 0 and Server.Id carries the new id.
            return {
                itemId: params.item.ItemID > 0 ? params.item.ItemID : json.Server.Id ?? 0,
                message: json.Server.Message ?? null,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 16. DeleteItem (POST) — Server envelope response; id goes in the query
// string, no body.
export const deleteItem = createAsyncThunk<
    DeleteItemResult,
    DeleteItemParams,
    { state: RootState; rejectValue: string }
>(
    "item/deleteItem",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? getCompanyId(getState());
        const finYearId = params.finYearId ?? getFinYearId(getState());

        try {
            const url = `https://erp.glitzit.com/service/api/Item/DeleteItem?id=${params.itemId}`;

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

            const json: DeleteItemEnvelope = await response.json();

            if (!json?.Server?.Success) {
                throw new Error(json?.Server?.Message || "Failed to delete item");
            }

            return {
                itemId: params.itemId,
                message: json.Server.Message ?? null,
            };
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const itemSlice = createSlice({
    name: "item",
    initialState,
    reducers: {
        clearItemList(state) {
            state.itemList = [];
            state.itemListError = null;
        },
        clearItemDetail(state) {
            state.itemDetail = null;
            state.itemDetailError = null;
        },
        clearGstEnabled(state) {
            state.gstEnabled = null;
            state.gstEnabledError = null;
        },
        clearStockTypes(state) {
            state.stockTypes = [];
            state.stockTypesError = null;
        },
        clearItemQualityList(state) {
            state.itemQualityList = [];
            state.itemQualityListError = null;
        },
        clearItemVendorList(state) {
            state.itemVendorList = [];
            state.itemVendorListError = null;
            state.itemVendorListTotalCount = 0;
        },
        clearItemTypes(state) {
            state.itemTypes = [];
            state.itemTypesError = null;
        },
        clearItemCategories(state) {
            state.itemCategories = [];
            state.itemCategoriesError = null;
        },
        clearItemSubCategories(state) {
            state.itemSubCategories = [];
            state.itemSubCategoriesError = null;
        },
        clearItemGroups(state) {
            state.itemGroups = [];
            state.itemGroupsError = null;
        },
        clearItemBrands(state) {
            state.itemBrands = [];
            state.itemBrandsError = null;
        },
        clearItemLocations(state) {
            state.itemLocations = [];
            state.itemLocationsError = null;
        },
        clearGstCategories(state) {
            state.gstCategories = [];
            state.gstCategoriesError = null;
        },
        clearItemUnits(state) {
            state.itemUnits = [];
            state.itemUnitsError = null;
        },
        clearAccountHeads(state) {
            state.accountHeads = [];
            state.accountHeadsError = null;
        },
        clearSaveItemStatus(state) {
            state.saveItemLoading = false;
            state.saveItemError = null;
            state.saveItemSuccessMessage = null;
            state.lastSavedItemId = null;
        },
        clearDeleteItemStatus(state) {
            state.deleteItemLoading = false;
            state.deleteItemError = null;
            state.deleteItemSuccessMessage = null;
            state.lastDeletedItemId = null;
        },
        resetItem() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // GetGStEnable
            .addCase(fetchGstEnable.pending, (state) => {
                state.gstEnabledLoading = true;
                state.gstEnabledError = null;
            })
            .addCase(fetchGstEnable.fulfilled, (state, action) => {
                state.gstEnabledLoading = false;
                state.gstEnabled = action.payload;
            })
            .addCase(fetchGstEnable.rejected, (state, action) => {
                state.gstEnabledLoading = false;
                state.gstEnabledError = action.payload ?? "Unknown error";
            })
            // GetItemList
            .addCase(fetchItems.pending, (state) => {
                state.itemListLoading = true;
                state.itemListError = null;
            })
            .addCase(fetchItems.fulfilled, (state, action) => {
                state.itemListLoading = false;
                state.itemList = action.payload.data;
                state.itemListCurrentPage = action.payload.currentPage;
                state.itemListRowsPerPage = action.payload.rowsPerPage;
                state.itemListSearchStr = action.payload.searchStr;
            })
            .addCase(fetchItems.rejected, (state, action) => {
                state.itemListLoading = false;
                state.itemListError = action.payload ?? "Unknown error";
            })
            // GetItemById
            .addCase(fetchItemById.pending, (state) => {
                state.itemDetailLoading = true;
                state.itemDetailError = null;
            })
            .addCase(fetchItemById.fulfilled, (state, action) => {
                state.itemDetailLoading = false;
                state.itemDetail = action.payload;
            })
            .addCase(fetchItemById.rejected, (state, action) => {
                state.itemDetailLoading = false;
                state.itemDetailError = action.payload ?? "Unknown error";
            })
            // GetDefaultStockTypes
            .addCase(fetchStockTypes.pending, (state) => {
                state.stockTypesLoading = true;
                state.stockTypesError = null;
            })
            .addCase(fetchStockTypes.fulfilled, (state, action) => {
                state.stockTypesLoading = false;
                state.stockTypes = action.payload;
            })
            .addCase(fetchStockTypes.rejected, (state, action) => {
                state.stockTypesLoading = false;
                state.stockTypesError = action.payload ?? "Unknown error";
            })
            // GetItemQualityAll
            .addCase(fetchItemQuality.pending, (state) => {
                state.itemQualityListLoading = true;
                state.itemQualityListError = null;
            })
            .addCase(fetchItemQuality.fulfilled, (state, action) => {
                state.itemQualityListLoading = false;
                state.itemQualityList = action.payload;
            })
            .addCase(fetchItemQuality.rejected, (state, action) => {
                state.itemQualityListLoading = false;
                state.itemQualityListError = action.payload ?? "Unknown error";
            })
            // GetVendorsAll
            .addCase(fetchItemVendors.pending, (state) => {
                state.itemVendorListLoading = true;
                state.itemVendorListError = null;
            })
            .addCase(fetchItemVendors.fulfilled, (state, action) => {
                state.itemVendorListLoading = false;
                state.itemVendorList = action.payload.data;
                state.itemVendorListTotalCount = action.payload.totalCount;
                state.itemVendorListCurrentPage = action.payload.currentPage;
                state.itemVendorListRowsPerPage = action.payload.rowsPerPage;
                state.itemVendorListSearchStr = action.payload.searchStr;
            })
            .addCase(fetchItemVendors.rejected, (state, action) => {
                state.itemVendorListLoading = false;
                state.itemVendorListError = action.payload ?? "Unknown error";
            })
            // GetItemTypeStartWith
            .addCase(fetchItemTypes.pending, (state) => {
                state.itemTypesLoading = true;
                state.itemTypesError = null;
            })
            .addCase(fetchItemTypes.fulfilled, (state, action) => {
                state.itemTypesLoading = false;
                state.itemTypes = action.payload;
            })
            .addCase(fetchItemTypes.rejected, (state, action) => {
                state.itemTypesLoading = false;
                state.itemTypesError = action.payload ?? "Unknown error";
            })
            // GetItemCategorysStartWith
            .addCase(fetchItemCategories.pending, (state) => {
                state.itemCategoriesLoading = true;
                state.itemCategoriesError = null;
            })
            .addCase(fetchItemCategories.fulfilled, (state, action) => {
                state.itemCategoriesLoading = false;
                state.itemCategories = action.payload;
            })
            .addCase(fetchItemCategories.rejected, (state, action) => {
                state.itemCategoriesLoading = false;
                state.itemCategoriesError = action.payload ?? "Unknown error";
            })
            // GetItemSubCategoryStartWith
            .addCase(fetchItemSubCategories.pending, (state) => {
                state.itemSubCategoriesLoading = true;
                state.itemSubCategoriesError = null;
            })
            .addCase(fetchItemSubCategories.fulfilled, (state, action) => {
                state.itemSubCategoriesLoading = false;
                state.itemSubCategories = action.payload;
            })
            .addCase(fetchItemSubCategories.rejected, (state, action) => {
                state.itemSubCategoriesLoading = false;
                state.itemSubCategoriesError = action.payload ?? "Unknown error";
            })
            // GetItemGroupStartWith
            .addCase(fetchItemGroups.pending, (state) => {
                state.itemGroupsLoading = true;
                state.itemGroupsError = null;
            })
            .addCase(fetchItemGroups.fulfilled, (state, action) => {
                state.itemGroupsLoading = false;
                state.itemGroups = action.payload;
            })
            .addCase(fetchItemGroups.rejected, (state, action) => {
                state.itemGroupsLoading = false;
                state.itemGroupsError = action.payload ?? "Unknown error";
            })
            // GetItemBrandStartWith
            .addCase(fetchItemBrands.pending, (state) => {
                state.itemBrandsLoading = true;
                state.itemBrandsError = null;
            })
            .addCase(fetchItemBrands.fulfilled, (state, action) => {
                state.itemBrandsLoading = false;
                state.itemBrands = action.payload;
            })
            .addCase(fetchItemBrands.rejected, (state, action) => {
                state.itemBrandsLoading = false;
                state.itemBrandsError = action.payload ?? "Unknown error";
            })
            // GetItemLocationStartWith
            .addCase(fetchItemLocations.pending, (state) => {
                state.itemLocationsLoading = true;
                state.itemLocationsError = null;
            })
            .addCase(fetchItemLocations.fulfilled, (state, action) => {
                state.itemLocationsLoading = false;
                state.itemLocations = action.payload;
            })
            .addCase(fetchItemLocations.rejected, (state, action) => {
                state.itemLocationsLoading = false;
                state.itemLocationsError = action.payload ?? "Unknown error";
            })
            // GetGSTCategory
            .addCase(fetchGstCategories.pending, (state) => {
                state.gstCategoriesLoading = true;
                state.gstCategoriesError = null;
            })
            .addCase(fetchGstCategories.fulfilled, (state, action) => {
                state.gstCategoriesLoading = false;
                state.gstCategories = action.payload;
            })
            .addCase(fetchGstCategories.rejected, (state, action) => {
                state.gstCategoriesLoading = false;
                state.gstCategoriesError = action.payload ?? "Unknown error";
            })
            // GetItemUnitBySearch
            .addCase(fetchItemUnits.pending, (state) => {
                state.itemUnitsLoading = true;
                state.itemUnitsError = null;
            })
            .addCase(fetchItemUnits.fulfilled, (state, action) => {
                state.itemUnitsLoading = false;
                state.itemUnits = action.payload;
            })
            .addCase(fetchItemUnits.rejected, (state, action) => {
                state.itemUnitsLoading = false;
                state.itemUnitsError = action.payload ?? "Unknown error";
            })
            // GetAllAccHeadStartWith
            .addCase(fetchAccountHeads.pending, (state) => {
                state.accountHeadsLoading = true;
                state.accountHeadsError = null;
            })
            .addCase(fetchAccountHeads.fulfilled, (state, action) => {
                state.accountHeadsLoading = false;
                state.accountHeads = action.payload;
            })
            .addCase(fetchAccountHeads.rejected, (state, action) => {
                state.accountHeadsLoading = false;
                state.accountHeadsError = action.payload ?? "Unknown error";
            })
            // SaveChanges
            .addCase(saveItem.pending, (state) => {
                state.saveItemLoading = true;
                state.saveItemError = null;
                state.saveItemSuccessMessage = null;
            })
            .addCase(saveItem.fulfilled, (state, action) => {
                state.saveItemLoading = false;
                state.saveItemSuccessMessage = action.payload.message;
                state.lastSavedItemId = action.payload.itemId;
            })
            .addCase(saveItem.rejected, (state, action) => {
                state.saveItemLoading = false;
                state.saveItemError = action.payload ?? "Unknown error";
            })
            // DeleteItem
            .addCase(deleteItem.pending, (state) => {
                state.deleteItemLoading = true;
                state.deleteItemError = null;
                state.deleteItemSuccessMessage = null;
            })
            .addCase(deleteItem.fulfilled, (state, action) => {
                state.deleteItemLoading = false;
                state.deleteItemSuccessMessage = action.payload.message;
                state.lastDeletedItemId = action.payload.itemId;
            })
            .addCase(deleteItem.rejected, (state, action) => {
                state.deleteItemLoading = false;
                state.deleteItemError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearItemList,
    clearItemDetail,
    clearGstEnabled,
    clearStockTypes,
    clearItemQualityList,
    clearItemVendorList,
    clearItemTypes,
    clearItemCategories,
    clearItemSubCategories,
    clearItemGroups,
    clearItemBrands,
    clearItemLocations,
    clearGstCategories,
    clearItemUnits,
    clearAccountHeads,
    clearSaveItemStatus,
    clearDeleteItemStatus,
    resetItem,
} = itemSlice.actions;

export default itemSlice.reducer;
