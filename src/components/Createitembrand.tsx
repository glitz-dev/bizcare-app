"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Award, Check, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "../common/PageHeader";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
import type { AppDispatch, RootState } from "@/store";
import {
  fetchBrandCompaniesStartWith,
  checkItemBrandDuplication,
  saveItemBrand,
  fetchItemBrandById,
  updateItemBrand,
  clearDuplicateCheck,
  clearSaveItemBrandStatus,
  clearItemBrandDetail,
  clearUpdateItemBrandStatus,
} from "../store/features/settings/inventorysetup/itembrandSlice";

interface CreateItemBrandProps {
  onBack: () => void;
  /** When provided, the form loads this item brand and updates it instead of creating. */
  brandId?: number;
}

export default function CreateItemBrand({ onBack, brandId }: CreateItemBrandProps) {
  const isEdit = brandId !== undefined;

  const dispatch = useDispatch<AppDispatch>();
  const brandCompanyOptions = useSelector((s: RootState) => s.itemBrand.brandCompanyOptions);
  const brandCompanyOptionsLoading = useSelector((s: RootState) => s.itemBrand.brandCompanyOptionsLoading);
  const saveLoading = useSelector((s: RootState) => s.itemBrand.saveItemBrandLoading);
  const duplicateLoading = useSelector((s: RootState) => s.itemBrand.duplicateCheckLoading);
  const updateLoading = useSelector((s: RootState) => s.itemBrand.updateItemBrandLoading);
  const detail = useSelector((s: RootState) => s.itemBrand.itemBrandDetail);
  const detailLoading = useSelector((s: RootState) => s.itemBrand.itemBrandDetailLoading);
  const detailError = useSelector((s: RootState) => s.itemBrand.itemBrandDetailError);
  const saving = saveLoading || updateLoading || duplicateLoading;
  const busy = saving || detailLoading;

  const [brandName, setBrandName] = useState("");
  const [brandCompanyId, setBrandCompanyId] = useState("");
  const [description, setDescription] = useState("");
  const [nameError, setNameError] = useState("");
  const [companyError, setCompanyError] = useState("");
  const [companyOpen, setCompanyOpen] = useState(false);

  // Falls back to the company embedded in the fetched record so the field still
  // shows correctly before (or without) the dropdown options containing it.
  const selectedCompany =
    brandCompanyOptions.find((c: any) => String(c.BrandCompanyID) === brandCompanyId) ??
    (isEdit && detail && String(detail.BrandCompanyID) === brandCompanyId
      ? {
          BrandCompanyID: detail.BrandCompanyID,
          BrandCompanyName: detail.BrandCompanyM?.BrandCompanyName ?? "",
        }
      : undefined);

  // Start each visit with a clean slate, load the Brand Company dropdown and,
  // in edit mode, the record being edited.
  useEffect(() => {
    dispatch(clearDuplicateCheck());
    dispatch(clearSaveItemBrandStatus());
    dispatch(clearUpdateItemBrandStatus());
    dispatch(clearItemBrandDetail());
    dispatch(fetchBrandCompaniesStartWith());
    if (brandId !== undefined) dispatch(fetchItemBrandById({ brandId }));
    return () => {
      dispatch(clearItemBrandDetail());
    };
  }, [dispatch, isEdit, brandId]);

  // Prefill the form once the record for this id arrives.
  useEffect(() => {
    if (isEdit && detail && detail.BrandID === brandId) {
      setBrandName(detail.BrandName ?? "");
      setBrandCompanyId(String(detail.BrandCompanyID));
      setDescription(detail.BrandDescription ?? "");
    }
  }, [isEdit, detail, brandId]);

  useEffect(() => {
    if (detailError) toast.error(detailError);
  }, [detailError]);

  const handleSubmit = async () => {
    const name = brandName.trim();
    const company = selectedCompany;

    let hasError = false;
    if (!name) {
      setNameError("Brand name is required");
      hasError = true;
    }
    if (!company) {
      setCompanyError("Brand company is required");
      hasError = true;
    }
    if (hasError || !company) return;
    if (isEdit && (!detail || detail.BrandID !== brandId)) {
      toast.error("Item brand details are not loaded yet");
      return;
    }
    setNameError("");
    setCompanyError("");

    try {
      const isDuplicate = await dispatch(
        checkItemBrandDuplication({ brandName: name, brandId: brandId ?? 0 })
      ).unwrap();

      if (isDuplicate) {
        setNameError("This item brand already exists");
        return;
      }

      if (isEdit && detail) {
        await dispatch(
          updateItemBrand({
            itemBrand: {
              ...detail,
              BrandName: name,
              BrandCompanyID: company.BrandCompanyID,
              BrandCompanyName: company.BrandCompanyName,
              BrandDescription: description.trim(),
            },
          })
        ).unwrap();
        toast.success("Item brand updated successfully");
      } else {
        await dispatch(
          saveItemBrand({
            itemBrand: {
              BrandID: 0,
              BrandName: name,
              BrandCompanyID: company.BrandCompanyID,
              BrandCompanyName: company.BrandCompanyName,
              BrandDescription: description.trim(),
            },
          })
        ).unwrap();
        toast.success("Item brand saved successfully");
      }

      onBack(); // list page refetches when it becomes visible again
    } catch (err) {
      toast.error(
        typeof err === "string"
          ? err
          : isEdit
          ? "Failed to update item brand"
          : "Failed to save item brand"
      );
    }
  };

  const handleClear = () => {
    setBrandName("");
    setBrandCompanyId("");
    setDescription("");
    setNameError("");
    setCompanyError("");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="ITEM BRAND"
        subtitle={isEdit ? "Edit item brand" : "Create a new item brand"}
        icon={<Award size={16} className="text-white" />}
        createButtonLabel="ITEM BRAND DETAILS"
        onCreateClick={onBack}
      />

      <div className="p-5">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5">
            <div className="space-y-1.5">
              <Label htmlFor="brandName" className="text-xs font-semibold text-slate-600">
                Brand Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="brandName"
                value={brandName}
                onChange={(e) => {
                  setBrandName(e.target.value);
                  if (nameError) setNameError("");
                }}
                placeholder={detailLoading ? "Loading..." : "Brand Name"}
                disabled={busy}
                className="h-9 text-sm border-slate-200 focus-visible:ring-1"
              />
              {nameError && <p className="text-[11px] text-red-500">{nameError}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-600">
                Brand Company <span className="text-red-500">*</span>
              </Label>
              <Popover open={companyOpen} onOpenChange={setCompanyOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={companyOpen}
                    disabled={busy}
                    className="h-9 w-full justify-between text-sm font-normal border-slate-200 bg-white hover:bg-white cursor-pointer"
                  >
                    <span className={cn("truncate", !selectedCompany && "text-slate-400")}>
                      {selectedCompany
                        ? selectedCompany.BrandCompanyName
                        : brandCompanyOptionsLoading
                        ? "Loading..."
                        : "Select Brand Company"}
                    </span>
                    <ChevronsUpDown size={14} className="ml-2 shrink-0 text-slate-400" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                >
                  <Command>
                    <CommandInput placeholder="Search brand company..." className="h-9 text-sm" />
                    <CommandList>
                      <CommandEmpty>No brand company found.</CommandEmpty>
                      <CommandGroup>
                        {brandCompanyOptions.map((bc: any) => (
                          <CommandItem
                            key={bc.BrandCompanyID}
                            value={bc.BrandCompanyName}
                            onSelect={() => {
                              setBrandCompanyId(String(bc.BrandCompanyID));
                              if (companyError) setCompanyError("");
                              setCompanyOpen(false);
                            }}
                            className="text-sm cursor-pointer"
                          >
                            <Check
                              size={14}
                              className={cn(
                                "mr-2",
                                String(bc.BrandCompanyID) === brandCompanyId
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            {bc.BrandCompanyName}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {companyError && <p className="text-[11px] text-red-500">{companyError}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold text-slate-600">
                Description
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description"
                rows={3}
                disabled={busy}
                className="text-sm border-slate-200 focus-visible:ring-1 resize-none"
              />
            </div>
          </div>

          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button
              onClick={handleSubmit}
              disabled={busy}
              className="h-8 px-4 text-xs font-semibold bg-[#004687] hover:bg-[#003a70] text-white cursor-pointer"
            >
              {saving ? "SAVING..." : isEdit ? "UPDATE" : "SUBMIT"}
            </Button>
            <Button
              variant="outline"
              onClick={handleClear}
              disabled={busy}
              className="h-8 px-4 text-xs font-semibold border-amber-300 text-amber-600 hover:bg-amber-50 cursor-pointer"
            >
              CLEAR
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
