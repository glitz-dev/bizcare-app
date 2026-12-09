import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
  Hash,
  Percent,
  AlignLeft,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Loader2,
  ListOrdered,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "../common/PageHeader";
import { cn } from "@/lib/utils";
import type { AppDispatch, RootState } from "@/store";
import {
  checkTaxCategoryDuplication,
  createNewTaxCategory,
  fetchTaxCategoryById,
  updateTaxCategory,
  clearSelectedTaxCategory,
} from "../store/features/settings/taxcategorySlice";

// ─── Shared style tokens (mirrors Createstate) ───────────────────────────────
const fieldInputCls =
  "w-full h-9 px-3 text-[13px] text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 placeholder:text-slate-300 dark:placeholder:text-slate-500 transition-all dark:[color-scheme:dark] disabled:opacity-70 disabled:cursor-not-allowed";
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

interface CreateTaxCategoryProps {
  onBack?: () => void;
  onSuccess?: () => void;
  /** When provided, the form opens in edit mode for this tax category. */
  taxCategoryId?: number;
  /** Current name of the row being edited — needed to run the duplication check before loading details. */
  initialTaxCategoryName?: string;
}

export default function CreateTaxCategory({
  onBack,
  onSuccess,
  taxCategoryId,
  initialTaxCategoryName,
}: CreateTaxCategoryProps) {
  const dispatch = useDispatch<AppDispatch>();
  const isEditMode = taxCategoryId != null;

  const { selectedTaxCategoryLoading } = useSelector((state: RootState) => state.taxCategory);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(isEditMode);

  const [code, setCode] = useState("");
  const [taxCategory, setTaxCategory] = useState("");
  const [taxPercentage, setTaxPercentage] = useState("");
  const [description, setDescription] = useState("");

  // ─── Edit mode: check duplication then load the record's details ──────────
  useEffect(() => {
    if (!isEditMode || taxCategoryId == null) return;

    let isCancelled = false;

    (async () => {
      try {
        setIsLoadingDetails(true);

        if (initialTaxCategoryName) {
          await dispatch(
            checkTaxCategoryDuplication({
              taxCategoryName: initialTaxCategoryName,
              taxCategoryId,
            })
          ).unwrap();
        }

        const detail = await dispatch(fetchTaxCategoryById({ taxCategoryId })).unwrap();

        if (isCancelled) return;

        setCode(detail.TaxCategoryCode ?? "");
        setTaxCategory(detail.TaxCategoryName ?? "");
        setTaxPercentage(
          detail.TaxValue !== null && detail.TaxValue !== undefined ? String(detail.TaxValue) : ""
        );
        setDescription(detail.Description ?? "");
      } catch (error) {
        if (!isCancelled) {
          console.error("Failed to load tax category:", error);
          toast.error(typeof error === "string" ? error : "Failed to load tax category details.");
        }
      } finally {
        if (!isCancelled) setIsLoadingDetails(false);
      }
    })();

    return () => {
      isCancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, taxCategoryId]);

  // Clear the selected-record state once the form unmounts
  useEffect(() => {
    return () => {
      dispatch(clearSelectedTaxCategory());
    };
  }, [dispatch]);

  const handleClear = () => {
    setCode("");
    setTaxCategory("");
    setTaxPercentage("");
    setDescription("");
  };

  const handleSubmit = async () => {
    if (!code.trim() || !taxCategory.trim() || !taxPercentage.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      setIsSubmitting(true);

      if (isEditMode && taxCategoryId != null) {
        // ── Update flow ─────────────────────────────────────────────────
        await dispatch(
          updateTaxCategory({
            payload: {
              TaxCategoryId: taxCategoryId,
              TaxCategoryCode: code.trim(),
              TaxCategoryName: taxCategory.trim(),
              Description: description.trim() ? description.trim() : null,
              TaxValue: Number(taxPercentage),
            },
          })
        ).unwrap();

        toast.success("Tax Category updated successfully!");
      } else {
        // ── Create flow ─────────────────────────────────────────────────
        const isDuplicate = await dispatch(
          checkTaxCategoryDuplication({
            taxCategoryName: taxCategory.trim(),
            taxCategoryId: 0,
          })
        ).unwrap();

        if (isDuplicate) {
          toast.error("A tax category with this name already exists.");
          return;
        }

        await dispatch(
          createNewTaxCategory({
            payload: {
              TaxCategoryId: 0,
              TaxCategoryCode: code.trim(),
              TaxCategoryName: taxCategory.trim(),
              TaxValue: taxPercentage.trim(),
            },
          })
        ).unwrap();

        toast.success("Tax Category created successfully!");
      }

      handleClear();

      if (onSuccess) {
        onSuccess();
      } else if (onBack) {
        onBack();
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast.error(
        typeof error === "string"
          ? error
          : `Failed to ${isEditMode ? "update" : "create"} tax category.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isBusy = isSubmitting || isLoadingDetails || selectedTaxCategoryLoading;

  return (
    <div>
      {/* ── Page Header ── */}
      <PageHeader
        title="TAX CATEGORY"
        subtitle={isEditMode ? "Edit Tax Category" : "Create New Tax Category"}
        icon={<Percent size={16} className="text-white" />}
        showCreateButton={true}
        createButtonLabel="TAX CATEGORY DETAILS"
        onCreateClick={onBack || (() => console.log("Go back to list"))}
      />

      {/* ── Body ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
        <div className="p-5 space-y-4 bg-slate-50/30 dark:bg-slate-950">
          {/* ── TAX CATEGORY DETAILS ── */}
          <div className={sectionCls}>
            <SectionHeader icon={Percent} title="Tax Category Details" />
            <div className={cn(sectionBodyCls, "space-y-4")}>
              {isLoadingDetails ? (
                <div className="flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400 py-10">
                  <Loader2 size={16} className="animate-spin text-[#004687] dark:text-blue-400" />
                  Loading tax category...
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FieldShell icon={<Hash size={11} />} label="Code">
                    <input
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Tax Category Code"
                      disabled={isBusy}
                      className={fieldInputCls}
                    />
                  </FieldShell>

                  <FieldShell icon={<ListOrdered size={11} />} label="Tax Category">
                    <input
                      value={taxCategory}
                      onChange={(e) => setTaxCategory(e.target.value)}
                      placeholder="Tax Category"
                      disabled={isBusy}
                      className={fieldInputCls}
                    />
                  </FieldShell>

                  <FieldShell icon={<Percent size={11} />} label="Tax Percentage">
                    <input
                      value={taxPercentage}
                      onChange={(e) => setTaxPercentage(e.target.value)}
                      placeholder="Tax Percentage"
                      type="number"
                      disabled={isBusy}
                      className={fieldInputCls}
                    />
                  </FieldShell>

                  <div className="sm:col-span-3">
                    <FieldShell icon={<AlignLeft size={11} />} label="Description">
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Description"
                        disabled={isBusy}
                        className={cn(fieldInputCls, "h-auto min-h-[100px] py-2")}
                      />
                    </FieldShell>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <SlidersHorizontal size={10} /> Tax Category Master
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              disabled={isBusy}
              className="h-9 px-5 text-[13px] font-medium border border-amber-200 dark:border-amber-900/50 text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-300 dark:hover:border-amber-800 rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw size={13} />
              CLEAR
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isBusy}
              className="h-9 px-6 text-[13px] font-semibold bg-[#004687] dark:bg-[#3091ff] hover:bg-[#003a73] dark:hover:bg-[#79b8ff] text-white rounded-lg gap-1.5 flex items-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              {isSubmitting
                ? isEditMode
                  ? "UPDATING..."
                  : "SUBMITTING..."
                : isEditMode
                ? "UPDATE"
                : "SUBMIT"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
