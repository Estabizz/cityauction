"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckboxField, Field, FormAlert, postJson, SelectField, SubmitButton } from "@/components/account/auth-ui";
import { authLinkClass } from "@/components/account/styles";
import { INSTITUTION_TYPES, institutionRegisterSchema, type InstitutionRegisterInput } from "@/lib/institution";

type Values = Omit<InstitutionRegisterInput, "acceptTerms" | "hp"> & { acceptTerms: boolean };

const EMPTY: Values = {
  institutionType: "BANK",
  institutionName: "",
  registrationNumber: "",
  website: "",
  branchName: "",
  branchIfsc: "",
  city: "",
  state: "",
  fullName: "",
  designation: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
};

const sectionHeading = "pt-2 text-xs font-semibold uppercase tracking-[.14em] text-[#84663c]";

export function InstitutionRegisterForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const type = INSTITUTION_TYPES.find((t) => t.value === values.institutionType) ?? INSTITUTION_TYPES[0];

  const set = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = e.target instanceof HTMLInputElement && e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [key]: value }));
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const hp = new FormData(e.currentTarget).get("company_fax");
    const parsed = institutionRegisterSchema.safeParse({ ...values, hp: typeof hp === "string" ? hp : "" });
    if (!parsed.success) {
      const found: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!found[key]) found[key] = issue.message;
      }
      setErrors(found);
      setError("Please correct the highlighted fields.");
      document.getElementById(`inst-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setErrors({}); setError(null); setLoading(true);
    const { ok, data } = await postJson("/api/institution/register", { ...values, hp: typeof hp === "string" ? hp : "" });
    setLoading(false);
    if (!ok) { setError(data.error || "Couldn't submit the application."); return; }
    setValues(EMPTY);
    setDone(data.message || "Application received.");
  }

  if (done) {
    return (
      <div className="space-y-4">
        <FormAlert kind="success">{done}</FormAlert>
        <p className="text-sm text-[#687480]">
          Questions? Email <a href="mailto:info@estabizz.com" className={authLinkClass}>info@estabizz.com</a> or WhatsApp +91 98256 69668.
        </p>
        <Link href="/" className={authLinkClass}>Back to CityAuction</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && <FormAlert>{error}</FormAlert>}

      <p className={sectionHeading}>Institution</p>
      <SelectField id="inst-institutionType" label="Type of institution" value={values.institutionType} onChange={set("institutionType")} options={INSTITUTION_TYPES} error={errors.institutionType} />
      <Field id="inst-institutionName" label="Institution name" placeholder="e.g. State Bank of India" value={values.institutionName} onChange={set("institutionName")} error={errors.institutionName} required maxLength={150} />
      <Field id="inst-registrationNumber" label={`${type.registrationLabel} (optional)`} value={values.registrationNumber} onChange={set("registrationNumber")} error={errors.registrationNumber} maxLength={80} />
      <Field id="inst-website" label="Official website (optional)" type="url" placeholder="https://" value={values.website} onChange={set("website")} error={errors.website} maxLength={190} />

      <p className={sectionHeading}>Branch / office</p>
      <Field id="inst-branchName" label="Branch or office name (optional)" value={values.branchName} onChange={set("branchName")} error={errors.branchName} maxLength={120} />
      <Field id="inst-branchIfsc" label="Branch IFSC (optional)" placeholder="SBIN0001234" value={values.branchIfsc} onChange={set("branchIfsc")} error={errors.branchIfsc} maxLength={11} autoCapitalize="characters" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="inst-city" label="City" value={values.city} onChange={set("city")} error={errors.city} required maxLength={80} />
        <Field id="inst-state" label="State" value={values.state} onChange={set("state")} error={errors.state} required maxLength={80} />
      </div>

      <p className={sectionHeading}>Authorised officer</p>
      <Field id="inst-fullName" label="Full name" autoComplete="name" value={values.fullName} onChange={set("fullName")} error={errors.fullName} required maxLength={120} />
      <Field id="inst-designation" label="Designation" placeholder="e.g. Chief Manager, Recovery" value={values.designation} onChange={set("designation")} error={errors.designation} required maxLength={120} />
      <Field id="inst-email" label="Official email" type="email" autoComplete="email" hint="Use your institution email where possible; it speeds up verification." value={values.email} onChange={set("email")} error={errors.email} required maxLength={191} />
      <Field id="inst-phone" label="Mobile number" type="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} error={errors.phone} required maxLength={20} />
      <Field id="inst-password" label="Password" type="password" autoComplete="new-password" hint="At least 8 characters." value={values.password} onChange={set("password")} error={errors.password} required maxLength={128} />
      <Field id="inst-confirmPassword" label="Confirm password" type="password" allowReveal={false} autoComplete="new-password" value={values.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} required maxLength={128} />

      <div aria-hidden="true" className="hidden">
        <label htmlFor="company_fax">Company fax</label>
        <input id="company_fax" name="company_fax" tabIndex={-1} autoComplete="off" />
      </div>

      <CheckboxField
        id="inst-acceptTerms"
        checked={values.acceptTerms}
        onChange={set("acceptTerms")}
        error={errors.acceptTerms}
      >
        I am authorised to register this institution and I accept the <Link href="/terms" className={authLinkClass}>Terms</Link> and <Link href="/privacy-policy" className={authLinkClass}>Privacy Policy</Link>.
      </CheckboxField>

      <SubmitButton loading={loading} loadingText="Submitting…">Submit for verification</SubmitButton>
    </form>
  );
}
