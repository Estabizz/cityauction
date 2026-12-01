/**
 * Copies website leads to GoHighLevel (LeadConnector API v2) after they are saved
 * in the CityAuction database. The database record is always the primary copy:
 * a CRM outage, missing configuration or rejected request never fails the form.
 *
 * Configuration (server-only, never NEXT_PUBLIC_):
 *   GHL_PRIVATE_INTEGRATION_TOKEN  Private Integration token with contacts.write scope
 *   GHL_LOCATION_ID                Location (sub-account) ID that receives the contacts
 *
 * Logs contain only the lead source and HTTP status, never names, emails, phones or messages.
 */

import { after } from "next/server";

const API_BASE = "https://services.leadconnectorhq.com";
const API_VERSION = "2021-07-28";
const TIMEOUT_MS = 8000;

export type CrmLead = {
  /** Stable form key, e.g. "homepage", "contact", "footer". */
  source: string;
  /** Human label, e.g. "Homepage enquiry". */
  sourceLabel: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  tags: string[];
  /** Plain-text note added to the contact; omitted when empty. */
  note?: string;
};

type Config = { token: string; locationId: string };

function readConfig(): Config | null {
  const token = process.env.GHL_PRIVATE_INTEGRATION_TOKEN?.trim();
  const locationId = process.env.GHL_LOCATION_ID?.trim();
  return token && locationId ? { token, locationId } : null;
}

export function crmSyncEnabled(): boolean {
  return readConfig() !== null;
}

/** Indian 10-digit mobiles get +91; numbers already in international form are kept. */
export function normaliseIndianPhone(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return undefined;
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return `+${digits}`;
}

export function splitName(name?: string | null): { firstName?: string; lastName?: string } {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return {};
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") || undefined };
}

async function call(config: Config, path: string, body: unknown): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      Version: API_VERSION,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
}

/**
 * Upserts the contact, adds tags (without replacing existing ones) and attaches a note.
 * Resolves to true when the contact was upserted. Never throws.
 */
export async function sendLeadToCrm(lead: CrmLead): Promise<boolean> {
  const config = readConfig();
  if (!config) return false;

  const email = lead.email?.trim().toLowerCase() || undefined;
  const phone = normaliseIndianPhone(lead.phone);
  if (!email && !phone) return false;

  try {
    const upsert = await call(config, "/contacts/upsert", {
      locationId: config.locationId,
      ...splitName(lead.name),
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      source: `CityAuction website - ${lead.sourceLabel}`,
    });
    if (!upsert.ok) {
      console.error("[crm-sync] contact upsert failed", { source: lead.source, status: upsert.status });
      return false;
    }
    const payload = (await upsert.json().catch(() => null)) as { contact?: { id?: string } } | null;
    const contactId = payload?.contact?.id;
    if (!contactId) {
      console.error("[crm-sync] contact upsert returned no id", { source: lead.source });
      return false;
    }

    const id = encodeURIComponent(contactId);
    const followUps: Promise<Response>[] = [];
    const tags = [...new Set(lead.tags.filter(Boolean))];
    if (tags.length) followUps.push(call(config, `/contacts/${id}/tags`, { tags }));
    if (lead.note?.trim()) followUps.push(call(config, `/contacts/${id}/notes`, { body: lead.note.trim().slice(0, 5000) }));

    const results = await Promise.allSettled(followUps);
    for (const result of results) {
      if (result.status === "rejected" || !result.value.ok) {
        console.error("[crm-sync] tag/note request failed", {
          source: lead.source,
          status: result.status === "fulfilled" ? result.value.status : "network",
        });
      }
    }
    return true;
  } catch (error) {
    const reason = error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network";
    console.error("[crm-sync] request failed", { source: lead.source, reason });
    return false;
  }
}

/** Builds a readable CRM note from an enquiry's details. */
export function enquiryNote(input: {
  sourceLabel: string;
  subject?: string | null;
  message?: string | null;
  fields?: Record<string, unknown> | null;
  pagePath?: string | null;
  enquiryId: string;
}): string {
  const lines = [`CityAuction ${input.sourceLabel}`];
  if (input.subject) lines.push(`Subject: ${input.subject}`);
  for (const [key, value] of Object.entries(input.fields ?? {})) {
    if (value !== undefined && value !== null && String(value).trim()) lines.push(`${key}: ${String(value)}`);
  }
  if (input.message) lines.push("", input.message);
  if (input.pagePath) lines.push("", `Page: ${input.pagePath}`);
  lines.push(`CityAuction enquiry ID: ${input.enquiryId}`);
  return lines.join("\n");
}

/**
 * Schedules the CRM copy to run after the response is sent. Does nothing when the
 * CRM is not configured, and falls back to a detached call outside a request scope.
 */
export function queueLeadToCrm(lead: CrmLead): void {
  if (!crmSyncEnabled()) return;
  try {
    after(() => sendLeadToCrm(lead));
  } catch {
    void sendLeadToCrm(lead);
  }
}
