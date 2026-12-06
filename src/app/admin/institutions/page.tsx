import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin/guard";
import { fmtDate } from "@/lib/admin/format";
import { institutionTypeLabel, isFreeEmailDomain, MEMBER_STATUS_LABELS } from "@/lib/institution";
import { DatabaseError, MarketplaceEmpty, safeQuery } from "@/components/admin/marketplace";
import { Badge, PageHeader, Panel, type BadgeTone } from "@/components/admin/ui";
import { tableClasses as t } from "@/components/admin/table-classes";
import { InstitutionActions } from "@/components/admin/institution-actions";

export const metadata: Metadata = { title: "Institutions" };

const STATUS_TONES: Record<string, BadgeTone> = { PENDING: "amber", APPROVED: "green", REJECTED: "red", SUSPENDED: "grey" };
const FILTERS = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;

export default async function AdminInstitutionsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdminPage();
  const requested = (await searchParams).status?.toUpperCase();
  const status = FILTERS.find((f) => f === requested);
  const result = await safeQuery(() =>
    Promise.all([
      db.institutionMember.groupBy({ by: ["status"], _count: { _all: true } }),
      db.institutionMember.findMany({
        where: status ? { status } : undefined,
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        take: 200,
        include: {
          organization: { select: { name: true, type: true, website: true } },
          user: { select: { fullName: true, email: true, phone: true } },
        },
      }),
    ])
  );
  const counts = Object.fromEntries((result?.[0] ?? []).map((g) => [g.status, g._count._all]));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Institution portal"
        title="Institutions"
        description="Banks and financial institutions that registered at /institution/register. Check the details (website, registration number, phone call to the officer), then approve. Approved users can sign in and send listing requests, which arrive in Leads as “Institution listing request”."
      />
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/institutions" className={`rounded-full border px-3 py-1.5 ${!status ? "border-[#132330] bg-[#132330] text-white" : "border-[#e6dfd4]"}`}>All</Link>
        {FILTERS.map((f) => (
          <Link key={f} href={`/admin/institutions?status=${f.toLowerCase()}`} className={`rounded-full border px-3 py-1.5 ${status === f ? "border-[#132330] bg-[#132330] text-white" : "border-[#e6dfd4]"}`}>
            {MEMBER_STATUS_LABELS[f]} ({counts[f] ?? 0})
          </Link>
        ))}
      </nav>
      <Panel>
        {!result ? (
          <DatabaseError />
        ) : result[1].length === 0 ? (
          <MarketplaceEmpty title="No institutions here yet">New registrations appear here for review.</MarketplaceEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className={t.table}>
              <thead className={t.head}>
                <tr>
                  <th className={t.th}>Institution</th>
                  <th className={t.th}>Officer</th>
                  <th className={`${t.th} hidden lg:table-cell`}>Branch</th>
                  <th className={t.th}>Status</th>
                  <th className={t.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {result[1].map((m) => (
                  <tr key={m.id} className={t.row}>
                    <td className={t.td}>
                      <span className="block font-semibold">{m.organization.name}</span>
                      <span className="block text-xs text-[#6f777d]">{institutionTypeLabel(m.organization.type)}{m.registrationNumber ? ` · Reg. ${m.registrationNumber}` : ""}</span>
                      {m.organization.website && /^https?:\/\//i.test(m.organization.website) && <a href={m.organization.website} target="_blank" rel="noopener noreferrer" className="block text-xs text-[#84663c] underline">{m.organization.website}</a>}
                      <span className="block text-xs text-[#6f777d]">Applied {fmtDate(m.createdAt)}</span>
                    </td>
                    <td className={t.td}>
                      <span className="block">{m.user.fullName} · {m.designation}</span>
                      <a href={`mailto:${m.user.email}`} className="block text-xs text-[#84663c] underline">{m.user.email}</a>
                      {m.user.email && isFreeEmailDomain(m.user.email) && <Badge tone="amber" className="mt-1">Free email domain</Badge>}
                      {m.user.phone && <a href={`tel:${m.user.phone.replace(/[^\d+]/g, "")}`} className="block text-xs">{m.user.phone}</a>}
                    </td>
                    <td className={`${t.td} hidden text-xs lg:table-cell`}>
                      {[m.branchName, m.branchIfsc].filter(Boolean).join(" · ") || "—"}
                      <span className="block text-[#6f777d]">{m.city}, {m.state}</span>
                    </td>
                    <td className={t.td}>
                      <Badge tone={STATUS_TONES[m.status]}>{MEMBER_STATUS_LABELS[m.status]}</Badge>
                      {m.reviewNote && <span className="mt-1 block max-w-48 text-xs text-[#6f777d]">{m.reviewNote}</span>}
                    </td>
                    <td className={t.td}><InstitutionActions id={m.id} status={m.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
