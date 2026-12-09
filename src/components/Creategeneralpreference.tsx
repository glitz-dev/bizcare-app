"use client";

import { useMemo, useState } from "react";
import {
  Boxes,
  PackageX,
  Wrench,
  Truck,
  Layers,
  AlertTriangle,
  CalendarClock,
  Percent,
  Star,
  Gift,
  Landmark,
  Building2,
  Check,
  ChevronsUpDown,
  X,
  Save,
  SlidersHorizontal,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchStockTypeStartWith,
  fetchItemTypeStartWith,
  fetchAccHeadStartWith,
} from "../store/features/settings/systemsetup/generalpreferenceSlice";

// ⚠️ adjust this path if your PageHeader lives elsewhere
import { PageHeader } from "../common/PageHeader";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

// ─── Shared style tokens (mirrors Createbank.tsx) ───────────────────────────
const fieldInputCls =
  "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark]";
const comboTriggerCls =
  "flex items-center gap-2 h-9 px-3 text-[13px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg transition-all outline-none text-left cursor-pointer select-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400";
const labelCls =
  "flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const labelIconCls = "text-[#004687] dark:text-blue-400";
const sectionCls =
  "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm";
const sectionHeaderCls =
  "px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center gap-2";
const sectionBodyCls = "px-5 pt-5 pb-5";

const tableWrapCls =
  "overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800";
const theadRowCls =
  "bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30";
const thCls =
  "py-2.5 px-3 font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide whitespace-nowrap";
const rowCls =
  "border-t border-slate-100 dark:border-slate-800 transition-colors odd:bg-white even:bg-slate-50/40 dark:odd:bg-slate-900 dark:even:bg-slate-800/50 hover:bg-sky-50/30 dark:hover:bg-blue-900/30";

function RowNumber({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-900/30 text-[10px] font-bold text-[#004687] dark:text-blue-400">
      {n}
    </span>
  );
}

// ─── Shared labeled-field wrapper ──────────────────────────────────────────
function FieldShell({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelCls}>
        <span className={labelIconCls}>{icon}</span>
        {label}
      </label>
      {children}
    </div>
  );
}

interface SelectItem {
  id: string;
  label: string;
}

// ─── Static-list searchable select (also used for API-backed dropdowns) ───
function StaticSelect({
  displayValue,
  onSelect,
  onClear,
  placeholder,
  items,
  onOpen,
  loading,
}: {
  displayValue: string;
  onSelect: (item: SelectItem) => void;
  onClear: () => void;
  placeholder: string;
  items: SelectItem[];
  /** Called the moment the dropdown opens — use to lazily fetch options. */
  onOpen?: () => void;
  /** Shows a loading state in place of the empty-results message. */
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);

  function handleOpenChange(next: boolean) {
    if (next) onOpen?.();
    setOpen(next);
  }

  return (
    <div className="relative">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            role="combobox"
            aria-expanded={open}
            className={cn(
              comboTriggerCls,
              "w-full justify-between pr-2",
              open && "ring-2 ring-sky-500/30 border-sky-400"
            )}
          >
            <span
              className={cn(
                "truncate",
                displayValue
                  ? "text-slate-700 dark:text-slate-200"
                  : "text-slate-300 dark:text-slate-500"
              )}
            >
              {displayValue || placeholder}
            </span>
            <ChevronsUpDown size={13} className="shrink-0 text-slate-400" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput
              placeholder={`Search ${placeholder.replace("Select ", "")}...`}
              className="h-9 text-sm"
            />
            <CommandList>
              <CommandEmpty>{loading ? "Loading..." : "No results found."}</CommandEmpty>
              <CommandGroup>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={item.label}
                    onSelect={() => {
                      onSelect(item);
                      setOpen(false);
                    }}
                    className="text-sm cursor-pointer"
                  >
                    <Check
                      size={14}
                      className={cn(
                        "mr-2 shrink-0 text-[#004687] dark:text-blue-400",
                        displayValue === item.label ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {item.label}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {displayValue && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClear();
          }}
          className="absolute right-8 top-1/2 -translate-y-1/2 h-4 w-4 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          aria-label={`Clear ${placeholder}`}
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

// ─── Shared checkbox row ────────────────────────────────────────────────────
function CheckboxRow({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 cursor-pointer accent-[#004687] dark:accent-[#3091ff]"
      />
      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</span>
    </label>
  );
}

// ─── Static option lists (stock types & item types now come from the API) ─
const MARGIN_BASIS_ITEMS: SelectItem[] = [
  { id: "purchase_rate", label: "Purchase Rate" },
  { id: "sales_rate", label: "Sales Rate" },
  { id: "mrp", label: "MRP" },
];
const PURCHASE_MARGIN_BASIS_ITEMS: SelectItem[] = [
  { id: "purchase_rate", label: "Purchase Rate" },
  { id: "net_purchase_rate", label: "Net Purchase Rate" },
];
// TODO: wire this to your account-head API (e.g. fetchAccHeadStartWith) once
// a General Preference slice exists — same pattern as CreateDocument.tsx.
const ACCOUNT_HEAD_ITEMS: SelectItem[] = [];

// ─── Tabs ───────────────────────────────────────────────────────────────────
const TABS = ["General", "Purchase", "Sales", "Accounts"] as const;
type Tab = (typeof TABS)[number];

// ─── Tax → Account mapping table (shared by Purchase & Sales tabs) ────────
interface TaxAccountRow {
  taxKey: string;
  accountId: string;
  accountLabel: string;
}

function TaxAccountTable({
  rows,
  onChangeRow,
  accountItems,
  onOpenAccount,
  accountLoading,
}: {
  rows: TaxAccountRow[];
  onChangeRow: (index: number, patch: Partial<TaxAccountRow>) => void;
  accountItems: SelectItem[];
  onOpenAccount: () => void;
  accountLoading: boolean;
}) {
  return (
    <div className={tableWrapCls}>
      <table className="w-full text-[12px] text-left border-collapse">
        <thead>
          <tr className={theadRowCls}>
            <th className={cn(thCls, "w-14 text-left")}>Sl No.</th>
            <th className={cn(thCls, "text-left min-w-[160px]")}>Tax Key</th>
            <th className={cn(thCls, "text-left min-w-[220px]")}>Account</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={row.taxKey} className={rowCls}>
              <td className="px-3 py-2 align-middle">
                <RowNumber n={idx + 1} />
              </td>
              <td className="px-3 py-2 text-slate-700 dark:text-slate-200 font-medium align-middle">
                {row.taxKey}
              </td>
              <td className="px-3 py-2 align-middle">
                <StaticSelect
                  displayValue={row.accountLabel}
                  onSelect={(item) => onChangeRow(idx, { accountId: item.id, accountLabel: item.label })}
                  onClear={() => onChangeRow(idx, { accountId: "", accountLabel: "" })}
                  placeholder="Select Account"
                  items={accountItems}
                  onOpen={onOpenAccount}
                  loading={accountLoading}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const makeTaxRows = (keys: string[]): TaxAccountRow[] =>
  keys.map((taxKey) => ({ taxKey, accountId: "", accountLabel: "" }));

interface CreateGeneralPreferenceProps {
  /** Called when the user clicks "General Preference Details" — typically navigates back to the list. */
  onBack?: () => void;
}

export default function CreateGeneralPreference({ onBack }: CreateGeneralPreferenceProps) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    stockTypeStartWithList,
    stockTypeStartWithLoading,
    itemTypeStartWithList,
    itemTypeStartWithLoading,
    accHeadStartWithList,
    accHeadStartWithLoading,
  } = useSelector((state: RootState) => state.generalPreference);

  const stockTypeItems: SelectItem[] = useMemo(
    () => stockTypeStartWithList.map((t) => ({ id: String(t.TypeID), label: t.TypeName })),
    [stockTypeStartWithList]
  );
  const itemTypeItems: SelectItem[] = useMemo(
    () => itemTypeStartWithList.map((t) => ({ id: String(t.ItemTypeID), label: t.ItemType })),
    [itemTypeStartWithList]
  );
  const accHeadItems: SelectItem[] = useMemo(
    () => accHeadStartWithList.map((a) => ({ id: String(a.HeadID), label: a.HeadName })),
    [accHeadStartWithList]
  );

  const [activeTab, setActiveTab] = useState<Tab>("General");

  // ── General ──────────────────────────────────────────────────────────────
  const [stockConsume, setStockConsume] = useState("Sales");
  const [nonStockType, setNonStockType] = useState("");
  const [nonStockTypeLabel, setNonStockTypeLabel] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [serviceTypeLabel, setServiceTypeLabel] = useState("");
  const [consignmentItemType, setConsignmentItemType] = useState("");
  const [consignmentItemTypeLabel, setConsignmentItemTypeLabel] = useState("");
  const [comboItemType, setComboItemType] = useState("");
  const [comboItemTypeLabel, setComboItemTypeLabel] = useState("");
  const [damageType, setDamageType] = useState("");
  const [damageTypeLabel, setDamageTypeLabel] = useState("");
  const [enableBatch, setEnableBatch] = useState(false);
  const [autoGenerateItemcode, setAutoGenerateItemcode] = useState(false);
  const [enableRoundoff, setEnableRoundoff] = useState(false);

  // ── Purchase ─────────────────────────────────────────────────────────────
  const [purchaseStockType, setPurchaseStockType] = useState("");
  const [purchaseStockTypeLabel, setPurchaseStockTypeLabel] = useState("");
  const [purchaseOrderDueDays, setPurchaseOrderDueDays] = useState("0");
  const [purchaseMarginBasedOn, setPurchaseMarginBasedOn] = useState("purchase_rate");
  const [purchaseMarginBasedOnLabel, setPurchaseMarginBasedOnLabel] = useState("Purchase Rate");
  const [newBatchOnPurchaseRate, setNewBatchOnPurchaseRate] = useState(true);
  const [newBatchOnSalesRate, setNewBatchOnSalesRate] = useState(true);
  const [newBatchOnWholesaleRate, setNewBatchOnWholesaleRate] = useState(false);
  const [newBatchOnNetPurchaseRate, setNewBatchOnNetPurchaseRate] = useState(false);
  const [newBatchOnUnitMultiplier, setNewBatchOnUnitMultiplier] = useState(false);
  const [newBatchOnMrp, setNewBatchOnMrp] = useState(false);
  const [enablePurchaseOrderVerification, setEnablePurchaseOrderVerification] = useState(true);
  const [enablePurchaseVerification, setEnablePurchaseVerification] = useState(true);
  const [allowPurchaseQtyGreaterThanPoQty, setAllowPurchaseQtyGreaterThanPoQty] = useState(true);
  const [purchaseTaxRows, setPurchaseTaxRows] = useState<TaxAccountRow[]>(
    makeTaxRows(["SGST INPUT", "CGST INPUT", "IGST INPUT", "UTGST INPUT", "VAT INPUT"])
  );

  // ── Sales ────────────────────────────────────────────────────────────────
  const [salesMarginBasedOn, setSalesMarginBasedOn] = useState("purchase_rate");
  const [salesMarginBasedOnLabel, setSalesMarginBasedOnLabel] = useState("Purchase Rate");
  const [loyaltyPointsDivider, setLoyaltyPointsDivider] = useState("");
  const [loyaltyRedeemDivider, setLoyaltyRedeemDivider] = useState("");
  const [showBarcode, setShowBarcode] = useState(true);
  const [showMultipleBatches, setShowMultipleBatches] = useState(true);
  const [allowMultipleBatchConsumption, setAllowMultipleBatchConsumption] = useState(false);
  const [showBatchesIfBarcodeEntered, setShowBatchesIfBarcodeEntered] = useState(false);
  const [allowToAddSubItems, setAllowToAddSubItems] = useState(false);
  const [takeBatchesFromDefaultStoreOnly, setTakeBatchesFromDefaultStoreOnly] = useState(true);
  const [salesTaxRows, setSalesTaxRows] = useState<TaxAccountRow[]>(
    makeTaxRows(["SGST OUTPUT", "CGST OUTPUT", "IGST OUTPUT", "UTGST OUTPUT", "VAT OUTPUT"])
  );

  // ── Accounts ─────────────────────────────────────────────────────────────
  const [openingStockHead, setOpeningStockHead] = useState("");
  const [openingStockHeadLabel, setOpeningStockHeadLabel] = useState("");
  const [cashAccountGroup, setCashAccountGroup] = useState("");
  const [cashAccountGroupLabel, setCashAccountGroupLabel] = useState("");
  const [bankAccountGroup, setBankAccountGroup] = useState("");
  const [bankAccountGroupLabel, setBankAccountGroupLabel] = useState("");
  const [creditAccountGroup, setCreditAccountGroup] = useState("");
  const [creditAccountGroupLabel, setCreditAccountGroupLabel] = useState("");
  const [majorGroupForAssets, setMajorGroupForAssets] = useState("");
  const [majorGroupForAssetsLabel, setMajorGroupForAssetsLabel] = useState("");
  const [majorGroupForLiabilities, setMajorGroupForLiabilities] = useState("");
  const [majorGroupForLiabilitiesLabel, setMajorGroupForLiabilitiesLabel] = useState("");
  const [sundryCreditors, setSundryCreditors] = useState("");
  const [sundryCreditorsLabel, setSundryCreditorsLabel] = useState("");
  const [sundryDebtors, setSundryDebtors] = useState("");
  const [sundryDebtorsLabel, setSundryDebtorsLabel] = useState("");
  const [roundoffHead, setRoundoffHead] = useState("");
  const [roundoffHeadLabel, setRoundoffHeadLabel] = useState("");
  const [taxOnService, setTaxOnService] = useState(false);
  const [directPostingWithoutVerification, setDirectPostingWithoutVerification] = useState(true);
  const [openingBalanceEditableInAccountHead, setOpeningBalanceEditableInAccountHead] = useState(true);

  const [savingTab, setSavingTab] = useState<Tab | null>(null);

  function updateTaxRow(
    setRows: React.Dispatch<React.SetStateAction<TaxAccountRow[]>>,
    index: number,
    patch: Partial<TaxAccountRow>
  ) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  // TODO: replace with a real save call once a General Preference slice exists.
  async function handleSubmit(tab: Tab, payload: unknown) {
    setSavingTab(tab);
    try {
      console.log(`Saving ${tab} preferences:`, payload);
      await new Promise((resolve) => setTimeout(resolve, 400));
      toast.success(`${tab} preferences saved.`);
    } finally {
      setSavingTab(null);
    }
  }

  const isSaving = savingTab !== null;

  function SubmitButton({ tab, onClick }: { tab: Tab; onClick: () => void }) {
    return (
      <div className="-mx-5 -mb-5 px-6 py-3.5 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
          <SlidersHorizontal size={10} /> General Preference
        </p>
        <button
          type="button"
          onClick={onClick}
          disabled={isSaving}
          className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Save size={13} />
          {savingTab === tab ? "Saving..." : "Submit"}
        </button>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="GENERAL PREFERENCE"
        subtitle="Configure module-wide preferences"
        icon={<Boxes size={16} className="text-white" />}
        {...(onBack
          ? {
              showCreateButton: true,
              createButtonLabel: "General Preference Details",
              onCreateClick: onBack,
            }
          : {})}
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 bg-slate-50/30 dark:bg-slate-950">
          <div className={cn(sectionCls, "overflow-hidden")}>
            {/* ── Tabs ─────────────────────────────────────────────────────── */}
            <div className={cn(sectionHeaderCls, "py-0 gap-6 overflow-x-auto")}>
              {TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "relative py-3.5 text-[13px] font-semibold uppercase tracking-wide whitespace-nowrap cursor-pointer transition-colors",
                    activeTab === tab ? "text-white" : "text-white/60 hover:text-white"
                  )}
                >
                  {tab}
                  {activeTab === tab && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 rounded-full bg-white" />
                  )}
                </button>
              ))}
            </div>

            {/* ── General ──────────────────────────────────────────────────── */}
            {activeTab === "General" ? (
              <div className={cn(sectionBodyCls, "space-y-6")}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <FieldShell icon={<Boxes size={11} />} label="Stock Consume">
                    <input
                      value={stockConsume}
                      onChange={(e) => setStockConsume(e.target.value)}
                      placeholder="Enter Stock Consume"
                      className={fieldInputCls}
                    />
                  </FieldShell>

                  <FieldShell icon={<PackageX size={11} />} label="Non Stock Type">
                    <StaticSelect
                      displayValue={nonStockTypeLabel}
                      onSelect={(item) => {
                        setNonStockType(item.id);
                        setNonStockTypeLabel(item.label);
                      }}
                      onClear={() => {
                        setNonStockType("");
                        setNonStockTypeLabel("");
                      }}
                      placeholder="Select Non Stock Type"
                      items={stockTypeItems}
                      onOpen={() => dispatch(fetchStockTypeStartWith())}
                      loading={stockTypeStartWithLoading}
                    />
                  </FieldShell>

                  <FieldShell icon={<Wrench size={11} />} label="Service Type">
                    <StaticSelect
                      displayValue={serviceTypeLabel}
                      onSelect={(item) => {
                        setServiceType(item.id);
                        setServiceTypeLabel(item.label);
                      }}
                      onClear={() => {
                        setServiceType("");
                        setServiceTypeLabel("");
                      }}
                      placeholder="Select Service Type"
                      items={stockTypeItems}
                      onOpen={() => dispatch(fetchStockTypeStartWith())}
                      loading={stockTypeStartWithLoading}
                    />
                  </FieldShell>

                  <FieldShell icon={<Truck size={11} />} label="Consignment Item Type">
                    <StaticSelect
                      displayValue={consignmentItemTypeLabel}
                      onSelect={(item) => {
                        setConsignmentItemType(item.id);
                        setConsignmentItemTypeLabel(item.label);
                      }}
                      onClear={() => {
                        setConsignmentItemType("");
                        setConsignmentItemTypeLabel("");
                      }}
                      placeholder="Select Consignment Item Type"
                      items={itemTypeItems}
                      onOpen={() => dispatch(fetchItemTypeStartWith())}
                      loading={itemTypeStartWithLoading}
                    />
                  </FieldShell>

                  <FieldShell icon={<Layers size={11} />} label="Combo Item Type">
                    <StaticSelect
                      displayValue={comboItemTypeLabel}
                      onSelect={(item) => {
                        setComboItemType(item.id);
                        setComboItemTypeLabel(item.label);
                      }}
                      onClear={() => {
                        setComboItemType("");
                        setComboItemTypeLabel("");
                      }}
                      placeholder="Select Combo Item Type"
                      items={itemTypeItems}
                      onOpen={() => dispatch(fetchItemTypeStartWith())}
                      loading={itemTypeStartWithLoading}
                    />
                  </FieldShell>

                  <FieldShell icon={<AlertTriangle size={11} />} label="Damage Type">
                    <StaticSelect
                      displayValue={damageTypeLabel}
                      onSelect={(item) => {
                        setDamageType(item.id);
                        setDamageTypeLabel(item.label);
                      }}
                      onClear={() => {
                        setDamageType("");
                        setDamageTypeLabel("");
                      }}
                      placeholder="Select Damage Type"
                      items={stockTypeItems}
                      onOpen={() => dispatch(fetchStockTypeStartWith())}
                      loading={stockTypeStartWithLoading}
                    />
                  </FieldShell>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <CheckboxRow checked={enableBatch} onChange={setEnableBatch} label="Enable Batch" />
                  <CheckboxRow
                    checked={autoGenerateItemcode}
                    onChange={setAutoGenerateItemcode}
                    label="Auto Generate Itemcode"
                  />
                  <CheckboxRow checked={enableRoundoff} onChange={setEnableRoundoff} label="Enable Roundoff" />
                </div>

                <SubmitButton
                  tab="General"
                  onClick={() =>
                    handleSubmit("General", {
                      stockConsume,
                      nonStockType,
                      serviceType,
                      consignmentItemType,
                      comboItemType,
                      damageType,
                      enableBatch,
                      autoGenerateItemcode,
                      enableRoundoff,
                    })
                  }
                />
              </div>
            ) : activeTab === "Purchase" ? (
              /* ── Purchase ───────────────────────────────────────────────── */
              <div className={cn(sectionBodyCls, "space-y-6")}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="space-y-4">
                    <FieldShell icon={<Boxes size={11} />} label="Purchase Stock Type">
                      <StaticSelect
                        displayValue={purchaseStockTypeLabel}
                        onSelect={(item) => {
                          setPurchaseStockType(item.id);
                          setPurchaseStockTypeLabel(item.label);
                        }}
                        onClear={() => {
                          setPurchaseStockType("");
                          setPurchaseStockTypeLabel("");
                        }}
                        placeholder="Select Purchase Stock Type"
                        items={stockTypeItems}
                        onOpen={() => dispatch(fetchStockTypeStartWith())}
                        loading={stockTypeStartWithLoading}
                      />
                    </FieldShell>

                    <FieldShell icon={<CalendarClock size={11} />} label="Purchase Order Due Days">
                      <input
                        type="number"
                        value={purchaseOrderDueDays}
                        onChange={(e) => setPurchaseOrderDueDays(e.target.value)}
                        className={fieldInputCls}
                      />
                    </FieldShell>

                    <FieldShell icon={<Percent size={11} />} label="Purchase Margin Based On">
                      <StaticSelect
                        displayValue={purchaseMarginBasedOnLabel}
                        onSelect={(item) => {
                          setPurchaseMarginBasedOn(item.id);
                          setPurchaseMarginBasedOnLabel(item.label);
                        }}
                        onClear={() => {
                          setPurchaseMarginBasedOn("");
                          setPurchaseMarginBasedOnLabel("");
                        }}
                        placeholder="Select Margin Basis"
                        items={PURCHASE_MARGIN_BASIS_ITEMS}
                      />
                    </FieldShell>
                  </div>

                  <div className="space-y-3">
                    <p className={cn(labelCls, "mb-0")}>New Batch Creation On</p>
                    <div className="space-y-2.5">
                      <CheckboxRow
                        checked={newBatchOnPurchaseRate}
                        onChange={setNewBatchOnPurchaseRate}
                        label="New Batch On Purchase Rate"
                      />
                      <CheckboxRow
                        checked={newBatchOnSalesRate}
                        onChange={setNewBatchOnSalesRate}
                        label="New Batch On Sales Rate"
                      />
                      <CheckboxRow
                        checked={newBatchOnWholesaleRate}
                        onChange={setNewBatchOnWholesaleRate}
                        label="New Batch On Wholesale Rate"
                      />
                      <CheckboxRow
                        checked={newBatchOnNetPurchaseRate}
                        onChange={setNewBatchOnNetPurchaseRate}
                        label="New Batch On Net Purchase Rate"
                      />
                      <CheckboxRow
                        checked={newBatchOnUnitMultiplier}
                        onChange={setNewBatchOnUnitMultiplier}
                        label="New Batch On Unit Multiplier"
                      />
                      <CheckboxRow checked={newBatchOnMrp} onChange={setNewBatchOnMrp} label="New Batch On MRP" />
                    </div>
                  </div>

                  <div className="space-y-2.5 lg:pt-7">
                    <CheckboxRow
                      checked={enablePurchaseOrderVerification}
                      onChange={setEnablePurchaseOrderVerification}
                      label="Enable Purchase Order Verification"
                    />
                    <CheckboxRow
                      checked={enablePurchaseVerification}
                      onChange={setEnablePurchaseVerification}
                      label="Enable Purchase Verification"
                    />
                    <CheckboxRow
                      checked={allowPurchaseQtyGreaterThanPoQty}
                      onChange={setAllowPurchaseQtyGreaterThanPoQty}
                      label="Allow Purchase Qty. Greater Than PO Qty."
                    />
                  </div>
                </div>

                <TaxAccountTable
                  rows={purchaseTaxRows}
                  onChangeRow={(idx, patch) => updateTaxRow(setPurchaseTaxRows, idx, patch)}
                  accountItems={accHeadItems}
                  onOpenAccount={() => dispatch(fetchAccHeadStartWith())}
                  accountLoading={accHeadStartWithLoading}
                />

                <SubmitButton
                  tab="Purchase"
                  onClick={() =>
                    handleSubmit("Purchase", {
                      purchaseStockType,
                      purchaseOrderDueDays,
                      purchaseMarginBasedOn,
                      newBatchOnPurchaseRate,
                      newBatchOnSalesRate,
                      newBatchOnWholesaleRate,
                      newBatchOnNetPurchaseRate,
                      newBatchOnUnitMultiplier,
                      newBatchOnMrp,
                      enablePurchaseOrderVerification,
                      enablePurchaseVerification,
                      allowPurchaseQtyGreaterThanPoQty,
                      purchaseTaxRows,
                    })
                  }
                />
              </div>
            ) : activeTab === "Sales" ? (
              /* ── Sales ──────────────────────────────────────────────────── */
              <div className={cn(sectionBodyCls, "space-y-6")}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="space-y-4">
                    <FieldShell icon={<Percent size={11} />} label="Sales Margin Based On">
                      <StaticSelect
                        displayValue={salesMarginBasedOnLabel}
                        onSelect={(item) => {
                          setSalesMarginBasedOn(item.id);
                          setSalesMarginBasedOnLabel(item.label);
                        }}
                        onClear={() => {
                          setSalesMarginBasedOn("");
                          setSalesMarginBasedOnLabel("");
                        }}
                        placeholder="Select Margin Basis"
                        items={MARGIN_BASIS_ITEMS}
                      />
                    </FieldShell>

                    <FieldShell icon={<Star size={11} />} label="Loyalty Points Divider">
                      <input
                        type="number"
                        value={loyaltyPointsDivider}
                        onChange={(e) => setLoyaltyPointsDivider(e.target.value)}
                        placeholder="Loyalty Points Divider"
                        className={fieldInputCls}
                      />
                    </FieldShell>

                    <FieldShell icon={<Gift size={11} />} label="Loyalty Redeem Divider">
                      <input
                        type="number"
                        value={loyaltyRedeemDivider}
                        onChange={(e) => setLoyaltyRedeemDivider(e.target.value)}
                        placeholder="Loyalty Redeem Divider"
                        className={fieldInputCls}
                      />
                    </FieldShell>
                  </div>

                  <div className="space-y-2.5 lg:pt-7">
                    <CheckboxRow checked={showBarcode} onChange={setShowBarcode} label="Show Barcode" />
                    <CheckboxRow
                      checked={showMultipleBatches}
                      onChange={setShowMultipleBatches}
                      label="Show Multiple Batches"
                    />
                    <CheckboxRow
                      checked={allowMultipleBatchConsumption}
                      onChange={setAllowMultipleBatchConsumption}
                      label="Allow Multiple Batch Consumption"
                    />
                  </div>

                  <div className="space-y-2.5 lg:pt-7">
                    <CheckboxRow
                      checked={showBatchesIfBarcodeEntered}
                      onChange={setShowBatchesIfBarcodeEntered}
                      label="Show Batches, If Barcode Entered"
                    />
                    <CheckboxRow
                      checked={allowToAddSubItems}
                      onChange={setAllowToAddSubItems}
                      label="Allow To Add Sub Items"
                    />
                    <CheckboxRow
                      checked={takeBatchesFromDefaultStoreOnly}
                      onChange={setTakeBatchesFromDefaultStoreOnly}
                      label="Take Batches From Default Store Only"
                    />
                  </div>
                </div>

                <TaxAccountTable
                  rows={salesTaxRows}
                  onChangeRow={(idx, patch) => updateTaxRow(setSalesTaxRows, idx, patch)}
                  accountItems={accHeadItems}
                  onOpenAccount={() => dispatch(fetchAccHeadStartWith())}
                  accountLoading={accHeadStartWithLoading}
                />

                <SubmitButton
                  tab="Sales"
                  onClick={() =>
                    handleSubmit("Sales", {
                      salesMarginBasedOn,
                      loyaltyPointsDivider,
                      loyaltyRedeemDivider,
                      showBarcode,
                      showMultipleBatches,
                      allowMultipleBatchConsumption,
                      showBatchesIfBarcodeEntered,
                      allowToAddSubItems,
                      takeBatchesFromDefaultStoreOnly,
                      salesTaxRows,
                    })
                  }
                />
              </div>
            ) : (
              /* ── Accounts ───────────────────────────────────────────────── */
              <div className={cn(sectionBodyCls, "space-y-6")}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <FieldShell icon={<Landmark size={11} />} label="Opening Stock Head">
                    <StaticSelect
                      displayValue={openingStockHeadLabel}
                      onSelect={(item) => {
                        setOpeningStockHead(item.id);
                        setOpeningStockHeadLabel(item.label);
                      }}
                      onClear={() => {
                        setOpeningStockHead("");
                        setOpeningStockHeadLabel("");
                      }}
                      placeholder="Select Op. Stock Head"
                      items={ACCOUNT_HEAD_ITEMS}
                    />
                  </FieldShell>

                  <FieldShell icon={<Landmark size={11} />} label="Cash Account Group">
                    <StaticSelect
                      displayValue={cashAccountGroupLabel}
                      onSelect={(item) => {
                        setCashAccountGroup(item.id);
                        setCashAccountGroupLabel(item.label);
                      }}
                      onClear={() => {
                        setCashAccountGroup("");
                        setCashAccountGroupLabel("");
                      }}
                      placeholder="Select Cash Account Group"
                      items={ACCOUNT_HEAD_ITEMS}
                    />
                  </FieldShell>

                  <FieldShell icon={<Landmark size={11} />} label="Bank Account Group">
                    <StaticSelect
                      displayValue={bankAccountGroupLabel}
                      onSelect={(item) => {
                        setBankAccountGroup(item.id);
                        setBankAccountGroupLabel(item.label);
                      }}
                      onClear={() => {
                        setBankAccountGroup("");
                        setBankAccountGroupLabel("");
                      }}
                      placeholder="Select Bank Account Group"
                      items={ACCOUNT_HEAD_ITEMS}
                    />
                  </FieldShell>

                  <FieldShell icon={<Landmark size={11} />} label="Credit Account Group">
                    <StaticSelect
                      displayValue={creditAccountGroupLabel}
                      onSelect={(item) => {
                        setCreditAccountGroup(item.id);
                        setCreditAccountGroupLabel(item.label);
                      }}
                      onClear={() => {
                        setCreditAccountGroup("");
                        setCreditAccountGroupLabel("");
                      }}
                      placeholder="Select Credit Account Group"
                      items={ACCOUNT_HEAD_ITEMS}
                    />
                  </FieldShell>

                  <FieldShell icon={<Building2 size={11} />} label="Major Groups For Assets">
                    <StaticSelect
                      displayValue={majorGroupForAssetsLabel}
                      onSelect={(item) => {
                        setMajorGroupForAssets(item.id);
                        setMajorGroupForAssetsLabel(item.label);
                      }}
                      onClear={() => {
                        setMajorGroupForAssets("");
                        setMajorGroupForAssetsLabel("");
                      }}
                      placeholder="Select Major Groups For Assets"
                      items={ACCOUNT_HEAD_ITEMS}
                    />
                  </FieldShell>

                  <FieldShell icon={<Building2 size={11} />} label="Major Groups For Liabilities">
                    <StaticSelect
                      displayValue={majorGroupForLiabilitiesLabel}
                      onSelect={(item) => {
                        setMajorGroupForLiabilities(item.id);
                        setMajorGroupForLiabilitiesLabel(item.label);
                      }}
                      onClear={() => {
                        setMajorGroupForLiabilities("");
                        setMajorGroupForLiabilitiesLabel("");
                      }}
                      placeholder="Select Major Groups For Liabilities"
                      items={ACCOUNT_HEAD_ITEMS}
                    />
                  </FieldShell>

                  <FieldShell icon={<Landmark size={11} />} label="Sundry Creditors">
                    <StaticSelect
                      displayValue={sundryCreditorsLabel}
                      onSelect={(item) => {
                        setSundryCreditors(item.id);
                        setSundryCreditorsLabel(item.label);
                      }}
                      onClear={() => {
                        setSundryCreditors("");
                        setSundryCreditorsLabel("");
                      }}
                      placeholder="Select Sundry Creditors"
                      items={ACCOUNT_HEAD_ITEMS}
                    />
                  </FieldShell>

                  <FieldShell icon={<Landmark size={11} />} label="Sundry Debtors">
                    <StaticSelect
                      displayValue={sundryDebtorsLabel}
                      onSelect={(item) => {
                        setSundryDebtors(item.id);
                        setSundryDebtorsLabel(item.label);
                      }}
                      onClear={() => {
                        setSundryDebtors("");
                        setSundryDebtorsLabel("");
                      }}
                      placeholder="Select Sundry Debtors"
                      items={ACCOUNT_HEAD_ITEMS}
                    />
                  </FieldShell>

                  <FieldShell icon={<Landmark size={11} />} label="RoundOff Head">
                    <StaticSelect
                      displayValue={roundoffHeadLabel}
                      onSelect={(item) => {
                        setRoundoffHead(item.id);
                        setRoundoffHeadLabel(item.label);
                      }}
                      onClear={() => {
                        setRoundoffHead("");
                        setRoundoffHeadLabel("");
                      }}
                      placeholder="Select RoundOff"
                      items={ACCOUNT_HEAD_ITEMS}
                    />
                  </FieldShell>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <CheckboxRow checked={taxOnService} onChange={setTaxOnService} label="Tax On Service" />
                  <CheckboxRow
                    checked={directPostingWithoutVerification}
                    onChange={setDirectPostingWithoutVerification}
                    label="Direct Posting With Out Verification"
                  />
                  <CheckboxRow
                    checked={openingBalanceEditableInAccountHead}
                    onChange={setOpeningBalanceEditableInAccountHead}
                    label="Opening Balance Editable In Account Head"
                  />
                </div>

                <SubmitButton
                  tab="Accounts"
                  onClick={() =>
                    handleSubmit("Accounts", {
                      openingStockHead,
                      cashAccountGroup,
                      bankAccountGroup,
                      creditAccountGroup,
                      majorGroupForAssets,
                      majorGroupForLiabilities,
                      sundryCreditors,
                      sundryDebtors,
                      roundoffHead,
                      taxOnService,
                      directPostingWithoutVerification,
                      openingBalanceEditableInAccountHead,
                    })
                  }
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
