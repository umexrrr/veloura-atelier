"use client";

import { useState } from "react";

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Bridal & Group Consultation");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Failed to send enquiry.");
        return;
      }
      setStatusMsg(
        "Thank you! Your enquiry has been saved for our salon concierge."
      );
      setName("");
      setPhone("");
      setEmail("");
      setMessage("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-3xl border border-[#E5D9CA] bg-white p-7 shadow-xs"
    >
      <h2 className="font-display text-3xl font-semibold">Send an Enquiry</h2>
      <p className="text-xs text-[#806F63]">
        Bridal trials, group bookings, or hair colour consultations — our desk
        responds within 2 business hours.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your Name *"
          className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
        />
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Mobile Number *"
          className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address"
          className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
        />
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
        >
          <option>Bridal &amp; Group Consultation</option>
          <option>Hair Colour / Balayage Enquiry</option>
          <option>Membership &amp; Gift Cards</option>
          <option>General Feedback / Support</option>
        </select>
      </div>
      <textarea
        rows={4}
        required
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="How can we help?"
        className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3.5 py-2.5 text-xs outline-none"
      />

      {statusMsg && (
        <p className="rounded-xl bg-[#EFE5D8] p-3 text-xs font-medium text-[#3B2A24]">
          {statusMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-[#3B2A24] py-3.5 text-xs font-semibold uppercase tracking-wider text-[#F7F1E8] cursor-pointer"
      >
        {busy ? "Sending..." : "Submit Enquiry"}
      </button>
    </form>
  );
}
