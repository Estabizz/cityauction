"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const btn = "inline-flex min-h-9 items-center rounded-lg border px-3 text-xs font-semibold disabled:opacity-50";

export function InstitutionActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "approve" | "reject" | "suspend") {
    const verb = { approve: "Approve", reject: "Reject", suspend: "Suspend" }[action];
    const note = action === "approve" ? "" : window.prompt(`${verb} this institution? Optional note for the record:`, "");
    if (note === null) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/admin/institutions/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.error || "Update failed.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "APPROVED" && <button type="button" disabled={busy} onClick={() => act("approve")} className={`${btn} border-emerald-600 bg-emerald-600 text-white`}>{status === "PENDING" ? "Approve" : "Re-activate"}</button>}
      {status === "PENDING" && <button type="button" disabled={busy} onClick={() => act("reject")} className={`${btn} border-red-300 text-red-700`}>Reject</button>}
      {status === "APPROVED" && <button type="button" disabled={busy} onClick={() => act("suspend")} className={`${btn} border-[#dcd3c4] text-[#5e4a2b]`}>Suspend</button>}
      {error && <span role="alert" className="text-xs text-red-700">{error}</span>}
    </div>
  );
}
