import { db } from "@/lib/db";
import { getCurrentUser, isInstitution } from "@/lib/auth";

// Server-only: the signed-in institution user and their organization, or why not.
export async function currentInstitutionMember() {
  const session = await getCurrentUser();
  if (!session) return { state: "signed-out" as const };
  if (!isInstitution(session)) return { state: "not-institution" as const, session };
  const member = await db.institutionMember.findUnique({
    where: { userId: session.userId },
    include: { organization: true, user: { select: { fullName: true, email: true, phone: true } } },
  });
  if (!member) return { state: "not-institution" as const, session };
  return { state: member.status === "APPROVED" ? ("approved" as const) : ("blocked" as const), session, member };
}
