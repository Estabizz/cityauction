import type { Metadata } from "next";
import { FeedbackForm } from "@/components/forms/feedback-form";
import { cardClass } from "@/components/ui/styles";

export const metadata: Metadata = {
  title: "Feedback | CityAuction",
  description: "Tell the CityAuction team what is working and what we should improve.",
};

export default function FeedbackPage() {
  return (
    <section className="bg-[#f8fafb] px-5 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#84663c]">Feedback</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#101b26] sm:text-4xl">Help us improve CityAuction</h1>
        <p className="mt-3 text-[#687480]">Every message is read by our team. Share what worked, what didn&apos;t, or an idea.</p>
        <div className={`${cardClass} mt-8 p-6 sm:p-8`}>
          <FeedbackForm />
        </div>
      </div>
    </section>
  );
}
