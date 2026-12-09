"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronsUpDown, Store as StoreIcon, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { cn } from "@/lib/utils";
import { PageHeader } from "../common/PageHeader";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchDefaultBranch,
  fetchBranches,
  fetchDepartments,
  checkStoreDuplication,
  saveStore,
  updateStore,
  clearStoreDuplicate,
  clearSaveStoreStatus,
  clearUpdateStoreStatus,
} from "../store/features/settings/inventorysetup/storeSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface StoreFormValues {
  storeId: number;               // 0 when creating
  code: string;
  store: string;
  branchId: number | null;
  departmentId: number | null;
  isDefault: boolean;
  isActive: boolean;
  isCommon: boolean;
  isCompanyStore: boolean;
}

export const emptyStoreForm: StoreFormValues = {
  storeId: 0,
  code: "",
  store: "",
  branchId: null,
  departmentId: null,
  isDefault: false,
  isActive: true,
  isCommon: true,
  isCompanyStore: false,
};

interface CreatestoreProps {
  /** Goes back to the store list */
  onBack: () => void;
  /** Pass a value to open the form in edit mode */
  initialValues?: StoreFormValues;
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

// ─── Searchable dropdown (Popover + Command) ─────────────────────────────────
interface SearchableOption {
  value: number;
  label: string;
}

function SearchableSelect({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder = "Search...",
  loading = false,
}: {
  options: SearchableOption[];
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder: string;
  searchPlaceholder?: string;
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            inputClass,
            "w-full cursor-pointer justify-between px-3 font-normal hover:bg-white"
          )}
        >
          <span className={cn("truncate", selected ? "text-slate-700" : "text-slate-300")}>
            {selected ? selected.label : loading ? "Loading…" : placeholder}
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {selected && (
              <span
                role="button"
                aria-label="Clear selection"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(null);
                }}
                className="rounded text-slate-400 hover:text-slate-600"
              >
                <X size={13} />
              </span>
            )}
            <ChevronsUpDown size={13} className="text-slate-400" />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] p-0"
      >
        <Command>
          <CommandInput placeholder={searchPlaceholder} className="h-9 text-sm" />
          <CommandList>
            <CommandEmpty className="py-4 text-center text-xs text-slate-400">
              {loading ? "Loading…" : "No results found"}
            </CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.value}
                  value={o.label}
                  onSelect={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className="cursor-pointer text-sm"
                >
                  <Check
                    size={14}
                    className={cn(
                      "mr-2 text-[#004687]",
                      o.value === value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {o.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── Createstore ──────────────────────────────────────────────────────────────
export function Createstore({ onBack, initialValues }: CreatestoreProps) {
  const isEdit = !!initialValues;
  const dispatch = useDispatch<AppDispatch>();
  const {
    branches,
    branchesLoading,
    departments,
    departmentsLoading,
    defaultBranch,
    saveStoreLoading,
    updateStoreLoading,
  } = useSelector((state: RootState) => state.store);
  const isSaving = saveStoreLoading || updateStoreLoading;

  const [form, setForm] = useState<StoreFormValues>(initialValues ?? emptyStoreForm);

  const set = <K extends keyof StoreFormValues>(key: K, value: StoreFormValues[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const branchOptions: SearchableOption[] = useMemo(
    () => branches.map((b: any) => ({ value: b.BranchID, label: b.BranchName })),
    [branches]
  );

  const departmentOptions: SearchableOption[] = useMemo(
    () => departments.map((d: any) => ({ value: d.DepartmentID, label: d.DepartmentName })),
    [departments]
  );

  // Load dropdown options (and the default branch for a new store)
  useEffect(() => {
    dispatch(fetchBranches());
    dispatch(fetchDepartments());
    if (!isEdit) dispatch(fetchDefaultBranch());

    return () => {
      dispatch(clearStoreDuplicate());
      dispatch(clearSaveStoreStatus());
      dispatch(clearUpdateStoreStatus());
    };
  }, [dispatch, isEdit]);

  // Pre-select the default branch on a new store
  useEffect(() => {
    if (isEdit || !defaultBranch) return;
    setForm((prev) =>
      prev.branchId === null ? { ...prev, branchId: defaultBranch.BranchID } : prev
    );
  }, [defaultBranch, isEdit]);

  const handleClear = () =>
    setForm(
      initialValues ?? { ...emptyStoreForm, branchId: defaultBranch?.BranchID ?? null }
    );

  const handleSubmit = async () => {
    const code = form.code.trim();
    const name = form.store.trim();

    if (!name) {
      toast.error("Store name is required");
      return;
    }
    if (form.branchId === null) {
      toast.error("Please select a branch");
      return;
    }

    const branch = branches.find((b:any) => b.BranchID === form.branchId);
    const department = departments.find((d:any) => d.DepartmentID === form.departmentId);

    try {
      const exists = await dispatch(
        checkStoreDuplication({ storeCode: code, storeName: name, storeId: form.storeId })
      ).unwrap();

      if (exists) {
        toast.error("A store with this code or name already exists");
        return;
      }

      const payload = {
        StoreID: form.storeId,
        StoreCode: code,
        StoreName: name,
        Active: form.isActive,
        Common: form.isCommon,
        BranchID: form.branchId,
        BranchName: branch?.BranchName ?? "",
        DepartmentID: department?.DepartmentID ?? 0,
        DepartmentName: department?.DepartmentName ?? "",
        CompanyStore: form.isCompanyStore,
        SetDefault: form.isDefault,
      };

      if (isEdit) {
        await dispatch(updateStore({ store: payload })).unwrap();
      } else {
        await dispatch(saveStore({ store: payload })).unwrap();
      }

      toast.success(isEdit ? "Store updated successfully" : "Store created successfully");
      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save store");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title={isEdit ? "Edit Store" : "Create Store"}
        subtitle="Store Master"
        icon={<StoreIcon size={16} className="text-white" />}
        createButtonLabel="Store Details"
        onCreateClick={onBack}
      />

      <div className="p-5">
        <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
          {/* Form */}
          <div className="grid grid-cols-1 gap-x-5 gap-y-5 px-5 py-5 md:grid-cols-3">
            <Field label="Store Code">
              <Input
                placeholder="Store Code"
                value={form.code}
                onChange={(e) => set("code", e.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Store">
              <Input
                placeholder="Store"
                value={form.store}
                onChange={(e) => set("store", e.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Branch">
              <SearchableSelect
                options={branchOptions}
                value={form.branchId}
                onChange={(v) => set("branchId", v)}
                placeholder="Select Branch"
                searchPlaceholder="Search branch..."
                loading={branchesLoading}
              />
            </Field>

            <Field label="Department">
              <SearchableSelect
                options={departmentOptions}
                value={form.departmentId}
                onChange={(v) => set("departmentId", v)}
                placeholder="Select Department"
                searchPlaceholder="Search department..."
                loading={departmentsLoading}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 md:col-span-2 md:pt-6">
              <CheckField
                id="store-default"
                label="Default"
                checked={form.isDefault}
                onChange={(v) => set("isDefault", v)}
              />
              <CheckField
                id="store-active"
                label="Active"
                checked={form.isActive}
                onChange={(v) => set("isActive", v)}
              />
              <CheckField
                id="store-common"
                label="Common"
                checked={form.isCommon}
                onChange={(v) => set("isCommon", v)}
              />
              <CheckField
                id="store-company"
                label="Company Store"
                checked={form.isCompanyStore}
                onChange={(v) => set("isCompanyStore", v)}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3">
            <Button
              variant="outline"
              onClick={handleClear}
              disabled={isSaving}
              className="h-8 cursor-pointer rounded-lg border-slate-200 px-4 text-xs font-semibold text-slate-600"
            >
              Clear
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSaving}
              className="h-8 cursor-pointer rounded-lg bg-[#004687] px-4 text-xs font-semibold text-white shadow-none hover:bg-[#003a70]"
            >
              {isSaving ? "Saving…" : isEdit ? "Update" : "Submit"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Createstore;