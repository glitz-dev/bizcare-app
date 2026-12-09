import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /Purchase/ReadAllPurchase?FromDate=...&ToDate=...&rowsPerPage=...&documentType=...&currentPage=...&searchStr=...
// Returns an envelope-wrapped array; paginated grid/list of local purchases.
export interface LocalPurchaseListItem {
    rowAscNum: number;
    rowDescNum: number;
    UserID: number;
    PurchaseID: number;
    PODocID: number | null;
    InvoiceNo: string;
    InvoiceDate: string;
    PaymentType: string;
    Store: string;
    Supplier: string | null;
    TotalQuantity: number;
    NetAmount: number;
    TotalAmt: number;
    ApprovedBy: string | null;
    Approve: string | null;
    Approved: boolean;
    DocumentID: number;
    AgainstDocumentName: string;
    PODocID1: number | null;
    DocumentTypeID: number;
    SupInvoiceNo: string | null;
    SupInvoiceDate: string | null;
    InpassNo: string;
    CreatedDate: string;
    ApprovedDate: string | null;
    Username: string;
    MobileNo: string | null;
    MsgSent: boolean;
}

// GET /DocumentM/GetDocumentStartWith?DocumentType=...&startWith=...
// Returns a plain array (no envelope)
export interface DocumentStartWithItem {
    DocumentID: number;
    DocumentName: string;
    SetDefault: boolean;
    PrintModName: string | null;
    Declaration: string | null;
    ShortName: string;
    CreditHeadID: number | null;
    Automation: boolean;
    CreditAccount: string | null;
    DebitHeadID: number | null;
    DebitAccount: string | null;
    Prefix: string;
    Suffix: string | null;
    StartingNo: number;
    BackgroundColor: string;
    PanelColor: string;
    TaxMasterID: number;
    IsGST: boolean;
    IsVAT: boolean;
    EnableAddCharges: boolean;
    EnableDedCharges: boolean;
    GroupCode: string | null;
    CurrencyID: number;
    Currency: string;
    ExchRate: number;
    DocumentTypeID: number;
}

// GET /PaymentType/GetPaymentTypeStartWith
// Returns a plain array (no envelope)
export interface PaymentTypeItem {
    PaymentTypeName: string;
    PaymentTypeID: number;
}

// GET /Invoice/GetGSTTypeStartwith?startWith=...
// Returns an envelope-wrapped array
export interface GstTypeItem {
    GSTType: string;
    GSTTypeID: number;
}

// GET /Store/GetDefaultStore
// Returns a plain array (no envelope)
export interface DefaultStoreItem {
    StoreName: string;
    StoreID: number;
}

// GET /CommonUtility/GetAllInvoiceTaxTypes?taxMasterId=...
// Returns a plain array (no envelope); used for the Supply Type dropdown
export interface InvoiceTaxTypeItem {
    InvoiceTaxTypeID: number;
    InvoiceTaxType: string;
}

// GET /Store/GetStoreStartWith?startWith=...
// Returns an envelope-wrapped array
export interface StoreStartWithItem {
    StoreName: string;
    StoreID: number;
    CompanyStore: boolean | null;
}

// GET /Party/GetAllSuppliers?startWith=...
// Returns an envelope-wrapped array
export interface SupplierItem {
    SupplierID: number;
    SupplierCode: string | null;
    SupplierName: string;
    SupplierAddress: string | null;
    GSTIN: string | null;
    CurrencyID: number;
    Currency: string;
    Symbol: string;
    ECGCLimit: number | null;
    PaymentTermID: number | null;
    PaymentTerm: string | null;
    PayDaysFromBL: number | null;
    FinanceAvailable: boolean | null;
    PartyCreditLimitAmt: number | null;
    PartyCreditLimitDays: number | null;
    GSTPayableHeadID: number | null;
    HeadName: string | null;
    IsLocal: boolean;
    TaxPayerTypeID: number;
    TaxPayerType: string;
}

// GET /AccountHead/GetAllAccHeadStartWith?startWith=...
// Returns a plain array (no envelope)
export interface AccountHeadItem {
    HeadName: string;
    HeadID: number;
}

// GET /CommonUtility/GetUserTableColumn?tableCode=...
// Returns an envelope-wrapped array
export interface TableColumnItem {
    TableColumnID: number;
    ColumnName: string;
    Show: boolean;
    Width: string;
    ColumnDisplayName: string;
}

// GET /Item/GetItemDetailsForOpeningStock?searchStr=...
// Returns an envelope-wrapped array; item search list
export interface OpeningStockItem {
    ItemID: number;
    ItemCode: string | null;
    ItemName: string;
    Hsn: string | null;
    PurchaseRate: number | null;
    Description: string | null;
    CategoryID: number | null;
    CategoryName: string | null;
    ItemGroupID: number | null;
    ItemGroupName: string | null;
    SubCategoryID: number | null;
    SubCategoryName: string | null;
    ItemTypeID: number;
    ItemType: string;
    StockTypeID: number;
    PurchaseUnitID: number;
    PurchaseUnit: string;
    SalesUnitID: number;
    SalesUnit: string;
    PurchaseUnitMultiplier: number;
    UnitMultiplier: number;
    HeadID: number | null;
}

// GET /Item/GetItemDetailsWithTaxDetails?invoiceTaxTypeId=...&itemID=...
// Returns an envelope-wrapped array; tax rates are fractions (0.05 = 5%)
export interface ItemTaxDetailItem {
    ItemID: number;
    ItemCode: string | null;
    ItemName: string;
    Description: string | null;
    CategoryID: number | null;
    CategoryName: string | null;
    ItemGroupID: number | null;
    ItemGroupName: string | null;
    CategoryID1: number | null;
    CategoryName1: string | null;
    ItemTypeID: number;
    ItemType: string;
    StockTypeID: number;
    PurchaseUnitID: number;
    PurchaseUnit: string;
    SalesUnitID: number;
    SalesUnit: string;
    PurchaseUnitMultiplier: number;
    UnitMultiplier: number;
    TaxCategoryCode: string;
    TaxCategoryId: number;
    InvoiceTaxType: string;
    TaxValue: number;
    SGST: number | null;
    CGST: number | null;
    IGST: number | null;
    UTGST: number | null;
    CESS: number | null;
    VAT: number | null;
}

// GET /Item/GetSpecificationsOfSelectedItem?ItemID=...&startWith=...
// Returns an envelope-wrapped array; specifications available for one item
export interface ItemSpecificationItem {
    SpecID: number;
    Spec: string;
}

// POST /Purchase/SaveLocalChanges
// One line item inside LstPurchaseDetails. Amounts the API expects as strings are typed string.
export interface SaveLocalPurchaseDetail {
    Amount: string;
    CESSAmt: string;
    CESSPer: number | null;
    CGSTAmt: string;
    CGSTPer: number | null;
    DiscountAmount: string;
    DiscountPercentage: number;
    GrossAmount: number;
    IGSTAmt: string;
    IGSTPer: number | null;
    ItemCode: string | null;
    ItemID: number;
    ItemName: string;
    Label: string;
    Mrp: string;
    NetPRate: string;
    OrderedQty: number;
    PurchaseRate: string;
    PurchaseRateCalc: number;
    PurchaseUnit: string;
    PurchaseUnitID: number;
    Quantity: string;
    SGSTAmt: string;
    SGSTPer: number | null;
    SalesRate: string;
    StockTypeID: number;
    StoreID: number;
    TDSAmt: number;
    TaxPercentage: number;
    TaxRate: string;
    UTGSTAmt: string;
    UTGSTPer: number | null;
    UnitMultiplier: number;
    VATAmt: string;
}

// POST /Purchase/SaveLocalChanges — request body
export interface SaveLocalPurchasePayload {
    BillwiseDiscountAmt: string;
    BillwiseDiscountPer: number;
    ChequeDate: string | null;
    DebitHeadID: number;
    DebitHeadName: string;
    DocumentID: number;
    DocumentName: string;
    GSTType: string;
    GSTTypeID: number;
    GrossAmount: string;
    InvoiceDate: string;           // ISO, e.g. "2026-10-13T06:25:36.886Z"
    InvoiceDateStr: string;        // DD-MM-YYYY
    InvoiceNo: string;
    InvoiceTaxType: string;
    InvoiceTaxTypeID: number;
    InvoiceTypeID: number;
    IsGST: boolean;
    LocalPurchaseShow: boolean;
    LstPurchaseDetails: SaveLocalPurchaseDetail[];
    NetAmount: number;
    NetTotal: string;
    OtherAdditionalAmount: string;
    OtherDeductionAmount: string;
    PaymentTypeID: number;
    PaymentTypeName: string;
    PreNetAmount: string;
    RoundOffAmount: string;
    ServiceBillShow: boolean;
    StoreID: number;
    StoreName: string;
    SupInvoiceDate: string;        // ISO
    SupInvoiceDateStr: string;     // DD-MM-YYYY
    SupInvoiceNo: string;
    SupplierID: number;
    SupplierName: string;
    TaxAmountHead: string;
    TaxMasterID: number;
    TaxPercHead: string;
    TotalCESSAmt: number;
    TotalCGSTAmt: number;
    TotalDiscount: string;
    TotalIGSTAmt: number;
    TotalQuantity: string;
    TotalSGSTAmt: number;
    TotalTDS: string;
    TotalTDSAmt: number;
    TotalTax: string;
    TotalUTGSTAmt: number;
    TotalVATAmount: number;
}

// GET /Purchase/GetSelectedPurchase?PurchaseID=...
// Returns an envelope-wrapped single object (not an array): the saved purchase with its line items.
// Key fields are typed; the many other server fields pass through via the index signature.
export interface SelectedPurchaseDetail {
    PurchaseID: number;
    PurchaseMasterID: number;
    ItemID: number;
    ItemName: string;
    ItemCode: string | null;
    Quantity: number;
    PurchaseRate: number;
    UnitMultiplier: number;
    SalesRate: number;
    MRP: number;
    DiscountPercentage: number;
    DiscountAmount: number;
    SGSTPer: number | null;
    CGSTPer: number | null;
    IGSTPer: number | null;
    UTGSTPer: number | null;
    CESSPer: number | null;
    VATPer: number | null;
    SGSTAmt: number;
    CGSTAmt: number;
    IGSTAmt: number;
    UTGSTAmt: number;
    CESSAmt: number;
    VATAmt: number;
    TDSAmt: number;
    TaxPercentage: number;
    TaxRate: number;
    Amount: number;
    NetPRate: number;
    PurchaseUnitID: number;
    SalesUnitID: number;
    SpecID: number | null;
    Spec: string | null;
    ItemUnitName: string | null;
    StockTypeID: number;
    StoreID: number;
    [key: string]: unknown;
}

export interface SelectedPurchase {
    PurchaseID: number;
    InvoiceNo: string;
    InvoiceDate: string;
    SupInvoiceNo: string | null;
    SupInvoiceDate: string | null;
    InvoiceTypeID: number;
    DebitHeadID: number | null;
    DebitHeadName: string | null;
    SupplierID: number;
    SupplierName: string;
    StoreID: number;
    StoreName: string;
    DocumentID: number;
    DocumentName: string;
    GSTTypeID: number;
    GSTType: string;
    InvoiceTaxTypeID: number;
    InvoiceTaxType: string;
    PaymentTypeID: number;
    PaymentTypeName: string;
    IsGST: boolean;
    TaxMasterID: number;
    TotalQuantity: number;
    BillwiseDiscountPer: number;
    BillwiseDiscountAmt: number;
    GrossAmount: number;
    TotalDiscount: number | null;
    TotalTax: number | null;
    OtherAdditionalAmount: number | null;
    OtherDeductionAmount: number | null;
    RoundOffAmount: number;
    NetAmount: number;
    Remarks: string | null;
    Approve: boolean;
    LstPurchaseDetails: SelectedPurchaseDetail[];
    [key: string]: unknown;
}

// POST /Purchase/UpdateLocalChanges — request body: same shape as SaveLocalChanges plus
// PurchaseID, and each line item also carries its PurchaseID / PurchaseMasterID / SpecID / Spec.
export interface UpdateLocalPurchaseDetail extends SaveLocalPurchaseDetail {
    PurchaseID: number;
    PurchaseMasterID: number;
    SpecID: number | null;
    Spec: string | null;
    [key: string]: unknown;
}

export interface UpdateLocalPurchasePayload
    extends Omit<SaveLocalPurchasePayload, "LstPurchaseDetails"> {
    PurchaseID: number;
    LstPurchaseDetails: UpdateLocalPurchaseDetail[];
    [key: string]: unknown;
}

// Result of UpdateLocalChanges: Data and Info are null
export interface UpdateLocalPurchaseResult {
    message: string;
}

// Result of SaveLocalChanges: Data is null, Info carries the saved invoice no (e.g. "QP-108")
export interface SaveLocalPurchaseResult {
    invoiceNo: string | null;
    message: string;
}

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

export interface FetchLocalPurchaseListParams {
    from: string;                  // DD-MM-YYYY, e.g. "06-09-2020"
    to: string;                    // DD-MM-YYYY, e.g. "12-10-2026"
    documentType?: string;         // default "LOCAL PURCHASE"
    currentPage?: number;          // default 1
    rowsPerPage?: number;          // default 25
    searchStr?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchDocumentStartWithParams {
    documentType?: string;         // default "LOCAL PURCHASE"
    startWith?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchPaymentTypeParams {
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchGstTypeParams {
    startWith?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchDefaultStoreParams {
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchInvoiceTaxTypesParams {
    taxMasterId?: number;          // default 1 (the document's TaxMasterID)
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchStoreStartWithParams {
    startWith?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchSuppliersParams {
    startWith?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchAccountHeadParams {
    startWith?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchUserTableColumnParams {
    tableCode?: string;            // default "PurchaseTbl"
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchOpeningStockItemsParams {
    searchStr?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchItemTaxDetailsParams {
    itemID: number;
    invoiceTaxTypeId?: number;     // default 1
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchItemSpecificationsParams {
    itemID: number;
    startWith?: string;            // default ""
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface FetchSelectedPurchaseParams {
    purchaseID: number;
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface UpdateLocalPurchaseParams {
    payload: UpdateLocalPurchasePayload;
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

export interface SaveLocalPurchaseParams {
    payload: SaveLocalPurchasePayload;
    companyId?: number;            // default 1
    finYearId?: number;            // default 2
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface LocalPurchaseState {
    localPurchaseList: LocalPurchaseListItem[];
    localPurchaseListLoading: boolean;
    localPurchaseListError: string | null;

    documentStartWithList: DocumentStartWithItem[];
    documentStartWithLoading: boolean;
    documentStartWithError: string | null;

    paymentTypeList: PaymentTypeItem[];
    paymentTypeLoading: boolean;
    paymentTypeError: string | null;

    gstTypeList: GstTypeItem[];
    gstTypeLoading: boolean;
    gstTypeError: string | null;

    defaultStoreList: DefaultStoreItem[];
    defaultStoreLoading: boolean;
    defaultStoreError: string | null;

    invoiceTaxTypeList: InvoiceTaxTypeItem[];
    invoiceTaxTypeLoading: boolean;
    invoiceTaxTypeError: string | null;

    storeStartWithList: StoreStartWithItem[];
    storeStartWithLoading: boolean;
    storeStartWithError: string | null;

    supplierList: SupplierItem[];
    supplierLoading: boolean;
    supplierError: string | null;

    accountHeadList: AccountHeadItem[];
    accountHeadLoading: boolean;
    accountHeadError: string | null;

    userTableColumnList: TableColumnItem[];
    userTableColumnLoading: boolean;
    userTableColumnError: string | null;

    openingStockItemList: OpeningStockItem[];
    openingStockItemLoading: boolean;
    openingStockItemError: string | null;

    itemTaxDetailList: ItemTaxDetailItem[];
    itemTaxDetailLoading: boolean;
    itemTaxDetailError: string | null;

    itemSpecificationList: ItemSpecificationItem[];
    itemSpecificationLoading: boolean;
    itemSpecificationError: string | null;

    saveLocalPurchaseLoading: boolean;
    saveLocalPurchaseError: string | null;

    selectedPurchase: SelectedPurchase | null;
    selectedPurchaseLoading: boolean;
    selectedPurchaseError: string | null;

    updateLocalPurchaseLoading: boolean;
    updateLocalPurchaseError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: LocalPurchaseState = {
    localPurchaseList: [],
    localPurchaseListLoading: false,
    localPurchaseListError: null,

    documentStartWithList: [],
    documentStartWithLoading: false,
    documentStartWithError: null,

    paymentTypeList: [],
    paymentTypeLoading: false,
    paymentTypeError: null,

    gstTypeList: [],
    gstTypeLoading: false,
    gstTypeError: null,

    defaultStoreList: [],
    defaultStoreLoading: false,
    defaultStoreError: null,

    invoiceTaxTypeList: [],
    invoiceTaxTypeLoading: false,
    invoiceTaxTypeError: null,

    storeStartWithList: [],
    storeStartWithLoading: false,
    storeStartWithError: null,

    supplierList: [],
    supplierLoading: false,
    supplierError: null,

    accountHeadList: [],
    accountHeadLoading: false,
    accountHeadError: null,

    userTableColumnList: [],
    userTableColumnLoading: false,
    userTableColumnError: null,

    openingStockItemList: [],
    openingStockItemLoading: false,
    openingStockItemError: null,

    itemTaxDetailList: [],
    itemTaxDetailLoading: false,
    itemTaxDetailError: null,

    itemSpecificationList: [],
    itemSpecificationLoading: false,
    itemSpecificationError: null,

    saveLocalPurchaseLoading: false,
    saveLocalPurchaseError: null,

    selectedPurchase: null,
    selectedPurchaseLoading: false,
    selectedPurchaseError: null,

    updateLocalPurchaseLoading: false,
    updateLocalPurchaseError: null,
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

// 1. ReadAllPurchase — envelope-wrapped array; paginated list of local purchases
export const fetchLocalPurchaseList = createAsyncThunk<
    LocalPurchaseListItem[],
    FetchLocalPurchaseListParams,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchLocalPurchaseList",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;
        const documentType = params.documentType ?? "LOCAL PURCHASE";
        const currentPage = params.currentPage ?? 1;
        const rowsPerPage = params.rowsPerPage ?? 25;
        const searchStr = params.searchStr ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/Purchase/ReadAllPurchase?FromDate=${encodeURIComponent(
                params.from
            )}&ToDate=${encodeURIComponent(
                params.to
            )}&rowsPerPage=${rowsPerPage}&documentType=${encodeURIComponent(
                documentType
            )}&currentPage=${currentPage}&searchStr=${encodeURIComponent(searchStr)}`;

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

            const json: ApiResponseWrapper<LocalPurchaseListItem[]> = await response.json();

            if (json.Server?.Success) {
                return json.Server.Data ?? [];
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch local purchase list.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 2. GetDocumentStartWith — plain array response
export const fetchDocumentStartWith = createAsyncThunk<
    DocumentStartWithItem[],
    FetchDocumentStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchDocumentStartWith",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const documentType = params?.documentType ?? "LOCAL PURCHASE";
        const startWith = params?.startWith ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/DocumentM/GetDocumentStartWith?DocumentType=${encodeURIComponent(
                documentType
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

            const data: DocumentStartWithItem[] = await response.json();
            return data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 3. GetPaymentTypeStartWith — plain array response
export const fetchPaymentTypes = createAsyncThunk<
    PaymentTypeItem[],
    FetchPaymentTypeParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchPaymentTypes",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;

        try {
            const url = `https://erp.glitzit.com/service/api/PaymentType/GetPaymentTypeStartWith`;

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

            const data: PaymentTypeItem[] = await response.json();
            return data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 4. GetGSTTypeStartwith — envelope-wrapped response
export const fetchGstTypes = createAsyncThunk<
    GstTypeItem[],
    FetchGstTypeParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchGstTypes",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/Invoice/GetGSTTypeStartwith?startWith=${encodeURIComponent(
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

            const json: ApiResponseWrapper<GstTypeItem[]> = await response.json();

            if (json.Server?.Success) {
                return json.Server.Data ?? [];
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch GST types.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 5. GetDefaultStore — plain array response
export const fetchDefaultStore = createAsyncThunk<
    DefaultStoreItem[],
    FetchDefaultStoreParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchDefaultStore",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;

        try {
            const url = `https://erp.glitzit.com/service/api/Store/GetDefaultStore`;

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

            const data: DefaultStoreItem[] = await response.json();
            return data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 6. GetAllInvoiceTaxTypes — plain array response (Supply Type)
export const fetchInvoiceTaxTypes = createAsyncThunk<
    InvoiceTaxTypeItem[],
    FetchInvoiceTaxTypesParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchInvoiceTaxTypes",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const taxMasterId = params?.taxMasterId ?? 1;

        try {
            const url = `https://erp.glitzit.com/service/api/CommonUtility/GetAllInvoiceTaxTypes?taxMasterId=${taxMasterId}`;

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

            const data: InvoiceTaxTypeItem[] = await response.json();
            return data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 7. GetStoreStartWith — envelope-wrapped response
export const fetchStoreStartWith = createAsyncThunk<
    StoreStartWithItem[],
    FetchStoreStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchStoreStartWith",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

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

            const json: ApiResponseWrapper<StoreStartWithItem[]> = await response.json();

            if (json.Server?.Success) {
                return json.Server.Data ?? [];
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch stores.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 8. GetAllSuppliers — envelope-wrapped response
export const fetchSuppliers = createAsyncThunk<
    SupplierItem[],
    FetchSuppliersParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchSuppliers",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/Party/GetAllSuppliers?startWith=${encodeURIComponent(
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

            const json: ApiResponseWrapper<SupplierItem[]> = await response.json();

            if (json.Server?.Success) {
                return json.Server.Data ?? [];
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch suppliers.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 9. GetAllAccHeadStartWith — plain array response
export const fetchAccountHeads = createAsyncThunk<
    AccountHeadItem[],
    FetchAccountHeadParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchAccountHeads",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const startWith = params?.startWith ?? "";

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

            const data: AccountHeadItem[] = await response.json();
            return data ?? [];
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 10. GetUserTableColumn — envelope-wrapped response
export const fetchUserTableColumn = createAsyncThunk<
    TableColumnItem[],
    FetchUserTableColumnParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchUserTableColumn",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const tableCode = params?.tableCode ?? "PurchaseTbl";

        try {
            const url = `https://erp.glitzit.com/service/api/CommonUtility/GetUserTableColumn?tableCode=${encodeURIComponent(
                tableCode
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

            const json: ApiResponseWrapper<TableColumnItem[]> = await response.json();

            if (json.Server?.Success) {
                return json.Server.Data ?? [];
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch table columns.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 11. GetItemDetailsForOpeningStock — envelope-wrapped response (item search)
export const fetchOpeningStockItems = createAsyncThunk<
    OpeningStockItem[],
    FetchOpeningStockItemsParams | void,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchOpeningStockItems",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;
        const searchStr = params?.searchStr ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetItemDetailsForOpeningStock?searchStr=${encodeURIComponent(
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

            const json: ApiResponseWrapper<OpeningStockItem[]> = await response.json();

            if (json.Server?.Success) {
                return json.Server.Data ?? [];
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch items.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 12. GetItemDetailsWithTaxDetails — envelope-wrapped response
export const fetchItemTaxDetails = createAsyncThunk<
    ItemTaxDetailItem[],
    FetchItemTaxDetailsParams,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchItemTaxDetails",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;
        const invoiceTaxTypeId = params.invoiceTaxTypeId ?? 1;

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetItemDetailsWithTaxDetails?invoiceTaxTypeId=${invoiceTaxTypeId}&itemID=${params.itemID}`;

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

            const json: ApiResponseWrapper<ItemTaxDetailItem[]> = await response.json();

            if (json.Server?.Success) {
                return json.Server.Data ?? [];
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch item tax details.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 13. GetSpecificationsOfSelectedItem — envelope-wrapped response
export const fetchItemSpecifications = createAsyncThunk<
    ItemSpecificationItem[],
    FetchItemSpecificationsParams,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchItemSpecifications",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;
        const startWith = params.startWith ?? "";

        try {
            const url = `https://erp.glitzit.com/service/api/Item/GetSpecificationsOfSelectedItem?ItemID=${params.itemID}&startWith=${encodeURIComponent(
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

            const json: ApiResponseWrapper<ItemSpecificationItem[]> = await response.json();

            if (json.Server?.Success) {
                return json.Server.Data ?? [];
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch item specifications.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 14. SaveLocalChanges — POST; envelope-wrapped, Data is null, Info = saved invoice no
export const saveLocalPurchase = createAsyncThunk<
    SaveLocalPurchaseResult,
    SaveLocalPurchaseParams,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/saveLocalPurchase",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const url = `https://erp.glitzit.com/service/api/Purchase/SaveLocalChanges`;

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

            const json: ApiResponseWrapper<null> = await response.json();

            if (json.Server?.Success) {
                return {
                    invoiceNo: json.Server.Info ?? null,
                    message: json.Server.Message,
                };
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to save local purchase.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 15. GetSelectedPurchase — envelope-wrapped single object (Data is an object, not an array)
export const fetchSelectedPurchase = createAsyncThunk<
    SelectedPurchase,
    FetchSelectedPurchaseParams,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/fetchSelectedPurchase",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const url = `https://erp.glitzit.com/service/api/Purchase/GetSelectedPurchase?PurchaseID=${params.purchaseID}`;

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

            const json: ApiResponseWrapper<SelectedPurchase | null> = await response.json();

            if (json.Server?.Success && json.Server.Data) {
                return json.Server.Data;
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to fetch the purchase.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// 16. UpdateLocalChanges — POST; envelope-wrapped, Data and Info are null
export const updateLocalPurchase = createAsyncThunk<
    UpdateLocalPurchaseResult,
    UpdateLocalPurchaseParams,
    { state: RootState; rejectValue: string }
>(
    "localPurchase/updateLocalPurchase",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const url = `https://erp.glitzit.com/service/api/Purchase/UpdateLocalChanges`;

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

            const json: ApiResponseWrapper<null> = await response.json();

            if (json.Server?.Success) {
                return { message: json.Server.Message };
            } else {
                return rejectWithValue(json.Server?.Message || "Failed to update local purchase.");
            }
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const localPurchaseSlice = createSlice({
    name: "localPurchase",
    initialState,
    reducers: {
        clearLocalPurchaseList(state) {
            state.localPurchaseList = [];
            state.localPurchaseListError = null;
        },
        clearDocumentStartWith(state) {
            state.documentStartWithList = [];
            state.documentStartWithError = null;
        },
        clearPaymentTypes(state) {
            state.paymentTypeList = [];
            state.paymentTypeError = null;
        },
        clearGstTypes(state) {
            state.gstTypeList = [];
            state.gstTypeError = null;
        },
        clearDefaultStore(state) {
            state.defaultStoreList = [];
            state.defaultStoreError = null;
        },
        clearInvoiceTaxTypes(state) {
            state.invoiceTaxTypeList = [];
            state.invoiceTaxTypeError = null;
        },
        clearStoreStartWith(state) {
            state.storeStartWithList = [];
            state.storeStartWithError = null;
        },
        clearSuppliers(state) {
            state.supplierList = [];
            state.supplierError = null;
        },
        clearAccountHeads(state) {
            state.accountHeadList = [];
            state.accountHeadError = null;
        },
        clearUserTableColumn(state) {
            state.userTableColumnList = [];
            state.userTableColumnError = null;
        },
        clearOpeningStockItems(state) {
            state.openingStockItemList = [];
            state.openingStockItemError = null;
        },
        clearItemTaxDetails(state) {
            state.itemTaxDetailList = [];
            state.itemTaxDetailError = null;
        },
        clearItemSpecifications(state) {
            state.itemSpecificationList = [];
            state.itemSpecificationError = null;
        },
        clearSaveLocalPurchase(state) {
            state.saveLocalPurchaseLoading = false;
            state.saveLocalPurchaseError = null;
        },
        clearSelectedPurchase(state) {
            state.selectedPurchase = null;
            state.selectedPurchaseError = null;
        },
        clearUpdateLocalPurchase(state) {
            state.updateLocalPurchaseLoading = false;
            state.updateLocalPurchaseError = null;
        },
        resetLocalPurchase() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // ReadAllPurchase
            .addCase(fetchLocalPurchaseList.pending, (state) => {
                state.localPurchaseListLoading = true;
                state.localPurchaseListError = null;
            })
            .addCase(fetchLocalPurchaseList.fulfilled, (state, action) => {
                state.localPurchaseListLoading = false;
                state.localPurchaseList = action.payload;
            })
            .addCase(fetchLocalPurchaseList.rejected, (state, action) => {
                state.localPurchaseListLoading = false;
                state.localPurchaseListError = action.payload ?? "Unknown error";
            })

            // GetDocumentStartWith
            .addCase(fetchDocumentStartWith.pending, (state) => {
                state.documentStartWithLoading = true;
                state.documentStartWithError = null;
            })
            .addCase(fetchDocumentStartWith.fulfilled, (state, action) => {
                state.documentStartWithLoading = false;
                state.documentStartWithList = action.payload;
            })
            .addCase(fetchDocumentStartWith.rejected, (state, action) => {
                state.documentStartWithLoading = false;
                state.documentStartWithError = action.payload ?? "Unknown error";
            })

            // GetPaymentTypeStartWith
            .addCase(fetchPaymentTypes.pending, (state) => {
                state.paymentTypeLoading = true;
                state.paymentTypeError = null;
            })
            .addCase(fetchPaymentTypes.fulfilled, (state, action) => {
                state.paymentTypeLoading = false;
                state.paymentTypeList = action.payload;
            })
            .addCase(fetchPaymentTypes.rejected, (state, action) => {
                state.paymentTypeLoading = false;
                state.paymentTypeError = action.payload ?? "Unknown error";
            })

            // GetGSTTypeStartwith
            .addCase(fetchGstTypes.pending, (state) => {
                state.gstTypeLoading = true;
                state.gstTypeError = null;
            })
            .addCase(fetchGstTypes.fulfilled, (state, action) => {
                state.gstTypeLoading = false;
                state.gstTypeList = action.payload;
            })
            .addCase(fetchGstTypes.rejected, (state, action) => {
                state.gstTypeLoading = false;
                state.gstTypeError = action.payload ?? "Unknown error";
            })

            // GetDefaultStore
            .addCase(fetchDefaultStore.pending, (state) => {
                state.defaultStoreLoading = true;
                state.defaultStoreError = null;
            })
            .addCase(fetchDefaultStore.fulfilled, (state, action) => {
                state.defaultStoreLoading = false;
                state.defaultStoreList = action.payload;
            })
            .addCase(fetchDefaultStore.rejected, (state, action) => {
                state.defaultStoreLoading = false;
                state.defaultStoreError = action.payload ?? "Unknown error";
            })

            // GetAllInvoiceTaxTypes
            .addCase(fetchInvoiceTaxTypes.pending, (state) => {
                state.invoiceTaxTypeLoading = true;
                state.invoiceTaxTypeError = null;
            })
            .addCase(fetchInvoiceTaxTypes.fulfilled, (state, action) => {
                state.invoiceTaxTypeLoading = false;
                state.invoiceTaxTypeList = action.payload;
            })
            .addCase(fetchInvoiceTaxTypes.rejected, (state, action) => {
                state.invoiceTaxTypeLoading = false;
                state.invoiceTaxTypeError = action.payload ?? "Unknown error";
            })

            // GetStoreStartWith
            .addCase(fetchStoreStartWith.pending, (state) => {
                state.storeStartWithLoading = true;
                state.storeStartWithError = null;
            })
            .addCase(fetchStoreStartWith.fulfilled, (state, action) => {
                state.storeStartWithLoading = false;
                state.storeStartWithList = action.payload;
            })
            .addCase(fetchStoreStartWith.rejected, (state, action) => {
                state.storeStartWithLoading = false;
                state.storeStartWithError = action.payload ?? "Unknown error";
            })

            // GetAllSuppliers
            .addCase(fetchSuppliers.pending, (state) => {
                state.supplierLoading = true;
                state.supplierError = null;
            })
            .addCase(fetchSuppliers.fulfilled, (state, action) => {
                state.supplierLoading = false;
                state.supplierList = action.payload;
            })
            .addCase(fetchSuppliers.rejected, (state, action) => {
                state.supplierLoading = false;
                state.supplierError = action.payload ?? "Unknown error";
            })

            // GetAllAccHeadStartWith
            .addCase(fetchAccountHeads.pending, (state) => {
                state.accountHeadLoading = true;
                state.accountHeadError = null;
            })
            .addCase(fetchAccountHeads.fulfilled, (state, action) => {
                state.accountHeadLoading = false;
                state.accountHeadList = action.payload;
            })
            .addCase(fetchAccountHeads.rejected, (state, action) => {
                state.accountHeadLoading = false;
                state.accountHeadError = action.payload ?? "Unknown error";
            })

            // GetUserTableColumn
            .addCase(fetchUserTableColumn.pending, (state) => {
                state.userTableColumnLoading = true;
                state.userTableColumnError = null;
            })
            .addCase(fetchUserTableColumn.fulfilled, (state, action) => {
                state.userTableColumnLoading = false;
                state.userTableColumnList = action.payload;
            })
            .addCase(fetchUserTableColumn.rejected, (state, action) => {
                state.userTableColumnLoading = false;
                state.userTableColumnError = action.payload ?? "Unknown error";
            })

            // GetItemDetailsForOpeningStock
            .addCase(fetchOpeningStockItems.pending, (state) => {
                state.openingStockItemLoading = true;
                state.openingStockItemError = null;
            })
            .addCase(fetchOpeningStockItems.fulfilled, (state, action) => {
                state.openingStockItemLoading = false;
                state.openingStockItemList = action.payload;
            })
            .addCase(fetchOpeningStockItems.rejected, (state, action) => {
                state.openingStockItemLoading = false;
                state.openingStockItemError = action.payload ?? "Unknown error";
            })

            // GetItemDetailsWithTaxDetails
            .addCase(fetchItemTaxDetails.pending, (state) => {
                state.itemTaxDetailLoading = true;
                state.itemTaxDetailError = null;
            })
            .addCase(fetchItemTaxDetails.fulfilled, (state, action) => {
                state.itemTaxDetailLoading = false;
                state.itemTaxDetailList = action.payload;
            })
            .addCase(fetchItemTaxDetails.rejected, (state, action) => {
                state.itemTaxDetailLoading = false;
                state.itemTaxDetailError = action.payload ?? "Unknown error";
            })

            // GetSpecificationsOfSelectedItem
            .addCase(fetchItemSpecifications.pending, (state) => {
                state.itemSpecificationLoading = true;
                state.itemSpecificationError = null;
            })
            .addCase(fetchItemSpecifications.fulfilled, (state, action) => {
                state.itemSpecificationLoading = false;
                state.itemSpecificationList = action.payload;
            })
            .addCase(fetchItemSpecifications.rejected, (state, action) => {
                state.itemSpecificationLoading = false;
                state.itemSpecificationError = action.payload ?? "Unknown error";
            })

            // SaveLocalChanges
            .addCase(saveLocalPurchase.pending, (state) => {
                state.saveLocalPurchaseLoading = true;
                state.saveLocalPurchaseError = null;
            })
            .addCase(saveLocalPurchase.fulfilled, (state) => {
                state.saveLocalPurchaseLoading = false;
            })
            .addCase(saveLocalPurchase.rejected, (state, action) => {
                state.saveLocalPurchaseLoading = false;
                state.saveLocalPurchaseError = action.payload ?? "Unknown error";
            })

            // GetSelectedPurchase
            .addCase(fetchSelectedPurchase.pending, (state) => {
                state.selectedPurchaseLoading = true;
                state.selectedPurchaseError = null;
            })
            .addCase(fetchSelectedPurchase.fulfilled, (state, action) => {
                state.selectedPurchaseLoading = false;
                state.selectedPurchase = action.payload;
            })
            .addCase(fetchSelectedPurchase.rejected, (state, action) => {
                state.selectedPurchaseLoading = false;
                state.selectedPurchaseError = action.payload ?? "Unknown error";
            })

            // UpdateLocalChanges
            .addCase(updateLocalPurchase.pending, (state) => {
                state.updateLocalPurchaseLoading = true;
                state.updateLocalPurchaseError = null;
            })
            .addCase(updateLocalPurchase.fulfilled, (state) => {
                state.updateLocalPurchaseLoading = false;
            })
            .addCase(updateLocalPurchase.rejected, (state, action) => {
                state.updateLocalPurchaseLoading = false;
                state.updateLocalPurchaseError = action.payload ?? "Unknown error";
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    clearLocalPurchaseList,
    clearDocumentStartWith,
    clearPaymentTypes,
    clearGstTypes,
    clearDefaultStore,
    clearInvoiceTaxTypes,
    clearStoreStartWith,
    clearSuppliers,
    clearAccountHeads,
    clearUserTableColumn,
    clearOpeningStockItems,
    clearItemTaxDetails,
    clearItemSpecifications,
    clearSaveLocalPurchase,
    clearSelectedPurchase,
    clearUpdateLocalPurchase,
    resetLocalPurchase,
} = localPurchaseSlice.actions;

export default localPurchaseSlice.reducer;
