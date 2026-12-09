import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './components/auth/Login'
import Dashboard from './pages/Dashboard'
import MainLayout from './common/MainLayout'
import InventoryPage from './pages/Inventory'
import Accounts from './pages/Accounts'
import SettingsPage from './pages/Settings'
import UserPage from './pages/UserPage'
import PurchaseIndent from './pages/procurement/PurchaseIndent'
import { Toaster } from './components/ui/sonner'
import PurchaseOrder from './pages/procurement/PurchaseOrder'
import Purchase from './pages/procurement/Purchase'
import PurchaseReturn from './pages/procurement/PurchaseReturn'
import ServiceBill from './pages/procurement/ServiceBill'
import SalesQuotation from './pages/sales/SalesQuotation'
import SalesOrder from './pages/sales/SalesOrder'
import DeliveryNote from './pages/sales/DeliveryNote'
import SalesInvoice from './pages/sales/SalesInvoice'
import SalesReturn from './pages/sales/SalesReturn'
import RetailInvoice from './pages/sales/RetailInvoice'
import SalesServiceBill from './pages/sales/SalesServiceBill';
import OpeningStock from './pages/stock management/OpeningStock'
import PhysicalStock from './pages/stock management/Physicalstock'
import ItemTransferRequest from './pages/stock management/ItemTransferRequest'
import ItemTransferApproval from './pages/stock management/ItemTransferApproval'
import MaterialIssueDetail from './pages/stock management/MaterialIssueDetail'
import MaterialReceive from './pages/stock management/MaterialReceive'
import BarcodePrint from './pages/stock management/BarcodePrint'
import JournalVoucher from './pages/Accounts/Accounts-sub/General/JournalVoucher'
import ContraEntry from './pages/Accounts/Accounts-sub/General/ContraDetails'
import PaymentEntry from './pages/Accounts/Accounts-sub/General/Paymententry'
import ReceiptEntry from './pages/Accounts/Accounts-sub/General/ReceiptEntry'
import ChartOfAccounts from './pages/Accounts/Accounts-sub/General/ChartofAccounts'
import BankReconciliationPage from './pages/Accounts/Accounts-sub/Accounts-Tools/BankReconciliation'
import SupplierPaymentEntryPage from './pages/Accounts/Accounts-sub/Accounts-Tools/SupplierPaymentEntry'
import CustomerReceiptEntry from './pages/Accounts/Accounts-sub/Accounts-Tools/CustomerReceiptEntry'
import { TrialBalance } from './pages/Accounts/Reports/Trialbalance'
import ProfitAndLoss from './pages/Accounts/Reports/Profitandloss'
import BalanceSheet from './pages/Accounts/Reports/BalanceSheet'
import GoodsReceipt from './pages/procurement/Goodsreceipt'
import Organization from './pages/Settings/Organization'
import Branch from './pages/Settings/Branch'
import Financialyear from './pages/Settings/Finantialyear'
import CounterCash from './pages/Settings/Countercash'
import Currency from './pages/Settings/Currency'
import Bank from './pages/Settings/Bank'
import State from './pages/Settings/State'
import TaxCategory from './pages/Settings/Taxcategory'
import Party from './pages/Settings/Party'
import Document from './pages/Settings/Document'
import GeneralPreference from './pages/Settings/Generalpreference'
import Employee from './pages/Settings/Employee'
import GSTCategory from './pages/Settings/GSTCategory'
import PaymentTerms from './pages/Settings/Paymentterms'
import Country from './pages/Settings/Country'
import MachineRegistration from './pages/Settings/Machineregistration'
import Majorgroup from './pages/Settings/Majorgroup'
import Accountgroup from './pages/Settings/Accountgroup'
import { AccountHead } from './pages/Settings/Accounthead'
import Item from './pages/Settings/Item'
import Itemtype from './pages/Settings/Itemtype'
import BrandCompany from './pages/Settings/Brandcompany'
import ItemBrand from './pages/Settings/Itembrand'
import ItemUnit from './pages/Settings/Itemunit'
import UnitConverter from './pages/Settings/Unitconverter'
import StockType from './pages/Settings/Stocktype'
import ItemLocation from './pages/Settings/Itemlocation'
import Store from './pages/Settings/Store'
import Department from './pages/Settings/Department'
import Itemcategory from './pages/Settings/Itemcategory'
import Itemsubcategory from './pages/Settings/Itemsubcategory'
import Itemgroup from './pages/Settings/Itemgroup'
import Itemspecifications from './pages/Settings/Itemspecifications'
import Priceeditor from './pages/Settings/Priceeditor'
import User from './pages/User-details/User'
import UserRole from './pages/User-details/Userrole'
import UserDocument from './pages/User-details/Userdocument'
import UserStore from './pages/User-details/Userstore'
import UserPartyCategory from './pages/User-details/Userpartycategory'
import GeneralReport from './pages/User-details/Generalreport'
import Localpurchase from './pages/procurement/Localpurchase'
import AccountLedger from './pages/Accounts/Reports/Accountledger'
import Gstr2purchase from './pages/Accounts/GSTR-2/Gstr2puchase'
import Procurementreport from './pages/Reports/Procurementreport'
import SalesReport from './pages/Reports/Salesreport'
import Inventoryreports from './pages/Reports/Inventoryreports'
import ProcessOrder from './pages/Production/Processorder'
import Outpass from './pages/Production/Outpass'
import ServiceBillReturn from './pages/procurement/Servicebillreturn'
import VoucherView from './pages/Accounts/Reports/Voucherview'
import Daybook from './pages/Accounts/Reports/Daybook'
import Generalreport from './pages/Accounts/Reports/Generalreport'
import Accountgroupledger from './pages/Accounts/Reports/Accountgroupledger'
import Cashdaybankbooks from './pages/Accounts/Reports/Cashdaybankbooks'
import Accountgroupsummary from './pages/Accounts/Reports/Accountgroupsummary'
import ProfitabilityReport from './pages/Accounts/Reports/Profitabilityreport'
import MonthwiseProfitAndLoss from './pages/Accounts/Reports/Monthlyp&l'

const App = () => {
  return (
    <BrowserRouter>
      <Toaster />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/login" />} />

        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/Inventory" element={<InventoryPage />} />
          <Route path="/Accounts" element={<Accounts />} />
          <Route path="/Settings" element={<SettingsPage />} />
          <Route path="/user" element={<UserPage />} />
          <Route path="/Inventory/indentdetail" element={<PurchaseIndent />} />
          <Route path="/Inventory/purchase-order" element={<PurchaseOrder />} />
          <Route path="/Inventory/purchase" element={<Purchase />} />
          <Route path="/Inventory/local-purchase" element={<Localpurchase />} />
          <Route path="/Inventory/goods-receipt" element={<GoodsReceipt />} />
          <Route path="/Inventory/purchase-return" element={<PurchaseReturn />} />
          <Route path="/Inventory/service-bill" element={<ServiceBill />} />
          <Route path="/inventory/salesquotationdetail" element={<SalesQuotation />} />
          <Route path="/inventory/sales-order" element={<SalesOrder />} />
          <Route path="/inventory/delivery-note" element={<DeliveryNote />} />
          <Route path="/inventory/sales-invoice" element={<SalesInvoice />} />
          <Route path="/inventory/sales-return" element={<SalesReturn />} />
          <Route path="/inventory/retail-invoice" element={<RetailInvoice />} />
          <Route path="/inventory/sales/service-bill" element={<SalesServiceBill />} />
          <Route path="/inventory/stock-management/opening-stock" element={<OpeningStock />} />
          <Route path="/inventory/stock-management/physical-stock" element={<PhysicalStock />} />
          <Route path="/inventory/stock-management/item-transfer-request" element={<ItemTransferRequest />} />
          <Route path="/inventory/stock-management/item-transfer-approval" element={<ItemTransferApproval />} />
          <Route path="/inventory/stock-management/material-issue-detail" element={<MaterialIssueDetail />} />
          <Route path="/inventory/stock-management/material-receive" element={<MaterialReceive />} />
          <Route path="/inventory/stock-management/barcode-print" element={<BarcodePrint />} />
          <Route path="/Accounts/accounts/journal-voucher" element={<JournalVoucher />} />
          <Route path="/Accounts/accounts/contra-entry" element={<ContraEntry />} />
          <Route path="/Accounts/accounts/payment-entry" element={<PaymentEntry />} />
          <Route path="/Accounts/accounts/receipt-entry" element={<ReceiptEntry />} />
          <Route path="/Accounts/accounts/chart-account" element={<ChartOfAccounts />} />
          <Route path="/Accounts/accounts/bank-reconciliation" element={<BankReconciliationPage />} />
          <Route path="/Accounts/accounts/supplier-payment-entry" element={<SupplierPaymentEntryPage />} />
          <Route path="/Accounts/accounts/customer-receipt-entry" element={<CustomerReceiptEntry />} />
          <Route path="/Accounts/reports/account-ledger" element={<AccountLedger />} />
          <Route path="/Accounts/reports/trial-balance" element={<TrialBalance />} />
          <Route path="/Accounts/reports/profit-and-loss" element={<ProfitAndLoss />} />
          <Route path="/Accounts/reports/balance-sheet" element={<BalanceSheet />} />
          <Route path="/settings/organisation" element={<Organization />} />
          <Route path="/settings/branch" element={<Branch />} />
          <Route path="/settings/financial-year" element={<Financialyear />} />
          <Route path="/settings/counter-cash" element={<CounterCash />} />
          <Route path="/settings/currency" element={<Currency />} />
          <Route path="/settings/bank" element={<Bank />} />
          <Route path="/settings/state" element={<State />} />
          <Route path="/settings/tax-category" element={<TaxCategory />} />
          <Route path="/settings/party" element={<Party />} />
          <Route path="/settings/document" element={<Document />} />
          <Route path="/settings/general-preferences" element={<GeneralPreference />} />
          <Route path="/settings/employee" element={<Employee />} />
          <Route path="/settings/gst-category" element={<GSTCategory />} />
          <Route path="/settings/payment-terms" element={<PaymentTerms />} />
          <Route path="/settings/country" element={<Country />} />
          <Route path="/settings/machine-registration" element={<MachineRegistration />} />
          <Route path="/settings/account-major-group" element={<Majorgroup />} />
          <Route path="/settings/account-group" element={<Accountgroup />} />
          <Route path="/settings/account-head" element={<AccountHead />} />
          <Route path="/settings/item" element={<Item />} />
          <Route path="/settings/type" element={<Itemtype />} />
          <Route path="/settings/brand-company" element={<BrandCompany />} />
          <Route path="/settings/brand" element={<ItemBrand />} />
          <Route path="/settings/unit" element={<ItemUnit />} />
          <Route path="/settings/unit-converter" element={<UnitConverter />} />
          <Route path="/settings/stock-type" element={<StockType />} />
          <Route path="/settings/location" element={<ItemLocation />} /> 
          <Route path="/settings/store" element={<Store />} />
          <Route path="/settings/department" element={<Department />} />
          <Route path="/settings/category" element={<Itemcategory />} />
          <Route path="/settings/sub-category" element={<Itemsubcategory />} />
          <Route path="/settings/item-group" element={<Itemgroup />} />
          <Route path="/settings/item-specifications" element={<Itemspecifications />} />
          <Route path="/settings/price-editor" element={<Priceeditor />} />
          <Route path="/users/user" element={<User />} />
          <Route path="/users/user-roles" element={<UserRole />} />
          <Route path="/users/user-document" element={<UserDocument />} />
          <Route path="/users/user-store" element={<UserStore />} />
          <Route path="/users/user-party-category" element={<UserPartyCategory />} />
          <Route path="/users/general-report" element={<GeneralReport />} />
          <Route path="/Accounts/gstr2/purchase" element={<Gstr2purchase />} />
          <Route path="/inventory/reports/procurement/general-report" element={<Procurementreport />} />
          <Route path="/inventory/reports/sales/general-report" element={<SalesReport />} />
          <Route path="/inventory/reports/inventory/general-report" element={<Inventoryreports />} />  
          <Route path="/inventory/production/process-order" element={<ProcessOrder />} />
          <Route path="/inventory/production/outpass" element={<Outpass />} /> 
          <Route path="/Inventory/service-bill-return" element={<ServiceBillReturn />} />
          <Route path="/Accounts/reports/voucher-view" element={<VoucherView />} />
          <Route path="/Accounts/reports/day-book" element={<Daybook />} />
          <Route path="/Accounts/reports/general-report" element={<Generalreport />} />
          <Route path="/Accounts/reports/account-group-ledger" element={<Accountgroupledger />} />
          <Route path="/Accounts/reports/cash-day-bank-books" element={<Cashdaybankbooks />} />
          <Route path="/Accounts/reports/account-group-summary" element={<Accountgroupsummary />} />
          <Route path="/Accounts/reports/profitability-report" element={<ProfitabilityReport />} />
          <Route path="/Accounts/reports/monthly-p-and-l" element={<MonthwiseProfitAndLoss />} />
        </Route>

        {/* 404 Route */}
        <Route path="*" element={<div>Page Not Found</div>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App