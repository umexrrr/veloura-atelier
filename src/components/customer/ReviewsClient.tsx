"use client";

import { BadgeCheck, Star } from "lucide-react";
import { useState } from "react";
import type { Review, Service } from "@/lib/types";

export function ReviewsClient({
  reviews,
  services,
}: {
  reviews: Review[];
  services: Service[];
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bookingCode, setBookingCode] = useState("");
  const [serviceName, setServiceName] = useState(services[0]?.name || "");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : "5.0";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback("");
    setBusy(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          bookingCode,
          serviceName,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Could not submit review.");
        return;
      }
      setFeedback(data.message);
      setName("");
      setEmail("");
      setBookingCode("");
      setComment("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        <div className="flex items-center justify-between rounded-2xl border border-[#D8B6A7] bg-white p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#806F63]">
              Overall Studio Rating
            </p>
            <p className="font-display text-4xl font-semibold">
              {avgRating} / 5.0
            </p>
          </div>
          <p className="text-xs text-[#806F63]">
            Based on {reviews.length} approved guest testimonials
          </p>
        </div>

        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="rounded-2xl border border-[#E5D9CA] bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8C8C4]/70 text-xs font-bold text-[#3B2A24]">
                  {rev.customerName
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                <div>
                  <p className="text-sm font-bold">{rev.customerName}</p>
                  <p className="text-[11px] text-[#806F63]">{rev.serviceName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {rev.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE5D8] px-2.5 py-0.5 text-[10px] font-semibold text-[#3B2A24]">
                    <BadgeCheck className="h-3 w-3 text-[#C8A77B]" /> Verified Customer
                  </span>
                )}
                <span className="text-[11px] text-[#806F63]">
                  {rev.createdAt.slice(0, 10)}
                </span>
              </div>
            </div>

            <div className="mt-3 flex gap-0.5">
              {Array.from({ length: rev.rating }).map((_, idx) => (
                <Star
                  key={idx}
                  className="h-3.5 w-3.5 fill-[#C8A77B] text-[#C8A77B]"
                />
              ))}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#3B2A24]">
              &ldquo;{rev.comment}&rdquo;
            </p>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="h-fit space-y-4 rounded-3xl border border-[#D8B6A7] bg-white p-6 lg:col-span-5"
      >
        <h2 className="font-display text-2xl font-semibold">
          Share Your Experience
        </h2>
        <p className="text-xs text-[#806F63]">
          Include your completed booking ID (e.g. VLR-1041) to receive a
          Verified Customer badge. Reviews publish after moderation.
        </p>

        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your Full Name *"
          className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (optional)"
            className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
          />
          <input
            type="text"
            value={bookingCode}
            onChange={(e) => setBookingCode(e.target.value)}
            placeholder="Booking ID (optional)"
            className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
          />
        </div>

        <select
          value={serviceName}
          onChange={(e) => setServiceName(e.target.value)}
          className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
        >
          {services.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#806F63]">
            Star Rating
          </span>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-1 cursor-pointer"
              >
                <Star
                  className={`h-5 w-5 ${
                    star <= rating
                      ? "fill-[#C8A77B] text-[#C8A77B]"
                      : "text-[#D8B6A7]"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={3}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Tell us about your visit, stylist, and results..."
          className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
        />

        {feedback && (
          <p className="rounded-xl bg-[#EFE5D8] p-3 text-xs font-medium text-[#3B2A24]">
            {feedback}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-[#3B2A24] py-3 text-xs font-semibold uppercase tracking-wider text-[#F7F1E8] cursor-pointer"
        >
          {busy ? "Submitting..." : "Submit Review"}
        </button>
      </form>
    </div>
  );
}
