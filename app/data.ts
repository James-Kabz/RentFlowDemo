export type Property = { id: string; name: string; location: string };
export type Unit = { id: string; property: string; name: string; type: string; rent: number; maintenance?: boolean };
export type Installment = { due: string; amount: number };
export type Lease = { id: string; unit: string; tenant: string; email: string; rent: number; start: string; end?: string; plan?: { month: string; items: Installment[] } };
export type ChargeKind = "Rent" | "Utilities" | "Deposit" | "Parking" | "Service charge";
export type Charge = { id: string; lease: string; month: string; type: ChargeKind; amount: number; due: string; note?: string };
export type PaymentState = "Confirmed" | "Pending" | "Failed" | "Reversed";
export type PaymentMethod = "M-Pesa" | "Bank transfer";
export type Allocation = { charge: string; amount: number };
export type Payment = { id: string; lease?: string; amount: number; date: string; payer: string; method: PaymentMethod; state: PaymentState; settled?: boolean; target?: string; allocations: Allocation[] };
export type Workspace = { id: string; name: string; properties: Property[]; units: Unit[]; leases: Lease[]; charges: Charge[]; payments: Payment[]; activity: string[]; settings: { dueDay: number; method: PaymentMethod; account: string; allocation: "Oldest first" | "Selected charge"; reminders: boolean; plan: "Starter" | "Portfolio" } };

export const demoDate = "2026-12-08";
export const demoMonth = "2026-12";
export const kinds: ChargeKind[] = ["Rent", "Utilities", "Deposit", "Parking", "Service charge"];
export const months = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", demoMonth];
export const money = (n: number) => `KES ${n.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;
export const number = (n: number) => n.toLocaleString("en-KE");
export const dateLabel = (value: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(value.length === 7 ? value + "-01" : value));
export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
export const initials = (value: string) => value.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();

export function paid(w: Workspace, chargeId: string, by?: string) {
  return w.payments.filter(p => p.state === "Confirmed" && (!by || p.date <= by)).flatMap(p => p.allocations).filter(a => a.charge === chargeId).reduce((sum, a) => sum + a.amount, 0);
}

export function balance(w: Workspace, c: Charge) {
  return Math.max(0, c.amount - paid(w, c.id));
}

export function dueDate(w: Workspace, c: Charge) {
  const plan = w.leases.find(l => l.id === c.lease)?.plan;
  return c.type === "Rent" && plan?.month === c.month ? plan.items.at(-1)?.due ?? c.due : c.due;
}

export function overdue(w: Workspace, c: Charge) {
  if (!balance(w, c)) return 0;
  const plan = w.leases.find(l => l.id === c.lease)?.plan;
  if (c.type === "Rent" && plan?.month === c.month) {
    const due = plan.items.filter(i => i.due < demoDate).reduce((sum, i) => sum + i.amount, 0);
    return Math.max(0, due - paid(w, c.id));
  }
  return c.due < demoDate ? balance(w, c) : 0;
}

export function chargeStatus(w: Workspace, c: Charge) {
  if (!balance(w, c)) return "Paid";
  if (overdue(w, c)) return "Overdue";
  return paid(w, c.id) ? "Part paid" : "Unpaid";
}

export function leaseCredit(w: Workspace, lease: string) {
  return w.payments.filter(p => p.lease === lease && p.state === "Confirmed").reduce((sum, p) => sum + p.amount - p.allocations.reduce((subtotal, a) => subtotal + a.amount, 0), 0);
}

export function allocate(w: Workspace, p: Payment, lease: string, selected?: string) {
  const open = w.charges.filter(c => c.lease === lease && balance(w, c) > 0).sort((a, b) => a.due.localeCompare(b.due));
  const charges = selected ? open.filter(c => c.id === selected) : open;
  let remaining = p.amount;
  const allocations: Allocation[] = [];
  for (const charge of charges) {
    const amount = Math.min(remaining, balance(w, charge));
    if (!amount) break;
    allocations.push({ charge: charge.id, amount });
    remaining -= amount;
  }
  return { ...p, lease, allocations };
}

export function applyCredit(w: Workspace, charge: Charge) {
  let remaining = balance(w, charge);
  return w.payments.map(payment => {
    if (!remaining || payment.state !== "Confirmed" || payment.lease !== charge.lease) return payment;
    const free = payment.amount - payment.allocations.reduce((sum, allocation) => sum + allocation.amount, 0);
    const amount = Math.min(free, remaining);
    remaining -= amount;
    return amount ? { ...payment, allocations: [...payment.allocations, { charge: charge.id, amount }] } : payment;
  });
}

export function newRent(w: Workspace, lease: Lease, month: string, prorate = false): Charge {
  const days = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
  const firstDay = lease.start.startsWith(month) ? Number(lease.start.slice(-2)) : 1;
  const lastDay = lease.end?.startsWith(month) ? Number(lease.end.slice(-2)) : days;
  const due = String(Math.max(w.settings.dueDay, firstDay)).padStart(2, "0");
  return {
    id: uid("INV"), lease: lease.id, month, type: "Rent",
    amount: prorate ? Math.round(lease.rent * (lastDay - firstDay + 1) / days) : lease.rent,
    due: `${month}-${due}`,
  };
}

const properties: Property[] = [
  { id: "acacia", name: "Acacia Heights", location: "Kilimani, Nairobi" },
  { id: "ridge", name: "Westlands Ridge", location: "Westlands, Nairobi" },
  { id: "palm", name: "Palm Court", location: "Lavington, Nairobi" },
];
const units: Unit[] = [
  { id: "u1", property: "acacia", name: "B-04", type: "2 bedroom", rent: 35000 },
  { id: "u2", property: "acacia", name: "A-02", type: "1 bedroom", rent: 24000 },
  { id: "u3", property: "acacia", name: "C-07", type: "Studio", rent: 18500 },
  { id: "u4", property: "acacia", name: "B-09", type: "2 bedroom", rent: 37000 },
  { id: "u5", property: "ridge", name: "W-12", type: "2 bedroom", rent: 42500 },
  { id: "u6", property: "ridge", name: "W-15", type: "3 bedroom", rent: 57000 },
  { id: "u7", property: "ridge", name: "W-03", type: "1 bedroom", rent: 29000 },
  { id: "u8", property: "palm", name: "P-06", type: "2 bedroom", rent: 39000 },
  { id: "u9", property: "palm", name: "P-02", type: "Studio", rent: 21000 },
  { id: "u10", property: "palm", name: "P-05", type: "1 bedroom", rent: 28500 },
  { id: "u11", property: "palm", name: "P-04", type: "2 bedroom", rent: 38500 },
  { id: "u12", property: "ridge", name: "W-08", type: "Studio", rent: 20000, maintenance: true },
];
const names = ["Amara Mwangi", "Brian Otieno", "Njeri Kamau", "Victor Kiptoo", "Faith Wanjiru", "Daniel Kimani", "Grace Achieng", "Samuel Njoroge", "Lydia Chebet", "Amina Hassan"];
const leases: Lease[] = names.map((tenant, i) => ({ id: `RF-${String(1001 + i)}`, unit: units[i].id, tenant, email: tenant.toLowerCase().replace(" ", ".") + "@example.test", rent: units[i].rent, start: "2026-07-01" }));
const settings: Workspace["settings"] = { dueDay: 5, method: "M-Pesa", account: "Demo collection account", allocation: "Selected charge", reminders: true, plan: "Portfolio" };

export function seed(): Workspace[] {
  const charges = months.flatMap((month, m) => leases.map((lease, i): Charge => ({
    id: `INV-${m + 1}${i + 1}`, lease: lease.id, month, type: "Rent", amount: lease.rent,
    due: `${month}-${month === demoMonth && [0, 5, 9].includes(i) ? "10" : "05"}`,
  })));
  const payments = charges.flatMap((charge, j): Payment[] => {
    const i = j % leases.length;
    const payer = leases[i].tenant;
    const m = Math.floor(j / leases.length);
    const make = (amount: number, day: string, n: string, method: PaymentMethod = "M-Pesa"): Payment => ({
      id: `RF-P${m + 1}${i + 1}${n}`, lease: charge.lease, amount, date: `${charge.month}-${day}`, payer, method, state: "Confirmed", settled: charge.month !== demoMonth || day < "07", allocations: [{ charge: charge.id, amount }],
    });
    if (charge.month !== demoMonth) {
      const missed = [[0, 3, 7], [2, 4], [0, 1, 8], [1, 6], [6]][m];
      return [make(missed.includes(i) ? Math.round(charge.amount * 0.52 / 500) * 500 : charge.amount, i % 2 ? "04" : "06", "A")];
    }
    if (i === 0) return [make(10000, "01", "A"), make(8000, "07", "B")];
    const portions = [0, 24000, 18500, 22000, 42500, 0, 19000, 39000, 21000, 15000];
    return portions[i] ? [make(portions[i], ["02", "08", "06", "04", "06", "07", "06", "07", "04", "07"][i], "A", i === 4 ? "Bank transfer" : "M-Pesa")] : [];
  });
  charges.push({ id: "INV-UTIL", lease: leases[0].id, month: demoMonth, type: "Utilities", due: "2026-12-15", amount: 2200, note: "November water bill" });
  payments.push(
    { id: "RF-UN240", amount: 6500, date: demoDate, payer: "Unidentified payer", method: "Bank transfer", state: "Confirmed", settled: true, allocations: [] },
    { id: "RF-PEND45", lease: leases[3].id, amount: 10000, date: demoDate, payer: leases[3].tenant, method: "M-Pesa", state: "Pending", allocations: [] },
  );
  const main: Workspace = { id: "urban", name: "Urban Living", properties, units, leases, charges, payments, activity: [], settings };
  const secondUnit: Unit = { id: "s1", name: "S-01", property: "hill", type: "1 bedroom", rent: 26000 };
  const secondLease: Lease = { id: "RF-2001", unit: secondUnit.id, tenant: "Joy Muthoni", email: "joy@example.test", rent: 26000, start: "2026-11-01" };
  return [main, { id: "heritage", name: "Heritage Homes", properties: [{ id: "hill", name: "Hillview Apartments", location: "Ngong, Kajiado" }], units: [secondUnit], leases: [secondLease], charges: [{ id: "INV-H1", lease: secondLease.id, month: demoMonth, type: "Rent", amount: secondLease.rent, due: "2026-12-05" }], payments: [], activity: [], settings: { ...settings, plan: "Starter" } }];
}

export function unitFor(w: Workspace, leaseId?: string) {
  const lease = w.leases.find(l => l.id === leaseId);
  const unit = w.units.find(u => u.id === lease?.unit);
  const property = w.properties.find(p => p.id === unit?.property);
  return { lease, unit, property };
}

export function activeLease(w: Workspace, unit: string) {
  return w.leases.find(l => l.unit === unit && l.start <= demoDate && (!l.end || l.end >= demoDate));
}

export function download(name: string, body: string, contentType: string) {
  const url = URL.createObjectURL(new Blob([body], { type: contentType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function csv(name: string, rows: (string | number)[][]) {
  const safeCell = (value: string | number) => {
    const text = typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? "'" + value : String(value);
    return '"' + text.replaceAll('"', '""') + '"';
  };
  download(name + ".csv", rows.map(row => row.map(safeCell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
}

export function receipt(w: Workspace, p: Payment) {
  const { lease, unit, property } = unitFor(w, p.lease);
  const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const rows = [
    ["Reference", p.id], ["Date", dateLabel(p.date)], ["Paid by", p.payer], ["Tenant", lease?.tenant ?? "Unassigned"],
    ["Property and unit", [property?.name, unit?.name].filter(Boolean).join(" · ") || "Unassigned"], ["Method", p.method], ["Amount", money(p.amount)],
    ...p.allocations.map(a => { const c = w.charges.find(charge => charge.id === a.charge); return [c ? `${dateLabel(c.month, { month: "long", year: "numeric" })} ${c.type.toLowerCase()}` : a.charge, money(a.amount)]; }),
  ];
  download(`${p.id}-receipt.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Receipt ${escape(p.id)}</title><style>body{font:16px system-ui;color:#201b37;margin:4rem auto;max-width:42rem;padding:1rem}header{border-bottom:2px solid #6946dc}dl{display:grid;grid-template-columns:1fr 1fr;gap:12px}dd{margin:0;font-weight:600}</style><header><p>Rentflow · ${escape(w.name)}</p><h1>Payment receipt</h1><p>Simulated payment · demo only</p></header><dl>${rows.map(([key, value]) => `<dt>${escape(key)}</dt><dd>${escape(value)}</dd>`).join("")}</dl></html>`, "text/html;charset=utf-8");
}
