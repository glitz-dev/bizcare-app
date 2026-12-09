"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { MapPin, RotateCcw, Save } from "lucide-react";

import { PageHeader } from "../common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AppDispatch, RootState } from "@/store";
import {
  checkItemLocationDuplication,
  createItemLocation,
  fetchItemLocationById,
  updateItemLocation,
  clearCreateItemLocationStatus,
  clearDuplicateCheck,
  clearItemLocationDetail,
  clearUpdateItemLocationStatus,
} from "../store/features/settings/inventorysetup/itemlocationSlice";

const BRAND = "#004687";

// ─── Types ────────────────────────────────────────────────────────────────────
interface ItemLocationFormData {
  location: string;
  description: string;
  isCommon: boolean;
  isActive: boolean;
}

interface CreateItemLocationProps {
  /** Row to edit; omit / null to create a new item location */
  initial?: (ItemLocationFormData & { id: number }) | null;
  /** Returns to the Item Location list */
  onViewDetails: () => void;
  /** Called after the item location is saved successfully */
  onSaved: () => void;
}

const EMPTY: ItemLocationFormData = {
  location: "",
  description: "",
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

export default function CreateItemLocation({
  initial = null,
  onViewDetails,
  onSaved,
}: CreateItemLocationProps) {
  const dispatch = useDispatch<AppDispatch>();
  const {
    createItemLocationLoading,
    duplicateCheckLoading,
    updateItemLocationLoading,
    itemLocationDetail,
    itemLocationDetailLoading,
  } = useSelector((s: RootState) => s.itemLocation);

  const [form, setForm] = useState<ItemLocationFormData>(EMPTY);
  const [error, setError] = useState("");

  const busy =
    createItemLocationLoading ||
    updateItemLocationLoading ||
    duplicateCheckLoading ||
    itemLocationDetailLoading;

  // Create: start empty. Edit: prefill from the list row right away, then
  // load the full record (GetItemLocation) so Common / Active are accurate.
  useEffect(() => {
    setError("");

    if (!initial) {
      setForm(EMPTY);
      return;
    }

    let cancelled = false;
    setForm({
      location: initial.location,
      description: initial.description,
      isCommon: initial.isCommon,
      isActive: initial.isActive,
    });

    dispatch(fetchItemLocationById({ locationId: initial.id }))
      .unwrap()
      .then((d) => {
        if (cancelled) return;
        setForm({
          location: d.LocationName,
          description: d.Description ?? "",
          isCommon: d.Common,
          isActive: d.Active,
        });
      })
      .catch((msg) => {
        if (cancelled) return;
        setError(typeof msg === "string" ? msg : "Failed to load item location");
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
      dispatch(clearCreateItemLocationStatus());
      dispatch(clearUpdateItemLocationStatus());
      dispatch(clearItemLocationDetail());
    };
    reset();
    return reset;
  }, [dispatch]);

  const setField = <K extends keyof ItemLocationFormData>(
    key: K,
    value: ItemLocationFormData[K]
  ) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async () => {
    const locationName = form.location.trim();
    if (!locationName) {
      setError("Location name is required");
      return;
    }

    const locationId = initial?.id ?? 0;

    try {
      // 1. CheckDuplication — true means the name is already taken
      //    (the record's own id is passed on edit so it isn't flagged)
      const isDuplicate = await dispatch(
        checkItemLocationDuplication({ locationName, locationId })
      ).unwrap();

      if (isDuplicate) {
        setError("This item location already exists");
        return;
      }

      if (initial) {
        // 2a. UpdateItemLocation — posts the full record loaded by
        //     GetItemLocation with the edited fields applied
        if (!itemLocationDetail) {
          setError("Item location details are not loaded yet. Please try again.");
          return;
        }

        await dispatch(
          updateItemLocation({
            itemLocation: {
              ...itemLocationDetail,
              LocationName: locationName,
              Description: form.description.trim(),
              Active: form.isActive,
              Status: form.isActive,
              Common: form.isCommon,
            },
          })
        ).unwrap();

        toast.success("Item location updated successfully");
      } else {
        // 2b. CreateNewItemLocation
        await dispatch(
          createItemLocation({
            itemLocation: {
              LocationID: 0,
              LocationName: locationName,
              Description: form.description.trim(),
              Active: form.isActive,
              Common: form.isCommon,
            },
          })
        ).unwrap();

        toast.success("Item location saved successfully");
      }

      onSaved();
    } catch (err) {
      const message = typeof err === "string" ? err : "Failed to save item location";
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
          title={initial ? "Edit Item Location" : "Item Location"}
          subtitle="Inventory"
          icon={<MapPin size={16} className="text-white" />}
          createButtonLabel="Item Location Details"
          onCreateClick={onViewDetails}
        />
      </div>

      <div className="px-3">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="location" className="text-xs font-semibold text-slate-600">
                Location Name <span className="text-red-500">*</span>
              </label>
              <Input
                id="location"
                placeholder="Location"
                value={form.location}
                onChange={(e) => {
                  setField("location", e.target.value);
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
                Description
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

            <div className="md:col-span-3 flex flex-col gap-4 md:pt-2">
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
