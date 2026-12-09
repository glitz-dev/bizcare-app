import { useEffect, useState } from "react";
import { ArrowLeftRight, Check, ChevronsUpDown } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { PageHeader } from "../common/PageHeader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
import type { AppDispatch, RootState } from "@/store";
import {
  checkUnitConverterDuplication,
  fetchUnitLookup,
  saveUnitConverter,
  type UnitConverterDetail,
} from "../store/features/settings/inventorysetup/unitconverterSlice";

// ─── Brand tokens (sourced from PageHeader.tsx) ────────────────────────────
const BRAND = "#004687";

interface FormState {
  fromUnitId: string;
  toUnitId: string;
  multiplier: string;
}

const EMPTY_FORM: FormState = { fromUnitId: "", toUnitId: "", multiplier: "" };

interface CreateUnitConverterProps {
  editConverter?: UnitConverterDetail | null;
  onBack: () => void;
}

export default function CreateUnitConverter({ editConverter, onBack }: CreateUnitConverterProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [openField, setOpenField] = useState<"fromUnitId" | "toUnitId" | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, boolean>>>({});

  const dispatch = useDispatch<AppDispatch>();
  const {
    unitLookupList,
    converterDuplicationLoading,
    saveConverterLoading,
  } = useSelector((state: RootState) => state.unitConverter);
  const submitting = converterDuplicationLoading || saveConverterLoading;

  useEffect(() => {
    dispatch(fetchUnitLookup());
  }, [dispatch]);

  useEffect(() => {
    if (editConverter) {
      setForm({
        fromUnitId: String(editConverter.FromUnitID),
        toUnitId: String(editConverter.ToUnitID),
        multiplier: String(editConverter.UnitMultiplier),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [editConverter]);

  const setField = (key: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: false }));
  };

  const handleSubmit = async () => {
    const multiplier = Number(form.multiplier);
    const nextErrors = {
      fromUnitId: !form.fromUnitId,
      toUnitId: !form.toUnitId,
      multiplier: !form.multiplier || !(multiplier > 0),
    };
    setErrors(nextErrors);

    if (nextErrors.fromUnitId || nextErrors.toUnitId || nextErrors.multiplier) {
      toast.error("Fill in all fields with a valid multiplier");
      return;
    }
    if (form.fromUnitId === form.toUnitId) {
      setErrors({ fromUnitId: true, toUnitId: true });
      toast.error("From Unit and To Unit must be different");
      return;
    }

    const fromUnitId = Number(form.fromUnitId);
    const toUnitId = Number(form.toUnitId);
    const fromUnit = unitLookupList.find((u:any) => u.UnitID === fromUnitId)?.ItemUnitName ?? "";
    const toUnit = unitLookupList.find((u:any) => u.UnitID === toUnitId)?.ItemUnitName ?? "";

    try {
      const isDuplicate = await dispatch(
        checkUnitConverterDuplication({
          fromUnitId,
          toUnitId,
          unitConverterMID: editConverter?.UnitConverterMID ?? 0,
        })
      ).unwrap();

      if (isDuplicate) {
        setErrors({ fromUnitId: true, toUnitId: true });
        toast.error("This unit conversion already exists");
        return;
      }

      await dispatch(
        saveUnitConverter({
          converter: {
            ...(editConverter && { UnitConverterMID: editConverter.UnitConverterMID }),
            FromUnit: fromUnit,
            FromUnitID: fromUnitId,
            ToUnit: toUnit,
            ToUnitID: toUnitId,
            UnitMultiplier: multiplier,
          },
        })
      ).unwrap();

      toast.success(editConverter ? "Unit converter updated" : "Unit converter created");
      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save unit converter");
    }
  };

  const handleClear = () => {
    setForm(EMPTY_FORM);
    setErrors({});
  };

  const unitSelect = (key: "fromUnitId" | "toUnitId", label: string) => {
    const selectedName = unitLookupList.find((u:any) => String(u.UnitID) === form[key])?.ItemUnitName;

    return (
      <div className="md:col-span-4 space-y-1.5">
        <Label className="text-xs font-semibold text-slate-600">
          {label} <span className="text-red-500">*</span>
        </Label>
        <Popover
          open={openField === key}
          onOpenChange={(open) => setOpenField(open ? key : null)}
        >
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={openField === key}
              className={cn(
                "h-9 w-full justify-between px-3 text-sm font-normal shadow-none cursor-pointer",
                errors[key] ? "border-red-400" : "border-slate-200",
                !selectedName && "text-muted-foreground"
              )}
            >
              <span className="truncate">{selectedName ?? "Select Unit"}</span>
              <ChevronsUpDown size={14} className="ml-2 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-[var(--radix-popover-trigger-width)] p-0"
          >
            <Command>
              <CommandInput placeholder="Search unit..." className="h-9 text-sm" />
              <CommandList>
                <CommandEmpty className="py-4 text-center text-xs text-slate-400">
                  No unit found.
                </CommandEmpty>
                <CommandGroup>
                  {unitLookupList.map((u:any) => (
                    <CommandItem
                      key={u.UnitID}
                      value={u.ItemUnitName}
                      onSelect={() => {
                        setField(key, String(u.UnitID));
                        setOpenField(null);
                      }}
                      className="text-sm cursor-pointer"
                    >
                      <Check
                        size={14}
                        className={cn(
                          "mr-2",
                          form[key] === String(u.UnitID) ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {u.ItemUnitName}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="Unit Converter"
        subtitle={editConverter ? "Edit Unit Converter" : "Create Unit Converter"}
        icon={<ArrowLeftRight size={16} className="text-white" />}
        createButtonLabel="Unit Converter Details"
        onCreateClick={onBack}
      />

      <div className="p-5 space-y-3">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-4">
            {unitSelect("fromUnitId", "From Unit")}
            {unitSelect("toUnitId", "To Unit")}

            {/* Unit Multiplier */}
            <div className="md:col-span-4 space-y-1.5">
              <Label htmlFor="multiplier" className="text-xs font-semibold text-slate-600">
                Unit Multiplier <span className="text-red-500">*</span>
              </Label>
              <Input
                id="multiplier"
                type="number"
                min="0"
                step="any"
                placeholder="Enter Unit Multiplier"
                value={form.multiplier}
                onChange={(e) => setField("multiplier", e.target.value)}
                aria-invalid={!!errors.multiplier}
                className={`h-9 text-sm focus-visible:ring-1 ${
                  errors.multiplier ? "border-red-400" : "border-slate-200"
                }`}
                style={{ ["--tw-ring-color" as any]: BRAND }}
              />
            </div>
          </div>

          {/* Footer actions */}
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              onClick={handleClear}
              disabled={submitting}
              className="h-8 px-4 text-xs font-semibold rounded-lg border-slate-200 text-slate-600 cursor-pointer"
            >
              Clear
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="h-8 px-4 text-xs font-semibold rounded-lg shadow-none text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: BRAND }}
            >
              {submitting ? "Saving…" : editConverter ? "Update" : "Save"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
