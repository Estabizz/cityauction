import { redirect } from "next/navigation";

// Older link for banks and financial institutions.
export default function LegacyInstitutionLoginPage() {
  redirect("/institution/login");
}
