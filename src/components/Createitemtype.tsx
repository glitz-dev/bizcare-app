import { useEffect, useState } from "react";
import { Tag } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

// NOTE: adjust this import path to wherever the file lives in your project
import { PageHeader } from "../common/PageHeader";

// NOTE: adjust to the actual paths of your store setup / slice
import type { AppDispatch, RootState } from "@/store";
import {
  fetchItemTypeById,
  checkItemTypeDuplication,
  saveItemType,
  updateItemType,
  clearItemTypeDetail,
  type UpdateItemTypePayload,
} from "../store/features/settings/inventorysetup/itemtypeSlice";

export interface CreateitemtypeProps {
  itemTypeId?: number;
  onBack: () => void;
}

const Createitemtype = ({ itemTypeId, onBack }: CreateitemtypeProps) => {
  const isEdit = itemTypeId !== undefined;
  const dispatch = useDispatch<AppDispatch>();

  const { itemTypeDetail, itemTypeDetailLoading } = useSelector(
    (state: RootState) => state.itemType
  );

  const [itemType, setItemType] = useState("");
  const [description, setDescription] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [isCommon, setIsCommon] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load the record to edit, and clear it on unmount so a later "Create"
  // doesn't start from stale data.
  useEffect(() => {
    if (isEdit && itemTypeId !== undefined) {
      dispatch(fetchItemTypeById({ itemTypeId }));
    }
    return () => {
      dispatch(clearItemTypeDetail());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, itemTypeId]);

  const populateFromDetail = () => {
    if (!itemTypeDetail) return;
    setItemType(itemTypeDetail.ItemType ?? "");
    setDescription(itemTypeDetail.ItemTypeDescription ?? "");
    setIsDefault(!!itemTypeDetail.Default);
    setIsActive(!!itemTypeDetail.Active);
    setIsCommon(!!itemTypeDetail.Common);
  };

  useEffect(() => {
    populateFromDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemTypeDetail]);

  const handleClear = () => {
    if (isEdit) {
      populateFromDetail();
    } else {
      setItemType("");
      setDescription("");
      setIsDefault(false);
      setIsActive(true);
      setIsCommon(true);
    }
  };

  const handleSubmit = async () => {
    const name = itemType.trim();
    if (!name) {
      toast.error("Item Type is required");
      return;
    }
    if (isEdit && !itemTypeDetail) {
      toast.error("Item type details haven't loaded yet");
      return;
    }

    setSaving(true);
    try {
      const isDuplicate = await dispatch(
        checkItemTypeDuplication({
          itemTypeName: name,
          itemTypeId: isEdit ? itemTypeId : undefined,
        })
      ).unwrap();

      if (isDuplicate) {
        toast.error("An item type with this name already exists");
        return;
      }

      if (isEdit && itemTypeDetail) {
        const payload: UpdateItemTypePayload = {
          ...itemTypeDetail,
          ItemType: name,
          ItemTypeDescription: description,
          Status: isActive,
          Active: isActive,
          Default: isDefault,
          Common: isCommon,
        };
        await dispatch(updateItemType({ itemType: payload })).unwrap();
        toast.success("Item type updated");
      } else {
        const result = await dispatch(
          saveItemType({
            itemType: {
              ItemTypeID: 0,
              ItemType: name,
              ItemTypeDescription: description,
              Active: isActive,
              Common: isCommon,
            },
          })
        ).unwrap();
        toast.success(result.message === "OK" ? "Item type created" : result.message);
      }

      onBack();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Failed to save item type");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden shadow-sm">
        <PageHeader
          title="Item Type"
          subtitle={`Inventory / Item Type / ${isEdit ? "Edit" : "Create"}`}
          icon={<Tag size={16} className="text-white" />}
          createButtonLabel="Item Type Details"
          onCreateClick={onBack}
        />
      </div>

      <div className="px-5">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          {isEdit && itemTypeDetailLoading ? (
            <div className="text-sm text-slate-500 py-6 text-center">Loading item type...</div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="itemType"
                    className="text-xs font-semibold text-slate-500 uppercase tracking-wider"
                  >
                    Item Type
                  </Label>
                  <Input
                    id="itemType"
                    placeholder="Item Type"
                    value={itemType}
                    onChange={(e) => setItemType(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="description"
                    className="text-xs font-semibold text-slate-500 uppercase tracking-wider"
                  >
                    Description
                  </Label>
                  <Textarea
                    id="description"
                    placeholder="Description"
                    className="min-h-[84px] resize-none"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 mt-5">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isDefault"
                    className="h-4 w-4 rounded border-slate-300 cursor-pointer"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                  />
                  <Label htmlFor="isDefault" className="text-sm font-normal cursor-pointer">
                    Default
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    className="h-4 w-4 rounded border-slate-300 cursor-pointer"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <Label htmlFor="isActive" className="text-sm font-normal cursor-pointer">
                    Active
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isCommon"
                    className="h-4 w-4 rounded border-slate-300 cursor-pointer"
                    checked={isCommon}
                    onChange={(e) => setIsCommon(e.target.checked)}
                  />
                  <Label htmlFor="isCommon" className="text-sm font-normal cursor-pointer">
                    Common
                  </Label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 mt-6 pt-4 border-t border-slate-100">
                <Button
                  variant="outline"
                  className="h-9 px-4 text-sm cursor-pointer"
                  onClick={handleClear}
                  disabled={saving}
                >
                  Clear
                </Button>
                <Button
                  className="bg-[#004687] hover:bg-[#003a70] text-white h-9 px-5 text-sm cursor-pointer"
                  onClick={handleSubmit}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Submit"}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Createitemtype;