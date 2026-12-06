import { z } from "zod";
import { PROPERTY_CATEGORIES } from "@/lib/constants";

// Shared by the institution sign-up form (browser) and its API route (server).
// No database imports here.

export const INSTITUTION_TYPES = [
  { value: "BANK", label: "Bank", registrationLabel: "RBI licence number" },
  { value: "COOPERATIVE_BANK", label: "Co-operative bank", registrationLabel: "RBI licence / registrar number" },
  { value: "NBFC", label: "NBFC", registrationLabel: "RBI Certificate of Registration number" },
  { value: "ARC", label: "Asset Reconstruction Company (ARC)", registrationLabel: "RBI registration number" },
  { value: "HOUSING_FINANCE", label: "Housing finance company", registrationLabel: "NHB / RBI Certificate of Registration number" },
  { value: "OTHER", label: "Other financial institution", registrationLabel: "Registration number" },
] as const;

export type InstitutionType = (typeof INSTITUTION_TYPES)[number]["value"];

export function institutionTypeLabel(value: string): string {
  return INSTITUTION_TYPES.find((t) => t.value === value)?.label ?? value;
}

export const MEMBER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SUSPENDED: "Suspended",
};

// Free mailbox providers. Not blocked (some co-operative banks use them), but
// flagged for the reviewing admin.
const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in", "outlook.com", "hotmail.com",
  "live.com", "rediffmail.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "zoho.com", "ymail.com",
]);

export function isFreeEmailDomain(email: string): boolean {
  return FREE_EMAIL_DOMAINS.has(email.split("@")[1]?.toLowerCase() ?? "");
}

const text = (label: string, min: number, max: number) =>
  z.string().trim().min(min, `Please enter ${label}.`).max(max, `${label[0].toUpperCase()}${label.slice(1)} is too long.`);

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => v || undefined);

export const institutionRegisterSchema = z
  .object({
    institutionType: z.enum(INSTITUTION_TYPES.map((t) => t.value) as [InstitutionType, ...InstitutionType[]], {
      error: "Please choose the type of institution.",
    }),
    institutionName: text("the institution's name", 2, 150),
    registrationNumber: optionalText(80),
    website: z
      .union([z.literal(""), z.url({ protocol: /^https?$/, error: "Please enter a valid website, e.g. https://www.bank.com" }).max(190)])
      .optional()
      .transform((v) => v || undefined),
    branchName: optionalText(120),
    branchIfsc: z
      .union([z.literal(""), z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "IFSC looks like SBIN0001234 (11 characters).")])
      .optional()
      .transform((v) => v || undefined),
    city: text("the city", 2, 80),
    state: text("the state", 2, 80),
    fullName: text("your full name", 2, 120),
    designation: text("your designation", 2, 120),
    email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(191, "Email address is too long."),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9 ()-]{10,20}$/, "Please enter a valid phone number (at least 10 digits).")
      .refine((v) => v.replace(/\D/g, "").length >= 10, "Please enter a valid phone number (at least 10 digits)."),
    password: z.string().min(8, "Password must be at least 8 characters.").max(128, "Password must be at most 128 characters."),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, { error: "Please confirm you are authorised and accept the Terms." }),
    // Honeypot: hidden from people, bots tend to fill it in.
    hp: z.string().optional(),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "The two passwords don't match.", path: ["confirmPassword"] });

export type InstitutionRegisterInput = z.input<typeof institutionRegisterSchema>;

const CATEGORY_VALUES = PROPERTY_CATEGORIES.map((c) => c.value) as [string, ...string[]];

const amount = z
  .union([z.literal(""), z.string().trim().regex(/^\d{1,13}(\.\d{1,2})?$/, "Enter the amount in rupees, numbers only.")])
  .optional()
  .transform((v) => v || undefined);

export const listingRequestSchema = z.object({
  title: text("a property title", 3, 160),
  category: z.enum(CATEGORY_VALUES, { error: "Please choose the property type." }),
  city: text("the city", 2, 80),
  state: text("the state", 2, 80),
  reservePrice: amount,
  emd: amount,
  auctionDate: z
    .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the auction date.")])
    .optional()
    .transform((v) => v || undefined),
  noticeUrl: z
    .union([z.literal(""), z.url({ protocol: /^https?$/, error: "Enter a full link starting with https://" }).max(500)])
    .optional()
    .transform((v) => v || undefined),
  details: optionalText(5000),
});

export type ListingRequestInput = z.input<typeof listingRequestSchema>;

export const LISTING_SOURCE = "institution-listing";
