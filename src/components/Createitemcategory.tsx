"use client";

import { useEffect, useState } from "react";
import { Tags } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "../common/PageHeader";
import type { AppDispatch, RootState } from "@/store";
import {
  checkItemCategoryDuplication,
  saveItemCategory,
  updateItemCategory,
  fetchItemCategoryById,
  clearItemCategoryDuplicate,
  clearSaveItemCategoryStatus,
  clearItemCategoryDetail,
} from "../store/features/settings/inventorysetup/itemcategorySlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ItemCategoryFormValues {
  categoryId: number;            // 0 when creating
  category: string;
  description: string;
  isDefault: boolean;
  isCommon: boolean;
  isActive: boolean;
  isStockInAcReports: boolean;
}

export const emptyItemCategoryForm: ItemCategoryFormValues = {
  categoryId: 0,
  category: "",
  description: "",
  isDefault: false,
  isCommon: true,
  isActive: true,
  isStockInAcReports: false,
};

interface CreateitemcategoryProps {
  /** Goes back to the item category list */
  onBack: () => void;
  /** Pass a CategoryID to open the form in edit mode (record is fetched by id) */
  editId?: number | null;
  /** Optional pre-filled values (alternative to editId) */
  initialValues?: ItemCategoryFormValues;
}

// ─── Small helpers ────────────────────────────────────────────────────────────
function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block text-xs font-semibold text-slate-600">
        {label}
      </Label>
      {children}
    </div>
  );
}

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
      className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
    >
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 cursor-pointer accent-[#004687]"
      />
      {label}
    </label>
  );
}

const inputClass =
  "h-9 border-slate-200 bg-white text-sm placeholder:text-slate-300 focus-visible:ring-1 focus-visible:ring-[#004687]/30";

// ─── Createitemcategory ───────────────────────────────────────────────────────
export function Createitemcategory({ onBack, editId, initialValues }: CreateitemcategoryProps) {
  const isEdit = !!editId || !!initialValues;
  const dispatch = useDispatch<AppDispatch>();
  const { saveItemCategoryLoading, itemCategoryDetailLoading } = useSelector(
    (state: RootState) => state.itemCategory
  );

  // baseForm = what "Clear" resets to (blank for create, loaded record for edit)
  const [baseForm, setBaseForm] = useState<ItemCategoryFormValues>(
    initialValues ?? emptyItemCategoryForm
  );
  const [form, setForm] = useState<ItemCategoryFormValues>(
    initialValues ?? emptyItemCategoryForm
  );

  const set = <K extends keyof ItemCategoryFormValues>(
    key: K,
    value: ItemCategoryFormValues[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  // Load the record when editing
  useEffect(() => {
    if (!editId) return;
    let cancelled = false;

    dispatch(fetchItemCategoryById({ id: editId }))
      .unwrap()
      .then((d) => {
        if (cancelled) return;
        const loaded: ItemCategoryFormValues = {
          categoryId: d.CategoryID,
          category: d.CategoryName ?? "",
          description: d.CategoryDescription ?? "",
          isDefault: !!d.Default,
          isCommon: !!d.Common,
          isActive: !!d.Active,
          isStockInAcReports: !!d.ShowStkInAccount,
        };
        setBaseForm(loaded);
        setForm(loaded);
      })
      .catch((err) => {
        if (cancelled) return;
        toast.error(typeof err === "string" ? err : "Failed to load item category");
        onBack();
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, editId]);

  useEffect(() => {
    return () => {
      dispatch(clearItemCategoryDuplicate());
      dispatch(clearSaveItemCategoryStatus());
      dispatch(clearItemCategoryDetail());
    };
  }, [dispatch]);

  const handleClear = () => setForm(baseForm);

  const handleSubmit = async () => {
    const name = form.category.trim();

    if (!name) {
      toast.error("Category name is required");
      return;
    }

    try {
      const exists = await dispatch(
        checkItemCategoryDuplication({
          categoryName: name,
          categoryId: form.categoryId,
        })
      ).unwrap();

      if (exists) {
        toast.error("A category with this name already exists");
        return;
      }

      if (isEdit) {
        await dispatch(
          updateItemCategory({
            category: {
              CategoryID: form.categoryId,
              CategoryName: name,
              CategoryDescription: form.description.trim(),
              Default: form.isDefault ? true : null,
              Common: form.isCommon,
              Active: form.isActive,
              ShowStkInAccount: form.isStockInAcReports,
            },
          })
        ).unwrap();
      } else {
        await dispatch(
          saveItemCategory({
            category: {
              CategoryID: form.categoryId,
              CategoryName: name,
              CategoryDescription: form.description.trim(),
              Active: form.isActive,
              Common: form.isCommon,
            },
          })
        ).unwrap();
      }

      toast.success(
        isEdit ? "Item category updated successfully" : "Item category created successfully"
      );
      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save item category");
    }
  };

  const busy = saveItemCategoryLoading || itemCategoryDetailLoading;

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title={isEdit ? "Edit Item Category" : "Create Item Category"}
        subtitle="Item Category Master"
        icon={<Tags size={16} className="text-white" />}
        createButtonLabel="Item Category Details"
        onCreateClick={onBack}
      />

      <div className="p-5">
        <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
          {itemCategoryDetailLoading ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              Loading item category…
            </div>
          ) : (
            <>
              {/* Form */}
              <div className="grid grid-cols-1 gap-x-5 gap-y-5 px-5 py-5 md:grid-cols-3">
                <Field label="Category Name">
                  <Input
                    placeholder="Category"
                    value={form.category}
                    onChange={(e) => set("category", e.target.value)}
                    className={inputClass}
                  />
                </Field>

                <Field label="Description" className="md:col-span-2">
                  <Textarea
                    placeholder="Description"
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    rows={3}
                    className="resize-none border-slate-200 bg-white text-sm placeholder:text-slate-300 focus-visible:ring-1 focus-visible:ring-[#004687]/30"
                  />
                </Field>

                <div className="flex flex-wrap items-center gap-x-8 gap-y-3 md:col-span-3">
                  <CheckField
                    id="itemcategory-default"
                    label="Default"
                    checked={form.isDefault}
                    onChange={(v) => set("isDefault", v)}
                  />
                  <CheckField
                    id="itemcategory-common"
                    label="Common"
                    checked={form.isCommon}
                    onChange={(v) => set("isCommon", v)}
                  />
                  <CheckField
                    id="itemcategory-active"
                    label="Active"
                    checked={form.isActive}
                    onChange={(v) => set("isActive", v)}
                  />
                  <CheckField
                    id="itemcategory-stock-ac"
                    label="Stock In A/C Reports"
                    checked={form.isStockInAcReports}
                    onChange={(v) => set("isStockInAcReports", v)}
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3">
                <Button
                  variant="outline"
                  onClick={handleClear}
                  disabled={busy}
                  className="h-8 cursor-pointer rounded-lg border-slate-200 px-4 text-xs font-semibold text-slate-600"
                >
                  Clear
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={busy}
                  className="h-8 cursor-pointer rounded-lg bg-[#004687] px-4 text-xs font-semibold text-white shadow-none hover:bg-[#003a70]"
                >
                  {saveItemCategoryLoading ? "Saving…" : isEdit ? "Update" : "Submit"}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Createitemcategory;
