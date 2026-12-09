"use client";

import { useEffect, useMemo, useState } from "react";
import { ListChecks, ChevronsUpDown, Trash2, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

// NOTE: adjust this import path to wherever the file lives in your project
import { PageHeader } from "../common/PageHeader";
import type { AppDispatch, RootState } from "@/store";
import {
  fetchItemCodes,
  fetchInventoryItems,
} from "../store/features/settings/inventorysetup/itemspecificationSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ItemSpecificationFormValues {
  specId?: number;
  specification: string;
  isActive: boolean;
  isCommon: boolean;
}

interface DetailRow {
  key: number;
  itemId: number | null; // ItemID shared by the ItemCode and Item dropdowns
  itemCode: string;
  itemName: string;
}

interface SelectOption {
  id: number;
  label: string;
}

interface Props {
  onBack: () => void;
  initialValues?: ItemSpecificationFormValues;
}

let rowKeySeed = 1;
const newRow = (): DetailRow => ({ key: rowKeySeed++, itemId: null, itemCode: "", itemName: "" });

// ─── Searchable select with clear (x) ─────────────────────────────────────────
const SelectCell = ({
  value,
  placeholder,
  options,
  loading,
  onSearch,
  onSelect,
  onClear,
}: {
  value: string;
  placeholder: string;
  options: SelectOption[];
  loading: boolean;
  onSearch: (query: string) => void;
  onSelect: (option: SelectOption) => void;
  onClear: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  // Search on the server while the popover is open — straight away on open, debounced while typing
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => onSearch(query), query ? 300 : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, query]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setQuery("");
  };

  return (
    <div className="relative">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex h-8 w-full items-center justify-between rounded-md px-2 pr-12 text-left text-xs cursor-pointer hover:bg-slate-50"
          >
            <span className={cn("truncate", value ? "text-slate-700" : "text-slate-400")}>
              {value || placeholder}
            </span>
            <ChevronsUpDown size={12} className="absolute right-2 text-slate-300" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[280px] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder={`Search ${placeholder.toLowerCase()}…`}
              className="text-xs"
              value={query}
              onValueChange={setQuery}
            />
            <CommandList>
              <CommandEmpty className="py-4 text-center text-xs text-slate-400">
                {loading ? "Searching…" : "No results found"}
              </CommandEmpty>
              <CommandGroup>
                {options.map((opt) => (
                  <CommandItem
                    key={opt.id}
                    value={String(opt.id)}
                    className="text-xs cursor-pointer"
                    onSelect={() => {
                      onSelect(opt);
                      handleOpenChange(false);
                    }}
                  >
                    {opt.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value && (
        <button
          type="button"
          aria-label="Clear"
          onClick={onClear}
          className="absolute right-7 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
};

// ─── Labelled checkbox ────────────────────────────────────────────────────────
const CheckField = ({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) => (
  <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="h-4 w-4 accent-[#004687] cursor-pointer"
    />
    {label}
  </label>
);

// ─── Component ────────────────────────────────────────────────────────────────
const CreateItemSpecification = ({ onBack, initialValues }: Props) => {
  const isEdit = !!initialValues?.specId;

  const [specification, setSpecification] = useState(initialValues?.specification ?? "");
  const [isActive, setIsActive] = useState(initialValues?.isActive ?? true);
  const [isCommon, setIsCommon] = useState(initialValues?.isCommon ?? true);
  const [details, setDetails] = useState<DetailRow[]>(() => [newRow()]);
  const [specError, setSpecError] = useState(false);

  const dispatch = useDispatch<AppDispatch>();
  const { itemCodes, itemCodesLoading, inventoryItems, inventoryItemsLoading } = useSelector(
    (state: RootState) => state.itemSpecification
  );

  const codeOptions: SelectOption[] = useMemo(
    () => itemCodes.map((c: any) => ({ id: c.ItemID, label: c.ItemCode })),
    [itemCodes]
  );
  const itemOptions: SelectOption[] = useMemo(
    () => inventoryItems.map((i: any) => ({ id: i.ItemID, label: i.ItemName })),
    [inventoryItems]
  );

  const updateRow = (key: number, patch: Partial<DetailRow>) => {
    setDetails((prev) => {
      const next = prev.map((r) => (r.key === key ? { ...r, ...patch } : r));
      // Keep a blank row at the bottom once the last row is filled
      const last = next[next.length - 1];
      return last.itemId !== null ? [...next, newRow()] : next;
    });
  };

  // Picking an Item also fills its ItemCode (same ItemID), and vice versa
  const pickItem = (key: number, opt: SelectOption) => {
    const known = inventoryItems.find((i:any) => i.ItemID === opt.id);
    updateRow(key, { itemId: opt.id, itemName: opt.label, itemCode: known?.ItemCode ?? "" });
  };

  const pickCode = async (key: number, opt: SelectOption) => {
    // Show the code straight away, then look up the matching item name by its ItemID
    updateRow(key, { itemId: opt.id, itemCode: opt.label, itemName: "" });
    try {
      const matches = await dispatch(fetchInventoryItems({ searchStr: opt.label })).unwrap();
      const name = matches.find((i) => i.ItemID === opt.id)?.ItemName;
      if (name) updateRow(key, { itemName: name });
    } catch {
      // leave the item name blank if the lookup fails
    }
  };

  const clearRow = (key: number) => updateRow(key, { itemId: null, itemCode: "", itemName: "" });

  const removeRow = (key: number) => {
    setDetails((prev) => {
      const next = prev.filter((r) => r.key !== key);
      return next.length ? next : [newRow()];
    });
  };

  const handleClear = () => {
    setSpecification(initialValues?.specification ?? "");
    setIsActive(initialValues?.isActive ?? true);
    setIsCommon(initialValues?.isCommon ?? true);
    setDetails([newRow()]);
    setSpecError(false);
  };

  const handleSubmit = () => {
    if (!specification.trim()) {
      setSpecError(true);
      toast.error("Specification is required");
      return;
    }
    // TODO: dispatch(saveItemSpecification(...)).unwrap() once the save API is available
    toast.info("Saving an item specification isn't wired up yet");
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title={isEdit ? "Edit Item Specification" : "Item Specifications"}
          subtitle="Inventory / Item Specifications / Create"
          icon={<ListChecks size={16} className="text-white" />}
          createButtonLabel="Item Specification Detail"
          onCreateClick={onBack}
        />
      </div>

      <div className="px-5">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 space-y-5">
            {/* Specification + flags */}
            <div className="flex flex-wrap items-end gap-6">
              <div className="w-full max-w-xl space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Specification <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="Specification"
                  value={specification}
                  onChange={(e) => {
                    setSpecification(e.target.value);
                    if (specError) setSpecError(false);
                  }}
                  className={cn(
                    "h-9 text-sm border-slate-200 focus-visible:ring-1 focus-visible:ring-[#004687]/30",
                    specError && "border-red-400"
                  )}
                />
              </div>
              <div className="flex items-center gap-5 pb-2">
                <CheckField label="Active" checked={isActive} onChange={setIsActive} />
                <CheckField label="Common" checked={isCommon} onChange={setIsCommon} />
              </div>
            </div>

            {/* Item detail rows */}
            <div className="overflow-x-auto rounded-lg border border-slate-100">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#004687] text-white">
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider">
                      Item Code
                    </th>
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider">
                      Item
                    </th>
                    <th className="w-24 px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {details.map((row, i) => (
                    <tr
                      key={row.key}
                      className={cn("border-t border-slate-100", i % 2 === 1 && "bg-blue-50")}
                    >
                      <td className="px-2 py-1.5 w-1/2">
                        <SelectCell
                          value={row.itemCode}
                          placeholder="Select ItemCode"
                          options={codeOptions}
                          loading={itemCodesLoading}
                          onSearch={(q) => dispatch(fetchItemCodes({ searchStr: q }))}
                          onSelect={(opt) => pickCode(row.key, opt)}
                          onClear={() => clearRow(row.key)}
                        />
                      </td>
                      <td className="px-2 py-1.5 w-1/2">
                        <SelectCell
                          value={row.itemName}
                          placeholder="Select Item"
                          options={itemOptions}
                          loading={inventoryItemsLoading}
                          onSearch={(q) => dispatch(fetchInventoryItems({ searchStr: q }))}
                          onSelect={(opt) => pickItem(row.key, opt)}
                          onClear={() => clearRow(row.key)}
                        />
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remove row"
                          className="h-7 w-7 rounded-lg hover:bg-red-50 text-red-500 cursor-pointer"
                          onClick={() => removeRow(row.key)}
                        >
                          <Trash2 size={13} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer actions */}
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button
              type="button"
              onClick={handleSubmit}
              className="h-8 px-4 text-xs font-semibold bg-[#004687] text-white hover:bg-[#003a70] cursor-pointer"
            >
              Submit
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleClear}
              className="h-8 px-4 text-xs font-semibold border-amber-300 text-amber-700 hover:bg-amber-50 cursor-pointer"
            >
              Clear
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateItemSpecification;
