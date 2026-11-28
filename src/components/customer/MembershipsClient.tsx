"use client";

import Link from "next/link";
import { Check, Crown, Gift, Sparkles } from "lucide-react";
import { useState } from "react";
import type {
  CustomerMembership,
  LoyaltyTransaction,
  MembershipPlan,
} from "@/lib/types";
import { formatINR } from "@/lib/utils";

export function MembershipsClient({
  plans,
  isLoggedIn,
  loyaltyPoints,
  initialMemberships,
  initialTransactions,
  pointsPer100,
  birthdayBonus,
  referralBonus,
}: {
  plans: MembershipPlan[];
  isLoggedIn: boolean;
  loyaltyPoints: number;
  initialMemberships: CustomerMembership[];
  initialTransactions: LoyaltyTransaction[];
  pointsPer100: string;
  birthdayBonus: string;
  referralBonus: string;
}) {
  const [memberships, setMemberships] = useState(initialMemberships);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [points, setPoints] = useState(loyaltyPoints);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const activeMem = memberships.find((m) => m.status === "Active");

  const handlePurchase = async (planId: string) => {
    setMessage("");
    setBusyId(planId);
    try {
      const res = await fetch("/api/memberships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "purchase",
          planId,
          paymentMethod: "Pay at Salon",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Sign in required to activate membership.");
        return;
      }
      setMemberships(data.memberships);
      setPoints(data.profile.loyaltyPoints);
      setMessage("Membership activated and welcome bonus points credited!");
    } finally {
      setBusyId(null);
    }
  };

  const handleRedeem = async (pts: number) => {
    setMessage("");
    setBusyId("redeem");
    try {
      const res = await fetch("/api/memberships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "redeem", pointsToRedeem: pts }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Unable to redeem points.");
        return;
      }
      setPoints(data.profile.loyaltyPoints);
      setTransactions(data.loyaltyTransactions);
      setMessage(`Redeemed ${pts} loyalty points (${formatINR(pts)} credit)!`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-12">
      {message && (
        <div className="rounded-2xl border border-[#C8A77B] bg-white px-4 py-3 text-xs font-medium text-[#3B2A24]">
          {message}
        </div>
      )}

      {/* Plans */}
      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = activeMem?.planId === plan.id;
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-3xl border p-7 shadow-xs ${
                plan.tier === "Platinum"
                  ? "border-[#C8A77B] bg-[#3B2A24] text-[#F7F1E8]"
                  : plan.tier === "Gold"
                  ? "border-[#C8A77B] bg-white"
                  : "border-[#E5D9CA] bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#C8A77B]">
                    <Crown className="h-4 w-4" /> {plan.tier}
                  </span>
                  <span className="rounded-full bg-[#E8C8C4]/70 px-3 py-0.5 text-[11px] font-bold text-[#3B2A24]">
                    {plan.discountPercent}% OFF
                  </span>
                </div>
                <h2 className="mt-3 font-display text-3xl font-semibold">
                  {plan.name}
                </h2>
                <p className="mt-2 font-display text-4xl font-semibold text-[#C8A77B]">
                  {formatINR(plan.price)}
                  <span className="ml-1.5 font-sans text-xs font-normal opacity-75">
                    / {plan.durationDays} days
                  </span>
                </p>

                <ul className="mt-6 space-y-2.5 text-xs">
                  {plan.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C8A77B]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7">
                {isLoggedIn ? (
                  <button
                    type="button"
                    disabled={busyId === plan.id}
                    onClick={() => handlePurchase(plan.id)}
                    className={`w-full rounded-full py-3 text-xs font-semibold uppercase tracking-wider transition cursor-pointer ${
                      plan.tier === "Platinum"
                        ? "bg-[#E8C8C4] text-[#3B2A24]"
                        : "bg-[#3B2A24] text-[#F7F1E8]"
                    }`}
                  >
                    {isCurrent ? "Renew Membership" : `Join ${plan.tier}`}
                  </button>
                ) : (
                  <Link
                    href="/login?next=/memberships"
                    className={`block w-full rounded-full py-3 text-center text-xs font-semibold uppercase tracking-wider ${
                      plan.tier === "Platinum"
                        ? "bg-[#E8C8C4] text-[#3B2A24]"
                        : "bg-[#3B2A24] text-[#F7F1E8]"
                    }`}
                  >
                    Sign In to Join {plan.tier}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Loyalty Rewards Rules & Member Wallet */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#E5D9CA] bg-white p-7 lg:col-span-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#C8A77B]">
            <Gift className="h-4 w-4" /> Loyalty Rewards Program
          </div>
          <h3 className="mt-2 font-display text-3xl font-medium">
            Every Visit Rewards You
          </h3>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-2xl bg-[#F7F1E8] p-4">
              <p className="font-bold">Earn on Visits</p>
              <p className="mt-1 text-[#806F63]">
                {pointsPer100} points per ₹100 on completed appointments &amp; retail.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F1E8] p-4">
              <p className="font-bold">Birthday Bonus</p>
              <p className="mt-1 text-[#806F63]">
                +{birthdayBonus} bonus points gifted on your birthday month.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F1E8] p-4">
              <p className="font-bold">Referral Privilege</p>
              <p className="mt-1 text-[#806F63]">
                +{referralBonus} points when a friend completes their first visit.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F1E8] p-4">
              <p className="font-bold">Instant Redemption</p>
              <p className="mt-1 text-[#806F63]">
                Redeem 100+ points directly in your account or at POS checkout.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#D8B6A7] bg-[#EFE5D8] p-7 lg:col-span-6">
          {!isLoggedIn ? (
            <div className="flex h-full flex-col justify-between">
              <div>
                <Sparkles className="h-6 w-6 text-[#C8A77B]" />
                <h3 className="mt-2 font-display text-3xl font-medium">
                  Check Your Points &amp; Tier
                </h3>
                <p className="mt-2 text-xs text-[#806F63]">
                  Sign in to view your active membership validity, available
                  points balance, and redeem rewards.
                </p>
              </div>
              <Link
                href="/login?next=/memberships"
                className="mt-5 inline-block w-fit rounded-full bg-[#3B2A24] px-6 py-3 text-xs font-semibold text-[#F7F1E8]"
              >
                Sign In to Member Wallet →
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#806F63]">
                    Available Loyalty Balance
                  </p>
                  <p className="font-display text-4xl font-semibold text-[#3B2A24]">
                    {points} pts
                  </p>
                </div>
                {activeMem && (
                  <div className="rounded-2xl bg-white px-4 py-2.5 text-xs">
                    <p className="font-bold text-[#3B2A24]">{activeMem.planName}</p>
                    <p className="text-[#806F63]">Valid till {activeMem.expiryDate}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {[100, 250].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    disabled={points < amt || busyId === "redeem"}
                    onClick={() => handleRedeem(amt)}
                    className="rounded-full bg-[#3B2A24] px-4 py-2 text-xs font-semibold text-[#F7F1E8] disabled:opacity-40 cursor-pointer"
                  >
                    Redeem {amt} pts ({formatINR(amt)})
                  </button>
                ))}
              </div>

              <div className="max-h-36 space-y-1.5 overflow-y-auto pt-2 text-xs">
                {transactions.slice(0, 5).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex justify-between rounded-xl bg-white/80 px-3 py-2"
                  >
                    <span>{tx.description}</span>
                    <span className="font-bold">
                      {tx.points > 0 ? `+${tx.points}` : tx.points}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
