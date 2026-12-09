import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  GitBranch,
  Hash,
  Building2,
  FileText,
  Phone,
  Coins,
  Clock,
  MapPin,
  Image,
  Check,
  ChevronsUpDown,
  X,
  RotateCcw,
} from "lucide-react";
import { PageHeader } from "../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchCurrencyStartWith,
  fetchTimeZoneStartWith,
  checkBranchDuplication,
  createNewBranch,
  fetchGetBranch,
  updateBranch,
  clearGetBranch,
  type CreateBranchPayload,
  type BranchDetails,
  type UpdateBranchPayload,
} from "../store/features/settings/branchSlice";

// ─── Shared style tokens (light: #004687, dark: #3091ff) ───────────────────
const FOCUS_RING =
  "focus-visible:ring-1 focus-visible:ring-[#004687] dark:focus-visible:ring-[#3091ff]";

const INPUT_CLS = `h-9 text-sm border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500 ${FOCUS_RING}`;

const PRIMARY_BTN =
  "bg-[#004687] hover:bg-[#003a70] dark:bg-[#3091ff] dark:hover:bg-[#79b8ff] text-white";

const OUTLINE_BTN =
  "border-[#004687] text-[#004687] hover:text-[#004687] dark:border-[#3091ff] dark:text-[#3091ff] dark:hover:text-[#3091ff] dark:bg-transparent";

const CARD_CLS =
  "bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm overflow-hidden";

const POPOVER_CLS = "dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200";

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
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <span className="flex h-5 w-5 items-center justify-center rounded-md shrink-0 bg-[#EAF1FA] text-[#004687] dark:bg-[#3091ff]/20 dark:text-[#79b8ff]">
          {icon}
        </span>
        <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </label>
      </div>
      {children}
    </div>
  );
}

// ─── Searchable select (server-driven: fetches on open + on search) ───────
interface SearchableSelectItem {
  id: string;
  label: string;
}

function SearchableSelect({
  displayValue,
  onSelect,
  onClear,
  placeholder,
  items,
  loading,
  onOpen,
  onSearch,
}: {
  displayValue: string;
  onSelect: (item: SearchableSelectItem) => void;
  onClear: () => void;
  placeholder: string;
  items: SearchableSelectItem[];
  loading: boolean;
  onOpen: () => void;
  onSearch: (query: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleSearchChange(query: string) {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => onSearch(query), 300);
  }

  return (
    <div className="relative">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) onOpen();
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex h-9 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 text-sm focus-visible:outline-none cursor-pointer dark:border-slate-700 dark:bg-slate-900",
              FOCUS_RING,
              displayValue
                ? "text-slate-900 dark:text-slate-200"
                : "text-slate-400 dark:text-slate-500"
            )}
          >
            <span className="truncate">{displayValue || placeholder}</span>
            <ChevronsUpDown size={14} className="shrink-0 text-slate-400 dark:text-slate-400" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          className={cn("w-[--radix-popover-trigger-width] p-0", POPOVER_CLS)}
          align="start"
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder={`Search ${placeholder.replace("Select ", "")}...`}
              onValueChange={handleSearchChange}
              className="dark:text-slate-200"
            />
            <CommandList>
              {loading && (
                <div className="py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                  Loading...
                </div>
              )}
              {!loading && items.length === 0 && (
                <CommandEmpty className="dark:text-slate-500">No results found.</CommandEmpty>
              )}
              <CommandGroup>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={item.id}
                    onSelect={() => {
                      onSelect(item);
                      setOpen(false);
                    }}
                    className="dark:text-slate-300 dark:data-[selected=true]:bg-slate-800"
                  >
                    <Check
                      size={14}
                      className={cn(
                        "mr-2 text-[#004687] dark:text-[#79b8ff]",
                        displayValue === item.label ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {item.label}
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
          className="absolute right-8 top-1/2 -translate-y-1/2 h-4 w-4 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
          aria-label={`Clear ${placeholder}`}
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

interface CreateBranchProps {
  /** Called when the user clicks "Branch Details" — typically navigates back to the Branch list. */
  onBack?: () => void;
  /** Called with the core fields when the user clicks "Submit". */
  onSubmit?: (data: { code: string; name: string; address: string }) => void;
  /** When set, the form loads this branch and saves with UpdateBranch instead of creating. */
  branchId?: number;
}

export default function CreateBranch({ onBack, onSubmit, branchId }: CreateBranchProps) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    currencyList,
    currencyLoading,
    timeZoneList,
    timeZoneLoading,
    branchDetails,
    branchDetailsError,
  } = useSelector((s: RootState) => s.branch);

  const isEdit = branchId !== undefined;
  // Ignore a branch left in the store by a previous edit
  const editingBranch =
    isEdit && branchDetails?.BranchID === branchId ? branchDetails : null;

  const currencyItems: SearchableSelectItem[] = currencyList.map((c) => ({
    id: String(c.CurrencyID),
    label: `${c.Currency} (${c.CurrencyCode})`,
  }));
  const timeZoneItems: SearchableSelectItem[] = timeZoneList.map((t) => ({
    id: String(t.TimeZoneID),
    label: t.TimeZoneDesc,
  }));

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [printTitle, setPrintTitle] = useState("");
  const [phone, setPhone] = useState("");
  const [currency, setCurrency] = useState("");
  const [currencyLabel, setCurrencyLabel] = useState("");
  const [timezone, setTimezone] = useState("");
  const [timezoneLabel, setTimezoneLabel] = useState("");
  const [address, setAddress] = useState("");
  const [gstin, setGstin] = useState("");
  const [logoPath, setLogoPath] = useState("");
  const [taxApplicable, setTaxApplicable] = useState(false);
  const [taxType, setTaxType] = useState<"GST" | "VAT">("GST");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Edit mode: load the branch and fill the form ──
  useEffect(() => {
    if (branchId === undefined) return;
    dispatch(fetchGetBranch({ branchId }));
    return () => {
      dispatch(clearGetBranch());
    };
  }, [dispatch, branchId]);

  useEffect(() => {
    if (branchDetailsError) toast.error(branchDetailsError);
  }, [branchDetailsError]);

  useEffect(() => {
    if (editingBranch) populateForm(editingBranch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingBranch]);

  function populateForm(b: BranchDetails) {
    setCode(b.BranchCode ?? "");
    setName(b.BranchName ?? "");
    setPrintTitle(b.ShortName ?? "");
    setPhone(b.PhoneNo ?? "");
    setCurrency(b.CurrencyID ? String(b.CurrencyID) : "");
    setCurrencyLabel(b.CurrencyM ? `${b.CurrencyM.Currency} (${b.CurrencyM.CurrencyCode})` : "");
    setTimezone(b.TimeZoneID ? String(b.TimeZoneID) : "");
    setTimezoneLabel(b.TimeZoneM?.TimeZoneDesc ?? "");
    setAddress(b.Address ?? "");
    setGstin(b.GSTIN ?? "");
    setLogoPath(b.LogoPath ?? "");
  }

  function handleClear() {
    // Edit mode: Clear puts back the saved values
    if (editingBranch) {
      populateForm(editingBranch);
      return;
    }

    setCode("");
    setName("");
    setPrintTitle("");
    setPhone("");
    setCurrency("");
    setCurrencyLabel("");
    setTimezone("");
    setTimezoneLabel("");
    setAddress("");
    setGstin("");
    setLogoPath("");
    setTaxApplicable(false);
    setTaxType("GST");
  }

  async function handleSubmit() {
    const trimmedCode = code.trim();
    const trimmedName = name.trim();

    if (!trimmedCode || !trimmedName) return;

    setIsSubmitting(true);
    try {
      const isDuplicate = await dispatch(
        checkBranchDuplication({
          branchCode: trimmedCode,
          branchName: trimmedName,
          branchId: branchId ?? 0,
        })
      ).unwrap();

      if (isDuplicate) {
        toast.error("Branch already exists.");
        return;
      }

      const selectedCurrency = currencyList.find(
        (c) => String(c.CurrencyID) === currency
      );

      if (isEdit) {
        if (!editingBranch) return;

        // Keep the saved currency name when the currency wasn't changed (the list may not be loaded)
        const currencyName =
          selectedCurrency?.Currency ??
          (currency === String(editingBranch.CurrencyID)
            ? editingBranch.CurrencyM?.Currency ?? ""
            : "");

        const updatePayload: UpdateBranchPayload = {
          ...editingBranch, // keeps every field this form doesn't edit (GUID, FinYearID, user/entry info, ...)
          BranchCode: trimmedCode,
          BranchName: trimmedName,
          ShortName: printTitle.trim(),
          PhoneNo: phone.trim(),
          Address: address.trim(),
          Currency: currencyName,
          CurrencyID: currency ? Number(currency) : 0,
          TimeZoneDesc: timezoneLabel,
          TimeZoneID: timezone ? Number(timezone) : 0,
          GSTIN: gstin.trim(),
          LogoPath: logoPath.trim(),
        };

        await dispatch(updateBranch({ payload: updatePayload })).unwrap();

        toast.success("Branch updated successfully.");
        onSubmit?.({ code: trimmedCode, name: trimmedName, address: address.trim() });
        onBack?.();
        return;
      }

      const payload: CreateBranchPayload = {
        BranchID: 0,
        BranchCode: trimmedCode,
        BranchName: trimmedName,
        ShortName: printTitle.trim(),
        PhoneNo: phone.trim(),
        Address: address.trim(),
        Currency: selectedCurrency?.Currency ?? "",
        CurrencyID: currency ? Number(currency) : 0,
        TimeZoneDesc: timezoneLabel,
        TimeZoneID: timezone ? Number(timezone) : 0,
        GSTIN: gstin.trim(),
        LogoPath: logoPath.trim(),
        TaxApplicable: taxApplicable,
      };

      await dispatch(createNewBranch({ payload })).unwrap();

      toast.success("Branch created successfully.");
      onSubmit?.({ code: trimmedCode, name: trimmedName, address: address.trim() });
      onBack?.();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save branch. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Edit mode: wait for GetBranch before showing the form
  if (isEdit && !editingBranch) {
    return (
      <div className="flex flex-col h-full min-h-screen bg-slate-50 dark:bg-[#0d1117]">
        <PageHeader
          title="Branch"
          subtitle="Edit Branch"
          icon={<GitBranch size={16} className="text-white" />}
          {...(onBack
            ? {
                showCreateButton: true,
                createButtonLabel: "Branch Details",
                onCreateClick: onBack,
              }
            : {})}
        />
        <div className="p-5 text-center text-xs text-slate-400 dark:text-slate-500 py-10">
          {branchDetailsError ? "Unable to load branch." : "Loading branch..."}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-screen bg-slate-50 dark:bg-[#0d1117]">
      <PageHeader
        title="Branch"
        subtitle={isEdit ? "Edit Branch" : "Branch Setup"}
        icon={<GitBranch size={16} className="text-white" />}
        {...(onBack
          ? {
              showCreateButton: true,
              createButtonLabel: "Branch Details",
              onCreateClick: onBack,
            }
          : {})}
      />

      <div className="flex flex-col gap-3 p-4 flex-1 overflow-auto">
        <div className={CARD_CLS}>
          <div className="p-6 space-y-5">
            {/* Row 1 — Code / Branch / Print Title */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldShell icon={<Hash size={11} />} label="Code">
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Branch Code"
                  className={INPUT_CLS}
                />
              </FieldShell>

              <FieldShell icon={<Building2 size={11} />} label="Branch">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Branch Name"
                  className={INPUT_CLS}
                />
              </FieldShell>

              <FieldShell icon={<FileText size={11} />} label="Print Title">
                <Input
                  value={printTitle}
                  onChange={(e) => setPrintTitle(e.target.value)}
                  placeholder="Print Title"
                  className={INPUT_CLS}
                />
              </FieldShell>
            </div>

            {/* Row 2 — Phone / Base Currency / Timezone */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldShell icon={<Phone size={11} />} label="Phone">
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile/Phone No."
                  className={INPUT_CLS}
                />
              </FieldShell>

              <FieldShell icon={<Coins size={11} />} label="Base Currency">
                <SearchableSelect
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
                  items={currencyItems}
                  loading={currencyLoading}
                  onOpen={() => dispatch(fetchCurrencyStartWith())}
                  onSearch={(query) => dispatch(fetchCurrencyStartWith({ startWith: query }))}
                />
              </FieldShell>

              <FieldShell icon={<Clock size={11} />} label="Timezone">
                <SearchableSelect
                  displayValue={timezoneLabel}
                  onSelect={(item) => {
                    setTimezone(item.id);
                    setTimezoneLabel(item.label);
                  }}
                  onClear={() => {
                    setTimezone("");
                    setTimezoneLabel("");
                  }}
                  placeholder="Select TimeZone"
                  items={timeZoneItems}
                  loading={timeZoneLoading}
                  onOpen={() => dispatch(fetchTimeZoneStartWith())}
                  onSearch={(query) => dispatch(fetchTimeZoneStartWith({ startWith: query }))}
                />
              </FieldShell>
            </div>

            {/* Row 3 — Address / GSTIN + Tax Applicable / Logo Path */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldShell icon={<MapPin size={11} />} label="Address">
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Address"
                  rows={4}
                  className={cn(
                    "w-full rounded-md border border-slate-200 px-3 py-2 text-sm resize-none focus-visible:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500",
                    FOCUS_RING
                  )}
                />
              </FieldShell>

              <div className="space-y-4">
                <FieldShell icon={<FileText size={11} />} label="GSTIN">
                  <Input
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    placeholder="GSTIN"
                    className={INPUT_CLS}
                  />
                </FieldShell>

                {!isEdit && (
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={taxApplicable}
                        onChange={(e) => setTaxApplicable(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 cursor-pointer accent-[#004687] dark:accent-[#3091ff]"
                      />
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Tax Applicable
                      </span>
                    </label>

                    {taxApplicable && (
                      <div className="flex items-center gap-4">
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="taxType"
                            checked={taxType === "GST"}
                            onChange={() => setTaxType("GST")}
                            className="h-4 w-4 cursor-pointer accent-[#004687] dark:accent-[#3091ff]"
                          />
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            GST
                          </span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="taxType"
                            checked={taxType === "VAT"}
                            onChange={() => setTaxType("VAT")}
                            className="h-4 w-4 cursor-pointer accent-[#004687] dark:accent-[#3091ff]"
                          />
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            VAT
                          </span>
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <FieldShell icon={<Image size={11} />} label="Logo Path">
                <Input
                  value={logoPath}
                  onChange={(e) => setLogoPath(e.target.value)}
                  placeholder="Logo Path"
                  className={INPUT_CLS}
                />
              </FieldShell>
            </div>
          </div>

          {/* ── Footer actions ──────────────────────────────────────────── */}
          <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <Button
              type="button"
              variant="outline"
              onClick={handleClear}
              className={cn("h-9 text-xs font-semibold gap-1.5 shadow-none cursor-pointer", OUTLINE_BTN)}
            >
              <RotateCcw size={13} />
              Clear
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={!name.trim() || !code.trim() || isSubmitting}
              className={cn("h-9 text-xs font-semibold gap-1.5 shadow-none cursor-pointer", PRIMARY_BTN)}
            >
              <Check size={14} />
              {isSubmitting ? "Saving..." : isEdit ? "Update" : "Submit"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
