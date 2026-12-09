import { useEffect, useMemo, useState } from "react";
import {
  FileStack,
  FileText,
  ClipboardList,
  Tag,
  Hash,
  Coins,
  Landmark,
  Printer,
  PenLine,
  Percent,
  FileCheck2,
  ScrollText,
  Building2,
  Plus,
  Trash2,
  Check,
  ChevronsUpDown,
  X,
  RefreshCw,
  Save,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchDocumentTypeStartWith,
  fetchCurrencyStartWith,
  fetchAccHeadStartWith,
  fetchAccHeadsForDocs,
  fetchTaxMasterDetails,
  fetchInvoiceTaxTypes,
  fetchAccGroupStartWith,
  fetchServiceItemBySearch,
  fetchSelectedDocument,
  saveDocumentChanges,
  clearSelectedDocument,
} from "../store/features/settings/systemsetup/documentSlice";
import type {
  SaveDocumentChangesPayload,
  UpdateDocumentPayload,
  SelectedDocumentAddHead,
} from "../store/features/settings/systemsetup/documentSlice";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

// ─── Shared style tokens (mirrors Createbank / GenerateCountercash) ──────────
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

const tableWrapCls = "overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800";
const theadRowCls = "bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30";
const thCls =
  "py-2.5 px-3 font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide whitespace-nowrap";
const rowCls =
  "border-b border-slate-100 dark:border-slate-800 last:border-b-0 transition-colors odd:bg-white even:bg-slate-50/40 dark:odd:bg-slate-900 dark:even:bg-slate-800/50 hover:bg-sky-50/30 dark:hover:bg-blue-900/30";
const removeBtnCls =
  "text-slate-400 hover:text-red-500 dark:hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors";
const checkboxCls =
  "h-4 w-4 rounded border-slate-300 cursor-pointer accent-[#004687] dark:accent-[#3091ff]";

// ─── Shared sub-components ───────────────────────────────────────────────────
function SectionHeader({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <div className={sectionHeaderCls}>
      <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
        <Icon size={13} className="text-white" />
      </div>
      <span className="text-[13px] font-semibold text-white uppercase tracking-wide">
        {title}
      </span>
    </div>
  );
}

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
  canOpen,
  loading,
}: {
  displayValue: string;
  onSelect: (item: SelectItem) => void;
  onClear: () => void;
  placeholder: string;
  items: SelectItem[];
  /** Called the moment the dropdown opens — use to lazily fetch options. */
  onOpen?: () => void;
  /** Return false to block the dropdown from opening (e.g. a required field isn't set yet). */
  canOpen?: () => boolean;
  /** Shows a loading state in place of the empty-results message. */
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);

  function handleOpenChange(next: boolean) {
    if (next) {
      if (canOpen && !canOpen()) return;
      onOpen?.();
    }
    setOpen(next);
  }

  return (
    <div className="relative">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              comboTriggerCls,
              "w-full justify-between",
              open && "ring-2 ring-sky-500/30 border-sky-400",
              displayValue
                ? "text-slate-700 dark:text-slate-200"
                : "text-slate-300 dark:text-slate-500"
            )}
          >
            <span className="truncate">{displayValue || placeholder}</span>
            <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder={`Search ${placeholder.replace("Select ", "")}...`} />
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
                    className="cursor-pointer"
                  >
                    <Check
                      size={14}
                      className={cn(
                        "mr-2 text-[#004687] dark:text-blue-400",
                        displayValue === item.label ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="font-medium text-slate-700 dark:text-slate-200">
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

// ─── Static option lists (UI only — no matching API yet) ──────────────────
const PRINT_MODULE_ITEMS: SelectItem[] = [
  { id: "standard", label: "Standard Print" },
  { id: "thermal", label: "Thermal Print" },
  { id: "a4", label: "A4 Print" },
];

// ─── Tabs ───────────────────────────────────────────────────────────────────
const TABS = ["General", "Additional Heads", "Additional Specifications"] as const;
type Tab = (typeof TABS)[number];

// ─── Dynamic "Additional Heads" row ────────────────────────────────────────
interface AdditionalHeadRow {
  id: string;
  /** Set for rows loaded from the server (edit mode) so the original record is preserved on save. */
  documentAddId?: number;
  accountHead: string;
  accountHeadLabel: string;
  isAddition: boolean;
  inputAc: string;
  inputAcLabel: string;
  outputAc: string;
  outputAcLabel: string;
}
const emptyAdditionalHeadRow = (): AdditionalHeadRow => ({
  id: crypto.randomUUID(),
  accountHead: "",
  accountHeadLabel: "",
  isAddition: false,
  inputAc: "",
  inputAcLabel: "",
  outputAc: "",
  outputAcLabel: "",
});

// Defaults for a brand-new additional-head row when saving in edit mode
const NEW_ADD_HEAD_DEFAULTS = {
  DocumentAddID: 0,
  DocumentM: null,
  CompanyID: 0,
  BranchID: 0,
  FinYearID: 0,
  Status: false,
  UserID: 0,
  EntryDate: "0001-01-01T00:00:00",
  ModifiedUserID: null,
  ModifiedDate: null,
  DocumentAddHeadGUID: "00000000-0000-0000-0000-000000000000",
  Selected: false,
};

interface CreateDocumentProps {
  /** Called when the user clicks "Document Details" — typically navigates back to the Document list. */
  onBack?: () => void;
  /** Called with the core fields when the user clicks "Submit". */
  onSubmit?: (data: { document: string; prefix: string }) => void;
  /** When set, the form loads and prefills this document's data (edit mode). */
  documentId?: number;
}

export default function CreateDocument({ onBack, onSubmit, documentId }: CreateDocumentProps) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    documentTypeStartWithList,
    documentTypeStartWithLoading,
    currencyStartWithList,
    currencyStartWithLoading,
    accHeadStartWithList,
    accHeadStartWithLoading,
    accHeadsForDocsList,
    accHeadsForDocsLoading,
    taxMasterDetailsList,
    taxMasterDetailsLoading,
    invoiceTaxTypesList,
    invoiceTaxTypesLoading,
    accGroupStartWithList,
    accGroupStartWithLoading,
    serviceItemBySearchList,
    serviceItemBySearchLoading,
    selectedDocument,
    selectedDocumentLoading,
  } = useSelector((state: RootState) => state.document);

  const documentTypeApiItems: SelectItem[] = useMemo(
    () =>
      documentTypeStartWithList.map((item) => ({
        id: String(item.DocumentTypeID),
        label: item.DocumentTypeName,
      })),
    [documentTypeStartWithList]
  );
  const currencyApiItems: SelectItem[] = useMemo(
    () =>
      currencyStartWithList.map((item) => ({
        id: String(item.CurrencyID),
        label: item.Currency,
      })),
    [currencyStartWithList]
  );
  const accHeadApiItems: SelectItem[] = useMemo(
    () =>
      accHeadStartWithList.map((item) => ({
        id: String(item.HeadID),
        label: item.HeadName,
      })),
    [accHeadStartWithList]
  );
  const drHeadApiItems: SelectItem[] = useMemo(
    () =>
      accHeadsForDocsList
        .filter((item) => item.DrOrCr === "Dr")
        .map((item) => ({ id: String(item.HeadID), label: item.HeadName })),
    [accHeadsForDocsList]
  );
  const crHeadApiItems: SelectItem[] = useMemo(
    () =>
      accHeadsForDocsList
        .filter((item) => item.DrOrCr === "Cr")
        .map((item) => ({ id: String(item.HeadID), label: item.HeadName })),
    [accHeadsForDocsList]
  );
  const taxMasterApiItems: SelectItem[] = useMemo(
    () =>
      taxMasterDetailsList.map((item) => ({
        id: String(item.TaxMasterID),
        label: item.TaxMasterName,
      })),
    [taxMasterDetailsList]
  );
  const invoiceTaxTypeApiItems: SelectItem[] = useMemo(
    () =>
      invoiceTaxTypesList.map((item) => ({
        id: String(item.InvoiceTaxTypeID),
        label: item.InvoiceTaxType,
      })),
    [invoiceTaxTypesList]
  );
  const accGroupApiItems: SelectItem[] = useMemo(
    () =>
      accGroupStartWithList.map((item) => ({
        id: String(item.GroupID),
        label: item.GroupName,
      })),
    [accGroupStartWithList]
  );
  const serviceItemApiItems: SelectItem[] = useMemo(
    () =>
      serviceItemBySearchList.map((item) => ({
        id: String(item.ItemID),
        label: item.ItemName,
      })),
    [serviceItemBySearchList]
  );

  const [showTaxMasterAlert, setShowTaxMasterAlert] = useState(false);
  const [showValidationAlert, setShowValidationAlert] = useState(false);
  const [missingFields, setMissingFields] = useState<string[]>([]);

  const [activeTab, setActiveTab] = useState<Tab>("General");

  // ── General tab ─────────────────────────────────────────────────────────
  const [document, setDocument] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [documentTypeLabel, setDocumentTypeLabel] = useState("");
  const [shortName, setShortName] = useState("");
  const [prefix, setPrefix] = useState("");
  const [currency, setCurrency] = useState("");
  const [currencyLabel, setCurrencyLabel] = useState("");
  const [suffix, setSuffix] = useState("");
  const [acHeadDr, setAcHeadDr] = useState("");
  const [acHeadDrLabel, setAcHeadDrLabel] = useState("");
  const [acHeadCr, setAcHeadCr] = useState("");
  const [acHeadCrLabel, setAcHeadCrLabel] = useState("");
  const [printModule, setPrintModule] = useState("");
  const [printModuleLabel, setPrintModuleLabel] = useState("");
  const [printTitle, setPrintTitle] = useState("");
  const [startingNo, setStartingNo] = useState("");
  const [taxMaster, setTaxMaster] = useState("");
  const [taxMasterLabel, setTaxMasterLabel] = useState("");
  const [invoiceTaxType, setInvoiceTaxType] = useState("");
  const [invoiceTaxTypeLabel, setInvoiceTaxTypeLabel] = useState("");
  const [declaration, setDeclaration] = useState("");
  const [active, setActive] = useState(false);
  const [autoIncrement, setAutoIncrement] = useState(false);
  const [setAsDefaultDocument, setSetAsDefaultDocument] = useState(false);

  // ── Additional Heads tab ────────────────────────────────────────────────
  const [roundoffAccountHead, setRoundoffAccountHead] = useState("");
  const [roundoffAccountHeadLabel, setRoundoffAccountHeadLabel] = useState("");
  const [preferredAccountGroup, setPreferredAccountGroup] = useState("");
  const [preferredAccountGroupLabel, setPreferredAccountGroupLabel] = useState("");
  const [preferredDiscountHead, setPreferredDiscountHead] = useState("");
  const [preferredDiscountHeadLabel, setPreferredDiscountHeadLabel] = useState("");
  const [additionalHeadRows, setAdditionalHeadRows] = useState<AdditionalHeadRow[]>([
    emptyAdditionalHeadRow(),
  ]);

  function addAdditionalHeadRow() {
    setAdditionalHeadRows((rows) => [...rows, emptyAdditionalHeadRow()]);
  }
  function removeAdditionalHeadRow(id: string) {
    setAdditionalHeadRows((rows) => (rows.length === 1 ? rows : rows.filter((r) => r.id !== id)));
  }
  function updateAdditionalHeadRow(id: string, patch: Partial<AdditionalHeadRow>) {
    setAdditionalHeadRows((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  // ── Additional Specifications tab ───────────────────────────────────────
  const [saveAndPrint, setSaveAndPrint] = useState(false);
  const [sendNotificationEmail, setSendNotificationEmail] = useState(false);
  const [sendNotificationMessage, setSendNotificationMessage] = useState(false);
  const [allowNegativeStock, setAllowNegativeStock] = useState(false);
  const [vatBased, setVatBased] = useState(true);
  const [gstBased, setGstBased] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Edit mode: load the document + the dropdown source lists ───────────
  useEffect(() => {
    if (!documentId) return;
    dispatch(fetchSelectedDocument({ documentId }));
    dispatch(fetchAccHeadsForDocs());
    dispatch(fetchServiceItemBySearch());
  }, [dispatch, documentId]);

  // Drop the loaded document when leaving the form so a later edit never flashes stale data
  useEffect(() => {
    return () => {
      dispatch(clearSelectedDocument());
    };
  }, [dispatch]);

  // ── Prefill the form once the selected document arrives ────────────────
  useEffect(() => {
    if (!documentId || !selectedDocument || selectedDocument.DocumentID !== documentId) return;

    setDocument(selectedDocument.DocumentName ?? "");
    setDocumentType(selectedDocument.DocumentTypeID ? String(selectedDocument.DocumentTypeID) : "");
    setDocumentTypeLabel(selectedDocument.DocumentTypeName ?? "");
    setShortName(selectedDocument.ShortName ?? "");
    setPrefix(selectedDocument.Prefix ?? "");
    setCurrency(selectedDocument.CurrencyID ? String(selectedDocument.CurrencyID) : "");
    setCurrencyLabel(selectedDocument.Currency ?? "");
    setSuffix(selectedDocument.Suffix ?? "");
    setAcHeadDr(selectedDocument.DebitHeadID ? String(selectedDocument.DebitHeadID) : "");
    setAcHeadDrLabel(selectedDocument.DebitHeadName ?? "");
    setAcHeadCr(selectedDocument.CreditHeadID ? String(selectedDocument.CreditHeadID) : "");
    setAcHeadCrLabel(selectedDocument.CreditHeadName ?? "");
    setPrintModule(selectedDocument.PrintModID ? String(selectedDocument.PrintModID) : "");
    setPrintModuleLabel(selectedDocument.PrintModName ?? "");
    setPrintTitle(selectedDocument.PrintTitle ?? "");
    setStartingNo(selectedDocument.StartingNo != null ? String(selectedDocument.StartingNo) : "");
    setTaxMaster(selectedDocument.TaxMasterID ? String(selectedDocument.TaxMasterID) : "");
    setTaxMasterLabel(selectedDocument.TaxMaster ?? "");
    setInvoiceTaxType(
      selectedDocument.InvoiceTaxTypeID ? String(selectedDocument.InvoiceTaxTypeID) : ""
    );
    setInvoiceTaxTypeLabel(selectedDocument.InvoiceTaxType ?? "");
    setDeclaration(selectedDocument.Declaration ?? "");
    setActive(!!selectedDocument.Active);
    setAutoIncrement(!!selectedDocument.Automation);
    setSetAsDefaultDocument(!!selectedDocument.SetDefault);

    setRoundoffAccountHead(
      selectedDocument.RoundoffHeadID ? String(selectedDocument.RoundoffHeadID) : ""
    );
    setRoundoffAccountHeadLabel(selectedDocument.RoundoffHead ?? "");
    setPreferredAccountGroup(selectedDocument.GroupID ? String(selectedDocument.GroupID) : "");
    setPreferredAccountGroupLabel(selectedDocument.GroupName ?? "");
    setPreferredDiscountHead(
      selectedDocument.DiscountHeadID ? String(selectedDocument.DiscountHeadID) : ""
    );
    setPreferredDiscountHeadLabel(selectedDocument.DiscountHead ?? "");

    setAdditionalHeadRows(
      selectedDocument.LstDocumentAddHead.length
        ? selectedDocument.LstDocumentAddHead.map((row) => ({
            id: crypto.randomUUID(),
            documentAddId: row.DocumentAddID,
            accountHead: row.ServiceItemID ? String(row.ServiceItemID) : "",
            accountHeadLabel: row.ServiceItemName ?? "",
            isAddition: row.IsAddition,
            inputAc: row.InputAccHeadID ? String(row.InputAccHeadID) : "",
            inputAcLabel: row.InputAccHeadName ?? "",
            outputAc: row.OutputAccHeadID ? String(row.OutputAccHeadID) : "",
            outputAcLabel: row.OutputAccHeadName ?? "",
          }))
        : [emptyAdditionalHeadRow()]
    );

    setSendNotificationEmail(!!selectedDocument.NotificationEmail);
    setSendNotificationMessage(!!selectedDocument.NotificationSms);
    setAllowNegativeStock(!!selectedDocument.NegativeStock);
    setVatBased(!!selectedDocument.IsVAT);
    setGstBased(!!selectedDocument.IsGST);
  }, [documentId, selectedDocument]);

  function handleClear() {
    setDocument("");
    setDocumentType("");
    setDocumentTypeLabel("");
    setShortName("");
    setPrefix("");
    setCurrency("");
    setCurrencyLabel("");
    setSuffix("");
    setAcHeadDr("");
    setAcHeadDrLabel("");
    setAcHeadCr("");
    setAcHeadCrLabel("");
    setPrintModule("");
    setPrintModuleLabel("");
    setPrintTitle("");
    setStartingNo("");
    setTaxMaster("");
    setTaxMasterLabel("");
    setInvoiceTaxType("");
    setInvoiceTaxTypeLabel("");
    setDeclaration("");
    setActive(false);
    setAutoIncrement(false);
    setSetAsDefaultDocument(false);
    setSaveAndPrint(false);
    setSendNotificationEmail(false);
    setSendNotificationMessage(false);
    setAllowNegativeStock(false);
    setVatBased(true);
    setGstBased(false);
  }

  function getMissingFields(): string[] {
    const missing: string[] = [];

    // In edit mode a field is only enforced if the stored document already had a value,
    // so existing records with empty optional fields can still be saved.
    const orig = documentId ? selectedDocument : null;
    const req = (label: string, value: string, hadValue = true) => {
      if (value.trim()) return;
      if (!orig || hadValue) missing.push(label);
    };

    // ── General tab ─────────────────────────────────────────────────────
    req("Document", document, !!orig?.DocumentName);
    req("Document Type", documentType, !!orig?.DocumentTypeID);
    req("Short Name", shortName, !!orig?.ShortName);
    req("Prefix", prefix, !!orig?.Prefix);
    req("Currency", currency, !!orig?.CurrencyID);
    req("Suffix", suffix, !!orig?.Suffix);
    req("A/C Head Dr.", acHeadDr, !!orig?.DebitHeadID);
    req("A/C Head Cr.", acHeadCr, !!orig?.CreditHeadID);
    req("Print Module", printModule, !!orig?.PrintModID);
    req("Print Title", printTitle, !!orig?.PrintTitle);
    req("Starting No.", startingNo, orig?.StartingNo != null);
    req("Tax Master", taxMaster, !!orig?.TaxMasterID);
    req("Invoice TaxType", invoiceTaxType, !!orig?.InvoiceTaxTypeID);
    req("Declaration", declaration, !!orig?.Declaration);

    // ── Additional Heads tab ────────────────────────────────────────────
    req("Roundoff Account Head", roundoffAccountHead, !!orig?.RoundoffHeadID);
    req("Preferred Account Group", preferredAccountGroup, !!orig?.GroupID);
    req("Preferred Discount Head", preferredDiscountHead, !!orig?.DiscountHeadID);
    const hadRows = !!orig?.LstDocumentAddHead?.length;
    additionalHeadRows.forEach((row, idx) => {
      const rowNo = idx + 1;
      req(`Account Head (row ${rowNo})`, row.accountHead, hadRows);
      req(`Input A/C (row ${rowNo})`, row.inputAc, hadRows);
      req(`Output A/C (row ${rowNo})`, row.outputAc, hadRows);
    });

    return missing;
  }

  async function handleSubmit() {
    if (documentId && (!selectedDocument || selectedDocument.DocumentID !== documentId)) {
      toast.error("Document is still loading. Please try again in a moment.");
      return;
    }

    const missing = getMissingFields();
    if (missing.length > 0) {
      setMissingFields(missing);
      setShowValidationAlert(true);
      return;
    }

    const trimmedDocument = document.trim();
    const trimmedPrefix = prefix.trim();

    const createPayload: SaveDocumentChangesPayload = {
      BackgroundColor: "",
      Currency: currencyLabel,
      DebitHeadID: Number(acHeadDr),
      DebitHeadName: acHeadDrLabel,
      DiscountHead: preferredDiscountHeadLabel,
      DiscountHeadID: Number(preferredDiscountHead),
      DocumentName: trimmedDocument,
      DocumentTypeID: Number(documentType),
      DocumentTypeName: documentTypeLabel,
      GroupID: Number(preferredAccountGroup),
      GroupName: preferredAccountGroupLabel,
      InvoiceTaxType: invoiceTaxTypeLabel,
      InvoiceTaxTypeID: Number(invoiceTaxType),
      IsGST: gstBased,
      IsVAT: vatBased,
      LstDocumentAddHead: additionalHeadRows.map((row) => ({
        InputAccHeadID: Number(row.inputAc),
        InputAccHeadName: row.inputAcLabel,
        OutputAccHeadID: Number(row.outputAc),
        OutputAccHeadName: row.outputAcLabel,
        ServiceItemID: Number(row.accountHead),
        ServiceItemName: row.accountHeadLabel,
      })),
      LstDocumentTaxDetails: [],
      NotificationEmail: sendNotificationEmail,
      NotificationSms: sendNotificationMessage,
      PanelColor: "",
      Prefix: trimmedPrefix,
      RoundoffHead: roundoffAccountHeadLabel,
      RoundoffHeadID: Number(roundoffAccountHead),
      TaxMaster: taxMasterLabel,
      TaxMasterID: Number(taxMaster),
    };

    // Edit mode: send the full loaded document with the edited form values applied on top,
    // so fields the form doesn't expose (DocumentGuid, company/branch ids, etc.) are preserved.
    let payload: SaveDocumentChangesPayload | UpdateDocumentPayload = createPayload;
    if (documentId && selectedDocument) {
      payload = {
        ...selectedDocument,
        DocumentName: trimmedDocument,
        DocumentTypeID: Number(documentType),
        DocumentTypeName: documentTypeLabel,
        ShortName: shortName.trim() || null,
        Prefix: trimmedPrefix,
        Suffix: suffix.trim() || null,
        StartingNo: startingNo ? Number(startingNo) : 0,
        CurrencyID: currency ? Number(currency) : null,
        Currency: currencyLabel || null,
        DebitHeadID: acHeadDr ? Number(acHeadDr) : null,
        DebitHeadName: acHeadDrLabel || null,
        CreditHeadID: acHeadCr ? Number(acHeadCr) : null,
        CreditHeadName: acHeadCrLabel || null,
        PrintModID: printModule ? Number(printModule) : null,
        PrintModName: printModuleLabel || null,
        PrintTitle: printTitle.trim() || null,
        TaxMasterID: Number(taxMaster),
        TaxMaster: taxMasterLabel,
        InvoiceTaxTypeID: Number(invoiceTaxType),
        InvoiceTaxType: invoiceTaxTypeLabel,
        Declaration: declaration.trim() || null,
        Active: active,
        Automation: autoIncrement,
        SetDefault: setAsDefaultDocument,
        RoundoffHeadID: Number(roundoffAccountHead),
        RoundoffHead: roundoffAccountHeadLabel,
        GroupID: Number(preferredAccountGroup),
        GroupName: preferredAccountGroupLabel,
        DiscountHeadID: Number(preferredDiscountHead),
        DiscountHead: preferredDiscountHeadLabel,
        LstDocumentAddHead: additionalHeadRows.map((row): SelectedDocumentAddHead => {
          const original = selectedDocument.LstDocumentAddHead.find(
            (h) => h.DocumentAddID === row.documentAddId
          );
          return {
            ...(original ?? NEW_ADD_HEAD_DEFAULTS),
            DocumentID: documentId,
            ServiceItemID: Number(row.accountHead),
            ServiceItemName: row.accountHeadLabel,
            IsAddition: row.isAddition,
            InputAccHeadID: Number(row.inputAc),
            InputAccHeadName: row.inputAcLabel,
            OutputAccHeadID: Number(row.outputAc),
            OutputAccHeadName: row.outputAcLabel,
          };
        }),
        NotificationEmail: sendNotificationEmail,
        NotificationSms: sendNotificationMessage,
        NegativeStock: allowNegativeStock,
        IsVAT: vatBased,
        IsGST: gstBased,
      };
    }

    setIsSubmitting(true);
    try {
      await dispatch(saveDocumentChanges({ payload })).unwrap();
      toast.success(documentId ? "Document updated successfully." : "Document saved successfully.");
      onSubmit?.({ document: trimmedDocument, prefix: trimmedPrefix });
      onBack?.();
    } catch (err) {
      toast.error(
        typeof err === "string"
          ? err
          : documentId
            ? "Failed to update document."
            : "Failed to save document."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      {/* ── Page Header ── */}
      <PageHeader
        title="DOCUMENT"
        subtitle="Document Setup"
        icon={<FileStack size={16} className="text-white" />}
        {...(onBack
          ? {
              showCreateButton: true,
              createButtonLabel: "Document Details",
              onCreateClick: onBack,
            }
          : {})}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        {/* ── Tabs ─────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-6 px-6 border-b border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-slate-900">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                "relative py-3.5 text-xs font-semibold uppercase tracking-wide whitespace-nowrap cursor-pointer transition-colors",
                activeTab === tab
                  ? "text-[#004687] dark:text-blue-400"
                  : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              )}
            >
              {tab}
              {activeTab === tab && (
                <span className="absolute left-0 right-0 -bottom-px h-0.5 rounded-full bg-[#004687] dark:bg-[#3091ff]" />
              )}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">
          {documentId && selectedDocumentLoading && (
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading document…</div>
          )}

          {activeTab === "General" ? (
            <>
              {/* ── DOCUMENT DETAILS ── */}
              <div className={sectionCls}>
                <SectionHeader icon={FileText} title="Document Details" />
                <div className={sectionBodyCls}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <FieldShell icon={<FileText size={11} />} label="Document">
                      <input
                        value={document}
                        onChange={(e) => setDocument(e.target.value)}
                        placeholder="Document Name"
                        className={fieldInputCls}
                      />
                    </FieldShell>

                    <FieldShell icon={<ClipboardList size={11} />} label="Document Type">
                      <StaticSelect
                        displayValue={documentTypeLabel}
                        onSelect={(item) => {
                          setDocumentType(item.id);
                          setDocumentTypeLabel(item.label);
                        }}
                        onClear={() => {
                          setDocumentType("");
                          setDocumentTypeLabel("");
                        }}
                        placeholder="Select Document Type"
                        items={documentTypeApiItems}
                        onOpen={() => dispatch(fetchDocumentTypeStartWith())}
                        loading={documentTypeStartWithLoading}
                      />
                    </FieldShell>

                    <FieldShell icon={<Tag size={11} />} label="Short Name">
                      <input
                        value={shortName}
                        onChange={(e) => setShortName(e.target.value)}
                        placeholder="Enter Shortname"
                        className={fieldInputCls}
                      />
                    </FieldShell>

                    <FieldShell icon={<Hash size={11} />} label="Prefix">
                      <input
                        value={prefix}
                        onChange={(e) => setPrefix(e.target.value)}
                        placeholder="Enter Prefix"
                        className={fieldInputCls}
                      />
                    </FieldShell>

                    <FieldShell icon={<Coins size={11} />} label="Currency">
                      <StaticSelect
                        displayValue={currencyLabel}
                        onSelect={(item) => {
                          setCurrency(item.id);
                          setCurrencyLabel(item.label);
                        }}
                        onClear={() => {
                          setCurrency("");
                          setCurrencyLabel("");
                        }}
                        placeholder="Select Currency"
                        items={currencyApiItems}
                        onOpen={() => dispatch(fetchCurrencyStartWith())}
                        loading={currencyStartWithLoading}
                      />
                    </FieldShell>

                    <FieldShell icon={<Hash size={11} />} label="Suffix">
                      <input
                        value={suffix}
                        onChange={(e) => setSuffix(e.target.value)}
                        placeholder="Enter Suffix"
                        className={fieldInputCls}
                      />
                    </FieldShell>

                    <FieldShell icon={<Landmark size={11} />} label="A/C Head Dr.">
                      <StaticSelect
                        displayValue={acHeadDrLabel}
                        onSelect={(item) => {
                          setAcHeadDr(item.id);
                          setAcHeadDrLabel(item.label);
                        }}
                        onClear={() => {
                          setAcHeadDr("");
                          setAcHeadDrLabel("");
                        }}
                        placeholder="Select Dr. Head"
                        items={drHeadApiItems}
                        onOpen={() => dispatch(fetchAccHeadsForDocs())}
                        loading={accHeadsForDocsLoading}
                      />
                    </FieldShell>

                    <FieldShell icon={<Landmark size={11} />} label="A/C Head Cr.">
                      <StaticSelect
                        displayValue={acHeadCrLabel}
                        onSelect={(item) => {
                          setAcHeadCr(item.id);
                          setAcHeadCrLabel(item.label);
                        }}
                        onClear={() => {
                          setAcHeadCr("");
                          setAcHeadCrLabel("");
                        }}
                        placeholder="Select Cr. Head"
                        items={crHeadApiItems}
                        onOpen={() => dispatch(fetchAccHeadsForDocs())}
                        loading={accHeadsForDocsLoading}
                      />
                    </FieldShell>

                    <FieldShell icon={<Printer size={11} />} label="Print Module">
                      <StaticSelect
                        displayValue={printModuleLabel}
                        onSelect={(item) => {
                          setPrintModule(item.id);
                          setPrintModuleLabel(item.label);
                        }}
                        onClear={() => {
                          setPrintModule("");
                          setPrintModuleLabel("");
                        }}
                        placeholder="Select Print Module"
                        items={PRINT_MODULE_ITEMS}
                      />
                    </FieldShell>

                    <FieldShell icon={<PenLine size={11} />} label="Print Title">
                      <input
                        value={printTitle}
                        onChange={(e) => setPrintTitle(e.target.value)}
                        placeholder="Enter Title"
                        className={fieldInputCls}
                      />
                    </FieldShell>

                    <FieldShell icon={<Hash size={11} />} label="Starting No.">
                      <input
                        value={startingNo}
                        onChange={(e) => setStartingNo(e.target.value.replace(/[^0-9]/g, ""))}
                        placeholder="Enter Starting No."
                        inputMode="numeric"
                        className={fieldInputCls}
                      />
                    </FieldShell>

                    <FieldShell icon={<Percent size={11} />} label="Tax Master">
                      <StaticSelect
                        displayValue={taxMasterLabel}
                        onSelect={(item) => {
                          setTaxMaster(item.id);
                          setTaxMasterLabel(item.label);
                        }}
                        onClear={() => {
                          setTaxMaster("");
                          setTaxMasterLabel("");
                        }}
                        placeholder="Select TaxMaster"
                        items={taxMasterApiItems}
                        onOpen={() => dispatch(fetchTaxMasterDetails())}
                        loading={taxMasterDetailsLoading}
                      />
                    </FieldShell>

                    <FieldShell icon={<FileCheck2 size={11} />} label="Invoice TaxType">
                      <StaticSelect
                        displayValue={invoiceTaxTypeLabel}
                        onSelect={(item) => {
                          setInvoiceTaxType(item.id);
                          setInvoiceTaxTypeLabel(item.label);
                        }}
                        onClear={() => {
                          setInvoiceTaxType("");
                          setInvoiceTaxTypeLabel("");
                        }}
                        placeholder="Select InvoiceTaxType"
                        items={invoiceTaxTypeApiItems}
                        canOpen={() => {
                          if (!taxMaster) {
                            setShowTaxMasterAlert(true);
                            return false;
                          }
                          return true;
                        }}
                        onOpen={() => dispatch(fetchInvoiceTaxTypes({ taxMasterId: Number(taxMaster) }))}
                        loading={invoiceTaxTypesLoading}
                      />
                    </FieldShell>
                  </div>
                </div>
              </div>

              {/* ── DECLARATION & SETTINGS ── */}
              <div className={sectionCls}>
                <SectionHeader icon={ScrollText} title="Declaration & Settings" />
                <div className={sectionBodyCls}>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    <FieldShell icon={<ScrollText size={11} />} label="Declaration">
                      <textarea
                        value={declaration}
                        onChange={(e) => setDeclaration(e.target.value)}
                        placeholder="Enter Declaration"
                        rows={4}
                        className={cn(fieldInputCls, "h-auto py-2 resize-none")}
                      />
                    </FieldShell>

                    <div className="flex flex-wrap items-center gap-6 pt-7">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={(e) => setActive(e.target.checked)}
                          className={checkboxCls}
                        />
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Active</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={autoIncrement}
                          onChange={(e) => setAutoIncrement(e.target.checked)}
                          className={checkboxCls}
                        />
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">AutoIncrement</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={setAsDefaultDocument}
                          onChange={(e) => setSetAsDefaultDocument(e.target.checked)}
                          className={checkboxCls}
                        />
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          Set As Default Document
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : activeTab === "Additional Heads" ? (
            <>
              {/* ── ACCOUNT HEADS ── */}
              <div className={sectionCls}>
                <SectionHeader icon={Landmark} title="Account Heads" />
                <div className={sectionBodyCls}>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FieldShell icon={<Landmark size={11} />} label="Roundoff Account Head">
                      <StaticSelect
                        displayValue={roundoffAccountHeadLabel}
                        onSelect={(item) => {
                          setRoundoffAccountHead(item.id);
                          setRoundoffAccountHeadLabel(item.label);
                        }}
                        onClear={() => {
                          setRoundoffAccountHead("");
                          setRoundoffAccountHeadLabel("");
                        }}
                        placeholder="Select Roundoff Head"
                        items={accHeadApiItems}
                        onOpen={() => dispatch(fetchAccHeadStartWith())}
                        loading={accHeadStartWithLoading}
                      />
                    </FieldShell>

                    <FieldShell icon={<Building2 size={11} />} label="Preferred Account Group">
                      <StaticSelect
                        displayValue={preferredAccountGroupLabel}
                        onSelect={(item) => {
                          setPreferredAccountGroup(item.id);
                          setPreferredAccountGroupLabel(item.label);
                        }}
                        onClear={() => {
                          setPreferredAccountGroup("");
                          setPreferredAccountGroupLabel("");
                        }}
                        placeholder="Select Account Group"
                        items={accGroupApiItems}
                        onOpen={() => dispatch(fetchAccGroupStartWith())}
                        loading={accGroupStartWithLoading}
                      />
                    </FieldShell>

                    <FieldShell icon={<Landmark size={11} />} label="Preferred Discount Head">
                      <StaticSelect
                        displayValue={preferredDiscountHeadLabel}
                        onSelect={(item) => {
                          setPreferredDiscountHead(item.id);
                          setPreferredDiscountHeadLabel(item.label);
                        }}
                        onClear={() => {
                          setPreferredDiscountHead("");
                          setPreferredDiscountHeadLabel("");
                        }}
                        placeholder="Select Discount Head"
                        items={accHeadApiItems}
                        onOpen={() => dispatch(fetchAccHeadStartWith())}
                        loading={accHeadStartWithLoading}
                      />
                    </FieldShell>
                  </div>
                </div>
              </div>

              {/* ── ADDITIONAL HEADS TABLE ── */}
              <div className={sectionCls}>
                <SectionHeader icon={FileStack} title="Additional Heads" />
                <div className={sectionBodyCls}>
                  <div className="flex items-center justify-end mb-3">
                    <button
                      type="button"
                      onClick={addAdditionalHeadRow}
                      className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors border border-[#004687]/20 dark:border-blue-800/50 bg-[#004687]/5 dark:bg-blue-900/20 text-[#004687] dark:text-blue-300 hover:bg-[#004687]/10 dark:hover:bg-blue-900/30"
                    >
                      <Plus size={13} />
                      Add Row
                    </button>
                  </div>

                  <div className={tableWrapCls}>
                    <table className="w-full text-[12px] text-left border-collapse">
                      <thead>
                        <tr className={theadRowCls}>
                          <th className={cn(thCls, "text-left w-14")}>Sl No.</th>
                          <th className={cn(thCls, "text-left min-w-[180px]")}>Account Head</th>
                          <th className={cn(thCls, "text-center w-24")}>Is Addition</th>
                          <th className={cn(thCls, "text-left min-w-[180px]")}>Input A/C</th>
                          <th className={cn(thCls, "text-left min-w-[180px]")}>Output A/C</th>
                          <th className={cn(thCls, "text-center w-16")}>Options</th>
                        </tr>
                      </thead>
                      <tbody>
                        {additionalHeadRows.map((row, idx) => (
                          <tr key={row.id} className={rowCls}>
                            <td className="px-3 py-2.5 align-middle">
                              <RowNumber n={idx + 1} />
                            </td>
                            <td className="px-2 py-2 align-middle">
                              <StaticSelect
                                displayValue={row.accountHeadLabel}
                                onSelect={(item) =>
                                  updateAdditionalHeadRow(row.id, {
                                    accountHead: item.id,
                                    accountHeadLabel: item.label,
                                  })
                                }
                                onClear={() =>
                                  updateAdditionalHeadRow(row.id, { accountHead: "", accountHeadLabel: "" })
                                }
                                placeholder="Select Account Head"
                                items={serviceItemApiItems}
                                onOpen={() => dispatch(fetchServiceItemBySearch())}
                                loading={serviceItemBySearchLoading}
                              />
                            </td>
                            <td className="px-2 py-2 text-center align-middle">
                              <input
                                type="checkbox"
                                checked={row.isAddition}
                                onChange={(e) =>
                                  updateAdditionalHeadRow(row.id, { isAddition: e.target.checked })
                                }
                                className={checkboxCls}
                              />
                            </td>
                            <td className="px-2 py-2 align-middle">
                              <StaticSelect
                                displayValue={row.inputAcLabel}
                                onSelect={(item) =>
                                  updateAdditionalHeadRow(row.id, {
                                    inputAc: item.id,
                                    inputAcLabel: item.label,
                                  })
                                }
                                onClear={() =>
                                  updateAdditionalHeadRow(row.id, { inputAc: "", inputAcLabel: "" })
                                }
                                placeholder="Select Input A/c Head"
                                items={accHeadApiItems}
                                onOpen={() => dispatch(fetchAccHeadStartWith())}
                                loading={accHeadStartWithLoading}
                              />
                            </td>
                            <td className="px-2 py-2 align-middle">
                              <StaticSelect
                                displayValue={row.outputAcLabel}
                                onSelect={(item) =>
                                  updateAdditionalHeadRow(row.id, {
                                    outputAc: item.id,
                                    outputAcLabel: item.label,
                                  })
                                }
                                onClear={() =>
                                  updateAdditionalHeadRow(row.id, { outputAc: "", outputAcLabel: "" })
                                }
                                placeholder="Select Output A/c Head"
                                items={accHeadApiItems}
                                onOpen={() => dispatch(fetchAccHeadStartWith())}
                                loading={accHeadStartWithLoading}
                              />
                            </td>
                            <td className="px-2 py-2 text-center align-middle">
                              <button
                                type="button"
                                onClick={() => removeAdditionalHeadRow(row.id)}
                                disabled={additionalHeadRows.length === 1}
                                className={removeBtnCls}
                                aria-label="Remove row"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* ── ADDITIONAL SPECIFICATIONS ── */}
              <div className={sectionCls}>
                <SectionHeader icon={ClipboardList} title="Additional Specifications" />
                <div className={sectionBodyCls}>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={saveAndPrint}
                        onChange={(e) => setSaveAndPrint(e.target.checked)}
                        className={checkboxCls}
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-200">Save And Print</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={sendNotificationEmail}
                        onChange={(e) => setSendNotificationEmail(e.target.checked)}
                        className={checkboxCls}
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-200">Send Notification Email</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={sendNotificationMessage}
                        onChange={(e) => setSendNotificationMessage(e.target.checked)}
                        className={checkboxCls}
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-200">Send Notification Message</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={allowNegativeStock}
                        onChange={(e) => setAllowNegativeStock(e.target.checked)}
                        className={checkboxCls}
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-200">Allow Negative Stock</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={vatBased}
                        onChange={(e) => setVatBased(e.target.checked)}
                        className={checkboxCls}
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-200">VAT Based</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={gstBased}
                        onChange={(e) => setGstBased(e.target.checked)}
                        className={checkboxCls}
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-200">GST Based</span>
                    </label>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* ── Footer ── (the Additional Heads tab has never had a Clear button) */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <SlidersHorizontal size={10} /> Document Setup
          </p>
          <div className="flex items-center gap-2">
            {activeTab !== "Additional Heads" && (
              <button
                type="button"
                onClick={handleClear}
                className="h-9 px-5 text-[13px] font-medium border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer"
              >
                <RefreshCw size={13} />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Save size={13} />
              {isSubmitting ? "Saving..." : documentId ? "Update" : "Submit"}
            </button>
          </div>
        </div>
      </div>

      <AlertDialog open={showTaxMasterAlert} onOpenChange={setShowTaxMasterAlert}>
        <AlertDialogContent className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-800 dark:text-slate-100">
              Tax Master required
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-500 dark:text-slate-400">
              Please select Tax Master before choosing Invoice TaxType.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => setShowTaxMasterAlert(false)}
              className="bg-[#004687] hover:bg-[#003a73] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white cursor-pointer"
            >
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showValidationAlert} onOpenChange={setShowValidationAlert}>
        <AlertDialogContent className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-800 dark:text-slate-100">
              Required fields missing
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-slate-500 dark:text-slate-400">
                <p>Please fill in the following fields before submitting:</p>
                <ul className="list-disc pl-5 space-y-0.5 max-h-48 overflow-y-auto text-slate-700 dark:text-slate-200">
                  {missingFields.map((field) => (
                    <li key={field}>{field}</li>
                  ))}
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => setShowValidationAlert(false)}
              className="bg-[#004687] hover:bg-[#003a73] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white cursor-pointer"
            >
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
