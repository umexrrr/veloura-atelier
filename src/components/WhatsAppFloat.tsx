"use client";

import { MessageCircle } from "lucide-react";

export function WhatsAppFloat({
  phoneNumber = "919876501234",
  salonName = "Veloura Atelier",
}: {
  phoneNumber?: string;
  salonName?: string;
}) {
  const digits = phoneNumber.replace(/\D/g, "") || "919876501234";
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hi ${salonName}, I would like to enquire about an appointment.`
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-[#C8A77B]/60 bg-[#3B2A24] px-4 py-3 text-xs font-semibold text-[#F7F1E8] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#4F3830]"
    >
      <MessageCircle className="h-4 w-4 text-[#E8C8C4]" />
      <span className="hidden sm:inline">WhatsApp Concierge</span>
    </a>
  );
}
