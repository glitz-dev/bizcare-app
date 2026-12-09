"use client";

import { useEffect, useState } from "react";
import { Boxes } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "../common/PageHeader";
import type { AppDispatch, RootState } from "@/store";
import {
  saveItemGroup,
  fetchItemGroupById,
  clearSaveItemGroupStatus,
  clearSelectedItemGroup,
  type ItemGroupDetail,
} from "../store/features/settings/inventorysetup/itemgroupSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface ItemGroupFormValues {
  groupId: number;
  groupName: string;
  isDefault: boolean;
  isInventory: boolean;
  isActive: boolean;
  isCommon: boolean;
}

export const emptyItemGroupForm: ItemGroupFormValues = {
  groupId: 0,
  groupName: "",
  isDefault: false,
  isInventory: false,
  isActive: true,
  isCommon: true,
};

interface CreateItemGroupProps {
  /** Goes back to the item group list */
  onBack: () => void;
  /** Pass a value to open the form in edit mode */
  initialValues?: ItemGroupFormValues;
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

// ─── CreateItemGroup ──────────────────────────────────────────────────────────
export function CreateItemGroup({ onBack, initialValues }: CreateItemGroupProps) {
  const isEdit = !!initialValues;
  const dispatch = useDispatch<AppDispatch>();
  const { saveItemGroupLoading, selectedItemGroupLoading } = useSelector(
    (state: RootState) => state.itemGroup
  );

  const [form, setForm] = useState<ItemGroupFormValues>(
    initialValues ?? emptyItemGroupForm
  );
  // What "Clear" resets to — the list row at first, then the record loaded by id
  const [baseline, setBaseline] = useState<ItemGroupFormValues>(
    initialValues ?? emptyItemGroupForm
  );
  // The full record from GetItemGroupById — SaveChanges takes the whole record on update
  const [record, setRecord] = useState<ItemGroupDetail | null>(null);
  const editId = initialValues?.groupId;

  const set = <K extends keyof ItemGroupFormValues>(
    key: K,
    value: ItemGroupFormValues[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  // Edit mode — load the full record (including Common) by id
  useEffect(() => {
    if (!editId) return;
    let cancelled = false;

    dispatch(fetchItemGroupById({ id: editId }))
      .unwrap()
      .then((g) => {
        if (cancelled) return;
        const loaded: ItemGroupFormValues = {
          groupId: g.ItemGroupID,
          groupName: g.ItemGroupName,
          isDefault: g.Default ?? false,
          isInventory: g.IsInventory ?? false,
          isActive: g.Active,
          isCommon: g.Common,
        };
        setRecord(g);
        setForm(loaded);
        setBaseline(loaded);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(typeof err === "string" ? err : "Failed to load item group");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dispatch, editId]);

  useEffect(() => {
    return () => {
      dispatch(clearSaveItemGroupStatus());
      dispatch(clearSelectedItemGroup());
    };
  }, [dispatch]);

  const handleClear = () => setForm(baseline);

  const handleSubmit = async () => {
    const name = form.groupName.trim();

    if (!name) {
      toast.error("Group name is required");
      return;
    }

    // Update sends the whole loaded record back with the edited fields on top
    if (isEdit && !record) {
      toast.error("Item group details haven't loaded yet");
      return;
    }

    try {
      await dispatch(
        saveItemGroup({
          itemGroup: {
            ...(isEdit ? record : {}),
            ItemGroupName: name,
            Default: form.isDefault,
            IsInventory: form.isInventory,
            Active: form.isActive,
            Common: form.isCommon,
          },
        })
      ).unwrap();

      toast.success(isEdit ? "Item group updated successfully" : "Item group created successfully");
      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save item group");
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title={isEdit ? "Edit Item Group" : "Create Item Group"}
          subtitle="Inventory / Item Group / Create"
          icon={<Boxes size={16} className="text-white" />}
          createButtonLabel="Item Group Details"
          onCreateClick={onBack}
        />
      </div>

      <div className="px-5">
        <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
          {/* Form */}
          <div className="grid grid-cols-1 gap-x-5 gap-y-5 px-5 py-5 md:grid-cols-2">
            <Field label="Group Name">
              <Input
                placeholder="Enter Group Name"
                value={form.groupName}
                onChange={(e) => set("groupName", e.target.value)}
                className={inputClass}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 md:pt-6">
              <CheckField
                id="itemgroup-default"
                label="Default"
                checked={form.isDefault}
                onChange={(v) => set("isDefault", v)}
              />
              <CheckField
                id="itemgroup-inventory"
                label="Inventory"
                checked={form.isInventory}
                onChange={(v) => set("isInventory", v)}
              />
              <CheckField
                id="itemgroup-active"
                label="Active"
                checked={form.isActive}
                onChange={(v) => set("isActive", v)}
              />
              <CheckField
                id="itemgroup-common"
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
              disabled={saveItemGroupLoading || selectedItemGroupLoading}
              className="h-8 cursor-pointer rounded-lg border-slate-200 px-4 text-xs font-semibold text-slate-600"
            >
              Clear
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={saveItemGroupLoading || selectedItemGroupLoading}
              className="h-8 cursor-pointer rounded-lg bg-[#004687] px-4 text-xs font-semibold text-white shadow-none hover:bg-[#003a70]"
            >
              {saveItemGroupLoading ? "Saving…" : isEdit ? "Update" : "Submit"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreateItemGroup;
