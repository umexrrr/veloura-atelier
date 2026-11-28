"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CreditCard,
  Crown,
  FileText,
  Gift,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plus,
  Scissors,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { SessionPayload } from "@/lib/auth";
import type {
  Appointment,
  AppointmentStatus,
  AuditLog,
  AutomationLog,
  BusinessSettings,
  CustomerMembership,
  CustomerProfile,
  Enquiry,
  Expense,
  GalleryItem,
  InventoryProduct,
  Invoice,
  LoyaltyTransaction,
  MembershipPlan,
  Offer,
  Review,
  Service,
  ServiceCategory,
  StaffCommission,
  StaffMember,
  StockTransaction,
  WhatsAppTemplate,
} from "@/lib/types";
import {
  GALLERY_CATEGORIES,
  STATUS_BADGES,
  TIME_SLOTS,
  formatINR,
  formatTime12h,
  getTodayISO,
} from "@/lib/utils";
import { AdminPosSection } from "./AdminPosSection";
import { AdminReportsSection } from "./AdminReportsSection";

type ModuleKey =
  | "dashboard"
  | "appointments"
  | "customers"
  | "services"
  | "staff"
  | "memberships"
  | "loyalty"
  | "offers"
  | "gallery"
  | "reviews"
  | "billing"
  | "inventory"
  | "reports"
  | "whatsapp"
  | "content"
  | "settings";

const SIDEBAR_ITEMS: Array<{
  id: ModuleKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  ownerOnly?: boolean;
}> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "appointments", label: "Appointments", icon: Calendar },
  { id: "customers", label: "Customers", icon: Users },
  { id: "services", label: "Services & Pricing", icon: Sparkles },
  { id: "staff", label: "Staff Management", icon: Scissors },
  { id: "memberships", label: "Memberships", icon: Crown },
  { id: "loyalty", label: "Loyalty Rewards", icon: Gift },
  { id: "offers", label: "Offers & Promotions", icon: Tag },
  { id: "gallery", label: "Gallery Management", icon: ImageIcon },
  { id: "reviews", label: "Customer Reviews", icon: Star },
  { id: "billing", label: "Billing & Invoices", icon: CreditCard },
  { id: "inventory", label: "Inventory", icon: Package },
  { id: "reports", label: "Reports & Analytics", icon: BarChart3, ownerOnly: true },
  { id: "whatsapp", label: "WhatsApp Automation", icon: MessageSquare },
  { id: "content", label: "Website Content", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings, ownerOnly: true },
];

export function AdminPortalClient({ session }: { session: SessionPayload }) {
  const router = useRouter();
  const isOwner = session.role === "owner_admin";

  const [activeMod, setActiveMod] = useState<ModuleKey>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState("");

  // State across all modules
  const [settings, setSettings] = useState<BusinessSettings>({});
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [membershipPlans, setMembershipPlans] = useState<MembershipPlan[]>([]);
  const [customerMemberships, setCustomerMemberships] = useState<CustomerMembership[]>([]);
  const [loyaltyTransactions, setLoyaltyTransactions] = useState<LoyaltyTransaction[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [inventory, setInventory] = useState<InventoryProduct[]>([]);
  const [stockTransactions, setStockTransactions] = useState<StockTransaction[]>([]);
  const [commissions, setCommissions] = useState<StaffCommission[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [whatsappTemplates, setWhatsappTemplates] = useState<WhatsAppTemplate[]>([]);
  const [automationLogs, setAutomationLogs] = useState<AutomationLog[]>([]);
  const [whatsappConfigured, setWhatsappConfigured] = useState(false);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [posPreloadApt, setPosPreloadApt] = useState<Appointment | null>(null);

  // Filters & inline forms
  const [aptSearch, setAptSearch] = useState("");
  const [aptStaffFilter, setAptStaffFilter] = useState("all");
  const [aptStatusFilter, setAptStatusFilter] = useState("all");
  const [aptDateFilter, setAptDateFilter] = useState("");

  // Walk-in form
  const [walkinOpen, setWalkinOpen] = useState(false);
  const [wName, setWName] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wStaff, setWStaff] = useState("any");
  const [wService, setWService] = useState("");
  const [wDate, setWDate] = useState(getTodayISO());
  const [wSlot, setWSlot] = useState("15:00");

  // Service form
  const [srvName, setSrvName] = useState("");
  const [srvCat, setSrvCat] = useState("");
  const [srvPrice, setSrvPrice] = useState("1200");
  const [srvDiscPrice, setSrvDiscPrice] = useState("");
  const [srvDur, setSrvDur] = useState("45");
  const [srvTag, setSrvTag] = useState("");
  const [srvDesc, setSrvDesc] = useState("");

  // Staff form
  const [stName, setStName] = useState("");
  const [stDesig, setStDesig] = useState("");
  const [stExp, setStExp] = useState("5");
  const [stSpec, setStSpec] = useState("");
  const [stComm, setStComm] = useState("15");
  const [stHoliday, setStHoliday] = useState("Monday");

  // Loyalty form
  const [loyCustId, setLoyCustId] = useState("");
  const [loyPts, setLoyPts] = useState("100");
  const [loyDesc, setLoyDesc] = useState("Bonus Reward");

  // Offer form
  const [offTitle, setOffTitle] = useState("");
  const [offCode, setOffCode] = useState("");
  const [offPct, setOffPct] = useState("15");
  const [offValid, setOffValid] = useState(getTodayISO());

  // Gallery form
  const [galTitle, setGalTitle] = useState("");
  const [galCat, setGalCat] = useState<string>(GALLERY_CATEGORIES[0]);
  const [galImg, setGalImg] = useState("/images/service-hair.jpg");
  const [galBefore, setGalBefore] = useState("");
  const [galCap, setGalCap] = useState("");

  // Inventory form
  const [prdSku, setPrdSku] = useState("");
  const [prdName, setPrdName] = useState("");
  const [prdBrand, setPrdBrand] = useState("");
  const [prdBuy, setPrdBuy] = useState("500");
  const [prdSell, setPrdSell] = useState("950");
  const [prdQty, setPrdQty] = useState("10");
  const [prdSupp, setPrdSupp] = useState("");

  // WhatsApp test dispatch
  const [waTestPhone, setWaTestPhone] = useState("9876543210");
  const [waTestEvent, setWaTestEvent] = useState("booking_confirmation");

  const flash = (msg: string) => {
    setBanner(msg);
    setTimeout(() => setBanner(""), 4500);
  };

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      setSettings(data.settings || {});
      setAppointments(data.appointments || []);
      setCustomers(data.customers || []);
      setCategories(data.categories || []);
      setServices(data.services || []);
      setStaff(data.staff || []);
      setMembershipPlans(data.membershipPlans || []);
      setCustomerMemberships(data.customerMemberships || []);
      setLoyaltyTransactions(data.loyaltyTransactions || []);
      setOffers(data.offers || []);
      setGallery(data.gallery || []);
      setReviews(data.reviews || []);
      setInvoices(data.invoices || []);
      setInventory(data.inventory || []);
      setStockTransactions(data.stockTransactions || []);
      setCommissions(data.commissions || []);
      setExpenses(data.expenses || []);
      setWhatsappTemplates(data.whatsappTemplates || []);
      setAutomationLogs(data.automationLogs || []);
      setWhatsappConfigured(Boolean(data.whatsappStatus?.configured));
      setEnquiries(data.enquiries || []);
      setAuditLogs(data.auditLogs || []);

      if (data.categories?.[0] && !srvCat) setSrvCat(data.categories[0].id);
      if (data.services?.[0] && !wService) setWService(data.services[0].id);
      if (data.customers?.[0] && !loyCustId) setLoyCustId(data.customers[0].id);
    } finally {
      setLoading(false);
    }
  }, [router, srvCat, wService, loyCustId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const today = getTodayISO();

  const kpis = useMemo(() => {
    const todayApts = appointments.filter((a) => a.date === today && a.status !== "Cancelled");
    const pending = appointments.filter((a) => a.status === "Pending").length;
    const completed = appointments.filter((a) => a.status === "Completed").length;
    const validInv = invoices.filter((i) => i.paymentStatus !== "Refunded");
    const todayRev = validInv
      .filter((i) => i.createdAt.slice(0, 10) === today)
      .reduce((s, i) => s + i.paidAmount, 0);
    const monthlyRev = validInv.reduce((s, i) => s + i.paidAmount, 0);
    const outstanding = validInv.reduce((s, i) => s + i.balanceDue, 0);

    const popularServices = new Map<string, number>();
    for (const apt of appointments) {
      for (const sn of apt.serviceNames || []) {
        popularServices.set(sn, (popularServices.get(sn) || 0) + 1);
      }
    }

    const staffPerf = new Map<string, number>();
    for (const apt of appointments) {
      if (apt.status === "Cancelled") continue;
      const nm = apt.staffName || "Staff";
      staffPerf.set(nm, (staffPerf.get(nm) || 0) + apt.totalAmount);
    }

    return {
      todayBookings: todayApts.length,
      totalApts: appointments.length,
      pending,
      completed,
      todayRev,
      monthlyRev,
      outstanding,
      customerCount: customers.length,
      popularServices: Array.from(popularServices.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
      staffPerf: Array.from(staffPerf.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [appointments, invoices, customers.length, today]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      if (aptStatusFilter !== "all" && a.status !== aptStatusFilter) return false;
      if (aptStaffFilter !== "all" && a.staffId !== aptStaffFilter) return false;
      if (aptDateFilter && a.date !== aptDateFilter) return false;
      const q = aptSearch.trim().toLowerCase();
      if (
        q &&
        !a.bookingCode.toLowerCase().includes(q) &&
        !a.customerName.toLowerCase().includes(q) &&
        !a.customerPhone.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [appointments, aptStatusFilter, aptStaffFilter, aptDateFilter, aptSearch]);

  const handleAptStatus = async (id: string, status: AppointmentStatus) => {
    const res = await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const data = await res.json();
      setAppointments((prev) => prev.map((a) => (a.id === id ? data.appointment : a)));
      flash(`Appointment ${data.appointment.bookingCode} updated to ${status}.`);
    }
  };

  const handleWalkinCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: wName,
        customerPhone: wPhone,
        staffId: wStaff,
        serviceIds: [wService],
        date: wDate,
        timeSlot: wSlot,
        status: "Confirmed",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash(data.error || "Unable to create walk-in booking.");
      return;
    }
    setAppointments((prev) => [data.appointment, ...prev]);
    setWalkinOpen(false);
    setWName("");
    setWPhone("");
    flash(`Walk-in ${data.appointment.bookingCode} confirmed.`);
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex bg-[#F7F1E8] text-[#3B2A24]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
        />
      )}

      {/* 16-Item Admin Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#D8B6A7]/40 bg-[#3B2A24] text-[#F7F1E8] transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C8A77B] text-[#3B2A24]">
              <Scissors className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold tracking-wider text-[#C8A77B]">
                VELOURA
              </p>
              <p className="text-[10px] uppercase tracking-widest text-[#EFE5D8]/70">
                {session.role.replace("_", " ")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3 text-xs">
          {SIDEBAR_ITEMS.map((item) => {
            const locked = item.ownerOnly && !isOwner;
            const Icon = item.icon;
            const active = activeMod === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                onClick={() => {
                  setActiveMod(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                  locked
                    ? "cursor-not-allowed opacity-40"
                    : active
                    ? "bg-[#C8A77B] font-bold text-[#3B2A24]"
                    : "text-[#EFE5D8]/85 hover:bg-white/10 cursor-pointer"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {locked && <ShieldAlert className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 text-xs">
          <p className="truncate font-semibold">{session.fullName}</p>
          <p className="truncate text-[11px] text-[#EFE5D8]/70">{session.email}</p>
          <div className="mt-3 flex gap-2">
            <Link
              href="/"
              className="flex-1 rounded-full border border-white/20 py-1.5 text-center text-[11px]"
            >
              Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1 rounded-full bg-[#E8C8C4] px-3 py-1.5 text-[11px] font-semibold text-[#3B2A24] cursor-pointer"
            >
              <LogOut className="h-3 w-3" /> Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[#E5D9CA] bg-white/95 px-4 py-3 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-[#E5D9CA] p-2 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="font-display text-2xl font-semibold capitalize">
              {SIDEBAR_ITEMS.find((s) => s.id === activeMod)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWalkinOpen(true)}
              className="inline-flex items-center gap-1 rounded-full border border-[#3B2A24] px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Walk-in
            </button>
            <button
              type="button"
              onClick={() => setActiveMod("billing")}
              className="inline-flex items-center gap-1 rounded-full bg-[#3B2A24] px-4 py-1.5 text-xs font-semibold text-[#F7F1E8] cursor-pointer"
            >
              <CreditCard className="h-3.5 w-3.5 text-[#C8A77B]" /> Open POS
            </button>
          </div>
        </header>

        {banner && (
          <div className="no-print mx-4 mt-4 flex items-center justify-between rounded-2xl border border-[#C8A77B] bg-white px-4 py-2.5 text-xs font-medium sm:mx-6">
            <span>{banner}</span>
            <button type="button" onClick={() => setBanner("")} className="cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6">
          {loading ? (
            <div className="rounded-2xl bg-white p-10 text-center text-xs text-[#806F63]">
              Loading salon database...
            </div>
          ) : (
            <>
              {/* 1. DASHBOARD */}
              {activeMod === "dashboard" && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: "Today's Bookings", val: kpis.todayBookings, sub: `${kpis.totalApts} total` },
                      { label: "Pending / Completed", val: `${kpis.pending} / ${kpis.completed}`, sub: "Workflow queue" },
                      { label: "Today / Monthly Revenue", val: `${formatINR(kpis.todayRev)} / ${formatINR(kpis.monthlyRev)}`, sub: "Collected payments" },
                      { label: "Outstanding / Customers", val: `${formatINR(kpis.outstanding)} / ${kpis.customerCount}`, sub: "Pending dues & CRM" },
                    ].map((card) => (
                      <div key={card.label} className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
                        <p className="text-xs text-[#806F63]">{card.label}</p>
                        <p className="mt-1 font-display text-2xl font-semibold">{card.val}</p>
                        <p className="mt-1 text-[11px] text-[#806F63]">{card.sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs">
                      <h2 className="font-display text-xl font-semibold">Popular Services</h2>
                      <div className="mt-3 space-y-2.5">
                        {kpis.popularServices.map(([name, cnt]) => (
                          <div key={name}>
                            <div className="flex justify-between font-medium">
                              <span>{name}</span>
                              <span>{cnt} bookings</span>
                            </div>
                            <div className="mt-1 h-2 rounded-full bg-[#EFE5D8]">
                              <div
                                className="h-2 rounded-full bg-[#C8A77B]"
                                style={{ width: `${Math.min(cnt * 22, 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs">
                      <h2 className="font-display text-xl font-semibold">Staff Performance</h2>
                      <div className="mt-3 space-y-2.5">
                        {kpis.staffPerf.map(([name, amt]) => (
                          <div key={name} className="flex items-center justify-between rounded-xl bg-[#F7F1E8] px-3 py-2">
                            <span className="font-semibold">{name}</span>
                            <span className="font-bold">{formatINR(amt)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. APPOINTMENTS */}
              {activeMod === "appointments" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E5D9CA] bg-white p-4 text-xs">
                    <input
                      type="text"
                      value={aptSearch}
                      onChange={(e) => setAptSearch(e.target.value)}
                      placeholder="Search code, guest, phone..."
                      className="rounded-full border border-[#E5D9CA] bg-[#F7F1E8] px-4 py-2 outline-none"
                    />
                    <input
                      type="date"
                      value={aptDateFilter}
                      onChange={(e) => setAptDateFilter(e.target.value)}
                      className="rounded-full border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
                    />
                    <select
                      value={aptStaffFilter}
                      onChange={(e) => setAptStaffFilter(e.target.value)}
                      className="rounded-full border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
                    >
                      <option value="all">All Staff</option>
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                    <select
                      value={aptStatusFilter}
                      onChange={(e) => setAptStatusFilter(e.target.value)}
                      className="rounded-full border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
                    >
                      <option value="all">All Statuses</option>
                      {["Pending", "Confirmed", "Completed", "Rescheduled", "Cancelled"].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-[#E5D9CA] bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#EFE5D8] bg-[#F7F1E8] text-[10px] uppercase text-[#806F63]">
                        <tr>
                          <th className="px-4 py-3">Code</th>
                          <th className="px-4 py-3">Guest</th>
                          <th className="px-4 py-3">Services</th>
                          <th className="px-4 py-3">Staff &amp; Slot</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE5D8]">
                        {filteredAppointments.map((apt) => (
                          <tr key={apt.id}>
                            <td className="px-4 py-3 font-bold">{apt.bookingCode}</td>
                            <td className="px-4 py-3">
                              <p className="font-semibold">{apt.customerName}</p>
                              <p className="text-[11px] text-[#806F63]">{apt.customerPhone}</p>
                            </td>
                            <td className="px-4 py-3 max-w-xs">{apt.serviceNames?.join(", ")}</td>
                            <td className="px-4 py-3">
                              <p className="font-medium">{apt.staffName}</p>
                              <p className="text-[11px] text-[#806F63]">
                                {apt.date} · {formatTime12h(apt.timeSlot)}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGES[apt.status]}`}>
                                {apt.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                {apt.status === "Pending" && (
                                  <button
                                    type="button"
                                    onClick={() => handleAptStatus(apt.id, "Confirmed")}
                                    className="rounded-full bg-emerald-700 px-2.5 py-1 text-[10px] font-semibold text-white cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                )}
                                {apt.status !== "Completed" && apt.status !== "Cancelled" && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPosPreloadApt(apt);
                                        setActiveMod("billing");
                                      }}
                                      className="rounded-full bg-[#3B2A24] px-2.5 py-1 text-[10px] font-semibold text-[#F7F1E8] cursor-pointer"
                                    >
                                      POS Bill
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAptStatus(apt.id, "Completed")}
                                      className="rounded-full border border-[#3B2A24] px-2.5 py-1 text-[10px] font-semibold cursor-pointer"
                                    >
                                      Complete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAptStatus(apt.id, "Cancelled")}
                                      className="rounded-full border border-[#D8B6A7] px-2.5 py-1 text-[10px] text-[#7B2D26] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. CUSTOMERS */}
              {activeMod === "customers" && (
                <div className="space-y-6">
                  <div className="overflow-x-auto rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs">
                    <h2 className="mb-3 font-display text-2xl font-semibold">Registered Clients</h2>
                    <table className="w-full text-left">
                      <thead className="border-b border-[#EFE5D8] bg-[#F7F1E8] text-[10px] uppercase text-[#806F63]">
                        <tr>
                          <th className="px-3 py-2.5">Name</th>
                          <th className="px-3 py-2.5">Phone &amp; Email</th>
                          <th className="px-3 py-2.5">Loyalty Pts</th>
                          <th className="px-3 py-2.5">WhatsApp Opt-In</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE5D8]">
                        {customers.map((c) => (
                          <tr key={c.id}>
                            <td className="px-3 py-2.5 font-bold">{c.fullName}</td>
                            <td className="px-3 py-2.5">{c.phone} · {c.email}</td>
                            <td className="px-3 py-2.5 font-bold">{c.loyaltyPoints} pts</td>
                            <td className="px-3 py-2.5">{c.whatsappOptIn ? "Opted In" : "Opted Out"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs">
                    <h3 className="font-display text-xl font-semibold">Contact Enquiries ({enquiries.length})</h3>
                    <div className="mt-3 space-y-2">
                      {enquiries.map((enq) => (
                        <div key={enq.id} className="flex items-center justify-between rounded-xl bg-[#F7F1E8] p-3">
                          <div>
                            <p className="font-bold">{enq.name} ({enq.phone}) · {enq.subject}</p>
                            <p className="text-[#806F63]">{enq.message}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/admin/operations", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ entity: "enquiry", id: enq.id, status: "Resolved" }),
                              });
                              if (res.ok) setEnquiries((await res.json()).enquiries);
                            }}
                            className="rounded-full bg-[#3B2A24] px-3 py-1 text-[10px] font-semibold text-[#F7F1E8] cursor-pointer"
                          >
                            {enq.status}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. SERVICES & PRICING */}
              {activeMod === "services" && (
                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/services", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          name: srvName,
                          categoryId: srvCat,
                          price: Number(srvPrice),
                          discountedPrice: srvDiscPrice ? Number(srvDiscPrice) : null,
                          durationMins: Number(srvDur),
                          packageTag: srvTag || null,
                          description: srvDesc,
                        }),
                      });
                      if (res.ok) {
                        setServices((await res.json()).services);
                        setSrvName("");
                        setSrvDesc("");
                        flash("Service added — live on public menu!");
                      }
                    }}
                    className="h-fit space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs lg:col-span-4"
                  >
                    <h2 className="font-display text-xl font-semibold">Add Service / Package</h2>
                    <input type="text" required value={srvName} onChange={(e) => setSrvName(e.target.value)} placeholder="Service Name *" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <select value={srvCat} onChange={(e) => setSrvCat(e.target.value)} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2">
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <div className="grid grid-cols-3 gap-2">
                      <input type="number" required value={srvPrice} onChange={(e) => setSrvPrice(e.target.value)} placeholder="Price" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2.5 py-2" />
                      <input type="number" value={srvDiscPrice} onChange={(e) => setSrvDiscPrice(e.target.value)} placeholder="Offer ₹" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2.5 py-2" />
                      <input type="number" required value={srvDur} onChange={(e) => setSrvDur(e.target.value)} placeholder="Mins" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2.5 py-2" />
                    </div>
                    <input type="text" value={srvTag} onChange={(e) => setSrvTag(e.target.value)} placeholder="Package Tag (optional)" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <textarea rows={2} value={srvDesc} onChange={(e) => setSrvDesc(e.target.value)} placeholder="Description..." className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <button type="submit" className="w-full rounded-full bg-[#3B2A24] py-2.5 font-semibold text-[#F7F1E8] cursor-pointer">Save Service</button>
                  </form>

                  <div className="space-y-2.5 lg:col-span-8 text-xs">
                    {services.map((s) => (
                      <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CA] bg-white p-4">
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-[#C8A77B]">{s.categoryName} · {s.durationMins} mins</p>
                          <p className="font-bold text-sm">{s.name}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            defaultValue={s.price}
                            onBlur={async (e) => {
                              const nextPrice = Number(e.target.value);
                              if (nextPrice > 0 && nextPrice !== s.price) {
                                const res = await fetch("/api/admin/services", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: s.id, price: nextPrice }),
                                });
                                if (res.ok) {
                                  setServices((await res.json()).services);
                                  flash(`Updated price for ${s.name} to ${formatINR(nextPrice)}.`);
                                }
                              }
                            }}
                            className="w-24 rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2.5 py-1.5 font-bold"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/admin/services", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: s.id, isActive: !s.isActive }),
                              });
                              if (res.ok) setServices((await res.json()).services);
                            }}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${s.isActive ? "bg-emerald-100 text-emerald-900" : "bg-[#EFE5D8]"}`}
                          >
                            {s.isActive ? "Active" : "Hidden"}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(`/api/admin/services?id=${s.id}`, { method: "DELETE" });
                              if (res.ok) setServices((await res.json()).services);
                            }}
                            className="p-1.5 text-[#7B2D26] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. STAFF MANAGEMENT */}
              {activeMod === "staff" && (
                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/staff", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          name: stName,
                          designation: stDesig,
                          experienceYears: Number(stExp),
                          specialization: stSpec,
                          commissionPercent: Number(stComm),
                          weeklyHoliday: stHoliday,
                        }),
                      });
                      if (res.ok) {
                        setStaff((await res.json()).staff);
                        setStName("");
                        setStDesig("");
                        flash("Staff profile added!");
                      }
                    }}
                    className="h-fit space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs lg:col-span-4"
                  >
                    <h2 className="font-display text-xl font-semibold">Add Staff Member</h2>
                    <input type="text" required value={stName} onChange={(e) => setStName(e.target.value)} placeholder="Full Name *" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <input type="text" required value={stDesig} onChange={(e) => setStDesig(e.target.value)} placeholder="Designation *" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <input type="text" value={stSpec} onChange={(e) => setStSpec(e.target.value)} placeholder="Specialization" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <div className="grid grid-cols-3 gap-2">
                      <input type="number" value={stExp} onChange={(e) => setStExp(e.target.value)} placeholder="Yrs" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2.5 py-2" />
                      <input type="number" value={stComm} onChange={(e) => setStComm(e.target.value)} placeholder="Comm %" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2.5 py-2" />
                      <select value={stHoliday} onChange={(e) => setStHoliday(e.target.value)} className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2 py-2">
                        {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((d) => <option key={d}>{d}</option>)}
                      </select>
                    </div>
                    <button type="submit" className="w-full rounded-full bg-[#3B2A24] py-2.5 font-semibold text-[#F7F1E8] cursor-pointer">Save Staff Profile</button>
                  </form>

                  <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8 text-xs">
                    {staff.map((st) => (
                      <div key={st.id} className="flex flex-col justify-between rounded-2xl border border-[#E5D9CA] bg-white p-4">
                        <div>
                          <div className="flex justify-between">
                            <p className="font-bold text-sm">{st.name}</p>
                            <span className="text-[#C8A77B] font-semibold">{st.commissionPercent}% comm</span>
                          </div>
                          <p className="text-[#806F63]">{st.designation} · {st.experienceYears} yrs</p>
                          <p className="mt-1 text-[11px] text-[#806F63]">Hours: {st.workStart}-{st.workEnd} · Off: {st.weeklyHoliday}</p>
                        </div>
                        <div className="mt-4 flex justify-between border-t border-[#EFE5D8] pt-3">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/admin/staff", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: st.id, isActive: !st.isActive }),
                              });
                              if (res.ok) setStaff((await res.json()).staff);
                            }}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${st.isActive ? "bg-emerald-100 text-emerald-900" : "bg-[#EFE5D8]"}`}
                          >
                            {st.isActive ? "Active" : "Inactive"}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(`/api/admin/staff?id=${st.id}`, { method: "DELETE" });
                              if (res.ok) setStaff((await res.json()).staff);
                            }}
                            className="text-[#7B2D26] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. MEMBERSHIPS */}
              {activeMod === "memberships" && (
                <div className="space-y-6 text-xs">
                  <div className="grid gap-4 md:grid-cols-3">
                    {membershipPlans.map((p) => (
                      <div key={p.id} className="rounded-2xl border border-[#E5D9CA] bg-white p-5 space-y-2">
                        <p className="font-bold text-sm">{p.name} ({p.tier})</p>
                        <p className="text-[#806F63]">Discount: {p.discountPercent}% · {p.durationDays} days</p>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            defaultValue={p.price}
                            onBlur={async (e) => {
                              const res = await fetch("/api/admin/operations", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  entity: "membership_plan",
                                  id: p.id,
                                  price: Number(e.target.value),
                                  discountPercent: p.discountPercent,
                                  durationDays: p.durationDays,
                                  isActive: p.isActive,
                                }),
                              });
                              if (res.ok) {
                                setMembershipPlans((await res.json()).membershipPlans);
                                flash(`Updated ${p.name} pricing.`);
                              }
                            }}
                            className="w-28 rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-1.5 font-bold"
                          />
                          <span className="text-[11px] text-[#806F63]">INR (blur to save)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
                    <h3 className="font-display text-xl font-semibold">Active Customer Memberships</h3>
                    <div className="mt-3 space-y-2">
                      {customerMemberships.map((cm) => (
                        <div key={cm.id} className="flex justify-between rounded-xl bg-[#F7F1E8] px-4 py-2.5">
                          <span><strong>{cm.customerName}</strong> · {cm.planName}</span>
                          <span>Expires {cm.expiryDate} ({cm.status})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 7. LOYALTY REWARDS */}
              {activeMod === "loyalty" && (
                <div className="grid gap-6 lg:grid-cols-12 text-xs">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/operations", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          entity: "loyalty_adjust",
                          customerId: loyCustId,
                          points: Number(loyPts),
                          description: loyDesc,
                        }),
                      });
                      if (res.ok) {
                        setLoyaltyTransactions((await res.json()).loyaltyTransactions);
                        flash("Loyalty points updated!");
                      }
                    }}
                    className="h-fit space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-5 lg:col-span-4"
                  >
                    <h2 className="font-display text-xl font-semibold">Adjust Guest Points</h2>
                    <select value={loyCustId} onChange={(e) => setLoyCustId(e.target.value)} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2">
                      {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.loyaltyPoints} pts)</option>)}
                    </select>
                    <input type="number" value={loyPts} onChange={(e) => setLoyPts(e.target.value)} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <input type="text" value={loyDesc} onChange={(e) => setLoyDesc(e.target.value)} placeholder="Reason" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <button type="submit" className="w-full rounded-full bg-[#3B2A24] py-2.5 font-semibold text-[#F7F1E8] cursor-pointer">Apply Points</button>
                  </form>
                  <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 lg:col-span-8">
                    <h3 className="font-display text-xl font-semibold">Loyalty Ledger</h3>
                    <div className="mt-3 space-y-2">
                      {loyaltyTransactions.map((tx) => (
                        <div key={tx.id} className="flex justify-between rounded-xl bg-[#F7F1E8] px-3.5 py-2">
                          <span><strong>{tx.customerName}</strong> · {tx.description}</span>
                          <span className="font-bold">{tx.points > 0 ? `+${tx.points}` : tx.points} pts</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 8. OFFERS */}
              {activeMod === "offers" && (
                <div className="grid gap-6 lg:grid-cols-12 text-xs">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/operations", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          entity: "offer",
                          title: offTitle,
                          promoCode: offCode,
                          discountPercent: Number(offPct),
                          discountLabel: `${offPct}% OFF`,
                          validUntil: offValid,
                        }),
                      });
                      if (res.ok) {
                        setOffers((await res.json()).offers);
                        setOffTitle("");
                        setOffCode("");
                        flash("Offer published!");
                      }
                    }}
                    className="h-fit space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-5 lg:col-span-4"
                  >
                    <h2 className="font-display text-xl font-semibold">Create Offer</h2>
                    <input type="text" required value={offTitle} onChange={(e) => setOffTitle(e.target.value)} placeholder="Offer Title *" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" required value={offCode} onChange={(e) => setOffCode(e.target.value)} placeholder="CODE" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2 uppercase" />
                      <input type="number" required value={offPct} onChange={(e) => setOffPct(e.target.value)} placeholder="% Off" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    </div>
                    <input type="date" value={offValid} onChange={(e) => setOffValid(e.target.value)} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <button type="submit" className="w-full rounded-full bg-[#3B2A24] py-2.5 font-semibold text-[#F7F1E8] cursor-pointer">Publish Offer</button>
                  </form>
                  <div className="space-y-2.5 lg:col-span-8">
                    {offers.map((o) => (
                      <div key={o.id} className="flex items-center justify-between rounded-2xl border border-[#E5D9CA] bg-white p-4">
                        <div>
                          <p className="font-bold text-sm">{o.title} ({o.promoCode})</p>
                          <p className="text-[#806F63]">{o.discountLabel} · Valid till {o.validUntil}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/admin/operations", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ entity: "offer", id: o.id, isActive: !o.isActive }),
                              });
                              if (res.ok) setOffers((await res.json()).offers);
                            }}
                            className={`rounded-full px-3 py-1 font-semibold cursor-pointer ${o.isActive ? "bg-emerald-100 text-emerald-900" : "bg-[#EFE5D8]"}`}
                          >
                            {o.isActive ? "Active" : "Paused"}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(`/api/admin/operations?entity=offer&id=${o.id}`, { method: "DELETE" });
                              if (res.ok) setOffers((await res.json()).offers);
                            }}
                            className="text-[#7B2D26] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 9. GALLERY MANAGEMENT */}
              {activeMod === "gallery" && (
                <div className="grid gap-6 lg:grid-cols-12 text-xs">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/operations", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          entity: "gallery",
                          title: galTitle,
                          category: galCat,
                          imageUrl: galImg,
                          beforeImageUrl: galBefore || null,
                          caption: galCap,
                        }),
                      });
                      if (res.ok) {
                        setGallery((await res.json()).gallery);
                        setGalTitle("");
                        setGalCap("");
                        flash("Gallery item published!");
                      }
                    }}
                    className="h-fit space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-5 lg:col-span-4"
                  >
                    <h2 className="font-display text-xl font-semibold">Add Gallery Item</h2>
                    <input type="text" required value={galTitle} onChange={(e) => setGalTitle(e.target.value)} placeholder="Title *" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <select value={galCat} onChange={(e) => setGalCat(e.target.value)} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2">
                      {GALLERY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <input type="text" required value={galImg} onChange={(e) => setGalImg(e.target.value)} placeholder="Image URL" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <input type="text" value={galBefore} onChange={(e) => setGalBefore(e.target.value)} placeholder="Before Image URL (optional)" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <input type="text" value={galCap} onChange={(e) => setGalCap(e.target.value)} placeholder="Caption" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <button type="submit" className="w-full rounded-full bg-[#3B2A24] py-2.5 font-semibold text-[#F7F1E8] cursor-pointer">Add to Gallery</button>
                  </form>
                  <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8">
                    {gallery.map((g) => (
                      <div key={g.id} className="flex items-center justify-between rounded-2xl border border-[#E5D9CA] bg-white p-4">
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-[#C8A77B]">{g.category}</p>
                          <p className="font-bold">{g.title}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(`/api/admin/operations?entity=gallery&id=${g.id}`, { method: "DELETE" });
                            if (res.ok) setGallery((await res.json()).gallery);
                          }}
                          className="text-[#7B2D26] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 10. CUSTOMER REVIEWS MODERATION */}
              {activeMod === "reviews" && (
                <div className="space-y-3 text-xs">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CA] bg-white p-5">
                      <div className="max-w-2xl">
                        <p className="font-bold">{rev.customerName} · {rev.rating}★ ({rev.serviceName})</p>
                        <p className="mt-1 text-[#806F63]">&ldquo;{rev.comment}&rdquo;</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#EFE5D8] px-3 py-1 font-semibold">{rev.status}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch("/api/admin/operations", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ entity: "review", id: rev.id, status: "Approved" }),
                            });
                            if (res.ok) setReviews((await res.json()).reviews);
                          }}
                          className="rounded-full bg-emerald-700 px-3 py-1 font-semibold text-white cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch("/api/admin/operations", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ entity: "review", id: rev.id, isFeatured: !rev.isFeatured }),
                            });
                            if (res.ok) setReviews((await res.json()).reviews);
                          }}
                          className="rounded-full border border-[#3B2A24] px-3 py-1 font-semibold cursor-pointer"
                        >
                          {rev.isFeatured ? "Unfeature" : "Feature"}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch("/api/admin/operations", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ entity: "review", id: rev.id, status: "Rejected" }),
                            });
                            if (res.ok) setReviews((await res.json()).reviews);
                          }}
                          className="rounded-full border border-[#D8B6A7] px-3 py-1 text-[#7B2D26] cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 11. BILLING & POS */}
              {activeMod === "billing" && (
                <AdminPosSection
                  appointments={appointments}
                  customers={customers}
                  services={services}
                  inventory={inventory}
                  staff={staff}
                  invoices={invoices}
                  settings={settings}
                  preloadedAppointment={posPreloadApt}
                  onInvoiceCreated={(inv) => {
                    setInvoices((prev) => [inv, ...prev]);
                    void loadData();
                  }}
                  onInvoiceUpdated={(inv) =>
                    setInvoices((prev) => prev.map((x) => (x.id === inv.id ? inv : x)))
                  }
                  onClearPreload={() => setPosPreloadApt(null)}
                />
              )}

              {/* 12. INVENTORY */}
              {activeMod === "inventory" && (
                <div className="space-y-6 text-xs">
                  <div className="grid gap-6 lg:grid-cols-12">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const res = await fetch("/api/admin/inventory", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            sku: prdSku,
                            name: prdName,
                            brand: prdBrand,
                            purchasePrice: Number(prdBuy),
                            sellingPrice: Number(prdSell),
                            stockQty: Number(prdQty),
                            supplierName: prdSupp,
                          }),
                        });
                        if (res.ok) {
                          const data = await res.json();
                          setInventory(data.inventory);
                          setStockTransactions(data.stockTransactions);
                          setPrdSku("");
                          setPrdName("");
                          flash("Inventory product added!");
                        }
                      }}
                      className="h-fit space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-5 lg:col-span-4"
                    >
                      <h2 className="font-display text-xl font-semibold">Add Product</h2>
                      <input type="text" required value={prdSku} onChange={(e) => setPrdSku(e.target.value)} placeholder="SKU *" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                      <input type="text" required value={prdName} onChange={(e) => setPrdName(e.target.value)} placeholder="Product Name *" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                      <input type="text" value={prdBrand} onChange={(e) => setPrdBrand(e.target.value)} placeholder="Brand" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                      <div className="grid grid-cols-3 gap-2">
                        <input type="number" value={prdBuy} onChange={(e) => setPrdBuy(e.target.value)} placeholder="Buy ₹" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2 py-2" />
                        <input type="number" value={prdSell} onChange={(e) => setPrdSell(e.target.value)} placeholder="Sell ₹" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2 py-2" />
                        <input type="number" value={prdQty} onChange={(e) => setPrdQty(e.target.value)} placeholder="Qty" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2 py-2" />
                      </div>
                      <input type="text" value={prdSupp} onChange={(e) => setPrdSupp(e.target.value)} placeholder="Supplier Name" className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                      <button type="submit" className="w-full rounded-full bg-[#3B2A24] py-2.5 font-semibold text-[#F7F1E8] cursor-pointer">Save Product</button>
                    </form>

                    <div className="space-y-3 lg:col-span-8">
                      {inventory.map((prd) => {
                        const low = prd.stockQty <= prd.lowStockThreshold;
                        return (
                          <div key={prd.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CA] bg-white p-4">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold">{prd.name}</span>
                                {low && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8C8C4] px-2.5 py-0.5 text-[10px] font-bold text-[#7B2D26]">
                                    <AlertTriangle className="h-3 w-3" /> Low Stock
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#806F63]">
                                {prd.sku} · Buy {formatINR(prd.purchasePrice)} / Sell {formatINR(prd.sellingPrice)} · Supplier: {prd.supplierName}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold">Stock: {prd.stockQty}</span>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch("/api/admin/inventory", {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: prd.id, adjustQty: 5, reason: "Restock (+5)" }),
                                  });
                                  if (res.ok) {
                                    const d = await res.json();
                                    setInventory(d.inventory);
                                    setStockTransactions(d.stockTransactions);
                                  }
                                }}
                                className="rounded-full bg-[#EFE5D8] px-3 py-1 font-semibold cursor-pointer"
                              >
                                +5 Restock
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4">
                        <p className="font-bold mb-2">Recent Stock Ledger</p>
                        {stockTransactions.slice(0, 6).map((st) => (
                          <div key={st.id} className="flex justify-between py-1 text-[11px] text-[#806F63]">
                            <span>{st.productName} · {st.reason}</span>
                            <span className="font-bold text-[#3B2A24]">{st.changeQty > 0 ? `+${st.changeQty}` : st.changeQty}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 13. REPORTS & ANALYTICS */}
              {activeMod === "reports" && isOwner && (
                <AdminReportsSection
                  invoices={invoices}
                  expenses={expenses}
                  commissions={commissions}
                  onExpensesChange={setExpenses}
                />
              )}

              {/* 14. WHATSAPP AUTOMATION */}
              {activeMod === "whatsapp" && (
                <div className="space-y-6 text-xs">
                  <div className={`rounded-2xl border p-5 ${whatsappConfigured ? "border-emerald-200 bg-emerald-50" : "border-[#D8B6A7] bg-[#E8C8C4]/35"}`}>
                    <p className="font-bold text-sm">
                      Meta WhatsApp Cloud API Status:{" "}
                      {whatsappConfigured ? "Connected & Operational" : "Not Configured (Honest Safe Mode)"}
                    </p>
                    <p className="mt-1 text-[#806F63]">
                      {whatsappConfigured
                        ? "WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID detected. Automated dispatches send live via Meta Graph API v21.0."
                        : "Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in .env.local to activate live automated delivery. Events currently log honestly as 'not_configured'."}
                    </p>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    {whatsappTemplates.map((tpl) => (
                      <div key={tpl.id} className="space-y-2.5 rounded-2xl border border-[#E5D9CA] bg-white p-5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm">{tpl.name}</span>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/admin/operations", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  entity: "whatsapp_template",
                                  id: tpl.id,
                                  templateBody: tpl.templateBody,
                                  triggerHoursBefore: tpl.triggerHoursBefore,
                                  isEnabled: !tpl.isEnabled,
                                }),
                              });
                              if (res.ok) setWhatsappTemplates((await res.json()).whatsappTemplates);
                            }}
                            className={`rounded-full px-3 py-1 font-semibold cursor-pointer ${tpl.isEnabled ? "bg-emerald-100 text-emerald-900" : "bg-[#EFE5D8]"}`}
                          >
                            {tpl.isEnabled ? "Enabled" : "Disabled"}
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          defaultValue={tpl.templateBody}
                          onBlur={async (e) => {
                            const res = await fetch("/api/admin/operations", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                entity: "whatsapp_template",
                                id: tpl.id,
                                templateBody: e.target.value,
                                triggerHoursBefore: tpl.triggerHoursBefore,
                                isEnabled: tpl.isEnabled,
                              }),
                            });
                            if (res.ok) {
                              setWhatsappTemplates((await res.json()).whatsappTemplates);
                              flash(`Template "${tpl.name}" saved.`);
                            }
                          }}
                          className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] p-2.5"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold">Dispatch Campaign / Test &amp; Logs</h3>
                      <div className="flex gap-2">
                        <select value={waTestEvent} onChange={(e) => setWaTestEvent(e.target.value)} className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-1.5">
                          {whatsappTemplates.map((t) => <option key={t.eventKey} value={t.eventKey}>{t.name}</option>)}
                        </select>
                        <input type="tel" value={waTestPhone} onChange={(e) => setWaTestPhone(e.target.value)} className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-1.5" />
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch("/api/admin/operations", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ entity: "whatsapp_dispatch", eventKey: waTestEvent, phone: waTestPhone }),
                            });
                            if (res.ok) {
                              const d = await res.json();
                              setAutomationLogs(d.automationLogs);
                              flash(`WhatsApp dispatch result: ${d.result.deliveryStatus}`);
                            }
                          }}
                          className="rounded-full bg-[#3B2A24] px-4 py-1.5 font-semibold text-[#F7F1E8] cursor-pointer"
                        >
                          Trigger Event
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {automationLogs.map((log) => (
                        <div key={log.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-[#F7F1E8] px-3.5 py-2.5">
                          <div>
                            <p className="font-bold">{log.eventKey} → {log.recipientPhone}</p>
                            <p className="text-[11px] text-[#806F63]">{log.messagePreview}</p>
                            {log.errorDetail && <p className="text-[11px] text-[#7B2D26]">{log.errorDetail}</p>}
                          </div>
                          <span className="h-fit rounded-full bg-white px-2.5 py-0.5 font-bold uppercase text-[10px]">
                            {log.deliveryStatus}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 15. WEBSITE CONTENT */}
              {activeMod === "content" && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch("/api/admin/operations", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        entity: "settings",
                        settings: {
                          hero_headline: settings.hero_headline,
                          hero_subheadline: settings.hero_subheadline,
                          about_story: settings.about_story,
                          instagram_handle: settings.instagram_handle,
                          business_hours: settings.business_hours,
                        },
                      }),
                    });
                    if (res.ok) flash("Website content updated!");
                    else flash("Owner Admin permission required to publish site copy.");
                  }}
                  className="max-w-2xl space-y-4 rounded-2xl border border-[#E5D9CA] bg-white p-6 text-xs"
                >
                  <h2 className="font-display text-2xl font-semibold">Edit Public Website Content</h2>
                  <div>
                    <label className="mb-1 block text-[#806F63]">Hero Headline</label>
                    <input type="text" value={settings.hero_headline || ""} onChange={(e) => setSettings({ ...settings, hero_headline: e.target.value })} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[#806F63]">Hero Subheadline</label>
                    <textarea rows={2} value={settings.hero_subheadline || ""} onChange={(e) => setSettings({ ...settings, hero_subheadline: e.target.value })} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[#806F63]">Salon Story</label>
                    <textarea rows={2} value={settings.about_story || ""} onChange={(e) => setSettings({ ...settings, about_story: e.target.value })} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input type="text" value={settings.business_hours || ""} onChange={(e) => setSettings({ ...settings, business_hours: e.target.value })} placeholder="Business Hours" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    <input type="text" value={settings.instagram_handle || ""} onChange={(e) => setSettings({ ...settings, instagram_handle: e.target.value })} placeholder="Instagram" className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                  </div>
                  <button type="submit" className="rounded-full bg-[#3B2A24] px-6 py-2.5 font-semibold text-[#F7F1E8] cursor-pointer">Save Content</button>
                </form>
              )}

              {/* 16. SETTINGS & AUDIT LOGS */}
              {activeMod === "settings" && isOwner && (
                <div className="space-y-6 text-xs">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/operations", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ entity: "settings", settings }),
                      });
                      if (res.ok) flash("Business, GST & Loyalty settings saved.");
                    }}
                    className="grid max-w-3xl gap-4 rounded-2xl border border-[#E5D9CA] bg-white p-6 sm:grid-cols-2"
                  >
                    <h2 className="sm:col-span-2 font-display text-2xl font-semibold">
                      Business, GST &amp; Policy Configuration
                    </h2>
                    <div>
                      <label className="mb-1 block text-[#806F63]">Salon Name</label>
                      <input type="text" value={settings.salon_name || ""} onChange={(e) => setSettings({ ...settings, salon_name: e.target.value })} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[#806F63]">Business GSTIN</label>
                      <input type="text" value={settings.gstin || ""} onChange={(e) => setSettings({ ...settings, gstin: e.target.value })} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[#806F63]">Default GST Rate (%)</label>
                      <input type="number" value={settings.gst_percent || "18"} onChange={(e) => setSettings({ ...settings, gst_percent: e.target.value })} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[#806F63]">Cancellation Policy (Hours Before)</label>
                      <input type="number" value={settings.cancellation_policy_hours || "4"} onChange={(e) => setSettings({ ...settings, cancellation_policy_hours: e.target.value })} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[#806F63]">Loyalty Points per ₹100</label>
                      <input type="number" value={settings.points_per_100 || "5"} onChange={(e) => setSettings({ ...settings, points_per_100: e.target.value })} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[#806F63]">1 Point Value (₹)</label>
                      <input type="number" value={settings.point_value_inr || "1"} onChange={(e) => setSettings({ ...settings, point_value_inr: e.target.value })} className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2" />
                    </div>
                    <div className="sm:col-span-2">
                      <button type="submit" className="rounded-full bg-[#3B2A24] px-6 py-2.5 font-semibold text-[#F7F1E8] cursor-pointer">Save Settings</button>
                    </div>
                  </form>

                  <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
                    <h3 className="font-display text-xl font-semibold">Security Audit Logs</h3>
                    <div className="mt-3 space-y-1.5">
                      {auditLogs.map((a) => (
                        <div key={a.id} className="flex justify-between rounded-xl bg-[#F7F1E8] px-3 py-2 text-[11px]">
                          <span><strong>{a.action}</strong> ({a.actorEmail}) · {a.details || a.entityType}</span>
                          <span className="text-[#806F63]">{a.createdAt.slice(0, 16).replace("T", " ")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Walk-in Booking Modal */}
      {walkinOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleWalkinCreate} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 text-xs shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold">Walk-in / Desk Booking</h3>
              <button type="button" onClick={() => setWalkinOpen(false)} className="cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <input type="text" required value={wName} onChange={(e) => setWName(e.target.value)} placeholder="Guest Name *" className="w-full rounded-xl border border-[#E5D9CA] px-3 py-2" />
            <input type="tel" required value={wPhone} onChange={(e) => setWPhone(e.target.value)} placeholder="10-Digit Mobile *" className="w-full rounded-xl border border-[#E5D9CA] px-3 py-2" />
            <select value={wService} onChange={(e) => setWService(e.target.value)} className="w-full rounded-xl border border-[#E5D9CA] px-3 py-2">
              {services.filter((s) => s.isActive).map((s) => <option key={s.id} value={s.id}>{s.name} ({formatINR(s.discountedPrice ?? s.price)})</option>)}
            </select>
            <select value={wStaff} onChange={(e) => setWStaff(e.target.value)} className="w-full rounded-xl border border-[#E5D9CA] px-3 py-2">
              <option value="any">Any Available Staff</option>
              {staff.filter((s) => s.isActive).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={wDate} onChange={(e) => setWDate(e.target.value)} className="rounded-xl border border-[#E5D9CA] px-3 py-2" />
              <select value={wSlot} onChange={(e) => setWSlot(e.target.value)} className="rounded-xl border border-[#E5D9CA] px-3 py-2">
                {TIME_SLOTS.map((t) => <option key={t} value={t}>{formatTime12h(t)}</option>)}
              </select>
            </div>
            <button type="submit" className="w-full rounded-full bg-[#3B2A24] py-3 font-semibold text-[#F7F1E8] cursor-pointer">Confirm Walk-in</button>
          </form>
        </div>
      )}
    </div>
  );
}
