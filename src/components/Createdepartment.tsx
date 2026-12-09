"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Check, ChevronsUpDown, X } from "lucide-react";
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
  fetchStoreOptions,
  saveDepartment,
  updateDepartment,
  clearSaveDepartmentStatus,
  clearUpdateDepartmentStatus,
} from "../store/features/settings/inventorysetup/departmentSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface DepartmentFormValues {
  departmentId: number;          // 0 when creating
  code: string;
  department: string;
  storeId: number | null;
  isDefault: boolean;
  isCommon: boolean;
  isActive: boolean;
}

export const emptyDepartmentForm: DepartmentFormValues = {
  departmentId: 0,
  code: "",
  department: "",
  storeId: null,
  isDefault: false,
  isCommon: true,
  isActive: true,
};

interface CreatedepartmentProps {
  /** Goes back to the department list */
  onBack: () => void;
  /** Pass a value to open the form in edit mode */
  initialValues?: DepartmentFormValues;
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

// ─── Createdepartment ─────────────────────────────────────────────────────────
export function Createdepartment({ onBack, initialValues }: CreatedepartmentProps) {
  const isEdit = !!initialValues;
  const dispatch = useDispatch<AppDispatch>();
  const {
    storeOptions,
    storeOptionsLoading,
    saveDepartmentLoading,
    updateDepartmentLoading,
  } = useSelector((state: RootState) => state.department);
  const isSaving = saveDepartmentLoading || updateDepartmentLoading;
  const [form, setForm] = useState<DepartmentFormValues>(
    initialValues ?? emptyDepartmentForm
  );

  const set = <K extends keyof DepartmentFormValues>(
    key: K,
    value: DepartmentFormValues[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const storeSelectOptions: SearchableOption[] = useMemo(
    () => storeOptions.map((s: any) => ({ value: s.StoreID, label: s.StoreName })),
    [storeOptions]
  );

  // Load the Store dropdown options
  useEffect(() => {
    dispatch(fetchStoreOptions());

    return () => {
      dispatch(clearSaveDepartmentStatus());
      dispatch(clearUpdateDepartmentStatus());
    };
  }, [dispatch]);

  const handleClear = () => setForm(initialValues ?? emptyDepartmentForm);

  const handleSubmit = async () => {
    const code = form.code.trim();
    const name = form.department.trim();

    if (!name) {
      toast.error("Department name is required");
      return;
    }

    const store = storeOptions.find((s: any) => s.StoreID === form.storeId);

    try {
      const payload = {
        DepartmentCode: code,
        DepartmentName: name,
        StoreID: store?.StoreID ?? 0,
        StoreName: store?.StoreName ?? "",
        Active: form.isActive,
        Common: form.isCommon,
        Default: form.isDefault,
      };

      if (isEdit) {
        await dispatch(
          updateDepartment({ department: { ...payload, DepartmentID: form.departmentId } })
        ).unwrap();
      } else {
        await dispatch(saveDepartment({ department: payload })).unwrap();
      }

      toast.success(
        isEdit ? "Department updated successfully" : "Department created successfully"
      );
      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save department");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title={isEdit ? "Edit Department" : "Create Department"}
        subtitle="Department Master"
        icon={<Building2 size={16} className="text-white" />}
        createButtonLabel="Department Details"
        onCreateClick={onBack}
      />

      <div className="p-5">
        <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
          {/* Form */}
          <div className="grid grid-cols-1 gap-x-5 gap-y-5 px-5 py-5 md:grid-cols-3">
            <Field label="Code">
              <Input
                placeholder="Department Code"
                value={form.code}
                onChange={(e) => set("code", e.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Department">
              <Input
                placeholder="Department Name"
                value={form.department}
                onChange={(e) => set("department", e.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Store">
              <SearchableSelect
                options={storeSelectOptions}
                value={form.storeId}
                onChange={(v) => set("storeId", v)}
                placeholder="Select Store"
                searchPlaceholder="Search store..."
                loading={storeOptionsLoading}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 md:col-span-3">
              <CheckField
                id="department-default"
                label="Default"
                checked={form.isDefault}
                onChange={(v) => set("isDefault", v)}
              />
              <CheckField
                id="department-common"
                label="Common"
                checked={form.isCommon}
                onChange={(v) => set("isCommon", v)}
              />
              <CheckField
                id="department-active"
                label="Active"
                checked={form.isActive}
                onChange={(v) => set("isActive", v)}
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

export default Createdepartment;
