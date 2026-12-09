// CreateFinancialyear.tsx
"use client";

import { useEffect, useState } from "react";
import { CalendarRange, ListChecks, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PageHeader } from "../common/PageHeader";
import {
  checkFinYearDuplication,
  createNewFinancialYear,
  fetchFinancialYearById,
  updateFinancialYear,
  type CreateFinancialYearPayload,
  type FinancialYearDetail,
  type UpdateFinancialYearPayload,
} from "../store/features/settings/financialyearSlice";
import { useDispatch } from "react-redux";

// ─── Shared style tokens (light: #004687, dark: #3091ff — same as Branch) ───
const FOCUS_RING =
  "focus-visible:ring-1 focus-visible:ring-[#004687] dark:focus-visible:ring-[#3091ff]";

const INPUT_CLS = `h-9 text-xs rounded-lg border-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500 dark:[color-scheme:dark] ${FOCUS_RING}`;

const CARD_CLS =
  "bg-white dark:bg-slate-900 rounded-2xl border border-[#ccdff2] dark:border-slate-800 shadow-sm";

const FIELD_LABEL_CLS =
  "text-[10px] font-semibold text-slate-400 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1";

const PRIMARY_BTN =
  "bg-[#004687] hover:bg-[#003a73] text-white dark:bg-[#3091ff] dark:hover:bg-[#1f7fe8]";

interface CreateFinancialyearProps {
  /** When provided (> 0) the form loads that record and works in edit mode. */
  finYearId?: number;
  onBack?: () => void;
}

interface FormState {
  fromDate: string; // yyyy-mm-dd (native date input)
  toDate: string; // yyyy-mm-dd (native date input)
  name: string;
  allowEditOpBal: boolean;
  active: boolean;
}

const emptyForm: FormState = {
  fromDate: "",
  toDate: "",
  name: "",
  allowEditOpBal: false,
  active: false,
};

// Converts yyyy-mm-dd (native date input) -> "DD-MM-YYYY"
function toDisplayDate(inputDate: string) {
  if (!inputDate) return "";
  const [y, m, d] = inputDate.split("-");
  return `${d}-${m}-${y}`;
}

// Converts yyyy-mm-dd (native date input) -> ISO string
function toIsoDate(inputDate: string) {
  if (!inputDate) return "";
  return new Date(`${inputDate}T00:00:00`).toISOString();
}

// Converts the API's ISO string -> yyyy-mm-dd (native date input).
// The API returns UTC without a "Z" (e.g. "2026-07-31T18:30:00"), so treat it
// as UTC and read the local calendar date — the inverse of toIsoDate().
function isoToInputDate(iso: string) {
  if (!iso) return "";
  const hasZone = /T.*(Z|[+-]\d{2}:?\d{2})$/.test(iso);
  const date = new Date(hasZone ? iso : `${iso}Z`);
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formFromRecord(record: FinancialYearDetail): FormState {
  return {
    fromDate: isoToInputDate(record.FromDate),
    toDate: isoToInputDate(record.ToDate),
    name: record.FinYearName ?? "",
    allowEditOpBal: !!record.OpBalEdit,
    active: !!record.ActiveFinYear,
  };
}

interface FieldShellProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}
function FieldShell({ label, children, className = "" }: FieldShellProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label className={FIELD_LABEL_CLS}>{label}</label>
      {children}
    </div>
  );
}

interface CheckboxFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}
function CheckboxField({ label, checked, onChange }: CheckboxFieldProps) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-[#004687] dark:accent-[#3091ff] cursor-pointer"
      />
      <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
        {label}
      </span>
    </label>
  );
}

export default function CreateFinancialyear({
  finYearId,
  onBack,
}: CreateFinancialyearProps) {
  const dispatch = useDispatch();

  const isEdit = finYearId !== undefined && finYearId > 0;

  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit mode: the record as loaded from the API (needed to build the full
  // update payload — GUID, CompanyID, UserID, EntryDate, etc.)
  const [record, setRecord] = useState<FinancialYearDetail | null>(null);
  const [isLoading, setIsLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  // ─── Load record in edit mode ───────────────────────────────────────────────
  useEffect(() => {
    if (!isEdit) return;

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    (
      dispatch(fetchFinancialYearById({ finYearID: finYearId! }) as any) as any
    )
      .unwrap()
      .then((data: FinancialYearDetail) => {
        if (cancelled) return;
        setRecord(data);
        setForm(formFromRecord(data));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          typeof err === "string" ? err : "Failed to load financial year."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dispatch, isEdit, finYearId]);

  // ─── Submit ─────────────────────────────────────────────────────────────────
  async function handleSubmit() {
    if (!form.fromDate || !form.toDate) {
      setError("From Date and To Date are required.");
      return;
    }
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    if (form.fromDate >= form.toDate) {
      setError("From Date must be before To Date.");
      return;
    }
    if (isEdit && !record) {
      setError("Financial year details are not loaded yet.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const finYearName = form.name.trim();

      // For edit, pass the record's own ID so it isn't flagged as a duplicate
      // of itself.
      const isDuplicate = await (dispatch(
        checkFinYearDuplication({
          finYearName,
          finYearID: isEdit ? finYearId : 0,
        }) as any
      ) as any).unwrap();

      if (isDuplicate) {
        toast.error("This financial year already exists.");
        return;
      }

      if (isEdit && record) {
        const payload: UpdateFinancialYearPayload = {
          ...record,
          FinYearName: finYearName,
          FromDate: toIsoDate(form.fromDate),
          ToDate: toIsoDate(form.toDate),
          FromDatestr: toDisplayDate(form.fromDate),
          ToDatestr: toDisplayDate(form.toDate),
          OpBalEdit: form.allowEditOpBal,
          ActiveFinYear: form.active,
        };

        await dispatch(updateFinancialYear({ payload }) as any).unwrap();

        toast.success("Financial year updated successfully.");
        onBack?.();
        return;
      }

      const payload: CreateFinancialYearPayload = {
        FinYearID: 0,
        FinYearName: finYearName,
        FromDatestr: toDisplayDate(form.fromDate),
        ToDatestr: toDisplayDate(form.toDate),
        FromDate: toIsoDate(form.fromDate),
        ToDate: toIsoDate(form.toDate),
        OpBalEdit: form.allowEditOpBal,
        ActiveFinYear: form.active,
      };

      await dispatch(createNewFinancialYear({ payload }) as any).unwrap();

      toast.success("Financial year created successfully.");
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 2000);
      setForm(emptyForm);
    } catch (err) {
      const message =
        typeof err === "string"
          ? err
          : isEdit
            ? "Failed to update financial year."
            : "Failed to save financial year.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleClear() {
    // Edit mode resets to the loaded values; create mode empties the form.
    setForm(isEdit && record ? formFromRecord(record) : emptyForm);
    setError(null);
  }

  const formDisabled = isSubmitting || (isEdit && (isLoading || !record));

  return (
    <div className="flex flex-col h-full min-h-screen bg-slate-50 dark:bg-[#0d1117]">
      <PageHeader
        title="Financial Year"
        subtitle={isEdit ? "Edit Period" : "Create New Period"}
        icon={<CalendarRange size={16} className="text-white" />}
        showCreateButton={!!onBack}
        createButtonLabel="Financial Year Details"
        onCreateClick={onBack}
      />

      <div className="p-4 flex-1 overflow-auto">
        <div className={cn(CARD_CLS, "overflow-hidden")}>
          {isEdit && isLoading ? (
            <div className="p-5 flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading financial year...
            </div>
          ) : isEdit && loadError ? (
            <div className="p-5">
              <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                {loadError}
              </p>
            </div>
          ) : (
            <div className="p-5 flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FieldShell label="From Date">
                  <Input
                    type="date"
                    value={form.fromDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, fromDate: e.target.value }))
                    }
                    className={INPUT_CLS}
                  />
                </FieldShell>

                <FieldShell label="To Date">
                  <Input
                    type="date"
                    value={form.toDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, toDate: e.target.value }))
                    }
                    className={INPUT_CLS}
                  />
                </FieldShell>

                <FieldShell label="Name" className="sm:col-span-1">
                  <Input
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Financial Year"
                    className={INPUT_CLS}
                  />
                </FieldShell>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <CheckboxField
                  label="Allow To Edit Op. Bal."
                  checked={form.allowEditOpBal}
                  onChange={(checked) =>
                    setForm((f) => ({ ...f, allowEditOpBal: checked }))
                  }
                />
                <CheckboxField
                  label="Active"
                  checked={form.active}
                  onChange={(checked) =>
                    setForm((f) => ({ ...f, active: checked }))
                  }
                />
              </div>

              {error && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                  {error}
                </p>
              )}

              {submitted && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                  <ListChecks size={13} />
                  Financial year saved successfully.
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <Button
              type="button"
              onClick={handleClear}
              disabled={formDisabled}
              className="h-9 text-xs font-semibold shadow-none text-white bg-amber-500 hover:bg-amber-600 dark:hover:bg-amber-400 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isEdit ? "Reset" : "Clear"}
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={formDisabled}
              className={cn(
                "h-9 text-xs font-semibold shadow-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
                PRIMARY_BTN
              )}
            >
              {isSubmitting
                ? isEdit
                  ? "Updating..."
                  : "Saving..."
                : isEdit
                  ? "Update"
                  : "Submit"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
