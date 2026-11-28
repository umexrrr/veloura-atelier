"use client";

import { Download, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type {
  Expense,
  ExpenseCategory,
  Invoice,
  StaffCommission,
} from "@/lib/types";
import { EXPENSE_CATEGORIES, formatINR, getTodayISO } from "@/lib/utils";

export function AdminReportsSection({
  invoices,
  expenses,
  commissions,
  onExpensesChange,
}: {
  invoices: Invoice[];
  expenses: Expense[];
  commissions: StaffCommission[];
  onExpensesChange: (next: Expense[]) => void;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Product Purchases");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(getTodayISO());
  const [notes, setNotes] = useState("");

  const analytics = useMemo(() => {
    const valid = invoices.filter((i) => i.paymentStatus !== "Refunded");
    const refunded = invoices.filter((i) => i.paymentStatus === "Refunded");
    const grossSales = valid.reduce((s, i) => s + i.totalAmount, 0);
    const collected = valid.reduce((s, i) => s + i.paidAmount, 0);
    const outstanding = valid.reduce((s, i) => s + i.balanceDue, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const totalCommissions = commissions.reduce((s, c) => s + c.commissionAmount, 0);

    const byMethod = new Map<string, number>();
    const byService = new Map<string, number>();
    for (const inv of valid) {
      byMethod.set(
        inv.paymentMethod,
        (byMethod.get(inv.paymentMethod) || 0) + inv.paidAmount
      );
      for (const it of inv.items) {
        byService.set(it.name, (byService.get(it.name) || 0) + it.totalPrice);
      }
    }

    const byStaff = new Map<string, { sales: number; commission: number }>();
    for (const c of commissions) {
      const name = c.staffName || c.staffId;
      const prev = byStaff.get(name) || { sales: 0, commission: 0 };
      prev.sales += c.serviceAmount;
      prev.commission += c.commissionAmount;
      byStaff.set(name, prev);
    }

    return {
      grossSales,
      collected,
      outstanding,
      refundCount: refunded.length,
      refundTotal: refunded.reduce((s, i) => s + i.totalAmount, 0),
      totalExpenses,
      totalCommissions,
      netOperating: collected - totalExpenses - totalCommissions,
      byMethod: Array.from(byMethod.entries()),
      byService: Array.from(byService.entries()).sort((a, b) => b[1] - a[1]),
      byStaff: Array.from(byStaff.entries()),
    };
  }, [invoices, expenses, commissions]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "expense",
        category,
        title,
        amount: Number(amount),
        expenseDate,
        notes,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      onExpensesChange(data.expenses);
      setTitle("");
      setAmount("");
      setNotes("");
    }
  };

  const handleDeleteExpense = async (id: string) => {
    const res = await fetch(`/api/admin/operations?entity=expense&id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      onExpensesChange(data.expenses);
    }
  };

  const exportCsv = () => {
    const rows = [
      ["Invoice", "Date", "Customer", "Method", "Status", "Total", "Paid", "Due"],
      ...invoices.map((i) => [
        i.invoiceNumber,
        i.createdAt.slice(0, 10),
        i.customerName,
        i.paymentMethod,
        i.paymentStatus,
        String(i.totalAmount),
        String(i.paidAmount),
        String(i.balanceDue),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `veloura-financial-report-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-semibold">
            Financial Reports, Commissions &amp; Expenses
          </h2>
          <p className="text-xs text-[#806F63]">
            Owner-restricted analytics across sales, staff payouts, and operating expenses.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3B2A24] bg-white px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#3B2A24] px-4 py-2 text-xs font-semibold text-[#F7F1E8] cursor-pointer"
          >
            Print / PDF
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
          <p className="text-xs text-[#806F63]">Collected Revenue</p>
          <p className="mt-1 font-display text-3xl font-semibold">
            {formatINR(analytics.collected)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
          <p className="text-xs text-[#806F63]">Outstanding Balances</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#7B2D26]">
            {formatINR(analytics.outstanding)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
          <p className="text-xs text-[#806F63]">Staff Commissions</p>
          <p className="mt-1 font-display text-3xl font-semibold">
            {formatINR(analytics.totalCommissions)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5">
          <p className="text-xs text-[#806F63]">Total Expenses</p>
          <p className="mt-1 font-display text-3xl font-semibold">
            {formatINR(analytics.totalExpenses)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs">
          <h3 className="font-display text-xl font-semibold">
            Service &amp; Product Revenue
          </h3>
          <div className="mt-3 space-y-2">
            {analytics.byService.map(([name, val]) => (
              <div key={name} className="flex justify-between rounded-xl bg-[#F7F1E8] px-3 py-2">
                <span>{name}</span>
                <span className="font-bold">{formatINR(val)}</span>
              </div>
            ))}
          </div>
          <h4 className="mt-5 font-display text-lg font-semibold">
            Payment Method Breakdown &amp; Refunds
          </h4>
          <div className="mt-2 space-y-1.5">
            {analytics.byMethod.map(([m, val]) => (
              <div key={m} className="flex justify-between">
                <span>{m}</span>
                <span className="font-semibold">{formatINR(val)}</span>
              </div>
            ))}
            <div className="flex justify-between text-[#7B2D26]">
              <span>Refunded Invoices ({analytics.refundCount})</span>
              <span>{formatINR(analytics.refundTotal)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs">
          <h3 className="font-display text-xl font-semibold">
            Staff Sales &amp; Commission Report
          </h3>
          <div className="mt-3 space-y-2">
            {analytics.byStaff.length === 0 ? (
              <p className="text-[#806F63]">No completed service commissions yet.</p>
            ) : (
              analytics.byStaff.map(([name, info]) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-xl bg-[#F7F1E8] px-3 py-2.5"
                >
                  <div>
                    <p className="font-bold">{name}</p>
                    <p className="text-[11px] text-[#806F63]">
                      Eligible Sales: {formatINR(info.sales)}
                    </p>
                  </div>
                  <span className="font-bold text-[#3B2A24]">
                    Earned: {formatINR(info.commission)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Expense Management */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleAddExpense}
          className="space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs lg:col-span-4"
        >
          <h3 className="font-display text-xl font-semibold">Record Expense</h3>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Expense Title *"
            className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              required
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
            />
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
            />
          </div>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes / Invoice ref"
            className="w-full rounded-xl border border-[#E5D9CA] bg-[#F7F1E8] px-3 py-2"
          />
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#3B2A24] py-2.5 font-semibold text-[#F7F1E8] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Expense
          </button>
        </form>

        <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 text-xs lg:col-span-8">
          <h3 className="font-display text-xl font-semibold">Expense Ledger</h3>
          <div className="mt-3 space-y-2">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between rounded-xl bg-[#F7F1E8] px-4 py-2.5"
              >
                <div>
                  <p className="font-bold">
                    {exp.title}{" "}
                    <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-medium">
                      {exp.category}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#806F63]">
                    {exp.expenseDate} {exp.notes ? `· ${exp.notes}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold">{formatINR(exp.amount)}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(exp.id)}
                    className="text-[#7B2D26] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
