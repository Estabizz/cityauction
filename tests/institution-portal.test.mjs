import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSource } from "./helpers/source-loader.mjs";

const env = { NODE_ENV: "production", AUTH_SECRET: "institution-portal-test-secret-at-least-32-chars", NEXT_PUBLIC_APP_URL: "https://cityauction.in" };
const req = (path, body, origin = "https://cityauction.in", method = "POST") => new Request(`http://internal:3000${path}`, {
  method, headers: { Origin: origin, "Content-Type": "application/json", "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250)}` }, body: JSON.stringify(body),
});

const application = {
  institutionType: "BANK", institutionName: "Example Co-operative Bank", registrationNumber: "UBD.GJ.123", website: "https://www.example-bank.test",
  branchName: "Navrangpura", branchIfsc: "exmp0001234", city: "Ahmedabad", state: "Gujarat",
  fullName: "Asha Mehta", designation: "Chief Manager", email: "Asha@Example-Bank.test", phone: "+91 98765 43210",
  password: "very-secure-1", confirmPassword: "very-secure-1", acceptTerms: true, hp: "",
};

function store() {
  const s = { users: [], orgs: [], members: [], enquiries: [], audits: [] };
  const db = {
    user: {
      async findUnique({ where }) { return s.users.find((u) => (where.email ? u.email === where.email : u.id === where.id)) ?? null; },
      async create({ data }) {
        const user = { id: `user-${s.users.length + 1}`, sessionVersion: 0, isActive: true, deletedAt: null, ...data, roleNames: [data.roles.create.role.connectOrCreate.where.name] };
        delete user.roles; s.users.push(user); return user;
      },
      async update({ where, data }) {
        const user = s.users.find((u) => u.id === where.id);
        for (const [k, v] of Object.entries(data)) user[k] = v && typeof v === "object" && "increment" in v ? user[k] + v.increment : v;
        return user;
      },
    },
    organization: {
      async create({ data }) { const org = { id: `org-${s.orgs.length + 1}`, ...data }; s.orgs.push(org); return org; },
      async update({ where, data }) { const org = s.orgs.find((o) => o.id === where.id); Object.assign(org, data); return org; },
    },
    institutionMember: {
      async create({ data }) { const m = { id: `mem-${s.members.length + 1}`, status: "PENDING", ...data }; s.members.push(m); return m; },
      async findUnique({ where }) {
        const m = s.members.find((x) => (where.id ? x.id === where.id : x.userId === where.userId));
        if (!m) return null;
        const user = s.users.find((u) => u.id === m.userId);
        return { ...m, organization: s.orgs.find((o) => o.id === m.organizationId), user: { id: user.id, email: user.email, fullName: user.fullName, phone: user.phone } };
      },
      async update({ where, data }) { const m = s.members.find((x) => x.id === where.id); Object.assign(m, data); return m; },
    },
    enquiry: { async create({ data }) { s.enquiries.push(data); return { id: `enq-${s.enquiries.length}` }; } },
    auditLog: { async create({ data }) { s.audits.push(data); } },
  };
  db.$transaction = async (fn) => fn(db);
  return { s, db };
}

function institutionMocks(db, session = null) {
  const sessionToken = loadSource("src/lib/session-token.ts", {}, { process: { env } });
  return {
    "@/lib/db": { db },
    "./db": { db },
    "@/lib/auth": { ...sessionToken, hashPassword: async (p) => `hashed:${p}`, verifyPassword: async (p, h) => h === `hashed:${p}`, getCurrentUser: async () => session },
    "@/lib/rate-limit": { tooManyRequests: () => false },
  };
}

test("institution sign-up stores a pending application without signing in", async () => {
  const { s, db } = store();
  const { POST } = loadSource("src/app/api/institution/register/route.ts", institutionMocks(db), { process: { env } });
  const res = await POST(req("/api/institution/register", application));
  assert.equal(res.status, 200);
  assert.equal(res.cookies.get("cityauction_auth_token"), undefined, "no session before approval");
  assert.equal(s.orgs[0].isActive, false);
  assert.equal(s.orgs[0].type, "BANK");
  assert.equal(s.users[0].email, "asha@example-bank.test");
  assert.equal(s.users[0].isEmailVerified, false);
  assert.equal(s.users[0].passwordHash, "hashed:very-secure-1");
  assert.deepEqual(s.users[0].roleNames, ["INSTITUTION"]);
  assert.equal(s.members[0].branchIfsc, "EXMP0001234");
  assert.equal(s.members[0].status, "PENDING");

  assert.equal((await POST(req("/api/institution/register", application))).status, 409, "duplicate email");
  assert.equal((await POST(req("/api/institution/register", { ...application, email: "x@other.test" }, "https://evil.test"))).status, 403);
  assert.equal((await POST(req("/api/institution/register", { ...application, email: "x@other.test", confirmPassword: "different-1" }))).status, 400);
  assert.equal((await POST(req("/api/institution/register", { ...application, email: "x@other.test", website: "javascript:alert(1)" }))).status, 400);
  assert.equal((await POST(req("/api/institution/register", { ...application, email: "bot@other.test", hp: "filled" }))).status, 200);
  assert.equal(s.users.length, 1, "honeypot and invalid submissions store nothing");
});

test("pending, rejected and suspended institutions cannot sign in; approved ones land on their dashboard", async () => {
  const { s, db } = store();
  const mocks = institutionMocks(db);
  await loadSource("src/app/api/institution/register/route.ts", mocks, { process: { env } }).POST(req("/api/institution/register", application));
  db.user.findUnique = async ({ where }) => {
    const u = s.users.find((x) => x.email === where.email);
    if (!u) return null;
    const m = s.members.find((x) => x.userId === u.id);
    return { ...u, roles: u.roleNames.map((name) => ({ role: { name } })), institutionMember: m ? { status: m.status } : null };
  };
  db.user.updateMany = async () => ({ count: 1 });
  const login = loadSource("src/app/api/auth/login/route.ts", mocks, { process: { env } });
  const attempt = (password = "very-secure-1") => login.POST(req("/api/auth/login", { email: application.email, password }));

  assert.equal((await attempt("wrong-password")).status, 401, "status is only revealed with the right password");
  for (const status of ["PENDING", "REJECTED", "SUSPENDED"]) {
    s.members[0].status = status;
    const res = await attempt();
    assert.equal(res.status, 403, status);
    assert.match((await res.json()).error, status === "PENDING" ? /being verified/ : /info@estabizz.com/);
  }
  s.members[0].status = "APPROVED";
  s.users[0].isEmailVerified = true;
  const ok = await attempt();
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).redirectTo, "/institution/dashboard");
});

test("admin approval activates the institution and is audited; suspension ends sessions", async () => {
  const { s, db } = store();
  const mocks = institutionMocks(db);
  await loadSource("src/app/api/institution/register/route.ts", mocks, { process: { env } }).POST(req("/api/institution/register", application));
  const actor = { id: "admin-1", email: "admin@estabizz.com", roles: ["ADMIN"] };
  const route = loadSource("src/app/api/admin/institutions/[id]/route.ts", {
    ...mocks,
    "@/lib/admin/guard": { requireAdminApi: async () => ({ actor }), jsonError: (error, status = 400) => Response.json({ success: false, error }, { status }) },
  }, { process: { env } });
  const ctx = { params: Promise.resolve({ id: "mem-1" }) };

  assert.equal((await route.PATCH(req("/api/admin/institutions/mem-1", { action: "approve" }, "https://evil.test", "PATCH"), ctx)).status, 403);
  const approved = await route.PATCH(req("/api/admin/institutions/mem-1", { action: "approve" }, undefined, "PATCH"), ctx);
  assert.equal(approved.status, 200);
  assert.equal(s.members[0].status, "APPROVED");
  assert.equal(s.members[0].reviewedById, "admin-1");
  assert.equal(s.orgs[0].isActive, true);
  assert.equal(s.users[0].isEmailVerified, true);
  assert.equal(s.audits[0].action, "INSTITUTION_APPROVED");

  await route.PATCH(req("/api/admin/institutions/mem-1", { action: "suspend", note: "Officer left" }, undefined, "PATCH"), ctx);
  assert.equal(s.members[0].status, "SUSPENDED");
  assert.equal(s.members[0].reviewNote, "Officer left");
  assert.equal(s.users[0].sessionVersion, 1, "existing sessions are ended");
  assert.equal((await route.PATCH(req("/api/admin/institutions/none", { action: "approve" }, undefined, "PATCH"), { params: Promise.resolve({ id: "none" }) })).status, 404);
});

test("only approved institution users can send listing requests", async () => {
  const { s, db } = store();
  const register = loadSource("src/app/api/institution/register/route.ts", institutionMocks(db), { process: { env } });
  await register.POST(req("/api/institution/register", application));
  const session = { userId: "user-1", email: "asha@example-bank.test", fullName: "Asha Mehta", roles: ["INSTITUTION"] };
  const listing = { title: "3 BHK flat, Satellite", category: "RESIDENTIAL", city: "Ahmedabad", state: "Gujarat", reservePrice: "4500000", emd: "", auctionDate: "2027-01-15", noticeUrl: "https://example-bank.test/notice.pdf", details: "Vacant possession" };
  const load = (sess) => {
    const mocks = institutionMocks(db, sess);
    mocks["@/lib/institution-server"] = loadSource("src/lib/institution-server.ts", mocks, { process: { env } });
    return loadSource("src/app/api/institution/listings/route.ts", mocks, { process: { env } });
  };

  assert.equal((await load(null).POST(req("/api/institution/listings", listing))).status, 401);
  assert.equal((await load(session).POST(req("/api/institution/listings", listing))).status, 403, "pending");
  assert.equal((await load({ ...session, roles: ["REGISTERED"] }).POST(req("/api/institution/listings", listing))).status, 403, "buyer");
  s.members[0].status = "APPROVED";
  assert.equal((await load(session).POST(req("/api/institution/listings", { ...listing, category: "SPACESHIP" }))).status, 400);
  const res = await load(session).POST(req("/api/institution/listings", listing));
  assert.equal(res.status, 200);
  assert.equal(s.enquiries.length, 1);
  assert.equal(s.enquiries[0].source, "institution-listing");
  assert.equal(s.enquiries[0].subject, "Listing request: 3 BHK flat, Satellite");
  assert.equal(s.enquiries[0].metadata.Institution, "Example Co-operative Bank");
  assert.equal(s.enquiries[0].metadata["Property type"], "Residential");
  assert.equal(s.enquiries[0].metadata["EMD (INR)"], undefined, "empty answers are dropped");
});

test("each account type lands on its own home", () => {
  const { homePathFor } = loadSource("src/lib/session-token.ts", {}, { process: { env } });
  assert.equal(homePathFor({ roles: ["ADMIN"] }), "/admin/dashboard");
  assert.equal(homePathFor({ roles: ["INSTITUTION"] }), "/institution/dashboard");
  assert.equal(homePathFor({ roles: ["REGISTERED"] }), "/dashboard");
});
