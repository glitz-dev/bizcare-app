"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Tag } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "../common/PageHeader";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { AppDispatch, RootState } from "@/store";
import {
  checkBrandCompanyDuplication,
  saveBrandCompany,
  fetchBrandCompanyById,
  updateBrandCompany,
  clearDuplicateCheck,
  clearSaveBrandCompanyStatus,
  clearBrandCompanyDetail,
  clearUpdateBrandCompanyStatus,
} from "../store/features/settings/inventorysetup/brandcompanySlice";

interface CreateBrandCompanyProps {
  onBack: () => void;
  /** When provided, the form loads this brand company and updates it instead of creating. */
  brandCompanyId?: number;
}

export default function CreateBrandCompany({ onBack, brandCompanyId }: CreateBrandCompanyProps) {
  const isEdit = brandCompanyId !== undefined;

  const dispatch = useDispatch<AppDispatch>();
  const saveLoading = useSelector((s: RootState) => s.brandCompany.saveBrandCompanyLoading);
  const updateLoading = useSelector((s: RootState) => s.brandCompany.updateBrandCompanyLoading);
  const duplicateLoading = useSelector((s: RootState) => s.brandCompany.duplicateCheckLoading);
  const detail = useSelector((s: RootState) => s.brandCompany.brandCompanyDetail);
  const detailLoading = useSelector((s: RootState) => s.brandCompany.brandCompanyDetailLoading);
  const detailError = useSelector((s: RootState) => s.brandCompany.brandCompanyDetailError);
  const busy = saveLoading || updateLoading || duplicateLoading || detailLoading;

  const [brandCompany, setBrandCompany] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  // Start each visit with a clean slate (stale slice status); in edit mode
  // load the record being edited.
  useEffect(() => {
    dispatch(clearDuplicateCheck());
    dispatch(clearSaveBrandCompanyStatus());
    dispatch(clearUpdateBrandCompanyStatus());
    dispatch(clearBrandCompanyDetail());
    if (isEdit) dispatch(fetchBrandCompanyById({ brandCompanyId }));
    return () => {
      dispatch(clearBrandCompanyDetail());
    };
  }, [dispatch, isEdit, brandCompanyId]);

  // Prefill the form once the record for this id arrives.
  useEffect(() => {
    if (isEdit && detail && detail.BrandCompanyID === brandCompanyId) {
      setBrandCompany(detail.BrandCompanyName ?? "");
      setDescription(detail.Description ?? "");
    }
  }, [isEdit, detail, brandCompanyId]);

  useEffect(() => {
    if (detailError) toast.error(detailError);
  }, [detailError]);

  const handleSubmit = async () => {
    const name = brandCompany.trim();
    if (!name) {
      setError("Brand company is required");
      return;
    }
    if (isEdit && (!detail || detail.BrandCompanyID !== brandCompanyId)) {
      toast.error("Brand company details are not loaded yet");
      return;
    }
    setError("");

    try {
      const isDuplicate = await dispatch(
        checkBrandCompanyDuplication({
          brandCompanyName: name,
          brandCompanyId: isEdit ? brandCompanyId : 0,
        })
      ).unwrap();

      if (isDuplicate) {
        setError("This brand company already exists");
        return;
      }

      if (isEdit && detail) {
        await dispatch(
          updateBrandCompany({
            brandCompany: {
              ...detail,
              BrandCompanyName: name,
              Description: description.trim(),
            },
          })
        ).unwrap();
        toast.success("Brand company updated successfully");
      } else {
        await dispatch(
          saveBrandCompany({
            brandCompany: {
              BrandCompanyID: 0,
              BrandCompanyName: name,
              Description: description.trim(),
            },
          })
        ).unwrap();
        toast.success("Brand company saved successfully");
      }

      onBack(); // list page refetches when it becomes visible again
    } catch (err) {
      toast.error(
        typeof err === "string"
          ? err
          : isEdit
          ? "Failed to update brand company"
          : "Failed to save brand company"
      );
    }
  };

  const handleClear = () => {
    setBrandCompany("");
    setDescription("");
    setError("");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="BRAND COMPANY"
        subtitle={isEdit ? "Edit brand company" : "Create a new brand company"}
        icon={<Tag size={16} className="text-white" />}
        createButtonLabel="BRAND COMPANY DETAILS"
        onCreateClick={onBack}
      />

      <div className="p-5">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5">
            <div className="space-y-1.5">
              <Label htmlFor="brandCompany" className="text-xs font-semibold text-slate-600">
                Brand Company <span className="text-red-500">*</span>
              </Label>
              <Input
                id="brandCompany"
                value={brandCompany}
                onChange={(e) => {
                  setBrandCompany(e.target.value);
                  if (error) setError("");
                }}
                placeholder={detailLoading ? "Loading..." : "Brand Company"}
                disabled={busy}
                className="h-9 text-sm border-slate-200 focus-visible:ring-1"
              />
              {error && <p className="text-[11px] text-red-500">{error}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold text-slate-600">
                Description
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={detailLoading ? "Loading..." : "Description"}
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
              {saveLoading || updateLoading || duplicateLoading
                ? "SAVING..."
                : isEdit
                ? "UPDATE"
                : "SUBMIT"}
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
