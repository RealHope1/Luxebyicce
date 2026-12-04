"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createProduct, updateProduct } from "@/app/admin/(dashboard)/products/actions";
import { ImageUploadField } from "@/components/image-upload";

interface CategoryOption { id: string; name: string }

interface ProductValues {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  categoryId: string;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  status: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  imageUrl: string;
  sizes: string;
  colors: string;
}

const inputCls =
  "w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-2.5 text-sm outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200";

export function ProductForm({ categories, product }: { categories: CategoryOption[]; product?: ProductValues }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const isEdit = Boolean(product);

  return (
    <form
      className="space-y-4"
      action={(fd) =>
        startTransition(async () => {
          setError("");
          const res = isEdit ? await updateProduct(product!.id, fd) : await createProduct(fd);
          if (res?.error) setError(res.error);
        })
      }
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Product name *"><input name="name" required defaultValue={product?.name} className={inputCls} /></Field>
        <Field label="Slug *"><input name="slug" required defaultValue={product?.slug} pattern="[a-z0-9-]+" className={inputCls} placeholder="red-handbag" /></Field>
        <Field label="SKU *"><input name="sku" required defaultValue={product?.sku} className={inputCls} /></Field>
        <Field label="Category *">
          <select name="categoryId" required defaultValue={product?.categoryId} className={inputCls}>
            <option value="">Select…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Price (GH₵) *"><input name="price" type="number" step="0.01" min="0" required defaultValue={product?.price} className={inputCls} /></Field>
        <Field label="Compare-at price (GH₵)"><input name="compareAtPrice" type="number" step="0.01" min="0" defaultValue={product?.compareAtPrice ?? ""} className={inputCls} /></Field>
        <Field label="Stock quantity *"><input name="stockQuantity" type="number" min="0" required defaultValue={product?.stockQuantity ?? 0} className={inputCls} /></Field>
        <Field label="Status">
          <select name="status" defaultValue={product?.status ?? "DRAFT"} className={inputCls}>
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </Field>
        <Field label="Sizes (comma separated)"><input name="sizes" defaultValue={product?.sizes} className={inputCls} placeholder="S, M, L, XL" /></Field>
        <Field label="Colours (comma separated)"><input name="colors" defaultValue={product?.colors} className={inputCls} placeholder="Black, Tan, Blush" /></Field>
      </div>
      <Field label="Product image"><ImageUploadField defaultUrl={product?.imageUrl} /></Field>
      <Field label="Description"><textarea name="description" rows={4} defaultValue={product?.description} className={inputCls} /></Field>
      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-[13px] font-semibold text-[#5c4350]"><input type="checkbox" name="isFeatured" defaultChecked={product?.isFeatured} className="accent-blush-600" /> Featured</label>
        <label className="flex items-center gap-2 text-[13px] font-semibold text-[#5c4350]"><input type="checkbox" name="isNewArrival" defaultChecked={product?.isNewArrival} className="accent-blush-600" /> New arrival</label>
      </div>
      {error && <p className="text-[13px] text-red-600 font-semibold">{error}</p>}
      <div className="flex gap-3">
        <button disabled={pending} className="bg-blush-700 hover:bg-blush-800 disabled:opacity-50 text-white font-bold text-sm px-8 py-3 rounded-full transition">
          {pending ? "Saving…" : isEdit ? "Save changes" : "Create product"}
        </button>
        <button type="button" onClick={() => router.push("/admin/products")} className="text-[13px] font-bold text-muted hover:text-ink px-4">Cancel</button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">{label}</span>
      {children}
    </label>
  );
}
