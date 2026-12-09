import { useEffect, useState } from "react";
import { Ruler } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { PageHeader } from "../common/PageHeader";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { AppDispatch, RootState } from "@/store";
import {
  checkItemUnitDuplication,
  saveItemUnit,
  updateItemUnit,
  type ItemUnitDetail,
} from "../store/features/settings/inventorysetup/itemunitSlice";

// ─── Brand tokens (sourced from PageHeader.tsx) ────────────────────────────
const BRAND = "#004687";

interface FormState {
  unitName: string;
  gstUnitCode: string;
  gstUnitName: string;
  description: string;
  isDefault: boolean;
  active: boolean;
  common: boolean;
}

const EMPTY_FORM: FormState = {
  unitName: "",
  gstUnitCode: "",
  gstUnitName: "",
  description: "",
  isDefault: false,
  active: true,
  common: true,
};

interface CreateItemUnitProps {
  editUnit?: ItemUnitDetail | null;
  onBack: () => void;
}

export default function CreateItemUnit({ editUnit, onBack }: CreateItemUnitProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [nameError, setNameError] = useState(false);

  const dispatch = useDispatch<AppDispatch>();
  const { saveUnitLoading, updateUnitLoading, unitDuplicationLoading } = useSelector(
    (state: RootState) => state.itemUnit
  );
  const submitting = saveUnitLoading || updateUnitLoading || unitDuplicationLoading;

  useEffect(() => {
    if (editUnit) {
      setForm({
        unitName: editUnit.ItemUnitName ?? "",
        gstUnitCode: editUnit.GSTUnitCode ?? "",
        gstUnitName: editUnit.GSTUnitName ?? "",
        description: editUnit.ItemUnitDescription ?? "",
        isDefault: editUnit.Default === true,
        active: editUnit.Active,
        common: editUnit.Common,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setNameError(false);
  }, [editUnit]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    const unitName = form.unitName.trim();
    if (!unitName) {
      setNameError(true);
      toast.error("Unit name is required");
      return;
    }

    try {
      const isDuplicate = await dispatch(
        checkItemUnitDuplication({ itemUnitName: unitName, unitId: editUnit?.UnitID ?? 0 })
      ).unwrap();

      if (isDuplicate) {
        setNameError(true);
        toast.error("Item unit already exists");
        return;
      }

      if (editUnit) {
        await dispatch(
          updateItemUnit({
            unit: {
              ...editUnit,
              ItemUnitName: unitName,
              ItemUnitDescription: form.description,
              GSTUnitCode: form.gstUnitCode,
              GSTUnitName: form.gstUnitName,
              Active: form.active,
              Common: form.common,
              Default: form.isDefault ? true : editUnit.Default === null ? null : false,
            },
          })
        ).unwrap();
        toast.success("Item unit updated");
      } else {
        await dispatch(
          saveItemUnit({
            unit: {
              UnitID: 0,
              ItemUnitName: unitName,
              ItemUnitDescription: form.description,
              GSTUnitCode: form.gstUnitCode,
              GSTUnitName: form.gstUnitName,
              Active: form.active,
              Common: form.common,
            },
          })
        ).unwrap();
        toast.success("Item unit created");
      }

      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save item unit");
    }
  };

  const handleClear = () => {
    setForm(EMPTY_FORM);
    setNameError(false);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="Item Unit"
        subtitle={editUnit ? "Edit Item Unit" : "Create Item Unit"}
        icon={<Ruler size={16} className="text-white" />}
        createButtonLabel="Item Unit Details"
        onCreateClick={onBack}
      />

      <div className="p-5 space-y-3">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-4">
            {/* Unit Name */}
            <div className="md:col-span-6 space-y-1.5">
              <Label htmlFor="unitName" className="text-xs font-semibold text-slate-600">
                Unit Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="unitName"
                placeholder="Item Unit"
                value={form.unitName}
                onChange={(e) => {
                  setField("unitName", e.target.value);
                  if (nameError) setNameError(false);
                }}
                aria-invalid={nameError}
                className={`h-9 text-sm focus-visible:ring-1 ${
                  nameError ? "border-red-400" : "border-slate-200"
                }`}
                style={{ ["--tw-ring-color" as any]: BRAND }}
              />
              {nameError && (
                <p className="text-[11px] text-red-500">Enter a unit name.</p>
              )}
            </div>

            {/* GST Unit Code */}
            <div className="md:col-span-3 space-y-1.5">
              <Label htmlFor="gstUnitCode" className="text-xs font-semibold text-slate-600">
                GST Unit Code
              </Label>
              <Input
                id="gstUnitCode"
                placeholder="Enter GST Code"
                value={form.gstUnitCode}
                onChange={(e) => setField("gstUnitCode", e.target.value)}
                className="h-9 text-sm border-slate-200 focus-visible:ring-1"
                style={{ ["--tw-ring-color" as any]: BRAND }}
              />
            </div>

            {/* GST Unit Name */}
            <div className="md:col-span-3 space-y-1.5">
              <Label htmlFor="gstUnitName" className="text-xs font-semibold text-slate-600">
                GST Unit Name
              </Label>
              <Input
                id="gstUnitName"
                placeholder="Enter GST Name"
                value={form.gstUnitName}
                onChange={(e) => setField("gstUnitName", e.target.value)}
                className="h-9 text-sm border-slate-200 focus-visible:ring-1"
                style={{ ["--tw-ring-color" as any]: BRAND }}
              />
            </div>

            {/* Description */}
            <div className="md:col-span-6 space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold text-slate-600">
                Description
              </Label>
              <Textarea
                id="description"
                placeholder="Description"
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                className="min-h-[88px] text-sm border-slate-200 focus-visible:ring-1 resize-none"
                style={{ ["--tw-ring-color" as any]: BRAND }}
              />
            </div>

            {/* Flags */}
            <div className="md:col-span-6 flex items-end md:justify-end gap-6 pb-2">
              {(
                [
                  { key: "isDefault", label: "Default" },
                  { key: "active", label: "Active" },
                  { key: "common", label: "Common" },
                ] as const
              ).map(({ key, label }) => (
                <label
                  key={key}
                  htmlFor={key}
                  className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    id={key}
                    checked={form[key]}
                    onChange={(e) => setField(key, e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#004687]"
                  />
                  {label}
                </label>
              ))}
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
              {submitting ? "Saving…" : editUnit ? "Update" : "Save"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
