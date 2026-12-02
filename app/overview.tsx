"use client";

import { CalendarDays, ChartNoAxesColumnIncreasing, CircleAlert, Download, House, Plus, ReceiptText, Wallet } from "lucide-react";
import { Avatar, Badge, Empty, Select } from "./ui";
import { activeLease, balance, chargeStatus, csv, dateLabel, money, overdue, paid, unitFor, type Payment, type Workspace } from "./data";

export const compact = (n: number) => Intl.NumberFormat("en-KE", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const monthName = (m: string) => dateLabel(m, { month: "long", year: "numeric" });

export function PaymentsTable({ workspace: w, payments, onPayment }: { workspace: Workspace; payments: Payment[]; onPayment: (p: Payment) => void }) {
  if (!payments.length) return <Empty title="No payments to show">Payments appear here as they come in.</Empty>;
  return <div className="tableScroll"><table><thead><tr><th>Tenant / payer</th><th>Unit</th><th>Method</th><th>Date</th><th>Status</th><th className="alignRight">Amount</th></tr></thead>
    <tbody>{payments.map((p, i) => {
      const { lease, unit } = unitFor(w, p.lease);
      const name = lease?.tenant ?? p.payer;
      return <tr key={p.id}><td><button className="person tableLink" onClick={() => onPayment(p)}><Avatar name={name} index={i} /><span><b>{name}</b><small>{p.id}</small></span></button></td><td>{unit?.name ?? "Unassigned"}</td><td>{p.method}</td><td>{dateLabel(p.date, { month: "short", day: "numeric" })}</td><td><Badge value={p.state === "Confirmed" && !p.lease ? "Unmatched" : p.state} /></td><td className="alignRight amount">{money(p.amount)}</td></tr>;
    })}</tbody></table></div>;
}

export function Overview({ workspace: w, month, setMonth, onPayment, onAssign, go }: {
  workspace: Workspace; month: string; setMonth: (m: string) => void; onPayment: (p: Payment) => void; onAssign: () => void; go: (section: string) => void;
}) {
  const charges = w.charges.filter(c => c.month === month && c.type === "Rent");
  const expected = charges.reduce((sum, c) => sum + c.amount, 0);
  const collected = charges.reduce((sum, c) => sum + paid(w, c.id), 0);
  const remaining = charges.reduce((sum, c) => sum + balance(w, c), 0);
  const arrears = charges.reduce((sum, c) => sum + overdue(w, c), 0);
  const occupied = w.units.filter(u => activeLease(w, u.id)).length;
  const rate = expected ? Math.round(100 * collected / expected) : 0;
  const periods = [...new Set([...w.charges.map(c => c.month), month])].filter(m => m <= month).sort().slice(-6);
  const history = periods.map(date => {
    const rent = w.charges.filter(c => c.month === date && c.type === "Rent");
    return { month: date, billed: rent.reduce((sum, c) => sum + c.amount, 0), paid: rent.reduce((sum, c) => sum + paid(w, c.id), 0) };
  });
  const scale = Math.max(100000, Math.ceil(Math.max(0, ...history.map(m => m.billed)) / 100000) * 100000);
  const statuses = [
    { name: "Paid in full", value: charges.filter(c => chargeStatus(w, c) === "Paid").length, color: "full" },
    { name: "Part paid", value: charges.filter(c => chargeStatus(w, c) === "Part paid").length, color: "partial" },
    { name: "Overdue", value: charges.filter(c => chargeStatus(w, c) === "Overdue").length, color: "late" },
    { name: "Unpaid", value: charges.filter(c => chargeStatus(w, c) === "Unpaid").length, color: "open" },
  ];
  const recent = w.payments.filter(p => p.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const metrics = [
    { label: "Rent billed", value: expected, icon: ReceiptText, tone: "violet", hint: `${charges.length} rent invoices` },
    { label: "Collected", value: collected, icon: Wallet, tone: "mint", hint: `${rate}% of rent billed` },
    { label: "Outstanding", value: remaining, icon: ChartNoAxesColumnIncreasing, tone: "gold", hint: "Remaining rent balance" },
    { label: "Overdue", value: arrears, icon: CircleAlert, tone: "rose", hint: `${statuses[2].value} ${statuses[2].value === 1 ? "lease needs" : "leases need"} follow-up` },
  ];
  function exportRent() {
    csv("rentflow-rent-" + month, [["Tenant", "Property", "Unit", "Billed", "Paid", "Balance", "Overdue"], ...charges.map(c => {
      const { lease, property, unit } = unitFor(w, c.lease);
      return [lease?.tenant ?? "", property?.name ?? "", unit?.name ?? "", c.amount, paid(w, c.id), balance(w, c), overdue(w, c)];
    })]);
  }
  return <>
    <div className="pageHead">
      <div><h1>Collections overview</h1><p>Track rent, payment progress, and occupancy across your portfolio.</p></div>
      <div className="headActions"><div className="period"><CalendarDays size={16} /><Select aria-label="Reporting month" value={month} onChange={e => setMonth(e.target.value)}>{[...new Set([...w.charges.map(c => c.month), month])].sort().reverse().map(m => <option key={m} value={m}>{monthName(m)}</option>)}</Select></div><button className="btn secondary" onClick={exportRent}><Download size={16} /> Export</button></div>
    </div>
    <section className="hero" aria-label="Portfolio summary">
      <div className="heroArt" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      <div className="heroCopy">
        <div className="heroDate"><span />{monthName(month)} collections</div>
        <h2>Your portfolio, at a glance.</h2>
        <p>{w.properties.length} {w.properties.length === 1 ? "property" : "properties"} <span>·</span> {w.units.length} {w.units.length === 1 ? "unit" : "units"} <span>·</span> {occupied} occupied</p>
      </div>
      <button className="btn heroButton" onClick={onAssign}><Plus size={18} /> Assign tenant</button>
    </section>
    <section aria-label="Rent totals" className="metricGrid">{metrics.map(({ label, value, icon: Icon, tone, hint }) =>
      <article className="metric card" key={label}><div className="metricTop"><span className={`metricIcon ${tone}`}><Icon size={18} strokeWidth={1.8} /></span><h2>{label}</h2></div><div className="metricValue"><span>KES</span> {value.toLocaleString("en-KE")}</div><p>{hint}</p></article>)}
    </section>
    <div className="overviewGrid">
      <section className="card chartCard">
        <div className="cardHead"><div><h2>Collection trend</h2><p>Billed rent and confirmed payments by month</p></div><span className="flatTag">{history.length} {history.length === 1 ? "month" : "months"}</span></div>
        <div className="chartLegend"><span><i className="legendPaid" /> Collected</span><span><i className="legendBilled" /> Billed</span></div>
        <div className="chart" role="img" aria-label={history.map(m => `${monthName(m.month)} billed ${money(m.billed)}, collected ${money(m.paid)}`).join(". ")}>
          <div className="chartAxis" aria-hidden="true">{[1, .75, .5, .25, 0].map(p => <span key={p}>{compact(scale * p)}</span>)}</div>
          <div className="chartGraph" aria-hidden="true">
            <div className="chartLines"><i /><i /><i /><i /><i /></div>
            {history.map(m => <div className="barGroup" key={m.month}><div className="barPair" title={`${monthName(m.month)} · ${money(m.paid)} collected of ${money(m.billed)} billed`}><i style={{ height: `${100 * m.paid / scale}%` }} className="barPaid" /><i style={{ height: `${100 * m.billed / scale}%` }} className="barBilled" /></div><span>{dateLabel(m.month, { month: "short" })}</span></div>)}
          </div>
        </div>
      </section>
      <section className="card progressCard">
        <div className="cardHead"><div><h2>Rent status</h2><p>{monthName(month)} lease balances</p></div><span className="metricIcon violet"><House size={17} /></span></div>
        <div className="statusBar" aria-hidden="true">{statuses.filter(s => s.value).map(s => <i className={s.color} key={s.name} style={{ flex: s.value }} />)}</div>
        <ul className="statusList">{statuses.map(s => <li key={s.name}><i className={s.color} /><span>{s.name}</span><strong>{s.value}</strong></li>)}</ul>
        <button className="textButton" onClick={() => go("invoices")}>View rent ledger</button>
      </section>
    </div>
    <section className="card recent">
      <div className="cardHead"><div><h2>Recent payments</h2><p>Latest digital transactions for {monthName(month)}</p></div><button className="btn secondary" onClick={() => go("payments")}>View all payments</button></div>
      <PaymentsTable workspace={w} payments={recent} onPayment={onPayment} />
    </section>
  </>;
}
