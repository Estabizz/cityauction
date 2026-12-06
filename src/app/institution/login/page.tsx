import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homePathFor } from "@/lib/auth";
import { AuthShell } from "@/components/account/auth-ui";
import { LoginForm } from "@/components/account/login-form";
import { authLinkClass } from "@/components/account/styles";

export const metadata: Metadata = {
  title: "Institution sign in | CityAuction",
  description: "Sign in to the CityAuction portal for banks and financial institutions.",
  robots: { index: false, follow: true },
};

export default async function InstitutionLoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));
  return (
    <AuthShell
      title="Institution sign in"
      subtitle="For approved banks and financial institutions."
      footer={<>New institution? <Link href="/institution/register" className={authLinkClass}>Register your institution</Link></>}
    >
      <LoginForm next="/institution/dashboard" />
    </AuthShell>
  );
}
