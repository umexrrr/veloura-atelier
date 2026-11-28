"use client";

import {
  MessageCircle,
  Plus,
  Printer,
  Scissors,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type {
  Appointment,
  BusinessSettings,
  CustomerProfile,
  InventoryProduct,
  Invoice,
  InvoiceItem,
  PaymentEntry,
  Service,
  StaffMember,
} from "@/lib/types";
import { formatINR } from "@/lib/utils";

export function AdminPosSection({
  appointments,
  customers,
  services,
  inventory,
  staff,
  invoices,
  settings,
  preloadedAppointment,
  onInvoiceCreated,
  onInvoiceUpdated,
  onClearPreload,
}: {
  appointments: Appointment[];
  customers: CustomerProfile[];
  services: Service[];
  inventory: InventoryProduct[];
  staff: StaffMember[];
  invoices: Invoice[];
  settings: BusinessSettings;
  preloadedAppointment: Appointment | null;
  onInvoiceCreated: (inv: Invoice) => void;
  onInvoiceUpdated: (inv: Invoice) => void;
  onClearPreload: () => void;
}) {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    preloadedAppointment?.customerId || ""
  );
  const [customerName, setCustomerName] = useState<string>(
    preloadedAppointment?.customerName || ""
  );
  const [customerPhone, setCustomerPhone] = useState<string>(
    preloadedAppointment?.customerPhone || ""
  );
  const [registerWalkin, setRegisterWalkin] = useState<boolean>(false);
  const [primaryStaffId, setPrimaryStaffId] = useState<string>(
    preloadedAppointment?.staffId || staff[0]?.id || ""
  );

  const [items, setItems] = useState<InvoiceItem[]>(() => {
    if (!preloadedAppointment) return [];
    const srvMap = new Map(services.map((s) => [s.id, s]));
    return preloadedAppointment.serviceIds.map((sid) => {
      const srv = srvMap.get(sid);
      return {
        itemType: "service",
        referenceId: sid,
        staffId: preloadedAppointment.staffId,
        name: srv?.name || "Salon Service",
        quantity: 1,
        unitPrice: srv ? srv.discountedPrice ?? srv.price : 0,
        totalPrice: srv ? srv.discountedPrice ?? srv.price : 0,
      };
    });
  });

  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [redeemPoints, setRedeemPoints] = useState<number>(0);
  const [taxPercent, setTaxPercent] = useState<number>(
    settings.gst_enabled === "false" ? 0 : Number(settings.gst_percent || "18")
  );
  const [payments, setPayments] = useState<PaymentEntry[]>([
    { amount: 0, method: "UPI", reference: "" },
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activeInvoiceModal, setActiveInvoiceModal] = useState<Invoice | null>(null);
  const [collectModalInv, setCollectModalInv] = useState<Invoice | null>(null);
  const [collectAmount, setCollectAmount] = useState("");
  const [collectMethod, setCollectMethod] = useState<"UPI" | "Card" | "Cash">("UPI");

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const pointValue = Number(settings.point_value_inr || "1");
    const loyaltyDisc = redeemPoints * pointValue;
    const taxable = Math.max(subtotal - discountAmount - loyaltyDisc, 0);
    const taxAmount = Math.round((taxable * taxPercent) / 100);
    const grandTotal = Math.round(taxable + taxAmount);
    const paidSum = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    return { subtotal, loyaltyDisc, taxAmount, grandTotal, paidSum };
  }, [items, discountAmount, redeemPoints, taxPercent, payments, settings]);

  const handleLoadAppointment = (apt: Appointment) => {
    const srvMap = new Map(services.map((s) => [s.id, s]));
    setSelectedCustomerId(apt.customerId || "");
    setCustomerName(apt.customerName);
    setCustomerPhone(apt.customerPhone);
    setPrimaryStaffId(apt.staffId);
    const loadedItems: InvoiceItem[] = apt.serviceIds.map((sid) => {
      const srv = srvMap.get(sid);
      const unit = srv ? srv.discountedPrice ?? srv.price : 0;
      return {
        itemType: "service",
        referenceId: sid,
        staffId: apt.staffId,
        name: srv?.name || "Salon Service",
        quantity: 1,
        unitPrice: unit,
        totalPrice: unit,
      };
    });
    setItems(loadedItems);
    const approxTotal = loadedItems.reduce((s, i) => s + i.totalPrice, 0);
    const withTax = Math.round(approxTotal * (1 + taxPercent / 100));
    setPayments([{ amount: Math.max(withTax - apt.advancePaid, 0), method: "UPI" }]);
  };

  const handleSelectCustomer = (custId: string) => {
    setSelectedCustomerId(custId);
    const c = customers.find((x) => x.id === custId);
    if (c) {
      setCustomerName(c.fullName);
      setCustomerPhone(c.phone);
      setRegisterWalkin(false);
    }
  };

  const addLineItem = (newItem: InvoiceItem) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (p) => p.itemType === newItem.itemType && p.referenceId === newItem.referenceId
      );
      if (idx >= 0) {
        return prev.map((p, i) =>
          i === idx
            ? {
                ...p,
                quantity: p.quantity + 1,
                totalPrice: (p.quantity + 1) * p.unitPrice,
              }
            : p
        );
      }
      return [...prev, newItem];
    });
  };

  const handleSubmitBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!customerName.trim() || !customerPhone.trim() || items.length === 0) {
      setError("Enter guest name, mobile number, and add at least one item.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/admin/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId: preloadedAppointment?.id || null,
          customerId: selectedCustomerId || null,
          customerName,
          customerPhone,
          staffId: primaryStaffId || null,
          items,
          discountAmount,
          loyaltyPointsToRedeem: redeemPoints,
          taxPercent,
          payments,
          registerWalkinCustomer: registerWalkin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate invoice.");
        return;
      }
      onInvoiceCreated(data.invoice);
      setActiveInvoiceModal(data.invoice);
      setItems([]);
      setCustomerName("");
      setCustomerPhone("");
      setSelectedCustomerId("");
      setDiscountAmount(0);
      setRedeemPoints(0);
      setPayments([{ amount: 0, method: "UPI" }]);
      onClearPreload();
    } finally {
      setBusy(false);
    }
  };

  const handleCollectBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectModalInv) return;
    const res = await fetch("/api/admin/pos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId: collectModalInv.id,
        action: "add_payment",
        amount: Number(collectAmount),
        method: collectMethod,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      onInvoiceUpdated(data.invoice);
      setCollectModalInv(null);
      setCollectAmount("");
    }
  };

  const handleRefund = async (inv: Invoice) => {
    const res = await fetch("/api/admin/pos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceId: inv.id, action: "refund" }),
    });
    if (res.ok) {
      const data = await res.json();
      onInvoiceUpdated(data.invoice);
    }
  };

  const unbilledApts = appointments.filter(
    (a) =>
      a.status !== "Cancelled" &&
      !invoices.some((inv) => inv.appointmentId === a.id)
  );

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Catalog & Appointment Loader */}
        <div className="space-y-5 lg:col-span-7">
          {unbilledApts.length > 0 && (
            <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C8A77B]">
                Pending Checkout Appointments
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {unbilledApts.slice(0, 6).map((apt) => (
                  <button
                    key={apt.id}
                    type="button"
                    onClick={() => handleLoadAppointment(apt)}
                    className="rounded-xl border border-[#D8B6A7] bg-[#F7F1E8] px-3 py-2 text-left text-xs hover:border-[#3B2A24] cursor-pointer"
                  >
                    <span className="font-bold">{apt.bookingCode}</span> ·{" "}
                    {apt.customerName} ({formatINR(apt.totalAmount)})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#3B2A24]">
              Add Salon Services
            </p>
            <div className="mt-3 grid max-h-60 gap-2 overflow-y-auto sm:grid-cols-2">
              {services
                .filter((s) => s.isActive)
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      addLineItem({
                        itemType: "service",
                        referenceId: s.id,
                        staffId: primaryStaffId || null,
                        name: s.name,
                        quantity: 1,
                        unitPrice: s.discountedPrice ?? s.price,
                        totalPrice: s.discountedPrice ?? s.price,
                      })
                    }
                    className="flex items-center justify-between rounded-xl border border-[#EFE5D8] bg-[#F7F1E8] px-3 py-2 text-left text-xs hover:border-[#C8A77B] cursor-pointer"
                  >
                    <span className="truncate pr-2 font-medium">{s.name}</span>
                    <span className="shrink-0 font-bold text-[#3B2A24]">
                      +{formatINR(s.discountedPrice ?? s.price)}
                    </span>
                  </button>
                ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#3B2A24]">
              Add Retail Products (Auto-Deducts Inventory)
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {inventory.map((prd) => (
                <button
                  key={prd.id}
                  type="button"
                  disabled={prd.stockQty <= 0}
                  onClick={() =>
                    addLineItem({
                      itemType: "product",
                      referenceId: prd.id,
                      staffId: primaryStaffId || null,
                      name: prd.name,
                      quantity: 1,
                      unitPrice: prd.sellingPrice,
                      totalPrice: prd.sellingPrice,
                    })
                  }
                  className="flex items-center justify-between rounded-xl border border-[#EFE5D8] bg-[#F7F1E8] px-3 py-2 text-left text-xs hover:border-[#C8A77B] disabled:opacity-40 cursor-pointer"
                >
                  <div className="pr-2">
                    <p className="font-medium truncate">{prd.name}</p>
                    <p className="text-[10px] text-[#806F63]">
                      Stock: {prd.stockQty}
                    </p>
                  </div>
                  <span className="font-bold">+{formatINR(prd.sellingPrice)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Invoice Terminal */}
        <form
          onSubmit={handleSubmitBill}
          className="space-y-4 rounded-3xl border border-[#D8B6A7] bg-white p-6 text-xs lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-[#EFE5D8] pb-3">
            <h2 className="font-display text-2xl font-semibold">POS Checkout</h2>
            <span className="text-[11px] font-semibold text-[#806F63]">
              GSTIN: {settings.gstin}
            </span>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#806F63]">
              Existing Customer Lookup
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => handleSelectCustomer(e.target.value)}
              className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
            >
              <option value="">-- Walk-in / New Guest --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.phone}) · {c.loyaltyPoints} pts
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Guest Name *"
              className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
            />
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Mobile Number *"
              className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
            />
          </div>

          {!selectedCustomerId && (
            <label className="flex items-center gap-2 text-[11px] text-[#806F63]">
              <input
                type="checkbox"
                checked={registerWalkin}
                onChange={(e) => setRegisterWalkin(e.target.checked)}
              />
              Register walk-in guest in CRM &amp; Loyalty directory
            </label>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#806F63]">
              Primary Assigned Stylist (for Commission)
            </label>
            <select
              value={primaryStaffId}
              onChange={(e) => setPrimaryStaffId(e.target.value)}
              className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
            >
              {staff.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.commissionPercent}% comm.)
                </option>
              ))}
            </select>
          </div>

          {/* Line Items */}
          <div className="max-h-44 space-y-2 overflow-y-auto border-y border-[#EFE5D8] py-3">
            {items.length === 0 ? (
              <p className="py-3 text-center text-[#806F63]">
                Tap services or products to build bill.
              </p>
            ) : (
              items.map((it, idx) => (
                <div key={`${it.name}-${idx}`} className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{it.name}</p>
                    <p className="text-[10px] text-[#806F63]">
                      {it.itemType} · {formatINR(it.unitPrice)} × {it.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) =>
                          prev
                            .map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    quantity: x.quantity - 1,
                                    totalPrice: (x.quantity - 1) * x.unitPrice,
                                  }
                                : x
                            )
                            .filter((x) => x.quantity > 0)
                        )
                      }
                      className="h-5 w-5 rounded-full border border-[#D8B6A7] cursor-pointer"
                    >
                      -
                    </button>
                    <span>{it.quantity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? {
                                  ...x,
                                  quantity: x.quantity + 1,
                                  totalPrice: (x.quantity + 1) * x.unitPrice,
                                }
                              : x
                          )
                        )
                      }
                      className="h-5 w-5 rounded-full border border-[#D8B6A7] cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[#7B2D26] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Discount, Loyalty, Tax */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[10px] text-[#806F63]">Discount (₹)</label>
              <input
                type="number"
                min={0}
                value={discountAmount}
                onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-[#806F63]">
                Redeem Pts ({selectedCustomer?.loyaltyPoints || 0})
              </label>
              <input
                type="number"
                min={0}
                max={selectedCustomer?.loyaltyPoints || 0}
                value={redeemPoints}
                onChange={(e) => setRedeemPoints(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-[#806F63]">GST (%)</label>
              <input
                type="number"
                min={0}
                max={28}
                value={taxPercent}
                onChange={(e) => setTaxPercent(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-2.5 py-1.5"
              />
            </div>
          </div>

          {/* Split / Partial Payment Builder */}
          <div className="space-y-2 rounded-2xl bg-[#F7F1E8] p-3">
            <div className="flex items-center justify-between">
              <span className="font-bold">Payments (Supports Split &amp; Partial)</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPayments([{ amount: totals.grandTotal, method: payments[0]?.method || "UPI" }])
                  }
                  className="text-[10px] font-semibold underline cursor-pointer"
                >
                  Fill Full ({formatINR(totals.grandTotal)})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPayments((prev) => [...prev, { amount: 0, method: "Cash" }])
                  }
                  className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#C8A77B] cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> Split
                </button>
              </div>
            </div>

            {payments.map((pm, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-1.5">
                <select
                  value={pm.method}
                  onChange={(e) =>
                    setPayments((prev) =>
                      prev.map((x, i) =>
                        i === idx
                          ? { ...x, method: e.target.value as PaymentEntry["method"] }
                          : x
                      )
                    )
                  }
                  className="col-span-5 rounded-lg border border-[#E5D9CA] bg-white px-2 py-1.5"
                >
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Cash">Cash</option>
                  <option value="Online">Online</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={pm.amount}
                  onChange={(e) =>
                    setPayments((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, amount: Number(e.target.value) || 0 } : x
                      )
                    )
                  }
                  placeholder="Amount"
                  className="col-span-6 rounded-lg border border-[#E5D9CA] bg-white px-2 py-1.5"
                />
                {payments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setPayments((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 text-[#7B2D26] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-1 border-t border-[#EFE5D8] pt-3">
            <div className="flex justify-between text-[#806F63]">
              <span>Subtotal</span>
              <span>{formatINR(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#806F63]">
              <span>Tax ({taxPercent}% GST)</span>
              <span>{formatINR(totals.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-base font-bold">
              <span>Grand Total</span>
              <span>{formatINR(totals.grandTotal)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-[#806F63]">
              <span>Paying Now: {formatINR(totals.paidSum)}</span>
              <span>
                Balance Due:{" "}
                {formatINR(Math.max(totals.grandTotal - totals.paidSum, 0))}
              </span>
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-[#E8C8C4]/50 p-2.5 text-[#7B2D26] font-medium">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || items.length === 0}
            className="w-full rounded-full bg-[#3B2A24] py-3.5 font-semibold uppercase tracking-wider text-[#F7F1E8] disabled:opacity-40 cursor-pointer"
          >
            {busy ? "Generating Invoice..." : "Generate Tax Invoice"}
          </button>
        </form>
      </div>

      {/* Billing History */}
      <div className="rounded-3xl border border-[#E5D9CA] bg-white p-6">
        <h3 className="font-display text-2xl font-semibold">
          Billing &amp; Invoice History
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#EFE5D8] bg-[#F7F1E8] text-[10px] uppercase tracking-wider text-[#806F63]">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Paid / Balance</th>
                <th className="px-4 py-3">Method &amp; Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE5D8]">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-4 py-3 font-bold">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{inv.customerName}</p>
                    <p className="text-[11px] text-[#806F63]">{inv.customerPhone}</p>
                  </td>
                  <td className="px-4 py-3 font-bold">{formatINR(inv.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <p>{formatINR(inv.paidAmount)} paid</p>
                    {inv.balanceDue > 0 && (
                      <p className="text-[11px] font-semibold text-[#7B2D26]">
                        Due: {formatINR(inv.balanceDue)}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium">{inv.paymentMethod}</span> ·{" "}
                    <span className="rounded-full bg-[#EFE5D8] px-2 py-0.5 text-[10px] font-bold">
                      {inv.paymentStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveInvoiceModal(inv)}
                        className="rounded-full border border-[#3B2A24] px-3 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        Tax Invoice
                      </button>
                      {inv.balanceDue > 0 && inv.paymentStatus !== "Refunded" && (
                        <button
                          type="button"
                          onClick={() => {
                            setCollectModalInv(inv);
                            setCollectAmount(String(inv.balanceDue));
                          }}
                          className="rounded-full bg-[#3B2A24] px-3 py-1 text-[11px] font-semibold text-[#F7F1E8] cursor-pointer"
                        >
                          Collect Due
                        </button>
                      )}
                      {inv.paymentStatus !== "Refunded" && (
                        <button
                          type="button"
                          onClick={() => handleRefund(inv)}
                          className="rounded-full border border-[#D8B6A7] px-2.5 py-1 text-[11px] text-[#7B2D26] cursor-pointer"
                        >
                          Refund
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* GST Tax Invoice Modal */}
      {activeInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="no-print mb-4 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#C8A77B]">
                GST Tax Invoice
              </span>
              <div className="flex gap-2">
                <a
                  href={`https://wa.me/${activeInvoiceModal.customerPhone.replace(
                    /\D/g,
                    ""
                  )}?text=${encodeURIComponent(
                    `Invoice ${activeInvoiceModal.invoiceNumber} from ${settings.salon_name}: Total ${formatINR(
                      activeInvoiceModal.totalAmount
                    )}, Paid ${formatINR(activeInvoiceModal.paidAmount)}.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[#D8B6A7] px-3 py-1.5 text-xs font-semibold"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 rounded-full bg-[#3B2A24] px-3 py-1.5 text-xs font-semibold text-[#F7F1E8] cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" /> Print / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInvoiceModal(null)}
                  className="p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5D9CA] bg-[#F7F1E8] p-5 text-xs text-[#3B2A24]">
              <div className="border-b border-dashed border-[#D8B6A7] pb-3 text-center">
                <Scissors className="mx-auto h-5 w-5 text-[#C8A77B]" />
                <h4 className="mt-1 font-display text-2xl font-semibold">
                  {settings.salon_name}
                </h4>
                <p className="text-[11px] text-[#806F63]">{settings.address}</p>
                <p className="text-[11px] font-semibold">
                  GSTIN: {settings.gstin} · {activeInvoiceModal.invoiceNumber}
                </p>
              </div>

              <div className="mt-3 space-y-1 border-b border-dashed border-[#D8B6A7] pb-3">
                <div className="flex justify-between">
                  <span className="text-[#806F63]">Guest</span>
                  <span className="font-semibold">
                    {activeInvoiceModal.customerName} ({activeInvoiceModal.customerPhone})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#806F63]">Date</span>
                  <span>
                    {new Date(activeInvoiceModal.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="mt-3 space-y-1.5 border-b border-dashed border-[#D8B6A7] pb-3">
                {activeInvoiceModal.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {it.name} × {it.quantity}
                    </span>
                    <span className="font-semibold">{formatINR(it.totalPrice)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(activeInvoiceModal.subtotal)}</span>
                </div>
                {activeInvoiceModal.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>Discount</span>
                    <span>-{formatINR(activeInvoiceModal.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>GST ({activeInvoiceModal.taxPercent}%)</span>
                  <span>{formatINR(activeInvoiceModal.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-[#D8B6A7] pt-2 text-sm font-bold">
                  <span>Total ({activeInvoiceModal.paymentStatus})</span>
                  <span>{formatINR(activeInvoiceModal.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-[#806F63]">
                  <span>Paid ({activeInvoiceModal.paymentMethod})</span>
                  <span>{formatINR(activeInvoiceModal.paidAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Collect Partial Balance Modal */}
      {collectModalInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCollectBalance}
            className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 text-xs shadow-2xl"
          >
            <h3 className="font-display text-2xl font-semibold">
              Collect Balance · {collectModalInv.invoiceNumber}
            </h3>
            <p className="text-[#806F63]">
              Remaining Due: {formatINR(collectModalInv.balanceDue)}
            </p>
            <input
              type="number"
              required
              min={1}
              max={collectModalInv.balanceDue}
              value={collectAmount}
              onChange={(e) => setCollectAmount(e.target.value)}
              className="w-full rounded-xl border border-[#E5D9CA] px-3 py-2"
            />
            <select
              value={collectMethod}
              onChange={(e) =>
                setCollectMethod(e.target.value as "UPI" | "Card" | "Cash")
              }
              className="w-full rounded-xl border border-[#E5D9CA] px-3 py-2"
            >
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
              <option value="Cash">Cash</option>
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCollectModalInv(null)}
                className="flex-1 rounded-full border border-[#D8B6A7] py-2 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-full bg-[#3B2A24] py-2 font-semibold text-[#F7F1E8] cursor-pointer"
              >
                Record Payment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
