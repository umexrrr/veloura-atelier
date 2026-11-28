import { NextResponse } from "next/server";
import { getAppointments, getStaff } from "@/lib/queries";
import { TIME_SLOTS, getWeekdayName } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const staffId = searchParams.get("staffId") || "any";

  if (!date) {
    return NextResponse.json({ error: "Date is required" }, { status: 400 });
  }

  const weekday = getWeekdayName(date);
  const activeStaff = getStaff(true);
  const dayAppointments = getAppointments({ date }).filter(
    (a) => a.status !== "Cancelled"
  );

  const workingStaff = activeStaff.filter((s) => s.weeklyHoliday !== weekday);

  const slots = TIME_SLOTS.map((slot) => {
    if (staffId !== "any") {
      const member = activeStaff.find((s) => s.id === staffId);
      if (!member || member.weeklyHoliday === weekday) {
        return { slot, available: false, reason: "Staff weekly holiday" };
      }
      if (slot < member.workStart || slot >= member.workEnd) {
        return { slot, available: false, reason: "Outside working hours" };
      }
      const busy = dayAppointments.some(
        (a) => a.staffId === staffId && a.timeSlot === slot
      );
      return {
        slot,
        available: !busy,
        reason: busy ? "Already booked" : null,
      };
    }

    const availableExperts = workingStaff.filter((member) => {
      if (slot < member.workStart || slot >= member.workEnd) return false;
      return !dayAppointments.some(
        (a) => a.staffId === member.id && a.timeSlot === slot
      );
    });

    return {
      slot,
      available: availableExperts.length > 0,
      reason: availableExperts.length === 0 ? "All stylists booked" : null,
    };
  });

  return NextResponse.json({ date, weekday, slots });
}
