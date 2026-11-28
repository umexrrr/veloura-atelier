"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Scissors, ShieldCheck } from "lucide-react";
import { useState } from "react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid admin credentials.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#3B2A24] px-4 py-12 text-[#3B2A24]">
      <div className="w-full max-w-md rounded-3xl border border-[#C8A77B]/50 bg-[#F7F1E8] p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#3B2A24] text-[#C8A77B]">
            <Scissors className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-wider">
            VELOURA ADMIN
          </h1>
          <p className="mt-1 text-xs text-[#806F63]">
            Authorized Salon Staff &amp; Management Portal
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#806F63]">
              Staff / Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@veloura.in"
              className="w-full rounded-xl border border-[#D8B6A7] bg-white px-3.5 py-2.5 outline-none focus:border-[#3B2A24]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#806F63]">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#D8B6A7] bg-white px-3.5 py-2.5 outline-none focus:border-[#3B2A24]"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-[#E8C8C4] p-3 font-medium text-[#7B2D26]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3B2A24] py-3.5 font-semibold uppercase tracking-wider text-[#F7F1E8] cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5 text-[#C8A77B]" />
            {busy ? "Verifying..." : "Sign In to Admin Portal"}
          </button>
        </form>

        <div className="mt-6 space-y-2 rounded-2xl border border-[#D8B6A7] bg-[#EFE5D8] p-4 text-[11px] text-[#3B2A24]">
          <p className="flex items-center gap-1.5 font-bold">
            <ShieldCheck className="h-3.5 w-3.5 text-[#C8A77B]" />
            Demo Staff Credentials (RBAC Enabled)
          </p>
          <p>
            <span className="font-semibold">Owner Admin (Full Access):</span>{" "}
            owner@veloura.in / VelouraAdmin@2026
          </p>
          <p>
            <span className="font-semibold">Reception Staff (No Reports/Settings):</span>{" "}
            desk@veloura.in / VelouraDesk@2026
          </p>
        </div>

        <div className="mt-5 text-center">
          <Link href="/" className="text-xs font-semibold text-[#806F63] hover:text-[#3B2A24]">
            ← Return to Public Salon Website
          </Link>
        </div>
      </div>
    </div>
  );
}
