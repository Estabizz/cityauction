import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/admin/audit";
import { jsonError, requireAdminApi } from "@/lib/admin/guard";
import { isSameOriginRequest } from "@/lib/same-origin";

type Ctx = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  action: z.enum(["approve", "reject", "suspend"]),
  note: z.string().trim().max(1000).optional().transform((v) => v || null),
});

const NEXT_STATUS = { approve: "APPROVED", reject: "REJECTED", suspend: "SUSPENDED" } as const;

// Approve, reject or suspend an institution sign-up.
// Approve: activates the organization and marks the officer's email as verified
// (the team has checked it), so they can sign in.
// Reject / suspend: blocks sign-in and ends their existing sessions.
export async function PATCH(req: Request, ctx: Ctx) {
  if (!isSameOriginRequest(req)) return jsonError("Cross-site request refused.", 403);
  const { actor, error } = await requireAdminApi();
  if (error) return error;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Choose approve, reject or suspend.");
  const { action, note } = parsed.data;
  const status = NEXT_STATUS[action];

  try {
    const { id } = await ctx.params;
    const updated = await db.$transaction(async (tx) => {
      const member = await tx.institutionMember.findUnique({
        where: { id },
        include: { organization: { select: { id: true, name: true, isActive: true } }, user: { select: { id: true, email: true } } },
      });
      if (!member) return null;

      if (action === "approve") {
        await tx.organization.update({ where: { id: member.organizationId }, data: { isActive: true } });
        await tx.user.update({ where: { id: member.userId }, data: { isEmailVerified: true, isActive: true } });
      } else {
        await tx.user.update({ where: { id: member.userId }, data: { sessionVersion: { increment: 1 } } });
      }
      const saved = await tx.institutionMember.update({
        where: { id },
        data: { status, reviewNote: note, reviewedById: actor.id, reviewedAt: new Date() },
      });
      await writeAudit(actor, req, {
        action: `INSTITUTION_${status}`,
        entity: "InstitutionMember",
        entityId: id,
        previousValue: { status: member.status, organization: member.organization.name, email: member.user.email },
        newValue: { status, note },
      }, tx);
      return saved;
    });

    if (!updated) return jsonError("Application not found.", 404);
    return NextResponse.json({ success: true, data: { id: updated.id, status: updated.status } });
  } catch (err) {
    console.error("[admin] institution review failed", err);
    return jsonError("Could not update this institution.", 500);
  }
}
