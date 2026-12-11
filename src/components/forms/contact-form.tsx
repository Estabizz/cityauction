"use client";

import { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Honeypot, SubmitErrorNotice, submitEnquiry } from "./lead-submit";
import { CALLBACK_TIMES, CONSENT_TEXT, MARKETING_TEXT } from "@/lib/enquiry-options";

export function ContactForm({ listing, listingUnavailable = false, initialSubject = "" }: {
  listing?: { id: string; auctionNumber: string; title: string };
  listingUnavailable?: boolean;
  initialSubject?: string;
}) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [enquiry, setEnquiry] = useState(listing ? "Buying / Investing in Auction Asset" : "");
  const [subject, setSubject] = useState(listing ? `Enquiry: ${listing.auctionNumber}` : initialSubject);
  const [message, setMessage] = useState("");
  const [callbackTime, setCallbackTime] = useState("");
  const [assetReference, setAssetReference] = useState(listing ? listing.auctionNumber : "");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    if (!acceptTerms) {
      setError("Please tick the consent box so we can contact you about this enquiry.");
      document.getElementById("contact-accept-terms")?.focus();
      return;
    }
    setLoading(true);
    setError(null);

    const result = await submitEnquiry(e.currentTarget, {
      source: "contact",
      name,
      email,
      phone: mobile,
      subject: subject || `${enquiry} - ${name}`,
      message,
      auctionId: listing?.id,
      marketingOptIn,
      fields: {
        "Help with": enquiry,
        "Preferred callback time": callbackTime,
        "Asset reference": assetReference.trim(),
        "Contact consent": "Yes",
        "Marketing updates": marketingOptIn ? "Yes" : "No",
      },
    });

    setLoading(false);
    if (result.ok) setSubmitted(true);
    else setError(result.error);
  };

  if (submitted) {
    return (
      <div className="bg-white border border-[#e4e8ec] rounded-2xl p-8 text-center space-y-4">
        <CheckCircle2 className="h-12 w-12 text-[#3f6b57] mx-auto" />
        <h4 className="text-2xl font-semibold tracking-tight text-[#182129]">
          Message sent
        </h4>
        <p className="text-sm text-[#6f777d] max-w-md mx-auto leading-relaxed">
          Thank you, <strong>{name}</strong>. Your enquiry regarding <strong>{enquiry}</strong> has been logged. The relevant CityAuction desk at Estabizz Fintech will respond shortly.
        </p>
        <button
          onClick={() => {
            setSubmitted(false);
            setName("");
            setMobile("");
            setEmail("");
            setEnquiry(listing ? "Buying / Investing in Auction Asset" : "");
            setSubject(listing ? `Enquiry: ${listing.auctionNumber}` : initialSubject);
            setMessage("");
            setCallbackTime("");
            setAssetReference(listing ? listing.auctionNumber : "");
            setAcceptTerms(false);
            setMarketingOptIn(false);
          }}
          className="btn-pill btn-dark text-xs py-2 px-5 mt-2"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form className="contact-form" id="contactForm" onSubmit={handleSubmit}>
      <div className="eyebrow-text">Send an enquiry</div>
      <h3 className="text-2xl font-semibold tracking-tight text-[#182129] mt-2">
        How can we help?
      </h3>

      {listing && (
        <p className="mt-4 rounded-xl border border-[#e4e8ec] bg-[#f8fafb] p-3 text-sm">
          Enquiring about <strong>{listing.title}</strong> · {listing.auctionNumber}
        </p>
      )}
      {listingUnavailable && (
        <p role="status" className="mt-4 text-sm text-amber-800">
          We could not load the selected listing. You can still send a general enquiry; include the property details in your message.
        </p>
      )}
      <div className="search-form-grid mt-4">
        <div className="field-custom">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Your name"
          />
        </div>

        <div className="field-custom">
          <label htmlFor="mobile">Mobile</label>
          <input
            id="mobile"
            type="tel"
            inputMode="tel"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            required
            placeholder="+91 Mobile number"
          />
        </div>

        <div className="field-custom">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
          />
        </div>

        <div className="field-custom">
          <label htmlFor="enquiry">I Need Help With</label>
          <select
            id="enquiry"
            value={enquiry}
            onChange={(e) => setEnquiry(e.target.value)}
            required
          >
            <option value="">Select</option>
            <option>Buying / Investing in Auction Asset</option>
            <option>Investor Desk / Due Diligence</option>
            <option>Personalised Auction Alerts</option>
            <option>Institutional Services</option>
            <option>Liquidating an Asset</option>
            <option>Customs Auction</option>
            <option>Company Sale / Investor / Promoter Exit</option>
            <option>Developer Project / JV / Investor</option>
            <option>Careers</option>
            <option>Login / Account Support</option>
            <option>Other</option>
          </select>
        </div>

        <div className="field-custom">
          <label htmlFor="callback-time">Best Time to Call</label>
          <select id="callback-time" value={callbackTime} onChange={(e) => setCallbackTime(e.target.value)}>
            <option value="">Any time</option>
            {CALLBACK_TIMES.filter((t) => t.value !== "Any time").map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>

        <div className="field-custom">
          <label htmlFor="asset-reference">Property / Auction Reference</label>
          <input
            id="asset-reference"
            value={assetReference}
            onChange={(e) => setAssetReference(e.target.value)}
            maxLength={300}
            placeholder="Auction no., link or address (optional)"
          />
        </div>

        <div className="field-custom col-span-1 sm:col-span-2">
          <label htmlFor="subject">Subject</label>
          <input
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Short subject"
          />
        </div>

        <div className="field-custom col-span-1 sm:col-span-2">
          <label htmlFor="message">Tell Us the Situation</label>
          <textarea
            id="message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share the asset, opportunity, mandate or support issue in brief."
          />
        </div>
      </div>

      <div className="mt-4 grid gap-2.5 text-left text-[13px] leading-snug text-[#3b464e]">
        <label htmlFor="contact-accept-terms" className="flex cursor-pointer items-start gap-2.5">
          <input id="contact-accept-terms" type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} required className="mt-0.5 h-4 w-4 shrink-0 accent-[#091118]" />
          <span>{CONSENT_TEXT}</span>
        </label>
        <label htmlFor="contact-marketing" className="flex cursor-pointer items-start gap-2.5">
          <input id="contact-marketing" type="checkbox" checked={marketingOptIn} onChange={(e) => setMarketingOptIn(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#091118]" />
          <span>{MARKETING_TEXT}</span>
        </label>
      </div>

      <Honeypot />
      {error && <SubmitErrorNotice message={error} />}

      <button
        className="btn-pill btn-dark w-full mt-4 flex items-center justify-center gap-2"
        type="submit"
        disabled={loading}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending message…
          </>
        ) : (
          "Send message"
        )}
      </button>

      <div className="text-[11px] text-[#8a9195] mt-2.5 text-center">
        Enquiries are routed directly to the specialized CityAuction desk at Estabizz Fintech.
      </div>
    </form>
  );
}
