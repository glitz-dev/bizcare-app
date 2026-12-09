import { useEffect, useState } from "react";
import {
  Hash,
  ListOrdered,
  MapPinned,
  Globe2,
  ChevronDown,
  X,
  Check as CheckIcon,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { PageHeader } from "../common/PageHeader";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";

// IMPORTANT: Update this import path to match your project structure!
import {
  fetchCountryStartWith,
  checkStateDuplication,
  createNewState,
  updateState,
  type StateDetail,
} from "../store/features/settings/stateSlice";

// ─── Shared style tokens (mirrors Createbank) ────────────────────────────────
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

// ─── Searchable dropdown (Radix Popover + Command) ───────────────────────────
interface SearchableOption {
  value: string;
  label: string;
}

function SearchableSelect({
  options,
  value,
  onChange,
  placeholder,
  loading,
  emptyText = "No results found.",
  searchValue,
  onSearchValueChange,
}: {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  loading?: boolean;
  emptyText?: string;
  /** Pass to make the search box controlled (e.g. for server-side search). */
  searchValue?: string;
  onSearchValueChange?: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const isServerSearch = onSearchValueChange !== undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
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
              selected
                ? "text-slate-700 dark:text-slate-200"
                : "text-slate-300 dark:text-slate-500"
            )}
          >
            {selected ? selected.label : placeholder}
          </span>
          <span className="flex items-center gap-1 text-slate-400 shrink-0">
            {value && (
              <span
                role="button"
                aria-label="Clear selection"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                }}
                className="hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X size={13} />
              </span>
            )}
            {loading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <ChevronDown size={13} />
            )}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
      >
        <Command shouldFilter={!isServerSearch}>
          <CommandInput
            placeholder="Search..."
            className="h-9 text-sm"
            {...(isServerSearch
              ? { value: searchValue, onValueChange: onSearchValueChange }
              : {})}
          />
          <CommandList>
            <CommandEmpty>{loading ? "Loading..." : emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  onSelect={() => {
                    onChange(option.value === value ? "" : option.value);
                    setOpen(false);
                  }}
                  className="text-sm cursor-pointer"
                >
                  <CheckIcon
                    size={14}
                    className={cn(
                      "mr-2 shrink-0 text-[#004687] dark:text-blue-400",
                      value === option.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {option.label}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

interface CreateStateProps {
  /** Called when the user clicks "State Details" — typically navigates back to the State list. */
  onBack?: () => void;
  /** When provided, the form works in edit mode and updates this state. */
  editState?: StateDetail | null;
}

export default function CreateState({ onBack, editState = null }: CreateStateProps) {
  const isEdit = !!editState;
  const dispatch = useDispatch<AppDispatch>();
  const { countryList, countryListLoading } = useSelector(
    (state: RootState) => state.state
  );

  const [countrySearch, setCountrySearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handle = setTimeout(() => {
      dispatch(fetchCountryStartWith({ startWith: countrySearch }));
    }, 300);
    return () => clearTimeout(handle);
  }, [dispatch, countrySearch]);

  const baseCountryOptions: SearchableOption[] = countryList.map((c) => ({
    value: String(c.CountryID),
    label: c.CountryName,
  }));

  const countryEmptyText = countrySearch.trim()
    ? `No countries found for "${countrySearch.trim()}"`
    : "No results found.";

  const [code, setCode] = useState("");
  const [number, setNumber] = useState("");
  const [stateName, setStateName] = useState("");
  const [country, setCountry] = useState("");
  const [common, setCommon] = useState(true);
  const [active, setActive] = useState(true);
  const [countryLabel, setCountryLabel] = useState("");

  // Keep the selected country visible even when the server-side search no longer returns it
  const countryOptions: SearchableOption[] =
    country && !baseCountryOptions.some((o) => o.value === country)
      ? [{ value: country, label: countryLabel }, ...baseCountryOptions]
      : baseCountryOptions;

  const handleCountryChange = (value: string) => {
    setCountry(value);
    setCountryLabel(countryOptions.find((o) => o.value === value)?.label ?? "");
  };

  const fillFromEditState = (st: StateDetail) => {
    setCode(st.StateCode ?? "");
    setNumber(st.StateNumber ?? "");
    setStateName(st.StateName ?? "");
    setCountry(String(st.CountryID));
    setCountryLabel(st.CountryM?.CountryName ?? st.CountryName ?? "");
    setCommon(st.Common);
    setActive(st.Active);
  };

  // Prefill the form in edit mode
  useEffect(() => {
    if (editState) fillFromEditState(editState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editState]);

  const handleClear = () => {
    // In edit mode, "Reset" restores the loaded values instead of blanking the form
    if (editState) {
      fillFromEditState(editState);
      return;
    }
    setCode("");
    setNumber("");
    setStateName("");
    setCountry("");
    setCountryLabel("");
    setCommon(true);
    setActive(true);
  };

  const handleSubmit = async () => {
    if (!stateName.trim() || !country) {
      toast.error("Please enter a State Name and select a Country.");
      return;
    }

    try {
      setIsSubmitting(true);

      // 1. Check for duplication (excluding the current record when editing)
      const isDuplicate = await dispatch(
        checkStateDuplication({
          stateName: stateName.trim(),
          stateId: editState?.StateID ?? 0,
        })
      ).unwrap();

      if (isDuplicate) {
        toast.error("State name already exists.");
        setIsSubmitting(false);
        return;
      }

      const selectedCountryLabel =
        countryOptions.find((c) => c.value === country)?.label || countryLabel;

      if (editState) {
        // 2a. Update the existing state
        const countryChanged = Number(country) !== editState.CountryID;

        await dispatch(
          updateState({
            payload: {
              ...editState,
              StateName: stateName.trim(),
              StateCode: code.trim(),
              StateNumber: number.trim(),
              CountryID: Number(country),
              CountryName: selectedCountryLabel,
              // The nested country object only describes the old country, so drop it when changed
              CountryM: countryChanged ? null : editState.CountryM,
              Common: common,
              Active: active,
            },
          })
        ).unwrap();

        toast.success("State updated successfully");
      } else {
        // 2b. Create new state
        await dispatch(
          createNewState({
            payload: {
              StateID: 0,
              StateName: stateName.trim(),
              StateCode: code.trim(),
              StateNumber: number.trim(),
              CountryID: Number(country),
              CountryName: selectedCountryLabel,
              Common: common,
              Active: active,
            },
          })
        ).unwrap();

        toast.success("State created successfully");
      }

      // 3. Return to previous page to refetch data
      if (onBack) {
        onBack();
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast.error(
        typeof error === "string"
          ? error
          : isEdit
            ? "Failed to update state."
            : "Failed to create new state."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const checkboxCls =
    "h-4 w-4 rounded border-slate-300 cursor-pointer accent-[#004687] dark:accent-[#3091ff]";

  return (
    <div>
      {/* ── Page Header ── */}
      <PageHeader
        title="State"
        subtitle={isEdit ? "State Edit" : "State Setup"}
        icon={<MapPinned size={16} className="text-white" />}
        {...(onBack
          ? {
              showCreateButton: true,
              createButtonLabel: "State Details",
              onCreateClick: onBack,
            }
          : {})}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">
          {/* ── STATE DETAILS ── */}
          <div className={sectionCls}>
            <SectionHeader icon={MapPinned} title="State Details" />
            <div className={cn(sectionBodyCls, "space-y-4")}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <FieldShell icon={<Hash size={11} />} label="Code">
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Code"
                    className={fieldInputCls}
                  />
                </FieldShell>

                <FieldShell icon={<ListOrdered size={11} />} label="Number">
                  <input
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="Number"
                    className={fieldInputCls}
                  />
                </FieldShell>

                <FieldShell icon={<MapPinned size={11} />} label="State">
                  <input
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className={fieldInputCls}
                  />
                </FieldShell>

                <FieldShell icon={<Globe2 size={11} />} label="Country">
                  <SearchableSelect
                    options={countryOptions}
                    value={country}
                    onChange={handleCountryChange}
                    placeholder="Select Country"
                    loading={countryListLoading}
                    searchValue={countrySearch}
                    onSearchValueChange={setCountrySearch}
                    emptyText={countryEmptyText}
                  />
                </FieldShell>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={common}
                    onChange={(e) => setCommon(e.target.checked)}
                    className={checkboxCls}
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Common
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className={checkboxCls}
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Active
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <SlidersHorizontal size={10} /> State Master
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              disabled={isSubmitting}
              className="h-9 px-5 text-[13px] font-medium border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw size={13} />
              {isEdit ? "Reset" : "Clear"}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              {isSubmitting ? "Saving..." : isEdit ? "Update" : "Submit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
