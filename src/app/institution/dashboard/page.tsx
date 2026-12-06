import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { homePathFor } from "@/lib/auth";
import { currentInstitutionMember } from "@/lib/institution-server";
import { institutionTypeLabel, LISTING_SOURCE, MEMBER_STATUS_LABELS } from "@/lib/institution";
import { publicAuctionWhere } from "@/lib/public-auctions";
import { cardClass } from "@/components/ui/styles";
import { LogoutButton } from "@/components/account/logout-button";
import { ListingRequestForm } from "@/components/institution/listing-request-form";

export const metadata: Metadata = { title: "Institution dashboard | CityAuction", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const REQUEST_STATUS: Record<string, string> = {
  NEW: "Received",
  IN_PROGRESS: "In review",
  CONTACTED: "Team in touch",
  RESOLVED: "Completed",
};

const dateFmt = (d: Date) => d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" });
const th = "px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6f777d]";
const td = "px-4 py-3 align-top text-sm";

export default async function InstitutionDashboardPage() {
  let current: Awaited<ReturnType<typeof currentInstitutionMember>>;
  try {
    current = await currentInstitutionMember();
  } catch (error) {
    console.error("[institution/dashboard]", error);
    return <Frame><Notice title="We couldn't reach our database">Please reload this page in a minute.</Notice></Frame>;
  }
  if (current.state === "signed-out") redirect("/institution/login");
  if (current.state === "not-institution") redirect(homePathFor(current.session));
  const { member } = current;

  if (current.state === "blocked") {
    return (
      <Frame name={member.organization.name}>
        <Notice title={`Account ${MEMBER_STATUS_LABELS[member.status]?.toLowerCase() ?? "unavailable"}`}>
          This institution account is not active. Please contact <a className="underline" href="mailto:info@estabizz.com">info@estabizz.com</a>.
        </Notice>
      </Frame>
    );
  }

  const [requests, liveAuctions] = await Promise.all([
    db.enquiry.findMany({
      where: { userId: member.userId, source: LISTING_SOURCE },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, subject: true, status: true, createdAt: true, metadata: true },
    }),
    db.auction.findMany({
      where: { AND: [publicAuctionWhere(), { organizationId: member.organizationId }] },
      orderBy: { startDateTime: "desc" },
      take: 50,
      select: { id: true, auctionNumber: true, status: true, startDateTime: true, property: { select: { title: true } } },
    }),
  ]);

  return (
    <Frame name={member.organization.name}>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className={`${cardClass} p-6`} aria-labelledby="inst-details">
          <h2 id="inst-details" className="text-lg font-semibold text-[#101b26]">Your institution</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <Row label="Institution">{member.organization.name}</Row>
            <Row label="Type">{institutionTypeLabel(member.organization.type)}</Row>
            {member.registrationNumber && <Row label="Registration no.">{member.registrationNumber}</Row>}
            {(member.branchName || member.branchIfsc) && <Row label="Branch">{[member.branchName, member.branchIfsc].filter(Boolean).join(" · ")}</Row>}
            <Row label="Location">{member.city}, {member.state}</Row>
            <Row label="Officer">{member.user.fullName} · {member.designation}</Row>
            <Row label="Email">{member.user.email}</Row>
          </dl>
          <p className="mt-6 text-sm text-[#687480]">
            Need changes to these details? Email <a className="underline" href="mailto:info@estabizz.com">info@estabizz.com</a>.
          </p>
        </section>

        <section className={`${cardClass} p-6`} aria-labelledby="inst-new-listing">
          <h2 id="inst-new-listing" className="text-lg font-semibold text-[#101b26]">Submit a property for listing</h2>
          <p className="mb-5 mt-1 text-sm text-[#687480]">Our team checks each request and publishes it on CityAuction.</p>
          <ListingRequestForm />
        </section>
      </div>

      <section className={`${cardClass} mt-6 overflow-hidden`} aria-labelledby="inst-requests">
        <h2 id="inst-requests" className="px-6 pt-6 text-lg font-semibold text-[#101b26]">Your listing requests</h2>
        {requests.length === 0 ? (
          <p className="px-6 pb-6 pt-2 text-sm text-[#687480]">No requests yet. Use the form above to send your first property.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full">
              <thead className="border-y border-[#efe9df] bg-[#f6f2ea]"><tr><th className={th}>Sent</th><th className={th}>Property</th><th className={th}>Status</th></tr></thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} className="border-b border-[#f3efe8] last:border-0">
                    <td className={`${td} whitespace-nowrap`}>{dateFmt(r.createdAt)}</td>
                    <td className={td}>{r.subject.replace(/^Listing request: /, "")}</td>
                    <td className={td}>{REQUEST_STATUS[r.status] ?? r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={`${cardClass} mt-6 overflow-hidden`} aria-labelledby="inst-live">
        <h2 id="inst-live" className="px-6 pt-6 text-lg font-semibold text-[#101b26]">Live on CityAuction</h2>
        {liveAuctions.length === 0 ? (
          <p className="px-6 pb-6 pt-2 text-sm text-[#687480]">No published auctions for your institution yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full">
              <thead className="border-y border-[#efe9df] bg-[#f6f2ea]"><tr><th className={th}>Auction</th><th className={th}>Property</th><th className={th}>Starts</th><th className={th}>Status</th></tr></thead>
              <tbody>
                {liveAuctions.map((a) => (
                  <tr key={a.id} className="border-b border-[#f3efe8] last:border-0">
                    <td className={`${td} whitespace-nowrap`}><Link className="font-semibold text-[#84663c] underline" href={`/auctions/${a.id}`}>{a.auctionNumber}</Link></td>
                    <td className={td}>{a.property.title}</td>
                    <td className={`${td} whitespace-nowrap`}>{dateFmt(a.startDateTime)}</td>
                    <td className={td}>{a.status.replace(/_/g, " ").toLowerCase()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Frame>
  );
}

function Frame({ name, children }: { name?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-[#f8fafb] text-[#182129]">
      <header className="border-b border-[#e4e8ec] bg-white">
        <div className="mx-auto flex h-[76px] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" aria-label="CityAuction home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/cityauction-logo.png" alt="CityAuction" width={900} height={213} className="h-7 w-auto sm:h-8" />
          </Link>
          <LogoutButton className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#687480] hover:text-[#182129]" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#84663c]">Institution portal</p>
        <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-[#101b26]">{name ?? "CityAuction"}</h1>
        <div className="mt-8">{children}</div>
      </main>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={`${cardClass} max-w-xl p-6`}>
      <h2 className="text-lg font-semibold text-[#101b26]">{title}</h2>
      <p className="mt-2 text-sm text-[#687480]">{children}</p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3">
      <dt className="text-[#687480]">{label}</dt>
      <dd className="min-w-0 break-words font-medium text-[#182129]">{children}</dd>
    </div>
  );
}
