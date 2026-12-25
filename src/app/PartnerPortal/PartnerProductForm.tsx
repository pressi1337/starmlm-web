import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Btn from "@/components/ui/Btn";
import { SERVICE } from "@/constants/services";
import { amountLte, isValidAmount } from "@/utils/money";
import { usePartnerAuth } from "./partnerAuth";
import type { ApiJson } from "@/components/Partners/types";

export const UOM_OPTIONS = ["kg", "g", "l", "ml", "pcs", "pack", "box", "dozen", "bottle", "jar", "bag", "sachet", "pair", "set", "m", "cm"];
const MAX_IMAGES = 8;
const MAX_MB = 5;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const QTY_RE = /^\d{1,9}(\.\d{1,3})?$/;

type NewImage = { file: File; url: string };

/**
 * Add / edit a product (multipart). On edit, existing images the partner keeps
 * go back as keep_images[]; new files as images[]. 1-8 images in total.
 */
const PartnerProductForm = ({
  product,
  onClose,
  onSaved,
}: {
  product?: ApiJson;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const { request } = usePartnerAuth();
  const isEdit = !!product?.id;
  const [values, setValues] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    mrp: product?.mrp ?? "",
    sale_price: product?.sale_price ?? "",
    uom: product?.uom ?? "",
    quantity: product?.quantity ?? "",
    is_active: product ? Number(product.is_active) === 1 : true,
  });
  const [keep, setKeep] = useState<{ path: string; url: string }[]>(
    (product?.images ?? []).map((p: string, i: number) => ({ path: p, url: product?.image_urls?.[i] ?? "" }))
  );
  const [added, setAdded] = useState<NewImage[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Free the preview URLs when the dialog closes.
  const addedRef = useRef<NewImage[]>([]);
  addedRef.current = added;
  useEffect(() => () => addedRef.current.forEach((a) => URL.revokeObjectURL(a.url)), []);

  const total = keep.length + added.length;
  const set = (k: string, v: ApiJson) => setValues((p) => ({ ...p, [k]: v }));

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const next: NewImage[] = [];
    let err = "";
    Array.from(files).forEach((f) => {
      if (!IMAGE_TYPES.includes(f.type)) err = `${f.name}: only JPG, PNG or WebP images.`;
      else if (f.size > MAX_MB * 1024 * 1024) err = `${f.name}: larger than ${MAX_MB} MB.`;
      else if (total + next.length >= MAX_IMAGES) err = `At most ${MAX_IMAGES} images per product.`;
      else next.push({ file: f, url: URL.createObjectURL(f) });
    });
    setAdded((p) => [...p, ...next]);
    setErrors((p) => ({ ...p, images: err }));
    if (fileRef.current) fileRef.current.value = "";
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!values.name.trim()) e.name = "Name is required";
    if (values.description.length > 5000) e.description = "At most 5000 characters";
    if (!isValidAmount(values.mrp)) e.mrp = "Enter MRP above 0 with at most 2 decimals";
    if (!isValidAmount(values.sale_price)) e.sale_price = "Enter sale price above 0 with at most 2 decimals";
    else if (isValidAmount(values.mrp) && !amountLte(values.sale_price.trim(), values.mrp.trim()))
      e.sale_price = "Sale price cannot be more than MRP";
    if (!UOM_OPTIONS.includes(values.uom)) e.uom = "Select a unit";
    const q = String(values.quantity).trim();
    if (!QTY_RE.test(q) || !/[1-9]/.test(q)) e.quantity = "Quantity above 0, at most 3 decimals";
    if (total < 1) e.images = "Add at least one image";
    if (total > MAX_IMAGES) e.images = `At most ${MAX_IMAGES} images`;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (saving || !validate()) return;
    const fd = new FormData();
    fd.append("name", values.name.trim());
    fd.append("description", values.description.trim());
    fd.append("mrp", String(values.mrp).trim());
    fd.append("sale_price", String(values.sale_price).trim());
    fd.append("uom", values.uom);
    fd.append("quantity", String(values.quantity).trim());
    fd.append("is_active", values.is_active ? "1" : "0");
    added.forEach((a) => fd.append("images[]", a.file));
    if (isEdit) keep.forEach((k) => fd.append("keep_images[]", k.path));

    setSaving(true);
    const r = await request(isEdit ? `${SERVICE.PARTNER_PRODUCTS}/${product.id}` : SERVICE.PARTNER_PRODUCTS, {
      method: "POST",
      form: fd,
    });
    setSaving(false);
    if (r.ok) {
      onSaved();
      onClose();
      return;
    }
    if (r.status === 422) {
      const out: Record<string, string> = {};
      Object.entries(r.body?.errors ?? {}).forEach(([k, v]: ApiJson) => {
        const key = k.startsWith("images") || k.startsWith("keep_images") ? "images" : k;
        if (!out[key]) out[key] = v?.[0];
      });
      setErrors(out);
    } else if (r.status && r.status !== 401) {
      setErrors({ form: r.body?.message ?? "Could not save the product." });
    }
  };

  const inputCls =
    "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
  const Err = ({ k }: { k: string }) =>
    errors[k] ? (
      <p className="text-sm text-red-700 pt-1" role="alert">
        {errors[k]}
      </p>
    ) : null;
  const showPack = useMemo(() => QTY_RE.test(String(values.quantity).trim()) && !!values.uom, [values]);

  return (
    <Modal title={isEdit ? "Edit Product" : "Add Product"} modalSize="lg" onClose={onClose}>
      <div className="space-y-4">
        {errors.form && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{errors.form}</div>}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
          <input className={inputCls} value={values.name} maxLength={190} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Atta" />
          <Err k="name" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
          <textarea className={inputCls} rows={3} value={values.description} onChange={(e) => set("description", e.target.value)} />
          <Err k="description" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">MRP (₹) *</label>
            <input className={inputCls} inputMode="decimal" value={values.mrp} onChange={(e) => set("mrp", e.target.value)} placeholder="320.00" />
            <Err k="mrp" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Sale Price (₹) *</label>
            <input className={inputCls} inputMode="decimal" value={values.sale_price} onChange={(e) => set("sale_price", e.target.value)} placeholder="299.00" />
            <Err k="sale_price" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Quantity *</label>
            <input className={inputCls} inputMode="decimal" value={values.quantity} onChange={(e) => set("quantity", e.target.value)} placeholder="5" />
            <Err k="quantity" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Unit *</label>
            <select className={`${inputCls} bg-white`} value={values.uom} onChange={(e) => set("uom", e.target.value)}>
              <option value="">Select</option>
              {UOM_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
            <Err k="uom" />
          </div>
        </div>
        {showPack && <p className="text-xs text-gray-500">Pack shown to members as {String(values.quantity).trim()} {values.uom}.</p>}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Images * <span className="text-gray-400 font-normal">({total}/{MAX_IMAGES}; JPG, PNG or WebP up to {MAX_MB} MB)</span>
          </label>
          <div className="flex flex-wrap gap-3">
            {keep.map((k) => (
              <div key={k.path} className="relative w-24 h-24 rounded-lg overflow-hidden border">
                <img src={k.url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setKeep((p) => p.filter((x) => x.path !== k.path))}
                  className="absolute top-1 right-1 bg-white/90 rounded-full p-0.5 text-red-600"
                  aria-label="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
            {added.map((a) => (
              <div key={a.url} className="relative w-24 h-24 rounded-lg overflow-hidden border border-blue-300">
                <img src={a.url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(a.url);
                    setAdded((p) => p.filter((x) => x.url !== a.url));
                  }}
                  className="absolute top-1 right-1 bg-white/90 rounded-full p-0.5 text-red-600"
                  aria-label="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
                <span className="absolute bottom-0 inset-x-0 bg-blue-600/80 text-white text-[10px] text-center">new</span>
              </div>
            ))}
            {total < MAX_IMAGES && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-500 hover:border-blue-400 hover:text-blue-600"
              >
                <ImagePlus className="w-6 h-6" />
                <span className="text-xs mt-1">Add</span>
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
          />
          <Err k="images" />
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={values.is_active} onChange={(e) => set("is_active", e.target.checked)} className="h-4 w-4" />
          Active (visible to StarUpWorld members)
        </label>

        <div className="flex justify-end space-x-3 pt-2">
          <Btn title="Cancel" onClick={onClose} uiType="secondary" />
          <Btn title={isEdit ? "Update" : "Create"} isLoading={saving} onClick={submit} />
        </div>
      </div>
    </Modal>
  );
};

export default PartnerProductForm;
