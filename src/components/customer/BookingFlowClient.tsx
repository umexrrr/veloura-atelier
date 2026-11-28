"use client";

import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  MessageCircle,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Appointment, Offer, Service, StaffMember } from "@/lib/types";
import {
  STATUS_BADGES,
  addDaysISO,
  formatINR,
  formatTime12h,
  getTodayISO,
} from "@/lib/utils";

interface SlotItem {
  slot: string;
  available: boolean;
  reason: string | null;
}

export function BookingFlowClient({
  services,
  staff,
  offers,
  initialServiceId,
  initialStaffId,
  initialOfferCode,
  razorpayConfigured,
  cancellationPolicyHours,
  loggedInProfile,
}: {
  services: Service[];
  staff: StaffMember[];
  offers: Offer[];
  initialServiceId?: string;
  initialStaffId?: string;
  initialOfferCode?: string;
  razorpayConfigured: boolean;
  cancellationPolicyHours: string;
  loggedInProfile: {
    fullName: string;
    phone: string;
    email: string;
    activeMembershipDiscount: number;
    activePlanName: string | null;
  } | null;
}) {
  const [step, setStep] = useState<number>(1);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() =>
    initialServiceId && services.some((s) => s.id === initialServiceId)
      ? [initialServiceId]
      : services[0]
      ? [services[0].id]
      : []
  );
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    initialStaffId && staff.some((s) => s.id === initialStaffId)
      ? initialStaffId
      : "any"
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayISO());
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string>("");

  const [customerName, setCustomerName] = useState(loggedInProfile?.fullName || "");
  const [customerPhone, setCustomerPhone] = useState(loggedInProfile?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(loggedInProfile?.email || "");
  const [specialRequests, setSpecialRequests] = useState("");
  const [offerCode, setOfferCode] = useState(initialOfferCode || "");
  const [paymentMode, setPaymentMode] = useState<"Pay at Salon" | "Online Advance">(
    "Pay at Salon"
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<{
    appointment: Appointment;
    whatsapp: { deliveryStatus: string; errorDetail: string | null; waMeUrl: string };
  } | null>(null);

  // Lookup existing booking for reschedule/status
  const [lookupCode, setLookupCode] = useState("");
  const [lookupResults, setLookupResults] = useState<Appointment[] | null>(null);

  const loadSlots = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/public/slots?date=${encodeURIComponent(
          selectedDate
        )}&staffId=${encodeURIComponent(selectedStaffId)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        const loaded = (data.slots || []) as SlotItem[];
        setSlots(loaded);
        setSelectedSlot((prev) => {
          if (prev && loaded.some((s) => s.slot === prev && s.available)) return prev;
          return loaded.find((s) => s.available)?.slot || "";
        });
      }
    } finally {
      setSlotsLoading(false);
    }
  }, [selectedDate, selectedStaffId]);

  useEffect(() => {
    let active = true;
    fetch(
      `/api/public/slots?date=${encodeURIComponent(
        selectedDate
      )}&staffId=${encodeURIComponent(selectedStaffId)}`,
      { cache: "no-store" }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const loaded = (data.slots || []) as SlotItem[];
        setSlots(loaded);
        setSelectedSlot((prev) => {
          if (prev && loaded.some((s) => s.slot === prev && s.available)) return prev;
          return loaded.find((s) => s.available)?.slot || "";
        });
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDate, selectedStaffId]);

  const dateOptions = useMemo(() => {
    const today = getTodayISO();
    return Array.from({ length: 14 }, (_, idx) => {
      const iso = addDaysISO(today, idx);
      const [y, m, d] = iso.split("-").map(Number);
      const dt = new Date(y, m - 1, d);
      return {
        iso,
        day: idx === 0 ? "Today" : idx === 1 ? "Tomorrow" : dt.toLocaleDateString("en-IN", { weekday: "short" }),
        date: dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      };
    });
  }, []);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const pricing = useMemo(() => {
    const base = selectedServices.reduce(
      (sum, s) => sum + (s.discountedPrice ?? s.price),
      0
    );
    const duration = selectedServices.reduce((sum, s) => sum + s.durationMins, 0);
    const memDiscPct = loggedInProfile?.activeMembershipDiscount || 0;
    const afterMem = Math.round(base * (1 - memDiscPct / 100));
    const matchedOffer = offers.find(
      (o) => o.promoCode.toLowerCase() === offerCode.trim().toLowerCase()
    );
    const afterOffer = matchedOffer
      ? Math.round(afterMem * (1 - matchedOffer.discountPercent / 100))
      : afterMem;
    return { base, duration, memDiscPct, matchedOffer, final: afterOffer };
  }, [selectedServices, loggedInProfile, offers, offerCode]);

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirmBooking = async () => {
    setError("");
    if (selectedServiceIds.length === 0) {
      setError("Please select at least one service.");
      return;
    }
    if (!selectedSlot) {
      setError("Please choose an available time slot.");
      return;
    }
    if (!customerName.trim() || customerPhone.replace(/\D/g, "").length < 10) {
      setError("Please enter your full name and 10-digit mobile number.");
      return;
    }
    if (paymentMode === "Online Advance" && !razorpayConfigured) {
      setError(
        "Online advance payment is unavailable because Razorpay keys are not configured on this server. Please choose 'Pay at Salon'."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          staffId: selectedStaffId,
          serviceIds: selectedServiceIds,
          date: selectedDate,
          timeSlot: selectedSlot,
          specialRequests,
          offerCode: pricing.matchedOffer?.promoCode || undefined,
          paymentMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to complete booking.");
        return;
      }
      setConfirmed(data);
      setStep(8);
    } catch {
      setError("Network error while confirming appointment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    const res = await fetch(
      `/api/appointments?q=${encodeURIComponent(lookupCode.trim())}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = await res.json();
      setLookupResults(data.appointments || []);
    }
  };

  if (confirmed && step === 8) {
    const apt = confirmed.appointment;
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#D8B6A7] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Booking Confirmed in Database
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#3B2A24]">
              Ref: {apt.bookingCode}
            </h2>
          </div>
        </div>

        <div className="mt-6 space-y-2.5 rounded-2xl border border-[#EFE5D8] bg-[#F7F1E8] p-5 text-xs">
          <div className="flex justify-between">
            <span className="text-[#806F63]">Guest</span>
            <span className="font-semibold">{apt.customerName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#806F63]">Date &amp; Time</span>
            <span className="font-semibold">
              {apt.date} · {formatTime12h(apt.timeSlot)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#806F63]">Specialist</span>
            <span className="font-semibold">{apt.staffName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#806F63]">Services</span>
            <span className="font-semibold text-right">
              {apt.serviceNames?.join(", ")}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#806F63]">Status</span>
            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGES[apt.status]}`}>
              {apt.status}
            </span>
          </div>
          <div className="flex justify-between border-t border-[#D8B6A7]/50 pt-2.5 text-sm font-bold">
            <span>Total ({apt.paymentMode})</span>
            <span>{formatINR(apt.totalAmount)}</span>
          </div>
        </div>

        {/* Honest WhatsApp Automation Status */}
        <div className="mt-5 rounded-2xl border border-[#E5D9CA] bg-[#FDFBF7] p-4 text-xs">
          <p className="font-semibold text-[#3B2A24]">
            WhatsApp Automation Status:{" "}
            <span className="uppercase text-[#C8A77B]">
              {confirmed.whatsapp.deliveryStatus}
            </span>
          </p>
          {confirmed.whatsapp.errorDetail && (
            <p className="mt-1 text-[11px] text-[#806F63]">
              {confirmed.whatsapp.errorDetail}
            </p>
          )}
          <a
            href={confirmed.whatsapp.waMeUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#3B2A24] px-4 py-2 text-[11px] font-semibold text-[#F7F1E8]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#E8C8C4]" />
            Open Booking Summary in WhatsApp
          </a>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setConfirmed(null);
              setStep(1);
              void loadSlots();
            }}
            className="rounded-full border border-[#3B2A24] px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            Book Another Visit
          </button>
          <Link
            href="/account"
            className="rounded-full bg-[#EFE5D8] px-5 py-2.5 text-xs font-semibold text-[#3B2A24]"
          >
            Manage in My Account →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Stepper Indicator */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5D9CA] bg-white p-4 text-xs">
        {[
          "1. Services",
          "2. Stylist",
          "3. Date & 4. Slots",
          "5. Details",
          "6. Summary & 7. Payment",
        ].map((label, i) => {
          const idx = i + 1;
          const active = step === idx || (idx === 3 && (step === 3 || step === 4));
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-full px-3.5 py-1.5 font-semibold transition cursor-pointer ${
                active
                  ? "bg-[#3B2A24] text-[#F7F1E8]"
                  : "bg-[#F7F1E8] text-[#806F63] hover:text-[#3B2A24]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 rounded-3xl border border-[#E5D9CA] bg-white p-6 shadow-xs sm:p-8 lg:col-span-8">
          {/* Step 1: Select Services */}
          <section>
            <h2 className="font-display text-2xl font-semibold">
              Step 1 · Select Services
            </h2>
            <p className="text-xs text-[#806F63]">
              Choose one or multiple rituals for this visit.
            </p>
            <div className="mt-4 grid max-h-72 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {services.map((srv) => {
                const picked = selectedServiceIds.includes(srv.id);
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => toggleService(srv.id)}
                    className={`flex items-start justify-between gap-2 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                      picked
                        ? "border-[#C8A77B] bg-[#F7F1E8] ring-1 ring-[#C8A77B]"
                        : "border-[#EFE5D8] bg-white hover:border-[#D8B6A7]"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-[#3B2A24]">{srv.name}</p>
                      <p className="mt-0.5 text-[11px] text-[#806F63]">
                        {srv.categoryName} · {srv.durationMins} mins
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-[#3B2A24]">
                        {formatINR(srv.discountedPrice ?? srv.price)}
                      </p>
                      {picked && (
                        <Check className="ml-auto mt-1 h-3.5 w-3.5 text-[#C8A77B]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Select Staff */}
          <section className="border-t border-[#EFE5D8] pt-6">
            <h2 className="font-display text-2xl font-semibold">
              Step 2 · Preferred Stylist
            </h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setSelectedStaffId("any")}
                className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                  selectedStaffId === "any"
                    ? "border-[#C8A77B] bg-[#F7F1E8] ring-1 ring-[#C8A77B]"
                    : "border-[#EFE5D8] hover:border-[#D8B6A7]"
                }`}
              >
                <p className="text-xs font-bold">Any Available Staff</p>
                <p className="mt-0.5 text-[11px] text-[#806F63]">
                  Auto-matches open expert
                </p>
              </button>
              {staff.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStaffId(st.id)}
                  className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    selectedStaffId === st.id
                      ? "border-[#C8A77B] bg-[#F7F1E8] ring-1 ring-[#C8A77B]"
                      : "border-[#EFE5D8] hover:border-[#D8B6A7]"
                  }`}
                >
                  <p className="text-xs font-bold">{st.name}</p>
                  <p className="truncate text-[11px] text-[#806F63]">
                    {st.designation}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#C8A77B]">
                    Off: {st.weeklyHoliday}s
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* Step 3 & 4: Date & Dynamic Time Slots */}
          <section className="border-t border-[#EFE5D8] pt-6">
            <h2 className="font-display text-2xl font-semibold">
              Step 3 &amp; 4 · Date &amp; Live Time Slots
            </h2>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
              {dateOptions.map((d) => (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setSelectedDate(d.iso)}
                  className={`min-w-[82px] rounded-2xl border px-3 py-2 text-center transition cursor-pointer ${
                    selectedDate === d.iso
                      ? "border-[#3B2A24] bg-[#3B2A24] text-[#F7F1E8]"
                      : "border-[#E5D9CA] bg-[#F7F1E8] text-[#3B2A24]"
                  }`}
                >
                  <span className="block text-[10px] uppercase opacity-75">{d.day}</span>
                  <span className="block text-xs font-semibold">{d.date}</span>
                </button>
              ))}
            </div>

            {slotsLoading ? (
              <p className="mt-3 text-xs text-[#806F63]">
                Checking staff schedules &amp; existing appointments...
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {slots.map((item) => (
                  <button
                    key={item.slot}
                    type="button"
                    disabled={!item.available}
                    title={item.reason || "Available"}
                    onClick={() => setSelectedSlot(item.slot)}
                    className={`rounded-xl border py-2 text-xs font-medium transition ${
                      !item.available
                        ? "cursor-not-allowed border-[#EFE5D8] bg-[#F7F1E8] text-[#806F63]/45 line-through"
                        : selectedSlot === item.slot
                        ? "border-[#C8A77B] bg-[#C8A77B] font-bold text-[#3B2A24] cursor-pointer"
                        : "border-[#E5D9CA] bg-white text-[#3B2A24] hover:border-[#3B2A24] cursor-pointer"
                    }`}
                  >
                    {formatTime12h(item.slot)}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Step 5: Customer Details */}
          <section className="border-t border-[#EFE5D8] pt-6">
            <h2 className="font-display text-2xl font-semibold">
              Step 5 · Guest Details
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full Name *"
                className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none focus:border-[#C8A77B]"
              />
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-Digit Mobile Number *"
                className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none focus:border-[#C8A77B]"
              />
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Email Address"
                className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none focus:border-[#C8A77B]"
              />
              <input
                type="text"
                value={offerCode}
                onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                placeholder="Promo Code (e.g. GLOW15)"
                className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs font-mono outline-none focus:border-[#C8A77B]"
              />
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Special requests, hair history, skin sensitivities..."
                className="sm:col-span-2 rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none focus:border-[#C8A77B]"
              />
            </div>
          </section>

          {/* Step 7: Payment Preference */}
          <section className="border-t border-[#EFE5D8] pt-6">
            <h2 className="font-display text-2xl font-semibold">
              Step 7 · Payment Preference
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMode("Pay at Salon")}
                className={`rounded-2xl border p-4 text-left text-xs transition cursor-pointer ${
                  paymentMode === "Pay at Salon"
                    ? "border-[#3B2A24] bg-[#F7F1E8] ring-1 ring-[#3B2A24]"
                    : "border-[#E5D9CA]"
                }`}
              >
                <p className="font-bold">Pay at Salon</p>
                <p className="mt-0.5 text-[#806F63]">
                  Settle via UPI, Card, or Cash after your service.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMode("Online Advance")}
                className={`rounded-2xl border p-4 text-left text-xs transition cursor-pointer ${
                  paymentMode === "Online Advance"
                    ? "border-[#3B2A24] bg-[#F7F1E8] ring-1 ring-[#3B2A24]"
                    : "border-[#E5D9CA]"
                }`}
              >
                <p className="font-bold flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-[#C8A77B]" />
                  Online Advance (Razorpay)
                </p>
                <p className="mt-0.5 text-[#806F63]">
                  {razorpayConfigured
                    ? "Razorpay gateway active."
                    : "Not configured on server — use Pay at Salon."}
                </p>
              </button>
            </div>
          </section>

          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-[#D8B6A7] bg-[#E8C8C4]/40 p-3.5 text-xs text-[#3B2A24]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#7B2D26]" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmBooking}
            className="w-full rounded-full bg-[#3B2A24] py-4 text-xs font-semibold uppercase tracking-wider text-[#F7F1E8] transition hover:bg-[#523B33] disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? "Confirming Appointment..."
              : `Step 8 · Confirm Booking (${formatINR(pricing.final)})`}
          </button>
        </div>

        {/* Step 6: Live Summary */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="sticky top-28 rounded-3xl border border-[#D8B6A7] bg-[#3B2A24] p-6 text-[#F7F1E8] shadow-lg">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
              Step 6 · Booking Summary
            </p>
            <h3 className="mt-1 font-display text-2xl font-medium">
              Your Visit Overview
            </h3>

            <div className="mt-4 space-y-2.5 border-b border-white/10 pb-4 text-xs">
              {selectedServices.map((s) => (
                <div key={s.id} className="flex justify-between gap-2">
                  <span>{s.name}</span>
                  <span className="font-semibold text-[#C8A77B]">
                    {formatINR(s.discountedPrice ?? s.price)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 text-xs text-[#EFE5D8]/85">
              <div className="flex justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-[#C8A77B]" /> Stylist
                </span>
                <span>
                  {selectedStaffId === "any"
                    ? "Any Available Staff"
                    : staff.find((s) => s.id === selectedStaffId)?.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#C8A77B]" /> Date &amp; Time
                </span>
                <span>
                  {selectedDate} · {selectedSlot ? formatTime12h(selectedSlot) : "Select"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#C8A77B]" /> Est. Duration
                </span>
                <span>{pricing.duration} mins</span>
              </div>
              {pricing.memDiscPct > 0 && (
                <div className="flex justify-between text-[#E8C8C4]">
                  <span>{loggedInProfile?.activePlanName} ({pricing.memDiscPct}%)</span>
                  <span>Applied</span>
                </div>
              )}
              {pricing.matchedOffer && (
                <div className="flex justify-between text-[#C8A77B]">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> {pricing.matchedOffer.promoCode}
                  </span>
                  <span>{pricing.matchedOffer.discountLabel}</span>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-baseline justify-between border-t border-white/15 pt-4">
              <span className="text-xs uppercase tracking-wider text-[#EFE5D8]/80">
                Estimated Payable
              </span>
              <span className="font-display text-3xl font-semibold text-[#C8A77B]">
                {formatINR(pricing.final)}
              </span>
            </div>

            <p className="mt-3 text-[11px] text-[#D8B6A7]/85">
              Cancellation Policy: Free rescheduling or cancellation up to{" "}
              {cancellationPolicyHours} hours before your slot.
            </p>
          </div>

          {/* Track / Reschedule Quick Card */}
          <div className="rounded-3xl border border-[#E5D9CA] bg-white p-5">
            <h4 className="font-display text-xl font-semibold">
              Check Existing Booking
            </h4>
            <p className="text-[11px] text-[#806F63]">
              Lookup by booking ID (e.g. VLR-1042) or phone. Sign in to{" "}
              <Link href="/account" className="underline">
                My Account
              </Link>{" "}
              to reschedule or cancel.
            </p>
            <form onSubmit={handleLookup} className="mt-3 flex gap-2">
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="VLR-1042"
                className="flex-1 rounded-full border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2 text-xs outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-[#3B2A24] px-4 py-2 text-xs font-semibold text-[#F7F1E8] cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>
            {lookupResults && (
              <div className="mt-3 space-y-2">
                {lookupResults.length === 0 ? (
                  <p className="text-xs text-[#806F63]">No bookings matched.</p>
                ) : (
                  lookupResults.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[#EFE5D8] bg-[#F7F1E8] p-3 text-xs"
                    >
                      <div className="flex justify-between font-bold">
                        <span>{r.bookingCode}</span>
                        <span>{r.status}</span>
                      </div>
                      <p className="mt-0.5 text-[#806F63]">
                        {r.date} · {formatTime12h(r.timeSlot)} · {r.staffName}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
