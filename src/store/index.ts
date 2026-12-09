import { configureStore } from '@reduxjs/toolkit';
import type { Reducer } from 'redux';
import authReducer from './features/auth/authSlice';
import procurementReducer from './features/inventory/procurement/procurementSlice';
import purchaseOrderReducer from './features/inventory/procurement/purchaseOrderSlice';
import purchaseReducer from './features/inventory/procurement/purchaseSlice';
import purchaseReturnReducer from './features/inventory/procurement/purchaseReturnSlice';
import ServiceBillReducer from './features/inventory/procurement/serviceBillSlice';
import SalesQuotationReducer from './features/inventory/sales/salesQuotationSlice';
import SalesOrderReducer from './features/inventory/sales/salesOrder';
import DeliveryNoteReducer from './features/inventory/sales/deliveryNoteSlice';
import SalesInvoiceReducer from './features/inventory/sales/salesInvoiceSlice';
import SalesReturnReducer from './features/inventory/sales/salesReturnSlice';
import RetailInvoiceReducer from './features/inventory/sales/retailInvoiceSlice';
import SalesServiceBillReducer from './features/inventory/sales/salesServiceBillSlice';
import PhysicalStockReducer from './features/inventory/stockManagement/physicalStockSlice';
import ItemTransferRequestReducer from './features/inventory/stockManagement/itemTransferRequestSlice';
import itemTransferApprovalReducer from './features/inventory/stockManagement/itemTransferApprovalSlice';
import materialIssueDetailReducer from './features/inventory/stockManagement/materialIssueDetailSlice';
import journalVoucherReducer from './features/Accounts/accounts/journalVoucherSlice';
import contraEntryReducer from './features/Accounts/accounts/contraEntrySlice';
import paymentVoucherReducer from './features/Accounts/accounts/paymentVoucherSlice';
import receiptVoucherReducer from './features/Accounts/accounts/receiptVoucherSlice';
import chartAccountReducer from './features/Accounts/accounts/chartAccountsSlice';
import supplierPaymentReducer from './features/Accounts/accounts/SupplierpaymentSlice';
import customerReceiptReducer from './features/Accounts/accounts/CustomerreceiptSlice';
import trialBalanceReducer from './features/Accounts/reports/trialbalanceSlice';
import profitAndLossReducer from './features/Accounts/reports/profitandlossSlice';
import balanceSheetReducer from './features/Accounts/reports/balanceSheetSlice';
import goodsReceiptReducer from './features/inventory/procurement/goodsreceiptSlice';
import organizationReducer from './features/settings/organizationSlice';
import branchReducer from './features/settings/branchSlice';
import financialYearReducer from './features/settings/financialyearSlice';
import currencyReducer from './features/settings/currencySlice'; 
import bankReducer from './features/settings/bankSlice';
import stateReducer from './features/settings/stateSlice'; 
import taxCategoryReducer from './features/settings/taxcategorySlice';
import partyReducer from './features/settings/systemsetup/partySlice';
import documentReducer from './features/settings/systemsetup/documentSlice';
import generalPreferenceReducer from './features/settings/systemsetup/generalpreferenceSlice';
import employeeReducer from './features/settings/systemsetup/employeeSlice';
import gstCategoryReducer from './features/settings/systemsetup/gstcategorySlice';
import paymentTermsReducer from './features/settings/systemsetup/paymenttermsSlice';
import countryReducer from './features/settings/systemsetup/countrySlice';
import machineRegistrationReducer from './features/settings/systemsetup/machineregistrationSlice';
import accountGroupReducer from './features/settings/financialsetup/accountgroupSlice';
import accountHeadReducer from './features/settings/financialsetup/accountheadSlice';
import itemReducer from './features/settings/inventorysetup/itemSlice';
import itemTypeReducer from './features/settings/inventorysetup/itemtypeSlice';
import brandCompanyReducer from './features/settings/inventorysetup/brandcompanySlice';
import itemBrandReducer from './features/settings/inventorysetup/itembrandSlice';
import itemUnitReducer from './features/settings/inventorysetup/itemunitSlice';
import unitConverterReducer from './features/settings/inventorysetup/unitconverterSlice';
import stockTypeReducer from './features/settings/inventorysetup/stocktypeSlice';
import itemLocationReducer from './features/settings/inventorysetup/itemlocationSlice';
import storeReducer from './features/settings/inventorysetup/storeSlice';
import departmentReducer from './features/settings/inventorysetup/departmentSlice';
import itemCategoryReducer from './features/settings/inventorysetup/itemcategorySlice';
import itemSubCategoryReducer from './features/settings/inventorysetup/itemsubcategorySlice';
import itemGroupReducer from './features/settings/inventorysetup/itemgroupSlice';
import itemSpecificationReducer from './features/settings/inventorysetup/itemspecificationSlice';
import priceEditorReducer from './features/settings/inventorysetup/priceeditorSlice';
import userReducer from './features/user-details/userSlice';
import userRoleReducer from './features/user-details/userroleSlice';
import userDocumentReducer from './features/user-details/userdocumentSlice';
import userStoreReducer from './features/user-details/userstoreSlice';
import userPartyCategoryReducer from './features/user-details/userpartycategorySlice';
import generalReportReducer from './features/user-details/generalreportSlice';
import LocalpurchaseReducer from './features/inventory/procurement/localpurchaseSlice';
import barcodePrintReducer from './features/inventory/stockManagement/barcodeprintSlice';
import gstr2PurchaseReducer from './features/Accounts/gstr2/gstr2purchaseSlice';
import procurementReportReducer from './features/inventory/reports/procurementreportSlice';
import salesReportReducer from './features/inventory/reports/salesreportSlice';
import inventoryReportReducer from './features/inventory/reports/inventoryreportSlice';
import openingStockReducer from './features/inventory/stockManagement/openingstockSlice'; 
import ServiceBillReturnReducer from './features/inventory/procurement/servicebillreturnSlice';
import accountLedgerReducer from './features/Accounts/reports/accountledgerSlice';
import voucherViewReducer from './features/Accounts/reports/voucherviewSlice';
import daybookReducer from './features/Accounts/reports/daybookSlice';
import accountGroupLedgerReducer from './features/Accounts/reports/accountgroupledgerSlice';
import cashDayBankBooksReducer from './features/Accounts/reports/cashdaybankbookSlice';
import accountGroupSummaryReducer from './features/Accounts/reports/accountgroupsummarySlice';
import profitabilityReportReducer from './features/Accounts/reports/profitabilityreportSlice';
import monthlyProfitAndLossReducer from './features/Accounts/reports/monthlyp&lSlice';
import counterCashReducer from './features/settings/countercashSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    procurement: procurementReducer,
    purchaseOrder: purchaseOrderReducer,
    purchase: purchaseReducer,
    purchaseReturn: purchaseReturnReducer,
    serviceBill: ServiceBillReducer,
    salesQuotation: SalesQuotationReducer,
    salesOrder: SalesOrderReducer,
    deliveryNote: DeliveryNoteReducer,
    salesInvoice: SalesInvoiceReducer,
    salesReturn: SalesReturnReducer,
    retailInvoice: RetailInvoiceReducer,
    salesServiceBill: SalesServiceBillReducer,
    physicalStock: PhysicalStockReducer,
    itemTransferRequest: ItemTransferRequestReducer,
    itemTransferApproval: itemTransferApprovalReducer,
    materialIssueDetail: materialIssueDetailReducer,
    journalVoucher: journalVoucherReducer,
    contraEntry: contraEntryReducer,
    paymentVoucher: paymentVoucherReducer,
    receiptVoucher: receiptVoucherReducer,
    chartAccount: chartAccountReducer,
    supplierPayment: supplierPaymentReducer,
    customerReceipt: customerReceiptReducer,
    trialBalance: trialBalanceReducer, 
    profitAndLoss: profitAndLossReducer,
    balanceSheet: balanceSheetReducer,
    goodsReceipt: goodsReceiptReducer,
    organization: organizationReducer,
    branch: branchReducer,
    financialYear: financialYearReducer,
    currency: currencyReducer,
    bank: bankReducer,
    state: stateReducer,
    taxCategory: taxCategoryReducer, 
    party: partyReducer,
    document: documentReducer,
    generalPreference: generalPreferenceReducer, 
    employee: employeeReducer,
    gstCategory: gstCategoryReducer as Reducer<any>,
    paymentTerms: paymentTermsReducer as Reducer<any>,
    country: countryReducer as Reducer<any>,
    machineRegistration: machineRegistrationReducer as Reducer<any>, 
    accountGroup: accountGroupReducer as Reducer<any>,
    accountHead: accountHeadReducer as Reducer<any>,
    item: itemReducer as Reducer<any>,
    itemType: itemTypeReducer as Reducer<any>,
    brandCompany: brandCompanyReducer as Reducer<any>,
    itemBrand: itemBrandReducer as Reducer<any>,
    itemUnit: itemUnitReducer as Reducer<any>,
    unitConverter: unitConverterReducer as Reducer<any>,
    stockType: stockTypeReducer as Reducer<any>,
    itemLocation: itemLocationReducer as Reducer<any>,
    store: storeReducer as Reducer<any>,
    department: departmentReducer as Reducer<any>,
    itemCategory: itemCategoryReducer as Reducer<any>,
    itemSubCategory: itemSubCategoryReducer as Reducer<any>,
    itemGroup: itemGroupReducer as Reducer<any>,
    itemSpecification: itemSpecificationReducer as Reducer<any>, 
    priceEditor: priceEditorReducer as Reducer<any>,
    user: userReducer as Reducer<any>,
    userRole: userRoleReducer as Reducer<any>,
    userDocument: userDocumentReducer as Reducer<any>,
    userStore: userStoreReducer as Reducer<any>,
    userPartyCategory: userPartyCategoryReducer as Reducer<any>,
    generalReport: generalReportReducer as Reducer<any>,
    localPurchase: LocalpurchaseReducer as Reducer<any>,
    barcodePrint: barcodePrintReducer as Reducer<any>,
    gstr2Purchase: gstr2PurchaseReducer as Reducer<any>,
    procurementReport: procurementReportReducer as Reducer<any>,
    salesReport: salesReportReducer as Reducer<any>,
    inventoryReport: inventoryReportReducer as Reducer<any>,
    openingStock: openingStockReducer as Reducer<any>,
    serviceBillReturn: ServiceBillReturnReducer as Reducer<any>,
    accountLedger: accountLedgerReducer as Reducer<any>,
    voucherView: voucherViewReducer as Reducer<any>,
    daybook: daybookReducer as Reducer<any>,
    accountGroupLedger: accountGroupLedgerReducer as Reducer<any>,
    cashDayBankBooks: cashDayBankBooksReducer as Reducer<any>,
    accountGroupSummary: accountGroupSummaryReducer as Reducer<any>,
    profitabilityReport: profitabilityReportReducer as Reducer<any>,
    monthlyProfitAndLoss: monthlyProfitAndLossReducer as Reducer<any>,
    counterCash: counterCashReducer as Reducer<any>,
  },
}); 

// TypeScript helpers
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
