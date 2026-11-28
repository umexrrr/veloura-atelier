"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Crown,
  Gift,
  LogOut,
  Receipt,
  RefreshCw,
  User,
} from "lucide-react";
import { useState } from "react";
import type {
  Appointment,
  CustomerMembership,
  CustomerProfile,
  Invoice,
  LoyaltyTransaction,
  StaffMember,
} from "@/lib/types";
import {
  STATUS_BADGES,
  TIME_SLOTS,
  formatINR,
  formatTime12h,
  getTodayISO,
} from "@/lib/utils";

export function CustomerAccountClient({
  initialProfile,
  initialAppointments,
  initialMemberships,
  initialLoyalty,
  initialInvoices,
  staff,
}: {
  initialProfile: CustomerProfile;
  initialAppointments: Appointment[];
  initialMemberships: CustomerMembership[];
  initialLoyalty: LoyaltyTransaction[];
  initialInvoices: Invoice[];
  staff: StaffMember[];
}) {
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [appointments, setAppointments] = useState(initialAppointments);
  const [loyalty, setLoyalty] = useState(initialLoyalty);
  const [msg, setMsg] = useState("");

  // Reschedule modal
  const [rescheduleApt, setRescheduleApt] = useState<Appointment | null>(null);
  const [newDate, setNewDate] = useState(getTodayISO());
  const [newSlot, setNewSlot] = useState("15:00");

  const activeMembership = initialMemberships.find((m) => m.status === "Active");
  const upcoming = appointments.filter(
    (a) => a.status !== "Completed" && a.status !== "Cancelled"
  );
  const previous = appointments.filter(
    (a) => a.status === "Completed" || a.status === "Cancelled"
  );

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/auth/customer", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: profile.fullName,
        birthday: profile.birthday,
        favouriteStaffId: profile.favouriteStaffId,
        whatsappOptIn: profile.whatsappOptIn,
        emailOptIn: profile.emailOptIn,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setProfile(data.profile);
      setMsg("Profile & notification preferences saved.");
    }
  };

  const handleCancelAppointment = async (id: string) => {
    setMsg("");
    const res = await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "Cancelled" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Unable to cancel appointment.");
      return;
    }
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? data.appointment : a))
    );
    setMsg(`Booking ${data.appointment.bookingCode} cancelled.`);
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleApt) return;
    setMsg("");
    const res = await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: rescheduleApt.id,
        status: "Rescheduled",
        date: newDate,
        timeSlot: newSlot,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Slot unavailable for rescheduling.");
      return;
    }
    setAppointments((prev) =>
      prev.map((a) => (a.id === rescheduleApt.id ? data.appointment : a))
    );
    setRescheduleApt(null);
    setMsg(`Booking ${data.appointment.bookingCode} rescheduled.`);
  };

  const handleRedeem = async (pts: number) => {
    const res = await fetch("/api/memberships", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "redeem", pointsToRedeem: pts }),
    });
    const data = await res.json();
    if (res.ok) {
      setProfile(data.profile);
      setLoyalty(data.loyaltyTransactions);
      setMsg(`Redeemed ${pts} points!`);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/customer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#D8B6A7] bg-white p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C8A77B]">
            Welcome Back
          </p>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            {profile.fullName}
          </h1>
          <p className="text-xs text-[#806F63]">
            {profile.email} · {profile.phone}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/book"
            className="rounded-full bg-[#3B2A24] px-5 py-2.5 text-xs font-semibold text-[#F7F1E8]"
          >
            + Book Visit
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D8B6A7] px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-2xl border border-[#C8A77B] bg-white px-4 py-3 text-xs font-medium">
          {msg}
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#806F63]">
            <Crown className="h-4 w-4 text-[#C8A77B]" /> Membership Tier
          </p>
          <p className="mt-2 font-display text-2xl font-semibold">
            {activeMembership ? activeMembership.planName : "Standard Guest"}
          </p>
          <p className="mt-1 text-xs text-[#806F63]">
            {activeMembership
              ? `${activeMembership.discountPercent}% off · Valid till ${activeMembership.expiryDate}`
              : "Upgrade in Memberships"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#806F63]">
            <Gift className="h-4 w-4 text-[#C8A77B]" /> Loyalty Points
          </p>
          <p className="mt-2 font-display text-3xl font-semibold">
            {profile.loyaltyPoints} pts
          </p>
          <button
            type="button"
            disabled={profile.loyaltyPoints < 100}
            onClick={() => handleRedeem(100)}
            className="mt-2 rounded-full bg-[#EFE5D8] px-3 py-1 text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
          >
            Redeem 100 pts (₹100)
          </button>
        </div>

        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#806F63]">
            <Calendar className="h-4 w-4 text-[#C8A77B]" /> Upcoming Visits
          </p>
          <p className="mt-2 font-display text-3xl font-semibold">
            {upcoming.length}
          </p>
          <p className="mt-1 text-xs text-[#806F63]">
            {previous.length} completed/past visits
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Appointments & Invoices */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-3xl border border-[#E5D9CA] bg-white p-6">
            <h2 className="font-display text-2xl font-semibold">
              Upcoming Appointments
            </h2>
            <div className="mt-4 space-y-3">
              {upcoming.length === 0 ? (
                <p className="text-xs text-[#806F63]">
                  No upcoming appointments scheduled.
                </p>
              ) : (
                upcoming.map((apt) => (
                  <div
                    key={apt.id}
                    className="rounded-2xl border border-[#EFE5D8] bg-[#F7F1E8] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">{apt.bookingCode}</span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                          STATUS_BADGES[apt.status]
                        }`}
                      >
                        {apt.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[#3B2A24]">
                      {apt.date} · {formatTime12h(apt.timeSlot)} · {apt.staffName}
                    </p>
                    <p className="mt-0.5 text-[#806F63]">
                      {apt.serviceNames?.join(", ")} · {formatINR(apt.totalAmount)}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleApt(apt);
                          setNewDate(apt.date);
                          setNewSlot(apt.timeSlot);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#3B2A24] px-3 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" /> Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelAppointment(apt.id)}
                        className="rounded-full border border-[#D8B6A7] bg-white px-3 py-1 text-[11px] font-semibold text-[#7B2D26] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-[#E5D9CA] bg-white p-6">
            <h2 className="font-display text-2xl font-semibold">
              Previous Visits &amp; Invoices
            </h2>
            <div className="mt-4 space-y-2.5 text-xs">
              {previous.map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center justify-between rounded-xl bg-[#F7F1E8] p-3"
                >
                  <div>
                    <p className="font-semibold">
                      {apt.bookingCode} · {apt.serviceNames?.join(", ")}
                    </p>
                    <p className="text-[#806F63]">
                      {apt.date} · {apt.status}
                    </p>
                  </div>
                  <span className="font-bold">{formatINR(apt.totalAmount)}</span>
                </div>
              ))}
              {initialInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between rounded-xl border border-[#EFE5D8] p-3"
                >
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-[#C8A77B]" />
                    <div>
                      <p className="font-bold">{inv.invoiceNumber}</p>
                      <p className="text-[11px] text-[#806F63]">
                        {inv.paymentMethod} · {inv.paymentStatus}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold">{formatINR(inv.totalAmount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Profile, Favourite Staff & Loyalty Ledger */}
        <div className="space-y-6 lg:col-span-5">
          <form
            onSubmit={handleSavePrefs}
            className="space-y-3.5 rounded-3xl border border-[#E5D9CA] bg-white p-6 text-xs"
          >
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
              <User className="h-4 w-4 text-[#C8A77B]" /> Profile &amp; Preferences
            </h2>
            <div>
              <label className="mb-1 block text-[#806F63]">Full Name</label>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) =>
                  setProfile({ ...profile, fullName: e.target.value })
                }
                className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#806F63]">Birthday</label>
              <input
                type="date"
                value={profile.birthday || ""}
                onChange={(e) =>
                  setProfile({ ...profile, birthday: e.target.value })
                }
                className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#806F63]">
                Saved Favourite Stylist
              </label>
              <select
                value={profile.favouriteStaffId || ""}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    favouriteStaffId: e.target.value || null,
                  })
                }
                className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2 outline-none"
              >
                <option value="">No Preference</option>
                {staff.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.designation})
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                checked={profile.whatsappOptIn}
                onChange={(e) =>
                  setProfile({ ...profile, whatsappOptIn: e.target.checked })
                }
              />
              WhatsApp appointment reminders &amp; offers opt-in
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={profile.emailOptIn}
                onChange={(e) =>
                  setProfile({ ...profile, emailOptIn: e.target.checked })
                }
              />
              Email newsletter &amp; receipts opt-in
            </label>
            <button
              type="submit"
              className="w-full rounded-full bg-[#3B2A24] py-2.5 font-semibold text-[#F7F1E8] cursor-pointer"
            >
              Save Preferences
            </button>
          </form>

          <div className="rounded-3xl border border-[#E5D9CA] bg-white p-6 text-xs">
            <h3 className="font-display text-xl font-semibold">
              Loyalty Points History
            </h3>
            <div className="mt-3 max-h-52 space-y-2 overflow-y-auto">
              {loyalty.map((tx) => (
                <div
                  key={tx.id}
                  className="flex justify-between rounded-xl bg-[#F7F1E8] px-3 py-2"
                >
                  <span>{tx.description}</span>
                  <span className="font-bold">
                    {tx.points > 0 ? `+${tx.points}` : tx.points}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {rescheduleApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleReschedule}
            className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-2xl text-xs"
          >
            <h3 className="font-display text-2xl font-semibold">
              Reschedule {rescheduleApt.bookingCode}
            </h3>
            <input
              type="date"
              value={newDate}
              min={getTodayISO()}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full rounded-xl border border-[#E5D9CA] px-3 py-2"
            />
            <select
              value={newSlot}
              onChange={(e) => setNewSlot(e.target.value)}
              className="w-full rounded-xl border border-[#E5D9CA] px-3 py-2"
            >
              {TIME_SLOTS.map((s) => (
                <option key={s} value={s}>
                  {formatTime12h(s)}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRescheduleApt(null)}
                className="flex-1 rounded-full border border-[#D8B6A7] py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-full bg-[#3B2A24] py-2 font-semibold text-[#F7F1E8] cursor-pointer"
              >
                Confirm Slot
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
