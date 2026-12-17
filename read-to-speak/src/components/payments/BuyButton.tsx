"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Starts a Moyasar checkout on the server and goes to the hosted payment page. */
export function BuyButton({ product, label, primary = false, disabled = false }: { product: string; label: string; primary?: boolean; disabled?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function buy() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ product }),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (res.status === 401) {
        router.push("/signin?next=/pricing");
        return;
      }
      if (res.ok && body.url) {
        window.location.assign(body.url);
        return;
      }
      setError(body.error ?? "تعذّر بدء الدفع. حاول مرة أخرى.");
    } catch {
      setError("لا يوجد اتصال. تحقّق من الإنترنت وحاول مرة أخرى.");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <button type="button" className={`btn w-full ${primary ? "btn-primary" : "btn-secondary"}`} onClick={buy} disabled={disabled || busy} aria-busy={busy}>
        {busy ? "جارٍ تحويلك إلى الدفع…" : label}
      </button>
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft p-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
