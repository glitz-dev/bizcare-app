import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { RootState } from "@/store";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PaymentType {
    PaymentTypeID: number;
    PaymentTypeName: string;
}

export interface DefaultStore {
    StoreID: number;
    StoreName: string;
}

export interface Supplier {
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
    PartyCreditLimitDays: number;
    GSTPayableHeadID: number | null;
    HeadName: string | null;
    IsLocal: boolean;
    TaxPayerTypeID: number;
    TaxPayerType: string;
}

// Service bills available for return, by supplier (GetServiceBillDetailsForReturnBySupplierID)
export interface ServiceBillForReturnItem {
    PurchaseID: number;
    InvoiceNo: string;
    InvoiceDate: string;
    firstDescr: string | null;
    secondDescr: string | null;
}

// Line item of the selected purchase (LstPurchaseDetails)
export interface PurchaseDetailItem {
    PurchaseID: number;
    PurchaseMasterID: number;
    PurchaseM: unknown | null;
    OrderDetailID: number | null;
    PurchaseOrderT: unknown | null;
    ReceiptDetailID: number | null;
    GoodsReceiptT: unknown | null;
    ItemID: number;
    ItemM: unknown | null;
    ItemDescription: string | null;
    BatchID: number | null;
    ItemBatchM: unknown | null;
    BatchNo: string | null;
    Quantity: number;
    PurchaseRate: number;
    UnitMultiplier: number;
    SalesRate: number;
    MRP: number;
    Free: number;
    DiscountPercentage: number;
    DiscountAmount: number;
    TaxOnMRP: boolean;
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
    TDSAmt: number | null;
    TDSPer: number | null;
    TaxID: number | null;
    AccTaxM: unknown | null;
    TaxPercentage: number;
    TaxRate: number;
    ServiceTaxID: number | null;
    ServiceTax: string | null;
    ServiceTaxPercentage: number | null;
    Amount: number;
    SalesMargin: number;
    NetPRate: number;
    PurchaseUnitID: number;
    SalesUnitID: number;
    WsRate: number;
    BarCode: string | null;
    StockInLedgerID: number | null;
    StockLedger: unknown | null;
    StockInID: number | null;
    ItemStock: unknown | null;
    Returned: boolean;
    ReturnQty: number;
    CompanyID: number;
    BranchID: number;
    FinYearID: number;
    Status: boolean;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    PurTGuid: string;
    BillQty: number | null;
    BillUnitID: number | null;
    InpassTID: number | null;
    InpassMID: number | null;
    SpecID: number | null;
    CreditOrDebit: number;
    ServiceBillID: number | null;
    Area: string | null;
    PurchaseDate: string;
    ItemName: string;
    ItemCode: string;
    Label: string | null;
    StockTypeID: number;
    StoreID: number;
    BatchName: string | null;
    OldPurchaseRate: number;
    OldSalesRate: number;
    OldMRP: number;
    OldBatchName: string | null;
    OldManDate: string | null;
    OldExpDate: string | null;
    SalesMarginPer: number | null;
    TDSApplicableOn: number;
    ManufactureDate: string | null;
    ExpiaryDate: string | null;
    IndentDetailID: number | null;
    OrderMasterID: number | null;
    OrderedQty: number | null;
    Spec: string | null;
    SizeName: string | null;
    DesignName: string | null;
    BillUnit: string | null;
    ItemUnitName: string;
    ExactStockCheck: boolean;
    HeadID: number;
    CreditOrDebitName: string;
    GstCategoryDesc: string | null;
    InPassNo: string | null;
    QCApprove: boolean;
    SalesInvoiceNo: boolean;
    colDisabled: unknown | null;
    PurchaseUnitMutltiplier: number;
    PurchaseUnit: string | null;
}

// Selected purchase / service bill (GetSelectedPurchase)
export interface SelectedPurchase {
    PurchaseID: number;
    InvoiceNo: string;
    SalesPurchaseNo: string;
    InvoiceDate: string;
    SupInvoiceNo: string;
    SupInvoiceDate: string | null;
    SupInvoiceAmt: number | null;
    InvoiceTypeID: number;
    DebitHeadID: number | null;
    OrderID: number | null;
    PurchaseOrderM: unknown | null;
    GoodsReceiptID: number | null;
    GoodsReceiptM: unknown | null;
    SupplierID: number;
    PartyMasterM: unknown | null;
    AgentID: number | null;
    AgentPartyMasterM: unknown | null;
    BankID: number | null;
    AccBankM: unknown | null;
    StoreID: number | null;
    StoreM: unknown | null;
    DocumentID: number;
    GSTTypeID: number;
    GSTTypeM: unknown | null;
    DDNumber: string | null;
    DDCancelDate: string | null;
    ChequeDate: string | null;
    TotalQuantity: number;
    DiscountAmount: number | null;
    BillwiseDiscountPer: number | null;
    BillwiseDiscountAmt: number | null;
    InvoiceTaxTypeID: number;
    TotalSGSTAmt: number | null;
    TotalCGSTAmt: number | null;
    TotalIGSTAmt: number | null;
    TotalUTGSTAmt: number | null;
    TotalCESSAmt: number | null;
    TotalVATAmount: number;
    TotalTDSAmt: number;
    TotalCSTAmount: number | null;
    TotalServiceTaxAmount: number | null;
    GrossAmount: number;
    TotalDiscount: number | null;
    TotalTax: number | null;
    OtherAdditionalAmount: number | null;
    OtherDeductionAmount: number | null;
    RoundOffAmount: number;
    NetAmount: number;
    DiscTransID: number | null;
    AccDiscTransT: unknown | null;
    RoundOffTransID: number | null;
    AccRoundTransT: unknown | null;
    Returned: boolean;
    Verified: boolean;
    VerifiedUserID: number | null;
    VerifiedDate: string | null;
    Cancelled: boolean;
    CancelledUserID: number | null;
    CancelledDate: string | null;
    Settled: boolean;
    SettledAmount: number | null;
    Remarks: string;
    CompanyID: number;
    BranchID: number;
    FinYearID: number;
    Status: boolean;
    UserID: number;
    EntryDate: string;
    ModifiedUserID: number | null;
    ModifiedDate: string | null;
    PurMGuid: string;
    PODocID: number | null;
    CurrencyExchRate: number;
    InpassNo: string | null;
    CurrencyID: number;
    TDSHeadID: number | null;
    TDSPer: number | null;
    TDSApplicableOn: number | null;
    GstReverse: boolean;
    TDSPaidStatus: boolean | null;
    TdsSplitInPer: number | null;
    TotalTCSAmt: number | null;
    TCSHeadID: number | null;
    TCSPer: number | null;
    TCSApplicableOn: number | null;
    TCSPaidStatus: boolean | null;
    BillPurchaseDate: string | null;
    MsgSent: boolean;
    TaxInTDS: boolean;
    LstPurchaseDetails: PurchaseDetailItem[];
    LstPurchaseAddTax: unknown[] | null;
    LstPurchaseAdditionalDetails: unknown[];
    LstSalesPurchaseDetail: unknown[];
    LstPurchaseTaxSummaryT: unknown[] | null;
    VoucherTypeID: number;
    SupplierName: string;
    GrossTotal: number | null;
    PreTotal: number | null;
    DueDate: string | null;
    PaymentTypeID: number;
    AgainstDocumentName: string | null;
    PaymentTypeName: string;
    StoreName: string | null;
    IndentID: number | null;
    OrderNo: string | null;
    InvoiceTaxType: string;
    BankName: string | null;
    userDetails: unknown | null;
    currencyInfo: string;
    Approve: string | null;
    ApprovedDate: string | null;
    ApprovedBy: string | null;
    PartyCreditLimitAmt: number;
    PartyCreditLimitDays: number;
    DebitHeadName: string | null;
    DocumentName: string;
    TDSHeadName: string | null;
    TCSHeadName: string | null;
    IsGST: boolean;
    DisApprovedDate: string | null;
    DisApprovedBy: string | null;
    GSTPayableHeadID: number;
    HeadName: string | null;
    DisapproveRemark: string | null;
    DocumentTypeName: string | null;
    TaxMasterID: number;
    DrAmount: number;
    CrAmount: number;
    DisplayDocName: string | null;
    GSTType: string | null;
    Currency: string;
}

export interface ServerResponse<T> {
    Server: {
        Success: boolean;
        Message: string;
        MessageId: string | null;
        Data: T;
        Id?: number;
        Info?: any;
        Approve?: any;
    };
}

// ─── Param Types ──────────────────────────────────────────────────────────────

export interface FetchPaymentTypeStartWithParams {
    startWith?: string;
    companyId?: number;
    finYearId?: number;
}

export interface FetchDefaultStoreParams {
    companyId?: number;
    finYearId?: number;
}

export interface FetchSuppliersParams {
    startWith?: string;
    companyId?: number;
    finYearId?: number;
}

export interface FetchServiceBillsForReturnParams {
    supplierID: number;
    searchStr?: string;
    companyId?: number;
    finYearId?: number;
}

export interface FetchSelectedPurchaseParams {
    purchaseID: number;
    companyId?: number;
    finYearId?: number;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface ServiceBillReturnState {
    // Payment Type
    paymentTypeList: PaymentType[];
    selectedPaymentType: PaymentType | null;
    paymentTypeLoading: boolean;
    paymentTypeError: string | null;

    // Default Store
    defaultStoreList: DefaultStore[];
    selectedStore: DefaultStore | null;
    defaultStoreLoading: boolean;
    defaultStoreError: string | null;

    // Supplier
    supplierList: Supplier[];
    selectedSupplier: Supplier | null;
    supplierLoading: boolean;
    supplierError: string | null;

    // Service bills available for return (by supplier)
    serviceBillForReturnList: ServiceBillForReturnItem[];
    selectedServiceBillForReturn: ServiceBillForReturnItem | null;
    serviceBillForReturnLoading: boolean;
    serviceBillForReturnError: string | null;

    // Selected purchase (service bill) details
    selectedPurchase: SelectedPurchase | null;
    selectedPurchaseLoading: boolean;
    selectedPurchaseError: string | null;
}

// ─── Initial State ────────────────────────────────────────────────────────────

const initialState: ServiceBillReturnState = {
    paymentTypeList: [],
    selectedPaymentType: null,
    paymentTypeLoading: false,
    paymentTypeError: null,

    defaultStoreList: [],
    selectedStore: null,
    defaultStoreLoading: false,
    defaultStoreError: null,

    supplierList: [],
    selectedSupplier: null,
    supplierLoading: false,
    supplierError: null,

    serviceBillForReturnList: [],
    selectedServiceBillForReturn: null,
    serviceBillForReturnLoading: false,
    serviceBillForReturnError: null,

    selectedPurchase: null,
    selectedPurchaseLoading: false,
    selectedPurchaseError: null,
};

// ─── Helper ───────────────────────────────────────────────────────────────────

const getCleanToken = (state: RootState): string | null => {
    let token = state.auth.userData?.token || localStorage.getItem("token");
    if (!token) return null;
    token = token.replace(/^Bearer\s+/i, "").trim();
    return token;
};

// ─── Thunks ───────────────────────────────────────────────────────────────────

export const fetchPaymentTypeStartWith = createAsyncThunk<
    PaymentType[],
    FetchPaymentTypeStartWithParams | void,
    { state: RootState; rejectValue: string }
>(
    "serviceBillReturn/fetchPaymentTypeStartWith",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;

        try {
            const url = new URL("https://erp.glitzit.com/service/api/PaymentType/GetPaymentTypeStartWith");
            url.searchParams.set("startWith", startWith);

            const response = await fetch(url.toString(), {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: PaymentType[] = await response.json();
            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const fetchDefaultStore = createAsyncThunk<
    DefaultStore[],
    FetchDefaultStoreParams | void,
    { state: RootState; rejectValue: string }
>(
    "serviceBillReturn/fetchDefaultStore",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;

        try {
            const url = new URL("https://erp.glitzit.com/service/api/Store/GetDefaultStore");

            const response = await fetch(url.toString(), {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: DefaultStore[] = await response.json();
            return json;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const fetchAllSuppliers = createAsyncThunk<
    Supplier[],
    FetchSuppliersParams | void,
    { state: RootState; rejectValue: string }
>(
    "serviceBillReturn/fetchAllSuppliers",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const startWith = params?.startWith ?? "";
        const companyId = params?.companyId ?? 1;
        const finYearId = params?.finYearId ?? 2;

        try {
            const url = new URL("https://erp.glitzit.com/service/api/Party/GetAllSuppliers");
            url.searchParams.set("startWith", startWith);

            const response = await fetch(url.toString(), {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerResponse<Supplier[]> = await response.json();

            if (!json.Server?.Success) {
                return rejectWithValue(json.Server?.Message || "Failed to fetch suppliers");
            }

            return json.Server.Data;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const fetchServiceBillsForReturn = createAsyncThunk<
    ServiceBillForReturnItem[],
    FetchServiceBillsForReturnParams,
    { state: RootState; rejectValue: string }
>(
    "serviceBillReturn/fetchServiceBillsForReturn",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const searchStr = params.searchStr ?? "";
        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const url = new URL("https://erp.glitzit.com/service/api/PurchaseReturn/GetServiceBillDetailsForReturnBySupplierID");
            url.searchParams.set("SupplierID", String(params.supplierID));
            url.searchParams.set("searchStr", searchStr);

            const response = await fetch(url.toString(), {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerResponse<ServiceBillForReturnItem[]> = await response.json();

            if (!json.Server?.Success) {
                return rejectWithValue(json.Server?.Message || "Failed to fetch service bills for return");
            }

            return json.Server.Data;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

export const fetchSelectedPurchase = createAsyncThunk<
    SelectedPurchase,
    FetchSelectedPurchaseParams,
    { state: RootState; rejectValue: string }
>(
    "serviceBillReturn/fetchSelectedPurchase",
    async (params, { rejectWithValue, getState }) => {
        const token = getCleanToken(getState());
        if (!token) return rejectWithValue("No authentication token found. Please login again.");

        const companyId = params.companyId ?? 1;
        const finYearId = params.finYearId ?? 2;

        try {
            const url = new URL("https://erp.glitzit.com/service/api/Purchase/GetSelectedPurchase");
            url.searchParams.set("PurchaseID", String(params.purchaseID));

            const response = await fetch(url.toString(), {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                    "x-company-id": String(companyId),
                    "x-finyear-id": String(finYearId),
                },
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json: ServerResponse<SelectedPurchase> = await response.json();

            if (!json.Server?.Success) {
                return rejectWithValue(json.Server?.Message || "Failed to fetch selected purchase");
            }

            return json.Server.Data;
        } catch (err: unknown) {
            return rejectWithValue(err instanceof Error ? err.message : "Network error");
        }
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const serviceBillReturnSlice = createSlice({
    name: "serviceBillReturn",
    initialState,
    reducers: {
        setSelectedPaymentType(state, action: PayloadAction<PaymentType | null>) {
            state.selectedPaymentType = action.payload;
        },
        clearPaymentTypeList(state) {
            state.paymentTypeList = [];
            state.paymentTypeError = null;
        },
        setSelectedStore(state, action: PayloadAction<DefaultStore | null>) {
            state.selectedStore = action.payload;
        },
        clearDefaultStoreList(state) {
            state.defaultStoreList = [];
            state.defaultStoreError = null;
        },
        setSelectedSupplier(state, action: PayloadAction<Supplier | null>) {
            state.selectedSupplier = action.payload;
        },
        clearSupplierList(state) {
            state.supplierList = [];
            state.supplierError = null;
        },
        setSelectedServiceBillForReturn(state, action: PayloadAction<ServiceBillForReturnItem | null>) {
            state.selectedServiceBillForReturn = action.payload;
        },
        clearServiceBillForReturnList(state) {
            state.serviceBillForReturnList = [];
            state.serviceBillForReturnError = null;
        },
        clearSelectedPurchase(state) {
            state.selectedPurchase = null;
            state.selectedPurchaseError = null;
        },
        resetServiceBillReturn() {
            return initialState;
        },
    },
    extraReducers: (builder) => {
        builder
            // Payment Type
            .addCase(fetchPaymentTypeStartWith.pending, (state) => {
                state.paymentTypeLoading = true;
                state.paymentTypeError = null;
            })
            .addCase(fetchPaymentTypeStartWith.fulfilled, (state, action) => {
                state.paymentTypeLoading = false;
                state.paymentTypeList = action.payload;
                if (!state.selectedPaymentType && action.payload.length > 0) {
                    state.selectedPaymentType = action.payload[0];
                }
            })
            .addCase(fetchPaymentTypeStartWith.rejected, (state, action) => {
                state.paymentTypeLoading = false;
                state.paymentTypeError = action.payload ?? "Unknown error";
            })

            // Default Store
            .addCase(fetchDefaultStore.pending, (state) => {
                state.defaultStoreLoading = true;
                state.defaultStoreError = null;
            })
            .addCase(fetchDefaultStore.fulfilled, (state, action) => {
                state.defaultStoreLoading = false;
                state.defaultStoreList = action.payload;
                if (!state.selectedStore && action.payload.length > 0) {
                    state.selectedStore = action.payload[0];
                }
            })
            .addCase(fetchDefaultStore.rejected, (state, action) => {
                state.defaultStoreLoading = false;
                state.defaultStoreError = action.payload ?? "Unknown error";
            })

            // Suppliers
            .addCase(fetchAllSuppliers.pending, (state) => {
                state.supplierLoading = true;
                state.supplierError = null;
            })
            .addCase(fetchAllSuppliers.fulfilled, (state, action) => {
                state.supplierLoading = false;
                state.supplierList = action.payload;
            })
            .addCase(fetchAllSuppliers.rejected, (state, action) => {
                state.supplierLoading = false;
                state.supplierError = action.payload ?? "Unknown error";
            })

            // Service Bills For Return (by supplier)
            .addCase(fetchServiceBillsForReturn.pending, (state) => {
                state.serviceBillForReturnLoading = true;
                state.serviceBillForReturnError = null;
            })
            .addCase(fetchServiceBillsForReturn.fulfilled, (state, action) => {
                state.serviceBillForReturnLoading = false;
                state.serviceBillForReturnList = action.payload;
            })
            .addCase(fetchServiceBillsForReturn.rejected, (state, action) => {
                state.serviceBillForReturnLoading = false;
                state.serviceBillForReturnError = action.payload ?? "Unknown error";
            })

            // Selected Purchase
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
            });
    },
});

// ─── Actions & Reducer ────────────────────────────────────────────────────────

export const {
    setSelectedPaymentType,
    clearPaymentTypeList,
    setSelectedStore,
    clearDefaultStoreList,
    setSelectedSupplier,
    clearSupplierList,
    setSelectedServiceBillForReturn,
    clearServiceBillForReturnList,
    clearSelectedPurchase,
    resetServiceBillReturn,
} = serviceBillReturnSlice.actions;

export default serviceBillReturnSlice.reducer;
