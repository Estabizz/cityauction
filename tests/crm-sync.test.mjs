import test from "node:test";
import assert from "node:assert/strict";
import { loadSource } from "./helpers/source-loader.mjs";

function withEnv(values, fn) {
  const saved = Object.fromEntries(Object.keys(values).map((k) => [k, process.env[k]]));
  Object.assign(process.env, values);
  return Promise.resolve(fn()).finally(() => {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  });
}

function fakeFetch(calls, { upsertStatus = 200 } = {}) {
  return async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    if (url.endsWith("/contacts/upsert")) {
      return new Response(JSON.stringify({ contact: { id: "c1" } }), { status: upsertStatus });
    }
    return new Response("{}", { status: 201 });
  };
}

const lead = { source: "homepage", sourceLabel: "Homepage enquiry", name: "Asha Mehta Patel", phone: "98765 43210", tags: ["cityauction", "cityauction-homepage"], note: "Hello" };

test("crm sync does nothing without configuration", async () => {
  await withEnv({ GHL_PRIVATE_INTEGRATION_TOKEN: "", GHL_LOCATION_ID: "" }, async () => {
    const calls = [];
    const crm = loadSource("src/lib/crm-sync.ts", {}, { fetch: fakeFetch(calls) });
    assert.equal(await crm.sendLeadToCrm(lead), false);
    assert.equal(calls.length, 0);
  });
});

test("crm sync upserts the contact, then adds tags and a note", async () => {
  await withEnv({ GHL_PRIVATE_INTEGRATION_TOKEN: "pit-test", GHL_LOCATION_ID: "loc-1" }, async () => {
    const calls = [];
    const crm = loadSource("src/lib/crm-sync.ts", {}, { fetch: fakeFetch(calls) });
    assert.equal(await crm.sendLeadToCrm(lead), true);
    assert.equal(calls[0].url, "https://services.leadconnectorhq.com/contacts/upsert");
    assert.equal(calls[0].init.headers.Authorization, "Bearer pit-test");
    assert.equal(calls[0].init.headers.Version, "2021-07-28");
    assert.deepEqual(calls[0].body, { locationId: "loc-1", firstName: "Asha", lastName: "Mehta Patel", phone: "+919876543210", source: "CityAuction website - Homepage enquiry" });
    const paths = calls.slice(1).map((c) => new URL(c.url).pathname).sort();
    assert.deepEqual(paths, ["/contacts/c1/notes", "/contacts/c1/tags"]);
    assert.deepEqual(calls.find((c) => c.url.endsWith("/tags")).body, { tags: ["cityauction", "cityauction-homepage"] });
  });
});

test("crm sync reports failure without throwing", async () => {
  await withEnv({ GHL_PRIVATE_INTEGRATION_TOKEN: "pit-test", GHL_LOCATION_ID: "loc-1" }, async () => {
    const calls = [];
    const crm = loadSource("src/lib/crm-sync.ts", {}, { fetch: fakeFetch(calls, { upsertStatus: 401 }) });
    assert.equal(await crm.sendLeadToCrm(lead), false);
    assert.equal(calls.length, 1);
    const broken = loadSource("src/lib/crm-sync.ts", {}, { fetch: async () => { throw new Error("offline"); } });
    assert.equal(await broken.sendLeadToCrm(lead), false);
  });
});

test("indian mobile numbers are normalised to +91", () => {
  const { normaliseIndianPhone } = loadSource("src/lib/crm-sync.ts");
  assert.equal(normaliseIndianPhone("9876543210"), "+919876543210");
  assert.equal(normaliseIndianPhone("09876543210"), "+919876543210");
  assert.equal(normaliseIndianPhone("91 98765 43210"), "+919876543210");
  assert.equal(normaliseIndianPhone("+44 20 7946 0958"), "+442079460958");
  assert.equal(normaliseIndianPhone(""), undefined);
});

test("enquiry route still saves when the crm is down", async () => {
  await withEnv({ GHL_PRIVATE_INTEGRATION_TOKEN: "pit-test", GHL_LOCATION_ID: "loc-1" }, async () => {
    const writes = [];
    const mocks = {
      "@/lib/db": { db: { enquiry: { create: async (q) => { writes.push(q.data); return { id: "enq-1" }; } } } },
      "@/lib/auth": { getCurrentUser: async () => null },
      "@/lib/public-auctions": { publicAuctionWhere: () => ({}) },
    };
    const { POST } = loadSource("src/app/api/enquiries/route.ts", mocks, { fetch: async () => { throw new Error("offline"); } });
    const res = await POST(new Request("https://cityauction.in/api/enquiries", { method: "POST", body: JSON.stringify({ source: "homepage", name: "Asha", phone: "9876543210", message: "Looking for a flat" }) }));
    assert.equal(res.status, 200);
    assert.equal(writes.length, 1);
  });
});
