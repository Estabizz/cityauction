"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, FormAlert, postJson, SelectField, SubmitButton } from "@/components/account/auth-ui";
import { PROPERTY_CATEGORIES } from "@/lib/constants";
import { listingRequestSchema, type ListingRequestInput } from "@/lib/institution";
import { inputClass } from "@/components/ui/styles";

type Values = Required<{ [K in keyof ListingRequestInput]: string }>;

const EMPTY: Values = { title: "", category: "", city: "", state: "", reservePrice: "", emd: "", auctionDate: "", noticeUrl: "", details: "" };

export function ListingRequestForm() {
  const router = useRouter();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setSuccess(null);
    const parsed = listingRequestSchema.safeParse(values);
    if (!parsed.success) {
      const found: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!found[key]) found[key] = issue.message;
      }
      setErrors(found); setError("Please correct the highlighted fields.");
      document.getElementById(`listing-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setErrors({}); setError(null); setLoading(true);
    const { ok, data } = await postJson("/api/institution/listings", values);
    setLoading(false);
    if (!ok) { setError(data.error || "Couldn't send the listing request."); return; }
    setValues(EMPTY);
    setSuccess(data.message || "Listing request sent.");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && <FormAlert>{error}</FormAlert>}
      {success && <FormAlert kind="success">{success}</FormAlert>}
      <Field id="listing-title" label="Property title" placeholder="e.g. 3 BHK flat, Satellite, Ahmedabad" value={values.title} onChange={set("title")} error={errors.title} required maxLength={160} />
      <SelectField id="listing-category" label="Property type" placeholder="Choose…" value={values.category} onChange={set("category")} options={PROPERTY_CATEGORIES} error={errors.category} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="listing-city" label="City" value={values.city} onChange={set("city")} error={errors.city} required maxLength={80} />
        <Field id="listing-state" label="State" value={values.state} onChange={set("state")} error={errors.state} required maxLength={80} />
        <Field id="listing-reservePrice" label="Reserve price (₹, optional)" inputMode="decimal" value={values.reservePrice} onChange={set("reservePrice")} error={errors.reservePrice} maxLength={16} />
        <Field id="listing-emd" label="EMD (₹, optional)" inputMode="decimal" value={values.emd} onChange={set("emd")} error={errors.emd} maxLength={16} />
        <Field id="listing-auctionDate" label="Auction date (optional)" type="date" value={values.auctionDate} onChange={set("auctionDate")} error={errors.auctionDate} />
        <Field id="listing-noticeUrl" label="Sale notice link (optional)" type="url" placeholder="https://" value={values.noticeUrl} onChange={set("noticeUrl")} error={errors.noticeUrl} maxLength={500} />
      </div>
      <div>
        <label htmlFor="listing-details" className="mb-1.5 block text-sm font-medium text-[#182129]">Details (optional)</label>
        <textarea id="listing-details" rows={4} maxLength={5000} value={values.details} onChange={set("details")} className={`${inputClass} min-h-28 py-3`} placeholder="Address, area, possession status, inspection dates, contact officer…" />
      </div>
      <SubmitButton loading={loading} loadingText="Sending…">Send for listing</SubmitButton>
    </form>
  );
}
