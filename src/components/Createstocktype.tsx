"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Layers, RotateCcw, Save } from "lucide-react";

import { PageHeader } from "../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AppDispatch, RootState } from "@/store";
import {
  checkStockTypeDuplication,
  createStockType,
  fetchStockTypeById,
  updateStockType,
  clearCreateStockTypeStatus,
  clearDuplicateCheck,
  clearStockTypeDetail,
  clearUpdateStockTypeStatus,
} from "../store/features/settings/inventorysetup/stocktypeSlice";

const BRAND = "#004687";

// ─── Types ────────────────────────────────────────────────────────────────────
interface StockTypeFormData {
  stockType: string;
  description: string;
  isDefault: boolean;
  isCommon: boolean;
  isActive: boolean;
}

interface CreateStockTypeProps {
  /** Row to edit; omit / null to create a new stock type */
  initial?: (StockTypeFormData & { id: number }) | null;
  /** Returns to the Stock Type list */
  onViewDetails: () => void;
  /** Called after the stock type is saved successfully */
  onSaved: () => void;
}

const EMPTY: StockTypeFormData = {
  stockType: "",
  description: "",
  isDefault: false,
  isCommon: true,
  isActive: true,
};

// ─── Plain checkbox ───────────────────────────────────────────────────────────
function CheckField({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 cursor-pointer"
        style={{ accentColor: BRAND }}
      />
      {label}
    </label>
  );
}

export default function CreateStockType({
  initial = null,
  onViewDetails,
  onSaved,
}: CreateStockTypeProps) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    createStockTypeLoading,
    duplicateCheckLoading,
    updateStockTypeLoading,
    stockTypeDetail,
    stockTypeDetailLoading,
  } = useSelector((s: RootState) => s.stockType);

  const [form, setForm] = useState<StockTypeFormData>(EMPTY);
  const [error, setError] = useState("");

  const busy =
    createStockTypeLoading ||
    updateStockTypeLoading ||
    duplicateCheckLoading ||
    stockTypeDetailLoading;

  // Create: start empty. Edit: prefill from the list row right away, then
  // load the full record (GetStockType) so Common / Default are accurate.
  useEffect(() => {
    setError("");

    if (!initial) {
      setForm(EMPTY);
      return;
    }

    let cancelled = false;
    setForm({
      stockType: initial.stockType,
      description: initial.description,
      isDefault: initial.isDefault,
      isCommon: initial.isCommon,
      isActive: initial.isActive,
    });

    dispatch(fetchStockTypeById({ typeId: initial.id }))
      .unwrap()
      .then((d) => {
        if (cancelled) return;
        setForm({
          stockType: d.TypeName,
          description: d.TypeDescription ?? "",
          isDefault: d.Default === true,
          isCommon: d.Common,
          isActive: d.Active,
        });
      })
      .catch((msg) => {
        if (cancelled) return;
        setError(typeof msg === "string" ? msg : "Failed to load stock type");
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.id, dispatch]);

  // Reset stale duplicate / save / detail status when the form opens and closes
  useEffect(() => {
    const reset = () => {
      dispatch(clearDuplicateCheck());
      dispatch(clearCreateStockTypeStatus());
      dispatch(clearUpdateStockTypeStatus());
      dispatch(clearStockTypeDetail());
    };
    reset();
    return reset;
  }, [dispatch]);

  const setField = <K extends keyof StockTypeFormData>(
    key: K,
    value: StockTypeFormData[K]
  ) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async () => {
    const typeName = form.stockType.trim();
    if (!typeName) {
      setError("Stock type is required");
      return;
    }

    const typeId = initial?.id ?? 0;

    try {
      // 1. CheckDuplication — true means the name is already taken
      const isDuplicate = await dispatch(
        checkStockTypeDuplication({ typeName, typeId })
      ).unwrap();

      if (isDuplicate) {
        setError("This stock type already exists");
        return;
      }

      if (initial) {
        // 2a. UpdateStockType — posts the full record loaded by GetStockType
        //     with the edited fields applied
        if (!stockTypeDetail) {
          setError("Stock type details are not loaded yet. Please try again.");
          return;
        }

        await dispatch(
          updateStockType({
            stockType: {
              ...stockTypeDetail,
              TypeName: typeName,
              TypeDescription: form.description.trim(),
              Active: form.isActive,
              Status: form.isActive,
              Common: form.isCommon,
              // keep null when it was never set and is still unticked
              Default: form.isDefault
                ? true
                : stockTypeDetail.Default === null
                ? null
                : false,
            },
          })
        ).unwrap();

        toast.success("Stock type updated successfully");
      } else {
        // 2b. CreateNewStockType
        await dispatch(
          createStockType({
            stockType: {
              TypeID: 0,
              TypeName: typeName,
              TypeDescription: form.description.trim(),
              Active: form.isActive,
              Common: form.isCommon,
            },
          })
        ).unwrap();

        toast.success("Stock type saved successfully");
      }

      onSaved();
    } catch (err) {
      const message = typeof err === "string" ? err : "Failed to save stock type";
      setError(message);
      toast.error(message);
    }
  };

  const handleClear = () => {
    setForm(EMPTY);
    setError("");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title={initial ? "Edit Stock Type" : "Stock Type"}
          subtitle="Inventory"
          icon={<Layers size={16} className="text-white" />}
          createButtonLabel="Stock Type Details"
          onCreateClick={onViewDetails}
        />
      </div>

      <div className="px-3">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="stockType" className="text-xs font-semibold text-slate-600">
                Stock Type <span className="text-red-500">*</span>
              </label>
              <Input
                id="stockType"
                placeholder="Stock Type"
                value={form.stockType}
                onChange={(e) => {
                  setField("stockType", e.target.value);
                  if (error) setError("");
                }}
                className={`h-9 text-xs border-slate-200 focus-visible:ring-1 focus-visible:ring-[#004687]/30 ${
                  error ? "border-red-400" : ""
                }`}
              />
              {error && <p className="text-[11px] text-red-500">{error}</p>}
            </div>

            <div className="md:col-span-5 space-y-1.5">
              <label htmlFor="description" className="text-xs font-semibold text-slate-600">
                Stock Type Description
              </label>
              <textarea
                id="description"
                rows={3}
                placeholder="Description"
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-transparent px-3 py-2 text-xs outline-none placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-[#004687]/30 resize-none"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-5 flex-wrap md:pt-7">
              <CheckField id="isDefault" label="Default" checked={form.isDefault} onChange={(v) => setField("isDefault", v)} />
              <CheckField id="isCommon" label="Common" checked={form.isCommon} onChange={(v) => setField("isCommon", v)} />
              <CheckField id="isActive" label="Active" checked={form.isActive} onChange={(v) => setField("isActive", v)} />
            </div>
          </div>

          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              onClick={handleClear}
              disabled={busy}
              className="h-8 px-3 text-xs gap-1.5 cursor-pointer"
            >
              <RotateCcw size={13} />
              Clear
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={busy}
              className="h-8 px-4 text-xs gap-1.5 text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: BRAND }}
            >
              <Save size={13} />
              {busy ? "Saving…" : initial ? "Update" : "Submit"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}