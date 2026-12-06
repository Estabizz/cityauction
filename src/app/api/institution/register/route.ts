import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, INSTITUTION_ROLE } from "@/lib/auth";
import { institutionRegisterSchema } from "@/lib/institution";
import { isSameOriginRequest } from "@/lib/same-origin";
import { tooManyRequests } from "@/lib/rate-limit";
import { generateSlug } from "@/lib/utils";
import { clientIp, DB_UNAVAILABLE, jsonError, validationError } from "../../auth/_lib";

const SUBMITTED = "Application received. Our team will verify your institution and contact you, usually within 1–2 working days. You can sign in once it is approved.";
const EMAIL_TAKEN = "An account with this email already exists. Please sign in, or contact info@estabizz.com if you need it converted to an institution account.";

// Institution sign-up. Creates an inactive organization, an unverified user
// and a PENDING membership. No session is issued: an admin approves first.
export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return jsonError("Please submit the form from cityauction.in.", 403);

  const ip = clientIp(req) || "unknown";
  if (tooManyRequests(`institution-register:${ip}`, 5, 60 * 60 * 1000)) {
    return jsonError("Too many applications from this connection. Please try again in an hour.", 429);
  }

  let input: z.infer<typeof institutionRegisterSchema>;
  try {
    input = institutionRegisterSchema.parse(await req.json());
  } catch (error) {
    if (error instanceof z.ZodError) return validationError(error);
    return jsonError("Please check the form and try again.", 400);
  }

  // Bots get a normal-looking reply, but nothing is stored.
  if (input.hp) return NextResponse.json({ success: true, message: SUBMITTED });

  try {
    if (await db.user.findUnique({ where: { email: input.email }, select: { id: true } })) {
      return jsonError(EMAIL_TAKEN, 409);
    }
    const passwordHash = await hashPassword(input.password);
    const slug = `${generateSlug(input.institutionName).slice(0, 60) || "institution"}-${randomBytes(3).toString("hex")}`;

    await db.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          name: input.institutionName,
          slug,
          type: input.institutionType,
          website: input.website,
          contactEmail: input.email,
          contactPhone: input.phone,
          address: [input.branchName, input.city, input.state].filter(Boolean).join(", "),
          // Hidden from public pages and admin pickers until approved.
          isActive: false,
        },
      });
      const user = await tx.user.create({
        data: {
          fullName: input.fullName,
          email: input.email,
          phone: input.phone,
          passwordHash,
          accountType: "ORGANIZATION",
          city: input.city,
          state: input.state,
          // Set when an admin approves the application.
          isEmailVerified: false,
          roles: {
            create: {
              role: {
                connectOrCreate: {
                  where: { name: INSTITUTION_ROLE },
                  create: { name: INSTITUTION_ROLE, description: "Approved bank / financial institution user" },
                },
              },
            },
          },
        },
      });
      await tx.institutionMember.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          designation: input.designation,
          branchName: input.branchName,
          branchIfsc: input.branchIfsc,
          registrationNumber: input.registrationNumber,
          city: input.city,
          state: input.state,
        },
      });
    });

    return NextResponse.json({ success: true, message: SUBMITTED });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError(EMAIL_TAKEN, 409);
    }
    console.error("[institution/register]", error);
    return jsonError(DB_UNAVAILABLE, 503);
  }
}
