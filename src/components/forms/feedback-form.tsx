"use client";

import { useRef, useState } from "react";
import { Field, FormAlert, SelectField, SubmitButton } from "@/components/account/auth-ui";
import { inputClass } from "@/components/ui/styles";
import { Honeypot, SubmitErrorNotice, submitEnquiry } from "./lead-submit";
import { FEEDBACK_RATINGS, FEEDBACK_TOPICS } from "@/lib/enquiry-options";

type Values = { name: string; email: string; phone: string; rating: string; topic: string; message: string };
const empty: Values = { name: "", email: "", phone: "", rating: "", topic: "", message: "" };

export function feedbackErrors(v: Values) {
  const errors: Partial<Record<keyof Values, string>> = {};
  if (v.name.trim().length < 2 || v.name.trim().length > 150) errors.name = "Enter your name (2–150 characters).";
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors.email = "Enter a valid email address.";
  if (v.phone.trim() && (!/^\+?[\d\s\-()]{7,20}$/.test(v.phone.trim()) || v.phone.replace(/\D/g, "").length < 10)) errors.phone = "Enter a valid mobile number.";
  if (!FEEDBACK_RATINGS.some((r) => r.value === v.rating)) errors.rating = "Choose a rating.";
  if (!FEEDBACK_TOPICS.some((t) => t.value === v.topic)) errors.topic = "Choose what your feedback is about.";
  if (v.message.trim().length < 5) errors.message = "Please write a few words of feedback.";
  if (v.message.length > 5000) errors.message = "Keep your feedback under 5,000 characters.";
  return errors;
}

export function FeedbackForm() {
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<ReturnType<typeof feedbackErrors>>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);
  const update = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value })); setErrors((v) => ({ ...v, [key]: undefined }));
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending.current) return;
    setError(null);
    const issues = feedbackErrors(values); setErrors(issues);
    const first = Object.keys(issues)[0];
    if (first) { document.getElementById(`feedback-${first}`)?.focus(); return; }
    pending.current = true; setLoading(true);
    const rating = FEEDBACK_RATINGS.find((r) => r.value === values.rating);
    const result = await submitEnquiry(e.currentTarget, {
      source: "feedback",
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      subject: `Feedback (${values.rating}/5): ${values.topic}`,
      message: values.message.trim(),
      fields: { Rating: `${values.rating}/5 – ${rating?.label ?? ""}`, About: values.topic },
    });
    pending.current = false; setLoading(false);
    if (result.ok) { setDone(true); setValues(empty); }
    else setError(result.error);
  }

  if (done) {
    return (
      <div className="space-y-4">
        <FormAlert kind="success">Thank you. Your feedback has reached the CityAuction team.</FormAlert>
        <button type="button" onClick={() => setDone(false)} className="text-sm font-semibold text-[#84663c] underline">Send more feedback</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="relative">
      <fieldset disabled={loading} className="grid min-w-0 gap-5 sm:grid-cols-2">
        <fieldset className="sm:col-span-2" aria-describedby={errors.rating ? "feedback-rating-error" : undefined}>
          <legend className="mb-2 text-sm font-medium text-[#182129]">How was your experience?</legend>
          <div className="flex flex-wrap gap-2">
            {FEEDBACK_RATINGS.map((r, i) => (
              <label key={r.value} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-sm ${values.rating === r.value ? "border-[#132330] bg-[#132330] text-white" : "border-[#dce1e6] bg-white text-[#182129]"}`}>
                <input id={i === 0 ? "feedback-rating" : undefined} type="radio" name="feedback-rating" value={r.value} checked={values.rating === r.value} onChange={update("rating")} className="sr-only" />
                <span aria-hidden="true">{"★".repeat(Number(r.value))}</span> {r.label}
              </label>
            ))}
          </div>
          {errors.rating && <p id="feedback-rating-error" className="mt-1.5 text-xs text-red-600">{errors.rating}</p>}
        </fieldset>
        <SelectField id="feedback-topic" label="Feedback about" placeholder="Choose…" options={FEEDBACK_TOPICS} value={values.topic} onChange={update("topic")} error={errors.topic} />
        <Field id="feedback-name" label="Name" autoComplete="name" maxLength={150} value={values.name} onChange={update("name")} error={errors.name} required />
        <Field id="feedback-email" label="Email (optional)" type="email" autoComplete="email" maxLength={190} value={values.email} onChange={update("email")} error={errors.email} />
        <Field id="feedback-phone" label="Mobile (optional)" type="tel" autoComplete="tel" maxLength={20} value={values.phone} onChange={update("phone")} error={errors.phone} />
        <div className="min-w-0 sm:col-span-2">
          <label htmlFor="feedback-message" className="mb-2 block text-sm font-medium text-[#182129]">Your feedback</label>
          <textarea id="feedback-message" rows={5} maxLength={5000} value={values.message} onChange={update("message")} className={`${inputClass} min-h-32 resize-y py-3`} placeholder="What worked well, what didn't, and what we should improve." aria-invalid={!!errors.message} aria-describedby={errors.message ? "feedback-message-error" : undefined} />
          {errors.message && <p id="feedback-message-error" className="mt-1.5 text-xs text-red-600">{errors.message}</p>}
        </div>
      </fieldset>
      <Honeypot />
      {error && <SubmitErrorNotice message={error} />}
      <div className="mt-6"><SubmitButton loading={loading} loadingText="Sending…">Send feedback</SubmitButton></div>
    </form>
  );
}
