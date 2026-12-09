import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
  Coins,
  Hash,
  Type,
  Percent,
  RefreshCw,
  Save,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "../common/PageHeader";
import type { AppDispatch, RootState } from "@/store";
import {
  checkCurrencyDuplication,
  createNewCurrency,
  fetchCurrencyById,
  updateCurrency,
  type CreateCurrencyPayload,
  type CurrencyDetail,
} from "../store/features/settings/currencySlice";

// ─── Shared style tokens (mirrors GenerateCountercash) ───────────────────────
const fieldInputCls =
  "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark]";
const labelCls =
  "flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const labelIconCls = "text-[#004687] dark:text-blue-400";
const sectionCls =
  "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm";
const sectionHeaderCls =
  "px-4 py-3 bg-gradient-to-r from-[#004687] via-[#0062b8] to-[#0080eb] dark:from-[#0278ff] dark:via-[#0278ff] dark:to-[#0278ff] border-b border-[#004687]/20 dark:border-blue-800/50 rounded-t-xl flex items-center gap-2";
const sectionBodyCls = "px-5 pt-5 pb-5";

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
  ...inputProps
}: { label: string; icon: LucideIcon } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <FieldLabel icon={icon} label={label} />
      <input {...inputProps} className={fieldInputCls} />
    </div>
  );
}

interface CreateCurrencyProps {
  /** When provided, the form loads and edits this currency instead of creating a new one. */
  currencyId?: number;
  /** Called when the user clicks "Currency Details" — typically navigates back to the Currency list. */
  onBack?: () => void;
}

export default function CreateCurrency({ currencyId, onBack }: CreateCurrencyProps) {
  const dispatch = useDispatch<AppDispatch>();
  const isEditing = currencyId != null;

  const { currencyDetail } = useSelector(
    (state: RootState) => state.currency
  );

  const [originalDetail, setOriginalDetail] = useState<CurrencyDetail | null>(null);
  const [code, setCode] = useState("");
  const [sign, setSign] = useState("");
  const [currency, setCurrency] = useState("");
  const [exchangeRate, setExchangeRate] = useState("");
  const [active, setActive] = useState(true);
  const [common, setCommon] = useState(true);
  const [rateDirection, setRateDirection] = useState<"baseToCurrency" | "currencyToBase">(
    "baseToCurrency"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch the currency to edit when a currencyId is provided
  useEffect(() => {
    if (isEditing) {
      dispatch(fetchCurrencyById({ currencyId }));
    }
  }, [isEditing, currencyId, dispatch]);

  // Prefill the form once the currency detail loads
  useEffect(() => {
    if (isEditing && currencyDetail && currencyDetail.CurrencyID === currencyId) {
      setOriginalDetail(currencyDetail);
      setCode(currencyDetail.CurrencyCode ?? "");
      setSign(currencyDetail.Symbol ?? "");
      setCurrency(currencyDetail.Currency ?? "");
      setActive(currencyDetail.Active);
      setCommon(currencyDetail.Common);
    }
  }, [isEditing, currencyDetail, currencyId]);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const isDuplicate = await dispatch(
        checkCurrencyDuplication({
          currencyName: currency,
          currencyId: isEditing ? currencyId : undefined,
        })
      ).unwrap();

      if (isDuplicate) {
        toast.error(`"${currency}" already exists. Please use a different name.`);
        return;
      }

      if (isEditing && originalDetail) {
        const payload: CurrencyDetail = {
          ...originalDetail,
          CurrencyCode: code,
          Currency: currency,
          Symbol: sign,
          Active: active,
          Common: common,
        };

        await dispatch(updateCurrency({ payload })).unwrap();
        toast.success("Currency updated successfully.");
        onBack?.();
      } else {
        const payload: CreateCurrencyPayload = {
          CurrencyID: 0,
          CurrencyCode: code,
          Currency: currency,
          Symbol: sign,
          ExchRate: Number(exchangeRate) || 0,
          Active: active,
          Common: common,
          BaseToCur: rateDirection === "baseToCurrency",
          CurToBase: rateDirection === "currencyToBase",
        };

        await dispatch(createNewCurrency({ payload })).unwrap();
        toast.success("Currency saved successfully.");
      }
    } catch (err) {
      toast.error(
        typeof err === "string"
          ? err
          : `Failed to ${isEditing ? "update" : "save"} currency.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      {/* ── Page Header ── */}
      <PageHeader
        title="Currency"
        subtitle={isEditing ? "Edit Currency" : "Currency Setup"}
        icon={<Coins size={16} className="text-white" />}
        {...(onBack
          ? {
              showCreateButton: true,
              createButtonLabel: "Currency Details",
              onCreateClick: onBack,
            }
          : {})}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">
          {/* ── CURRENCY DETAILS ── */}
          <div className={sectionCls}>
            <SectionHeader icon={Coins} title={isEditing ? "Edit Currency" : "Currency Details"} />
            <div className={sectionBodyCls}>
              {/* Row 1 — Code / Sign / Currency / Exchange Rate */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <FormField
                  label="Code"
                  placeholder="Currency Code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  icon={Hash}
                />
                <FormField
                  label="Sign"
                  placeholder="Sign"
                  value={sign}
                  onChange={(e) => setSign(e.target.value)}
                  icon={Type}
                />
                <FormField
                  label="Currency"
                  placeholder="Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  icon={Coins}
                />
                <FormField
                  label="Exchange Rate"
                  placeholder="Currency Rate"
                  value={exchangeRate}
                  onChange={(e) => setExchangeRate(e.target.value)}
                  icon={Percent}
                />
              </div>

              {/* Row 2 — Active / Common / Base To Currency / Currency To Base */}
              <div className="flex flex-wrap items-center gap-6 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 cursor-pointer accent-[#004687] dark:accent-[#3091ff]"
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Active</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={common}
                    onChange={(e) => setCommon(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 cursor-pointer accent-[#004687] dark:accent-[#3091ff]"
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Common</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="rateDirection"
                    checked={rateDirection === "baseToCurrency"}
                    onChange={() => setRateDirection("baseToCurrency")}
                    className="h-4 w-4 cursor-pointer accent-[#004687] dark:accent-[#3091ff]"
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Base To Currency
                  </span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="rateDirection"
                    checked={rateDirection === "currencyToBase"}
                    onChange={() => setRateDirection("currencyToBase")}
                    className="h-4 w-4 cursor-pointer accent-[#004687] dark:accent-[#3091ff]"
                  />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Currency To Base
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <SlidersHorizontal size={10} /> Currency Master
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="h-9 px-5 text-[13px] font-medium border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer"
            >
              <RefreshCw size={13} />
              Clear
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Save size={13} />
              {isSubmitting ? "Saving..." : isEditing ? "Update" : "Submit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
