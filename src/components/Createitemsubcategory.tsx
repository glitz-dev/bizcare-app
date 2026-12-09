"use client";

import { useEffect, useState } from "react";
import { Layers, Check, ChevronsUpDown, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { PageHeader } from "../common/PageHeader";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchItemCategoryOptions,
  checkItemSubCategoryDuplication,
  saveItemSubCategory,
  fetchItemSubCategoryById,
  clearItemSubCategoryDuplicate,
  clearSaveItemSubCategoryStatus,
  clearSelectedItemSubCategory,
  type ItemCategoryOption,
} from "../store/features/settings/inventorysetup/itemsubcategorySlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ItemSubCategoryFormValues {
  subCategoryId: number;         
  subCategory: string;
  categoryId: number;            
  category: string;
  description: string;
  isActive: boolean;
  isCommon: boolean;
}

export const emptyItemSubCategoryForm: ItemSubCategoryFormValues = {
  subCategoryId: 0,
  subCategory: "",
  categoryId: 0,
  category: "",
  description: "",
  isActive: true,
  isCommon: true,
};

interface CreatesubcategoryProps {
  /** Goes back to the item sub category list */
  onBack: () => void;
  /** Pass a value to open the form in edit mode */
  initialValues?: ItemSubCategoryFormValues;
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

// Searchable single-select with a clear (×) button
function CategoryCombobox({
  valueId,
  valueName,
  options,
  loading,
  onChange,
}: {
  valueId: number;
  valueName: string;
  options: ItemCategoryOption[];
  loading?: boolean;
  onChange: (id: number, name: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-9 w-full cursor-pointer items-center justify-between rounded-md border border-slate-200 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#004687]/30"
        >
          <span className={cn("truncate", valueName ? "text-slate-700" : "text-slate-300")}>
            {valueName || (loading ? "Loading categories…" : "Select Item category")}
          </span>
          <span className="ml-2 flex shrink-0 items-center gap-1.5">
            {valueName && (
              <span
                role="button"
                aria-label="Clear category"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(0, "");
                }}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={13} />
              </span>
            )}
            <ChevronsUpDown size={14} className="text-slate-400" />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] p-0"
      >
        <Command>
          <CommandInput placeholder="Search category..." className="text-sm" />
          <CommandList>
            <CommandEmpty>{loading ? "Loading…" : "No category found."}</CommandEmpty>
            <CommandGroup>
              {options.map((opt) => (
                <CommandItem
                  key={opt.CategoryID}
                  value={opt.CategoryName}
                  onSelect={() => {
                    onChange(opt.CategoryID, opt.CategoryName);
                    setOpen(false);
                  }}
                  className="cursor-pointer text-sm"
                >
                  <Check
                    size={14}
                    className={cn(
                      "mr-2",
                      valueId === opt.CategoryID ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {opt.CategoryName}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

const inputClass =
  "h-9 border-slate-200 bg-white text-sm placeholder:text-slate-300 focus-visible:ring-1 focus-visible:ring-[#004687]/30";

// ─── Createsubcategory ────────────────────────────────────────────────────────
export function Createsubcategory({ onBack, initialValues }: CreatesubcategoryProps) {
  const isEdit = !!initialValues;
  const dispatch = useDispatch<AppDispatch>();
  const {
    categoryOptions,
    categoryOptionsLoading,
    saveItemSubCategoryLoading,
    selectedItemSubCategoryLoading,
  } = useSelector((state: RootState) => state.itemSubCategory);

  const [form, setForm] = useState<ItemSubCategoryFormValues>(
    initialValues ?? emptyItemSubCategoryForm
  );
  // What "Clear" resets to — the list row at first, then the record loaded by id
  const [baseline, setBaseline] = useState<ItemSubCategoryFormValues>(
    initialValues ?? emptyItemSubCategoryForm
  );
  const editId = initialValues?.subCategoryId;

  const set = <K extends keyof ItemSubCategoryFormValues>(
    key: K,
    value: ItemSubCategoryFormValues[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  // Category dropdown options
  useEffect(() => {
    dispatch(fetchItemCategoryOptions());
  }, [dispatch]);

  // Edit mode — load the full record (including Common) by id
  useEffect(() => {
    if (!editId) return;
    let cancelled = false;

    dispatch(fetchItemSubCategoryById({ id: editId }))
      .unwrap()
      .then((s) => {
        if (cancelled) return;
        const loaded: ItemSubCategoryFormValues = {
          subCategoryId: s.SubCategoryID,
          subCategory: s.SubCategoryName,
          categoryId: s.CategoryID,
          category: s.CategoryName,
          description: s.SubCatDescription ?? "",
          isActive: s.Active,
          isCommon: s.Common,
        };
        setForm(loaded);
        setBaseline(loaded);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(typeof err === "string" ? err : "Failed to load item sub category");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dispatch, editId]);

  useEffect(() => {
    return () => {
      dispatch(clearItemSubCategoryDuplicate());
      dispatch(clearSaveItemSubCategoryStatus());
      dispatch(clearSelectedItemSubCategory());
    };
  }, [dispatch]);

  const handleClear = () => setForm(baseline);

  const handleSubmit = async () => {
    // Only SaveChanges (create) is wired up so far — the update API isn't available yet
    if (isEdit) {
      toast.info("Updating an item sub category isn't available yet");
      return;
    }

    const name = form.subCategory.trim();

    if (!name) {
      toast.error("Sub category name is required");
      return;
    }
    if (!form.categoryId) {
      toast.error("Please select a category");
      return;
    }

    try {
      const exists = await dispatch(
        checkItemSubCategoryDuplication({
          subCategoryName: name,
          subCategoryId: form.subCategoryId,
        })
      ).unwrap();

      if (exists) {
        toast.error("A sub category with this name already exists");
        return;
      }

      await dispatch(
        saveItemSubCategory({
          subCategory: {
            SubCategoryID: form.subCategoryId,
            SubCategoryName: name,
            SubCatDescription: form.description.trim(),
            CategoryID: form.categoryId,
            CategoryName: form.category,
            Active: form.isActive,
            Common: form.isCommon,
          },
        })
      ).unwrap();

      toast.success("Item sub category created successfully");
      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save item sub category");
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title={isEdit ? "Edit Item Sub Category" : "Create Item Sub Category"}
          subtitle="Inventory / Item Sub Category / Create"
          icon={<Layers size={16} className="text-white" />}
          createButtonLabel="Item Sub Category Details"
          onCreateClick={onBack}
        />
      </div>

      <div className="px-5">
        <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
          {/* Form */}
          <div className="grid grid-cols-1 gap-x-5 gap-y-5 px-5 py-5 md:grid-cols-2">
            <Field label="Sub Category">
              <Input
                placeholder="Item Sub Category"
                value={form.subCategory}
                onChange={(e) => set("subCategory", e.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Category">
              <CategoryCombobox
                valueId={form.categoryId}
                valueName={form.category}
                options={categoryOptions}
                loading={categoryOptionsLoading}
                onChange={(id, name) =>
                  setForm((prev) => ({ ...prev, categoryId: id, category: name }))
                }
              />
            </Field>

            <Field label="Description">
              <Textarea
                placeholder="Description"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={3}
                className="resize-none border-slate-200 bg-white text-sm placeholder:text-slate-300 focus-visible:ring-1 focus-visible:ring-[#004687]/30"
              />
            </Field>

            <div className="flex items-center gap-x-8 gap-y-3 md:pt-6">
              <CheckField
                id="itemsubcategory-active"
                label="Active"
                checked={form.isActive}
                onChange={(v) => set("isActive", v)}
              />
              <CheckField
                id="itemsubcategory-common"
                label="Common"
                checked={form.isCommon}
                onChange={(v) => set("isCommon", v)}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3">
            <Button
              variant="outline"
              onClick={handleClear}
              disabled={saveItemSubCategoryLoading || selectedItemSubCategoryLoading}
              className="h-8 cursor-pointer rounded-lg border-slate-200 px-4 text-xs font-semibold text-slate-600"
            >
              Clear
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={saveItemSubCategoryLoading || selectedItemSubCategoryLoading}
              className="h-8 cursor-pointer rounded-lg bg-[#004687] px-4 text-xs font-semibold text-white shadow-none hover:bg-[#003a70]"
            >
              {saveItemSubCategoryLoading ? "Saving…" : isEdit ? "Update" : "Submit"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Createsubcategory;
