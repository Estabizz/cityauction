import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homePathFor } from "@/lib/auth";
import { AuthShell } from "@/components/account/auth-ui";
import { InstitutionRegisterForm } from "@/components/institution/register-form";
import { authLinkClass } from "@/components/account/styles";

export const metadata: Metadata = {
  title: "Register your institution | CityAuction",
  description: "Banks, NBFCs, ARCs and housing finance companies can register to list auction properties on CityAuction.",
};

export default async function InstitutionRegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));
  return (
    <AuthShell
      backHref="/institution/login"
      title="Register your institution"
      subtitle="For banks, co-operative banks, NBFCs, ARCs and housing finance companies. Our team verifies every application before the account is activated. Free of charge."
      footer={<>Already registered? <Link href="/institution/login" className={authLinkClass}>Institution sign in</Link></>}
    >
      <InstitutionRegisterForm />
    </AuthShell>
  );
}
