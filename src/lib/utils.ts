import type { AppointmentStatus } from "./types";

export const GALLERY_CATEGORIES = [
  "Hair Transformations",
  "Bridal Makeup",
  "Hair Colour",
  "Skincare",
  "Nail Art",
  "Makeup Looks",
  "Salon Interior",
] as const;

export const EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity",
  "Salaries",
  "Product Purchases",
  "Equipment",
  "Maintenance",
  "Other",
] as const;

export const TIME_SLOTS: string[] = [
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatTime12h(slot: string): string {
  const [hStr, mStr] = slot.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return slot;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
    dt.getDate()
  ).padStart(2, "0")}`;
}

export function getWeekdayName(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long" });
}

export const STATUS_BADGES: Record<AppointmentStatus, string> = {
  Pending: "bg-[#EFE5D8] text-[#806F63] border-[#D8B6A7]",
  Confirmed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Completed: "bg-[#3B2A24] text-[#F7F1E8] border-[#3B2A24]",
  Cancelled: "bg-[#E8C8C4]/60 text-[#7B2D26] border-[#D8B6A7]",
  Rescheduled: "bg-amber-50 text-amber-900 border-amber-200",
};
