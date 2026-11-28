"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Scissors } from "lucide-react";
import { Suspense, useState } from "react";

function CustomerAuthInner() {
  const router = useRouter();
  const params = useSearchParams();
  const nextUrl = params.get("next") || "/account";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [birthday, setBirthday] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/customer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          email,
          password,
          fullName,
          phone,
          birthday,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }
      router.push(nextUrl);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F1E8] px-4 py-12 text-[#3B2A24]">
      <div className="w-full max-w-md rounded-3xl border border-[#D8B6A7] bg-white p-8 shadow-sm">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3B2A24] text-[#C8A77B]">
              <Scissors className="h-4 w-4" />
            </span>
            <span className="font-display text-2xl font-semibold tracking-widest">
              VELOURA
            </span>
          </Link>
          <h1 className="mt-4 font-display text-3xl font-medium">
            {mode === "login" ? "Guest Sign In" : "Create Guest Account"}
          </h1>
          <p className="mt-1 text-xs text-[#806F63]">
            Manage bookings, loyalty points, memberships &amp; invoices.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-full bg-[#EFE5D8] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`rounded-full py-2 cursor-pointer ${
              mode === "login" ? "bg-[#3B2A24] text-[#F7F1E8]" : "text-[#806F63]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`rounded-full py-2 cursor-pointer ${
              mode === "register" ? "bg-[#3B2A24] text-[#F7F1E8]" : "text-[#806F63]"
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 text-xs">
          {mode === "register" && (
            <>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name *"
                className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 outline-none"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-Digit Mobile Number *"
                className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 outline-none"
              />
              <div>
                <label className="mb-1 block text-[11px] text-[#806F63]">
                  Birthday (for birthday bonus points)
                </label>
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 outline-none"
                />
              </div>
            </>
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address *"
            className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password *"
            className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 outline-none"
          />

          {error && (
            <p className="rounded-xl bg-[#E8C8C4]/50 p-3 text-[#7B2D26] font-medium">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3B2A24] py-3 font-semibold uppercase tracking-wider text-[#F7F1E8] cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5 text-[#C8A77B]" />
            {busy
              ? "Please wait..."
              : mode === "login"
              ? "Sign In"
              : "Create Account"}
          </button>
        </form>

        <div className="mt-5 rounded-2xl bg-[#F7F1E8] p-3.5 text-[11px] text-[#806F63]">
          <p className="font-semibold text-[#3B2A24]">Demo Guest Account:</p>
          <p>Email: ishita@example.com · Password: Guest@2026</p>
        </div>
      </div>
    </div>
  );
}

export default function CustomerLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F1E8]" />}>
      <CustomerAuthInner />
    </Suspense>
  );
}
