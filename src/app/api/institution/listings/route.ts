import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { LISTING_SOURCE, listingRequestSchema } from "@/lib/institution";
import { currentInstitutionMember } from "@/lib/institution-server";
import { isSameOriginRequest } from "@/lib/same-origin";
import { tooManyRequests } from "@/lib/rate-limit";
import { PROPERTY_CATEGORIES } from "@/lib/constants";
import { DB_UNAVAILABLE, jsonError, validationError } from "../../auth/_lib";

// An approved institution user asks CityAuction to list a property. Stored as an
// enquiry (source "institution-listing") so the team reviews it in Leads and
// publishes it through the existing admin property/auction tools.
export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return jsonError("Please submit the form from cityauction.in.", 403);

  let input: z.infer<typeof listingRequestSchema>;
  try {
    input = listingRequestSchema.parse(await req.json());
  } catch (error) {
    if (error instanceof z.ZodError) return validationError(error);
    return jsonError("Please check the form and try again.", 400);
  }

  try {
    const current = await currentInstitutionMember();
    if (current.state === "signed-out") return jsonError("Please sign in.", 401);
    if (current.state !== "approved") return jsonError("Only approved institution accounts can submit listings.", 403);
    const { member, session } = current;
    if (tooManyRequests(`institution-listing:${session.userId}`, 30, 60 * 60 * 1000)) {
      return jsonError("Too many submissions. Please try again in an hour.", 429);
    }

    const category = PROPERTY_CATEGORIES.find((c) => c.value === input.category)?.label ?? input.category;
    const fields: Record<string, string> = {
      Institution: member.organization.name,
      "Institution ID": member.organizationId,
      Branch: [member.branchName, member.branchIfsc].filter(Boolean).join(" · "),
      "Property type": category,
      City: input.city,
      State: input.state,
      "Reserve price (INR)": input.reservePrice ?? "",
      "EMD (INR)": input.emd ?? "",
      "Auction date": input.auctionDate ?? "",
      "Sale notice link": input.noticeUrl ?? "",
    };
    const enquiry = await db.enquiry.create({
      data: {
        name: member.user.fullName || session.fullName,
        email: member.user.email || session.email,
        phone: member.user.phone || "",
        subject: `Listing request: ${input.title}`,
        message: input.details ?? "",
        source: LISTING_SOURCE,
        pagePath: "/institution/dashboard",
        metadata: Object.fromEntries(Object.entries(fields).filter(([, v]) => v)),
        userId: session.userId,
      },
      select: { id: true },
    });
    return NextResponse.json({ success: true, message: "Listing request sent. Our team will review it and publish it on CityAuction.", data: { id: enquiry.id } });
  } catch (error) {
    console.error("[institution/listings]", error);
    return jsonError(DB_UNAVAILABLE, 503);
  }
}
