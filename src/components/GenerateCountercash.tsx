"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Wallet,
  LockOpen,
  Lock,
  X,
  Coins,
  Clock,
  Cpu,
  UserRound,
  CalendarDays,
  Receipt,
  Banknote,
  Undo2,
  RefreshCcw,
  RefreshCw,
  PiggyBank,
  CreditCard,
  ArrowLeftRight,
  Calculator,
  FileText,
  Check,
  ChevronsUpDown,
  Save,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";

import type { RootState, AppDispatch } from "@/store";
import {
  fetchShiftsStartWith,
  fetchMachineCodesStartWith,
  fetchUserStartWith,
  clearShiftsStartWith,
  clearMachineCodesStartWith,
  clearUserStartWith,
} from "@/store/features/settings/countercashSlice"; // adjust path to match actual slice location

import { PageHeader } from "../common/PageHeader";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// ─── Shared style tokens (mirrors CreateSalesOrder) ──────────────────────────
const fieldInputCls =
  "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark]";
const fieldInputReadOnlyCls =
  "w-full h-9 px-3 text-[13px] text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg cursor-not-allowed";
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

const thCls =
  "py-2.5 px-3 font-semibold text-[#004687]/70 dark:text-blue-300/80 text-[11px] tracking-wide whitespace-nowrap";

// ─── Shared sub-components ───────────────────────────────────────────────────
function FieldLabel({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <label className={labelCls}>
      <span className={labelIconCls}>
        <Icon size={11} />
      </span>
      {label}
    </label>
  );
}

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

function FormField({
  label,
  icon,
  readOnly,
  ...inputProps
}: { label: string; icon: LucideIcon } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <FieldLabel icon={icon} label={label} />
      <input
        {...inputProps}
        readOnly={readOnly}
        className={readOnly ? fieldInputReadOnlyCls : fieldInputCls}
      />
    </div>
  );
}

// Searchable select (Popover + Command), same pattern as the Customer picker
// in CreateSalesOrder. The options come from the *StartWith APIs, so the search
// box queries the server (debounced) instead of filtering a local list.
interface SelectOption {
  id: number;
  label: string;
}

interface SearchSelectFieldProps {
  label: string;
  placeholder: string;
  value: SelectOption | null;
  options: SelectOption[];
  onChange: (value: SelectOption | null) => void;
  onSearch?: (query: string) => void;
  loading?: boolean;
  icon: LucideIcon;
}

function SearchSelectField({
  label,
  placeholder,
  value,
  options,
  onChange,
  onSearch,
  loading,
  icon,
}: SearchSelectFieldProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const onSearchRef = useRef(onSearch);
  onSearchRef.current = onSearch;
  const firstRun = useRef(true);

  // Ask the API for matches 300 ms after the user stops typing
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const t = setTimeout(() => onSearchRef.current?.(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next && query) setQuery(""); // reopen with the full list
  };

  return (
    <div>
      <FieldLabel icon={icon} label={label} />
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <div
            role="combobox"
            aria-expanded={open}
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && handleOpenChange(true)}
            className={`${comboTriggerCls} w-full ${
              open ? "ring-2 ring-sky-500/30 border-sky-400" : ""
            } ${
              value
                ? "text-slate-700 dark:text-slate-200"
                : "text-slate-300 dark:text-slate-500"
            }`}
          >
            <span className="flex-1 truncate">{value?.label || placeholder}</span>
            {value ? (
              <button
                type="button"
                aria-label={`Clear ${label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(null);
                }}
                className="shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={14} />
              </button>
            ) : (
              <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
            )}
          </div>
        </PopoverTrigger>
        <PopoverContent
          className="p-0 w-[--radix-popover-trigger-width]"
          align="start"
          style={{ zIndex: 50 }}
        >
          <Command shouldFilter={false}>
            <CommandInput
              value={query}
              onValueChange={setQuery}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="text-sm"
            />
            <CommandList>
              <CommandEmpty>
                {loading ? "Loading…" : `No ${label.toLowerCase()} found.`}
              </CommandEmpty>
              <CommandGroup>
                {options.map((opt) => (
                  <CommandItem
                    key={opt.id}
                    value={String(opt.id)}
                    onSelect={() => {
                      onChange(opt);
                      setOpen(false);
                    }}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Check
                      size={14}
                      className={`text-[#004687] dark:text-blue-400 ${
                        value?.id === opt.id ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                      {opt.label}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

// ─── Coinage list ─────────────────────────────────────────────────────────────
const COIN_DENOMINATIONS = [
  { label: ".50", value: 0.5 },
  { label: "1", value: 1 },
  { label: "2", value: 2 },
  { label: "5", value: 5 },
  { label: "10", value: 10 },
  { label: "20", value: 20 },
  { label: "50", value: 50 },
  { label: "100", value: 100 },
  { label: "500", value: 500 },
  { label: "2000", value: 2000 },
];

interface CoinRow {
  coin: string;
  value: number;
  quantity: number;
}

// ─── Types ────────────────────────────────────────────────────────────────────
type CounterMode = "opening" | "closing";

interface GenerateCounterCashProps {
  onViewDetails?: () => void;
}

export default function GenerateCounterCash({ onViewDetails }: GenerateCounterCashProps) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    shiftList,
    shiftListLoading,
    shiftListError,
    machineCodeList,
    machineCodeListLoading,
    machineCodeListError,
    userList,
    userListLoading,
    userListError,
  } = useSelector((state: RootState) => state.counterCash);

  const [mode, setMode] = useState<CounterMode>("opening");

  const [shift, setShift] = useState<SelectOption | null>(null);
  const [machineCode, setMachineCode] = useState<SelectOption | null>(null);
  const [user, setUser] = useState<SelectOption | null>(null);
  const [salesDate, setSalesDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );

  const [openingCash, setOpeningCash] = useState("");

  // Closing-only fields
  const [salesAmount, setSalesAmount] = useState("");
  const [cashAmount, setCashAmount] = useState("");
  const [cashRefund, setCashRefund] = useState("");
  const [closingCash, setClosingCash] = useState("");
  const [cardAmount, setCardAmount] = useState("");
  const [cardRefund, setCardRefund] = useState("");
  const [closingCardAmount, setClosingCardAmount] = useState("");
  const [cashDifference, setCashDifference] = useState("");
  const [cardDifference, setCardDifference] = useState("");
  const [description, setDescription] = useState("");

  // ── Dropdown data (Shift / Machine Code / User): load the full lists once,
  //    then re-query the server as the user types in each picker ──
  useEffect(() => {
    dispatch(fetchShiftsStartWith());
    dispatch(fetchMachineCodesStartWith());
    dispatch(fetchUserStartWith());
    // Clear only the picker lists — the Counter Cash table shares this slice
    return () => {
      dispatch(clearShiftsStartWith());
      dispatch(clearMachineCodesStartWith());
      dispatch(clearUserStartWith());
    };
  }, [dispatch]);

  useEffect(() => {
    if (shiftListError) toast.error(shiftListError);
  }, [shiftListError]);
  useEffect(() => {
    if (machineCodeListError) toast.error(machineCodeListError);
  }, [machineCodeListError]);
  useEffect(() => {
    if (userListError) toast.error(userListError);
  }, [userListError]);

  const shiftOptions = useMemo<SelectOption[]>(
    () => shiftList.map((s: any) => ({ id: s.ShiftID, label: s.ShiftName })),
    [shiftList]
  );
  const machineOptions = useMemo<SelectOption[]>(
    () => machineCodeList.map((m: any) => ({ id: m.MachineID, label: m.MachineCode })),
    [machineCodeList]
  );
  const userOptions = useMemo<SelectOption[]>(
    () => userList.map((u: any) => ({ id: u.UserID, label: u.UserName })),
    [userList]
  );

  const searchShifts = (q: string) => dispatch(fetchShiftsStartWith({ startWith: q }));
  const searchMachineCodes = (q: string) => dispatch(fetchMachineCodesStartWith({ startWith: q }));
  const searchUsers = (q: string) => dispatch(fetchUserStartWith({ startWith: q }));

  const totalDifference = useMemo(() => {
    const cash = parseFloat(cashDifference) || 0;
    const card = parseFloat(cardDifference) || 0;
    return (cash + card).toFixed(2);
  }, [cashDifference, cardDifference]);

  const [coinage, setCoinage] = useState<CoinRow[]>(
    COIN_DENOMINATIONS.map((d) => ({ coin: d.label, value: d.value, quantity: 0 }))
  );

  const updateQuantity = (coin: string, qty: number) => {
    setCoinage((prev) =>
      prev.map((c) => (c.coin === coin ? { ...c, quantity: qty } : c))
    );
  };

  const coinageRows = useMemo(
    () =>
      coinage.map((c) => ({
        id: c.coin,
        coin: c.coin,
        quantity: c.quantity,
        amount: c.quantity * c.value,
      })),
    [coinage]
  );

  const totalCoinAmount = useMemo(
    () => coinageRows.reduce((sum, r) => sum + r.amount, 0),
    [coinageRows]
  );

  const clearForm = () => {
    setShift(null);
    setMachineCode(null);
    setUser(null);
    setOpeningCash("");
    setSalesAmount("");
    setCashAmount("");
    setCashRefund("");
    setClosingCash("");
    setCardAmount("");
    setCardRefund("");
    setClosingCardAmount("");
    setCashDifference("");
    setCardDifference("");
    setDescription("");
    setCoinage(COIN_DENOMINATIONS.map((d) => ({ coin: d.label, value: d.value, quantity: 0 })));
  };

  const handleSubmit = () => {
    // TODO: dispatch the actual Set-Counter-For-Opening / Set-Counter-For-Closing
    // thunk here once the API contract + slice conventions are confirmed.
    const payload = {
      mode,
      shiftId: shift?.id,
      shift: shift?.label,
      machineId: machineCode?.id,
      machineCode: machineCode?.label,
      userId: user?.id,
      user: user?.label,
      salesDate,
      openingCash,
      ...(mode === "closing" && {
        salesAmount,
        cashAmount,
        cashRefund,
        closingCash,
        cardAmount,
        cardRefund,
        closingCardAmount,
        cashDifference,
        cardDifference,
        totalDifference,
        description,
      }),
      coinage: coinageRows,
    };
    console.log("Submit counter cash", payload);
  };

  const modeBtnCls = (active: boolean) =>
    `h-8 px-3.5 text-[12px] font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
      active
        ? "bg-[#004687] dark:bg-[#3091ff] text-white hover:bg-[#003a73] dark:hover:bg-[#79b8ff]"
        : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
    }`;

  return (
    <div>
      {/* ── Page Header ── */}
      <PageHeader
        title="Counter Cash"
        subtitle="Cash Management"
        icon={<Wallet size={16} className="text-white" />}
        createButtonLabel="Counter Cash Details"
        onCreateClick={onViewDetails}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">
          {/* Mode toggle */}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMode("opening")}
              className={modeBtnCls(mode === "opening")}
            >
              <LockOpen size={13} />
              Set Counter for Opening
            </button>
            <button
              type="button"
              onClick={() => setMode("closing")}
              className={modeBtnCls(mode === "closing")}
            >
              <Lock size={13} />
              Set Counter for Closing
            </button>
          </div>

          {/* ── COUNTER DETAILS ── */}
          <div className={sectionCls}>
            <SectionHeader
              icon={mode === "opening" ? LockOpen : Lock}
              title={mode === "opening" ? "Counter Opening" : "Counter Closing"}
            />
            <div className={sectionBodyCls}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <SearchSelectField
                  label="Shift"
                  placeholder="Select Shift"
                  value={shift}
                  options={shiftOptions}
                  onChange={setShift}
                  onSearch={searchShifts}
                  loading={shiftListLoading}
                  icon={Clock}
                />
                <SearchSelectField
                  label="Machine Code"
                  placeholder="Select Machine Code"
                  value={machineCode}
                  options={machineOptions}
                  onChange={setMachineCode}
                  onSearch={searchMachineCodes}
                  loading={machineCodeListLoading}
                  icon={Cpu}
                />
                <SearchSelectField
                  label="User"
                  placeholder="Select User"
                  value={user}
                  options={userOptions}
                  onChange={setUser}
                  onSearch={searchUsers}
                  loading={userListLoading}
                  icon={UserRound}
                />
                <FormField
                  label="Opening Cash"
                  placeholder="Enter Opening Cash"
                  type="number"
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  icon={Wallet}
                />
                <FormField
                  label="Sales Date"
                  type="date"
                  value={salesDate}
                  onChange={(e) => setSalesDate(e.target.value)}
                  icon={CalendarDays}
                />
              </div>
            </div>
          </div>

          {/* ── CLOSING DETAILS ── */}
          {mode === "closing" && (
            <div className={sectionCls}>
              <SectionHeader icon={Receipt} title="Closing Details" />
              <div className={sectionBodyCls}>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <FormField
                    label="Sales Amount"
                    placeholder="Enter Sales Amount"
                    type="number"
                    value={salesAmount}
                    onChange={(e) => setSalesAmount(e.target.value)}
                    icon={Receipt}
                  />
                  <FormField
                    label="Cash Amount"
                    placeholder="Enter Cash Amount"
                    type="number"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(e.target.value)}
                    icon={Banknote}
                  />
                  <FormField
                    label="Cash Refund"
                    placeholder="Enter Cash Refund"
                    type="number"
                    value={cashRefund}
                    onChange={(e) => setCashRefund(e.target.value)}
                    icon={Undo2}
                  />
                  <FormField
                    label="Closing Cash"
                    placeholder="Enter Closing Cash"
                    type="number"
                    value={closingCash}
                    onChange={(e) => setClosingCash(e.target.value)}
                    icon={PiggyBank}
                  />

                  <FormField
                    label="Card Amount"
                    placeholder="Enter Card Amount"
                    type="number"
                    value={cardAmount}
                    onChange={(e) => setCardAmount(e.target.value)}
                    icon={CreditCard}
                  />
                  <FormField
                    label="Card Refund"
                    placeholder="Enter Card Refund"
                    type="number"
                    value={cardRefund}
                    onChange={(e) => setCardRefund(e.target.value)}
                    icon={RefreshCcw}
                  />
                  <FormField
                    label="Closing Card Amount"
                    placeholder="Enter Closing Card Amount"
                    type="number"
                    value={closingCardAmount}
                    onChange={(e) => setClosingCardAmount(e.target.value)}
                    icon={CreditCard}
                  />
                  <FormField
                    label="Cash Difference"
                    placeholder="Enter Cash Difference"
                    type="number"
                    value={cashDifference}
                    onChange={(e) => setCashDifference(e.target.value)}
                    icon={ArrowLeftRight}
                  />

                  <FormField
                    label="Card Difference"
                    placeholder="Enter Card Difference"
                    type="number"
                    value={cardDifference}
                    onChange={(e) => setCardDifference(e.target.value)}
                    icon={ArrowLeftRight}
                  />
                  <FormField
                    label="Total Difference"
                    type="number"
                    value={totalDifference}
                    readOnly
                    icon={Calculator}
                  />
                  <div className="col-span-2">
                    <FormField
                      label="Description"
                      placeholder="Enter Description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      icon={FileText}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── COINAGE LIST ── */}
          <div className={sectionCls}>
            <SectionHeader icon={Coins} title="Coinage List" />
            <div className="px-5 py-4">
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-[12px] text-left border-collapse">
                  <thead>
                    <tr className="bg-[#004687]/5 dark:bg-blue-900/20 border-b border-[#004687]/10 dark:border-blue-800/30">
                      <th className={`${thCls} text-left`} style={{ width: 36 }}>
                        #
                      </th>
                      <th className={`${thCls} text-left`}>Coin</th>
                      <th className={`${thCls} text-left`}>Quantity</th>
                      <th className={`${thCls} text-right`}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coinageRows.map((row, idx) => (
                      <tr
                        key={row.id}
                        className={`border-t border-slate-100 dark:border-slate-800 transition-colors ${
                          idx % 2 === 0
                            ? "bg-white dark:bg-slate-900"
                            : "bg-slate-50/40 dark:bg-slate-800/50"
                        } hover:bg-sky-50/30 dark:hover:bg-blue-900/30`}
                      >
                        <td className="px-3 py-1.5 text-center">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004687]/10 dark:bg-blue-900/30 text-[10px] font-bold text-[#004687] dark:text-blue-400">
                            {idx + 1}
                          </span>
                        </td>
                        <td className="px-3 py-1.5 font-medium text-slate-700 dark:text-slate-200">
                          {row.coin}
                        </td>
                        <td className="px-3 py-1.5">
                          <input
                            type="number"
                            min={0}
                            value={row.quantity}
                            onChange={(e) =>
                              updateQuantity(row.coin, Number(e.target.value) || 0)
                            }
                            className="w-28 h-8 px-2 text-[12px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition-all dark:[color-scheme:dark]"
                          />
                        </td>
                        <td className="px-3 py-1.5 text-right text-slate-600 dark:text-slate-300 tabular-nums">
                          {row.amount.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[#004687]/10 dark:border-blue-800/30 bg-[#004687]/5 dark:bg-blue-900/20">
                      <td
                        colSpan={3}
                        className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                      >
                        Total Coin Amount
                      </td>
                      <td className="px-3 py-2.5 text-right text-[13px] font-bold text-[#004687] dark:text-blue-300 tabular-nums">
                        {totalCoinAmount.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <SlidersHorizontal size={10} /> Counter Cash Management
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearForm}
              className="h-9 px-5 text-[13px] font-medium border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer"
            >
              <RefreshCw size={13} />
              Clear
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer"
            >
              <Save size={13} />
              {mode === "opening" ? "Submit Opening" : "Submit Closing"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
