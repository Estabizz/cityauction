// Shared choices for the site's own enquiry and feedback forms (browser + server).

export const CALLBACK_TIMES = [
  { value: "Any time", label: "Any time" },
  { value: "Morning (9 am – 12 pm)", label: "Morning (9 am – 12 pm)" },
  { value: "Afternoon (12 – 4 pm)", label: "Afternoon (12 – 4 pm)" },
  { value: "Evening (4 – 7 pm)", label: "Evening (4 – 7 pm)" },
] as const;

export const FEEDBACK_TOPICS = [
  { value: "Website experience", label: "Website experience" },
  { value: "Auction listings", label: "Auction listings" },
  { value: "Support from our team", label: "Support from our team" },
  { value: "Bank / institution portal", label: "Bank / institution portal" },
  { value: "Suggestion", label: "Suggestion or idea" },
  { value: "Complaint", label: "Complaint" },
  { value: "Other", label: "Other" },
] as const;

export const FEEDBACK_RATINGS = [
  { value: "5", label: "Excellent" },
  { value: "4", label: "Good" },
  { value: "3", label: "Okay" },
  { value: "2", label: "Poor" },
  { value: "1", label: "Very poor" },
] as const;

export const CONSENT_TEXT =
  "I agree to the CityAuction Privacy Policy and Terms, and to be contacted about this enquiry by call, email, SMS or WhatsApp.";
export const MARKETING_TEXT =
  "Send me auction alerts, property updates and offers from CityAuction. I can unsubscribe any time.";
