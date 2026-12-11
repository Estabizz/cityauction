import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { loadSource } from "./helpers/source-loader.mjs";

function setup() {
  const s = { enquiries: [], subscribers: new Map() };
  const db = {
    enquiry: { async create({ data }) { s.enquiries.push(data); return { id: `enq-${s.enquiries.length}` }; } },
    subscriber: {
      async findUnique({ where }) { return s.subscribers.get(where.email) ?? null; },
      async create({ data }) { s.subscribers.set(data.email, { status: "ACTIVE", ...data }); },
      async update({ where, data }) { Object.assign(s.subscribers.get(where.email), data); },
    },
  };
  const { POST } = loadSource("src/app/api/enquiries/route.ts", {
    "@/lib/db": { db },
    "@/lib/auth": { getCurrentUser: async () => null },
    "@/lib/public-auctions": { publicAuctionWhere: () => ({}) },
  });
  const send = (body) => POST(new Request("https://cityauction.in/api/enquiries", { method: "POST", body: JSON.stringify(body) }));
  return { s, send };
}

test("feedback is saved as a lead and may be anonymous, but needs a message", async () => {
  const { s, send } = setup();
  assert.equal((await send({ source: "feedback", name: "Visitor", message: "" })).status, 400);
  const res = await send({ source: "feedback", name: "Visitor", message: "Search filters are great", subject: "Feedback (5/5): Website experience", fields: { Rating: "5/5 – Excellent", About: "Website experience" } });
  assert.equal(res.status, 200);
  assert.equal(s.enquiries[0].source, "feedback");
  assert.equal(s.enquiries[0].metadata.Rating, "5/5 – Excellent");
});

test("ticking the marketing box adds the enquirer to the newsletter once", async () => {
  const { s, send } = setup();
  const enquiry = { source: "homepage", name: "Buyer", phone: "+91 98765 43210", email: "Buyer@Example.test", subject: "Other", marketingOptIn: true, fields: { "Marketing updates": "Yes" } };
  assert.equal((await send(enquiry)).status, 200);
  assert.equal(s.subscribers.get("buyer@example.test").source, "enquiry");
  s.subscribers.get("buyer@example.test").status = "UNSUBSCRIBED";
  await send(enquiry);
  assert.equal(s.subscribers.get("buyer@example.test").status, "ACTIVE", "explicit opt-in re-activates");
  await send({ ...enquiry, email: "quiet@example.test", marketingOptIn: false });
  assert.equal(s.subscribers.has("quiet@example.test"), false);
  assert.equal(s.enquiries.length, 3);
});

test("no GoHighLevel form embeds remain on the site", () => {
  const files = ["src/app/(public)/page.tsx", "src/app/(public)/contact/page.tsx", "src/app/(public)/layout.tsx", "src/components/subscribe/subscribe-box.tsx"];
  for (const file of files) assert.doesNotMatch(fs.readFileSync(file, "utf8"), /widget\/form|form_embed|crm-form/, file);
  assert.equal(fs.existsSync("src/components/forms/crm-form.tsx"), false);
});
