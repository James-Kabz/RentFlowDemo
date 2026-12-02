"use client";

import { useState } from "react";
import { Building2, CalendarDays, CircleAlert, CreditCard, Download, FileText, KeyRound, Link2, MapPin, Plus, Search, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { PaymentsTable } from "./overview";
import { Avatar, Badge, Empty, Field, Select } from "./ui";
import { activeLease, balance, chargeStatus, csv, dateLabel, demoDate, demoMonth, dueDate, leaseCredit, money, newRent, overdue, paid, unitFor, type Charge, type Lease, type Payment, type Workspace } from "./data";

export type Action = { kind: "assign" | "property" | "unit" | "charge" | "plan" | "lease" | "payment" | "pay" | "remind" | "search" | "reset"; id?: string };
export type Update = (fn: (w: Workspace) => Workspace, message: string, log?: boolean) => void;

export function Head({ title, copy, children }: { title: string; copy: string; children?: React.ReactNode }) {
  return <div className="pageHead"><div><h1>{title}</h1><p>{copy}</p></div>{children && <div className="headActions">{children}</div>}</div>;
}

function Filter({ value, set, label }: { value: string; set: (s: string) => void; label: string }) {
  return <label className="filter"><Search size={16} /><input aria-label={label} placeholder={label} value={value} onChange={e => set(e.target.value)} /></label>;
}

function includes(query: string, ...values: (string | undefined)[]) {
  return values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
}

function monthName(month: string) {
  return dateLabel(month, { month: "long", year: "numeric" });
}

export function WorkspaceScreen({ workspace: w, section, open, change, go }: { workspace: Workspace; section: string; open: (a: Action) => void; change: Update; go: (section: string) => void }) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const [period, setPeriod] = useState(demoMonth);

  if (section === "properties") return <>
    <Head title="Properties" copy="Organize the buildings and addresses in this workspace."><button className="btn primary" onClick={() => open({ kind: "property" })}><Plus size={17} /> Add property</button></Head>
    <div className="propertyGrid">{w.properties.map((p, i) => {
      const units = w.units.filter(u => u.property === p.id);
      const occupied = units.filter(u => activeLease(w, u.id)).length;
      return <article className="card propertyCard" key={p.id}><Avatar name={p.name} index={i} box /><h2>{p.name}</h2><p><MapPin size={15} /> {p.location}</p><div className="propertyFoot"><span>{units.length} {units.length === 1 ? "unit" : "units"} · {occupied} occupied</span><button className="textButton" onClick={() => go("units:" + p.id)}>View units</button></div></article>;
    })}</div>
    {!w.properties.length && <div className="card"><Empty title="No properties yet">Add a property to start organizing your units.</Empty></div>}
  </>;

  if (section.startsWith("units")) {
    const propertyId = section.split(":")[1] || scope;
    const units = w.units.filter(u => (propertyId === "all" || u.property === propertyId) && includes(query, u.name, u.type, w.properties.find(p => p.id === u.property)?.name));
    return <>
      <Head title="Units" copy="Manage studios, bedrooms, and other rentable spaces."><button className="btn secondary" onClick={() => open({ kind: "assign" })}><KeyRound size={16} /> Assign tenant</button><button className="btn primary" onClick={() => open({ kind: "unit" })}><Plus size={17} /> Add unit</button></Head>
      <section className="card"><div className="tableToolbar"><Filter value={query} set={setQuery} label="Search units" /><Select aria-label="Filter by property" value={propertyId} onChange={e => { setScope(e.target.value); if (section.includes(":")) go(e.target.value === "all" ? "units" : "units:" + e.target.value); }}><option value="all">All properties</option>{w.properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
      {units.length ? <div className="tableScroll"><table><thead><tr><th>Unit</th><th>Property</th><th>Type</th><th>Tenant</th><th>Monthly rent</th><th>Status</th><th>Action</th></tr></thead><tbody>{units.map(u => {
        const lease = activeLease(w, u.id);
        return <tr key={u.id}><td className="amount">{u.name}</td><td>{w.properties.find(p => p.id === u.property)?.name}</td><td>{u.type}</td><td>{lease?.tenant ?? "—"}</td><td>{money(lease?.rent ?? u.rent)}</td><td><Badge value={lease ? "Occupied" : u.maintenance ? "Maintenance" : "Available"} /></td><td><button className="textButton" onClick={() => open(lease ? { kind: "lease", id: lease.id } : { kind: u.maintenance ? "unit" : "assign", id: u.id })}>{lease ? "View lease" : u.maintenance ? "Edit unit" : "Assign"}</button></td></tr>;
      })}</tbody></table></div> : <Empty title="No matching units">Try a different property or search.</Empty>}</section>
    </>;
  }

  if (section === "residents") {
    const leases = w.leases.filter(l => includes(query, l.tenant, l.email, unitFor(w, l.id).unit?.name)).filter(l => scope === "all" || (scope === "ended" ? !!l.end && l.end < demoDate : !l.end || l.end >= demoDate));
    return <>
      <Head title="Residents & leases" copy="Track who occupies each unit, their rent terms, and past leases."><button className="btn primary" onClick={() => open({ kind: "assign" })}><Plus size={17} /> Assign tenant</button></Head>
      <section className="card"><div className="tableToolbar"><Filter value={query} set={setQuery} label="Search residents" /><Select aria-label="Lease status" value={scope} onChange={e => setScope(e.target.value)}><option value="all">All leases</option><option value="active">Current and scheduled</option><option value="ended">Ended</option></Select></div>
      {leases.length ? <div className="tableScroll"><table><thead><tr><th>Resident</th><th>Property / unit</th><th>Reference</th><th>Monthly rent</th><th>Lease start</th><th>Status</th></tr></thead><tbody>{leases.map((l, i) => {
        const { unit, property } = unitFor(w, l.id);
        return <tr key={l.id}><td><button className="person tableLink" onClick={() => open({ kind: "lease", id: l.id })}><Avatar name={l.tenant} index={i} /><span><b>{l.tenant}</b><small>{l.email}</small></span></button></td><td>{property?.name} · {unit?.name}</td><td>{l.id}</td><td>{money(l.rent)}</td><td>{dateLabel(l.start)}</td><td><Badge value={l.start > demoDate ? "Scheduled" : l.end && l.end < demoDate ? "Ended" : "Active"} /></td></tr>;
      })}</tbody></table></div> : <Empty title="No matching residents">Try another search or assign a tenant.</Empty>}</section>
    </>;
  }

  if (section === "invoices") {
    const charges = w.charges.filter(c => c.month === period && (scope === "all" || scope === chargeStatus(w, c)) && includes(query, unitFor(w, c.lease).lease?.tenant, unitFor(w, c.lease).unit?.name, c.type));
    function runBilling() {
      const scheduled = w.leases.filter(l => l.start.slice(0, 7) <= period && (!l.end || l.end.slice(0, 7) >= period) && !w.charges.some(c => c.lease === l.id && c.type === "Rent" && c.month === period));
      if (!scheduled.length) return change(current => current, "Rent is already billed for eligible leases.", false);
      const invoices = scheduled.map(l => newRent(w, l, period, true));
      change(current => ({ ...current, charges: [...current.charges, ...invoices] }), `${invoices.length} rent ${invoices.length === 1 ? "invoice" : "invoices"} generated.`);
    }
    return <>
      <Head title="Rent ledger" copy="Review rent, deposits, and other itemized charges."><button className="btn secondary" onClick={runBilling}><CalendarDays size={17} /> Run monthly billing</button><button className="btn primary" onClick={() => open({ kind: "charge" })}><Plus size={17} /> Add charge</button></Head>
      <section className="card"><div className="tableToolbar"><Filter value={query} set={setQuery} label="Search charges" /><input type="month" aria-label="Billing month" required value={period} onChange={e => { if (e.target.value) setPeriod(e.target.value); }} /><Select aria-label="Rent status" value={scope} onChange={e => setScope(e.target.value)}><option value="all">All statuses</option>{["Paid", "Part paid", "Overdue", "Unpaid"].map(s => <option key={s}>{s}</option>)}</Select></div>
      {charges.length ? <div className="tableScroll"><table><thead><tr><th>Tenant / unit</th><th>Charge</th><th>Due</th><th>Billed</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead><tbody>{charges.map(c => {
        const { lease, unit } = unitFor(w, c.lease);
        return <tr key={c.id}><td><button className="tableLink" onClick={() => open({ kind: "lease", id: c.lease })}>{lease?.tenant} · {unit?.name}</button></td><td>{c.type}</td><td>{dateLabel(dueDate(w, c))}</td><td>{money(c.amount)}</td><td>{money(paid(w, c.id))}</td><td className="amount">{money(balance(w, c))}</td><td><Badge value={chargeStatus(w, c)} /></td></tr>;
      })}</tbody></table></div> : <Empty title="No matching charges">Run billing for this month or adjust the filters.</Empty>}</section>
    </>;
  }

  if (section === "payments" || section === "reconciliation") {
    const review = section === "reconciliation";
    const matches = (p: Payment) => includes(query, p.id, p.payer, unitFor(w, p.lease).lease?.tenant, unitFor(w, p.lease).unit?.name);
    const payments = w.payments.filter(p => matches(p) && (review ? p.state === "Pending" || (p.state === "Confirmed" && (!p.lease || !p.settled)) : scope === "all" || p.state === scope)).sort((a, b) => b.date.localeCompare(a.date));
    const toSettle = w.payments.filter(p => p.state === "Confirmed" && !p.settled).reduce((sum, p) => sum + p.amount, 0);
    return <>
      <Head title={review ? "Reconciliation" : "Payments"} copy={review ? "Match digital payments, confirm pending transactions, and track settlement." : "Review digital transactions, payment statuses, and receipts."}>{!review && <button className="btn secondary" onClick={() => csv("rentflow-payments", [["Reference", "Payer", "Method", "Date", "Status", "Amount", "Settled"], ...payments.map(p => [p.id, p.payer, p.method, p.date, p.state, p.amount, p.settled ? "Yes" : "No"] as const).map(row => [...row])])}><Download size={17} /> Export</button>}</Head>
      {review && <div className="miniGrid"><div className="card mini"><small>Unmatched</small><strong>{w.payments.filter(p => p.state === "Confirmed" && !p.lease).length}</strong></div><div className="card mini"><small>Pending</small><strong>{w.payments.filter(p => p.state === "Pending").length}</strong></div><div className="card mini"><small>Awaiting settlement</small><strong>{money(toSettle)}</strong></div></div>}
      <section className="card"><div className="tableToolbar"><Filter value={query} set={setQuery} label="Search payments" />{!review && <Select aria-label="Payment status" value={scope} onChange={e => setScope(e.target.value)}><option value="all">All statuses</option>{["Confirmed", "Pending", "Failed", "Reversed"].map(s => <option key={s}>{s}</option>)}</Select>}</div><PaymentsTable workspace={w} payments={payments} onPayment={p => open({ kind: "payment", id: p.id })} /></section>
    </>;
  }

  if (section === "reminders") {
    const late = w.charges.filter(c => c.type === "Rent" && overdue(w, c) > 0).sort((a, b) => b.month.localeCompare(a.month));
    return <>
      <Head title="Reminders" copy="Follow up with tenants on the balance that’s overdue."><button className="btn secondary" disabled={!w.settings.reminders || !late.length} onClick={() => {
        const tenants = new Set(late.map(c => c.lease)).size;
        change(current => current, `Recorded simulated reminders for ${tenants} ${tenants === 1 ? "lease" : "leases"}.`);
      }}>Run scheduled reminders</button></Head>
      <section className="card"><div className="cardHead"><div><h2>Overdue balances</h2><p>Reminders use the amount still due. Delivery is simulated.</p></div></div>
      {late.length ? <div className="tableScroll"><table><thead><tr><th>Tenant</th><th>Billing period</th><th>Overdue</th><th>Action</th></tr></thead><tbody>{late.map(c => <tr key={c.id}><td>{unitFor(w, c.lease).lease?.tenant}</td><td>{monthName(c.month)}</td><td className="amount">{money(overdue(w, c))}</td><td><button className="textButton" onClick={() => open({ kind: "remind", id: c.id })}>Preview reminder</button></td></tr>)}</tbody></table></div> : <Empty title="No overdue balances" />}</section>
    </>;
  }

  if (section === "reports") {
    const rent = w.charges.filter(c => c.month === period && c.type === "Rent");
    const results = w.properties.map(p => {
      const charges = rent.filter(c => unitFor(w, c.lease).unit?.property === p.id);
      return { name: p.name, billed: charges.reduce((n, c) => n + c.amount, 0), confirmed: charges.reduce((n, c) => n + paid(w, c.id), 0), onTime: charges.reduce((n, c) => n + paid(w, c.id, dueDate(w, c)), 0), overdue: charges.reduce((n, c) => n + overdue(w, c), 0) };
    });
    return <>
      <Head title="Reports" copy="Compare billed, collected, and overdue rent by property."><button className="btn secondary" onClick={() => csv("rentflow-report-" + period, [["Property", "Billed", "Confirmed", "Paid by deadline", "Overdue"], ...results.map(r => [r.name, r.billed, r.confirmed, r.onTime, r.overdue])])}><Download size={17} /> Export report</button></Head>
      <section className="card"><div className="tableToolbar"><input type="month" value={period} aria-label="Report month" onChange={e => { if (e.target.value) setPeriod(e.target.value); }} /></div><div className="tableScroll"><table><thead><tr><th>Property</th><th>Billed rent</th><th>Confirmed</th><th>Paid by final deadline</th><th>Overdue</th></tr></thead><tbody>{results.map(r => <tr key={r.name}><td className="amount">{r.name}</td><td>{money(r.billed)}</td><td>{money(r.confirmed)}</td><td>{money(r.onTime)}</td><td>{money(r.overdue)}</td></tr>)}</tbody></table></div></section>
    </>;
  }

  return <Settings key={w.id} workspace={w} change={change} reset={() => open({ kind: "reset" })} />;
}

function Settings({ workspace: w, change, reset }: { workspace: Workspace; change: Update; reset: () => void }) {
  const [name, setName] = useState(w.name);
  const [settings, setSettings] = useState(w.settings);
  return <>
    <Head title="Workspace settings" copy="Set default billing, cashless collections, and the sample subscription plan." />
    <form className="card settingsCard" onSubmit={e => { e.preventDefault(); if (!name.trim() || !settings.account.trim()) return; change(current => ({ ...current, name: name.trim(), settings: { ...settings, account: settings.account.trim() } }), "Workspace settings saved."); }}>
      <div className="cardHead"><div><h2>Organization & billing</h2><p>These settings apply inside this demo workspace.</p></div><Badge value={settings.plan} /></div>
      <div className="formGrid"><Field label="Workspace name"><input required value={name} onChange={e => setName(e.target.value)} /></Field><Field label="Default rent due day"><input required type="number" min="1" max="28" value={settings.dueDay || ""} onChange={e => setSettings({ ...settings, dueDay: Number(e.target.value) })} /></Field>
      <Field label="Digital payment method"><Select value={settings.method} onChange={e => setSettings({ ...settings, method: e.target.value as Workspace["settings"]["method"] })}><option>M-Pesa</option><option>Bank transfer</option></Select></Field>
      <Field label="Collection account label" hint="A sample name for display. Enter no bank or mobile money credentials."><input required value={settings.account} onChange={e => setSettings({ ...settings, account: e.target.value })} /></Field>
      <Field label="Payment allocation"><Select value={settings.allocation} onChange={e => setSettings({ ...settings, allocation: e.target.value as Workspace["settings"]["allocation"] })}><option>Selected charge</option><option>Oldest first</option></Select></Field>
      <Field label="Sample subscription plan"><Select value={settings.plan} onChange={e => setSettings({ ...settings, plan: e.target.value as Workspace["settings"]["plan"] })}><option>Starter</option><option>Portfolio</option></Select></Field>
      <label className="check"><input type="checkbox" checked={settings.reminders} onChange={e => setSettings({ ...settings, reminders: e.target.checked })} /> Include scheduled reminders in demo</label></div>
      <div className="settingsFoot"><button className="btn primary">Save settings</button><button className="btn secondary" type="button" onClick={reset}>Reset demo data</button></div>
    </form>
    <section className="card settingsCard audit"><div className="cardHead"><div><h2>Workspace activity</h2><p>Recent demo changes in this browser.</p></div><ShieldCheck size={20} /></div>{w.activity.length ? <ul>{w.activity.slice(0, 12).map((item, i) => <li key={i}>{item}</li>)}</ul> : <Empty title="No changes recorded" />}</section>
  </>;
}

export function copyPayLink(w: Workspace, lease: Lease) {
  const url = new URL(window.location.href);
  url.hash = `pay=${encodeURIComponent(w.id + "." + lease.id)}`;
  return navigator.clipboard.writeText(url.toString());
}

export function TenantScreen({ workspace: w, lease: l, guest, section, open, go, change }: { workspace: Workspace; lease: Lease; guest: boolean; section: string; open: (a: Action) => void; go: (section: string) => void; change: Update }) {
  const { property, unit } = unitFor(w, l.id);
  const charges = w.charges.filter(c => c.lease === l.id).sort((a, b) => b.month.localeCompare(a.month));
  const rent = charges.find(c => c.month === demoMonth && c.type === "Rent");
  const rest = rent ? balance(w, rent) : 0;
  const total = rent?.amount ?? 0;
  const paidRent = rent ? paid(w, rent.id) : 0;
  const older = charges.filter(c => c.month < demoMonth).reduce((sum, c) => sum + overdue(w, c), 0);
  const credit = leaseCredit(w, l.id);
  const openCharges = charges.filter(c => balance(w, c) > 0);

  if (guest) return <>
    <Head title="Contribute to rent" copy="Enter a portion to make a simulated digital payment for this lease." />
    <section className="card guestCard"><span className="metricIcon violet"><Building2 size={21} /></span><h2>{property?.name ?? "Rent payment"}</h2><p>Unit {unit?.name} · Reference {l.id}</p><div className="guestDue"><span>Rent balance</span><strong>{money(rest)}</strong></div>
    <button className="btn primary" disabled={!rent || !rest} onClick={() => open({ kind: "pay", id: rent?.id })}><Smartphone size={17} /> Make a demo payment</button></section>
  </>;

  if (section === "history") {
    const payments = w.payments.filter(p => p.lease === l.id).sort((a, b) => b.date.localeCompare(a.date));
    return <><Head title="Payment history" copy="See the status of your digital payments and download confirmed receipts." /><section className="card"><PaymentsTable workspace={w} payments={payments} onPayment={p => open({ kind: "payment", id: p.id })} /></section></>;
  }

  return <>
    <Head title="My rent" copy={`${property?.name ?? "My property"} · Unit ${unit?.name ?? "—"} · ${unit?.type ?? ""}`}><button className="btn secondary" onClick={() => copyPayLink(w, l).then(() => change(current => current, "Demo payment link copied.", false)).catch(() => change(current => current, "Couldn’t copy the payment link on this device.", false))}><Link2 size={17} /> Copy payment link</button></Head>
    <section className="hero tenantHero">
      <div className="heroArt" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="heroCopy"><div className="heroDate"><span />{monthName(demoMonth)} rent</div><h2>{money(rest)}</h2><p>{rent ? (rest ? `Remaining · Due ${dateLabel(dueDate(w, rent))}` : "Rent paid in full") : "No rent invoice this month"}</p></div>
      <button className="btn heroButton" disabled={!rent || !rest} onClick={() => open({ kind: "pay", id: rent?.id })}><Smartphone size={18} /> Pay a portion</button>
    </section>
    <div className="tenantGrid">
      <section className="card tenantProgress"><div className="cardHead"><div><h2>Rent progress</h2><p>Every confirmed portion lowers your balance.</p></div>{rent && <Badge value={chargeStatus(w, rent)} />}</div><div className="tenantProgressBody"><div className="tenantTrack" role="progressbar" aria-label="Current month rent paid" aria-valuemin={0} aria-valuemax={100} aria-valuenow={total ? Math.round(100 * paidRent / total) : 0}><i style={{ width: `${total ? 100 * paidRent / total : 0}%` }} /></div><div className="progressLabels"><span><b>{money(paidRent)}</b> paid</span><span>{money(total)} billed</span></div>{l.plan?.month === demoMonth && <ul className="planList">{l.plan.items.map((item, i) => <li key={i}><span>{dateLabel(item.due)}</span><b>{money(item.amount)}</b><Badge value={paidRent >= l.plan!.items.slice(0, i + 1).reduce((sum, part) => sum + part.amount, 0) ? "Paid" : item.due < demoDate ? "Overdue" : "Scheduled"} /></li>)}</ul>}</div></section>
      <section className="card tenantDetails"><div className="cardHead"><div><h2>Lease details</h2><p>Use this reference for contributions.</p></div><span className="metricIcon violet"><KeyRound size={18} /></span></div><div className="tenantFacts"><div><span>Payment reference</span><b>{l.id}</b></div><div><span>Other overdue balances</span><b>{money(older)}</b></div><div><span>Available credit</span><b>{money(credit)}</b></div></div></section>
    </div>
    <section className="card"><div className="cardHead"><div><h2>Open charges</h2><p>Rent and other lease charges.</p></div><button className="btn secondary" onClick={() => go("history")}><FileText size={16} /> Payment history</button></div>
    {openCharges.length ? <div className="tableScroll"><table><thead><tr><th>Charge</th><th>Period</th><th>Due date</th><th>Balance</th><th>Status</th><th>Action</th></tr></thead><tbody>{openCharges.map(c => <tr key={c.id}><td className="amount">{c.type}</td><td>{monthName(c.month)}</td><td>{dateLabel(dueDate(w, c))}</td><td>{money(balance(w, c))}</td><td><Badge value={chargeStatus(w, c)} /></td><td><button className="textButton" onClick={() => open({ kind: "pay", id: c.id })}>Pay charge</button></td></tr>)}</tbody></table></div> : <Empty title="No open charges" />}</section>
    {older > 0 && <div className="infoLine"><CircleAlert size={17} /> Earlier rent is listed separately so you can see which month each payment covers.</div>}
  </>;
}

export function PaymentSummary({ w, p }: { w: Workspace; p: Payment }) {
  const { lease, unit } = unitFor(w, p.lease);
  return <div className="paymentSummary"><div className="paymentTotal"><span className="metricIcon violet">{p.method === "M-Pesa" ? <Smartphone size={20} /> : <CreditCard size={20} />}</span><div><strong>{money(p.amount)}</strong><span>{p.id}</span></div><Badge value={p.state} /></div><dl><dt>Payer</dt><dd>{p.payer}</dd><dt>Lease</dt><dd>{lease ? `${lease.tenant} · ${unit?.name}` : "Unmatched"}</dd><dt>Method</dt><dd>{p.method}</dd><dt>Date</dt><dd>{dateLabel(p.date)}</dd>{p.state === "Confirmed" && <><dt>Settlement</dt><dd>{p.settled ? "Settled" : "Awaiting settlement"}</dd></>}</dl>
  {p.allocations.length > 0 && <ul className="allocations">{p.allocations.map((a, i) => {
    const c = w.charges.find(item => item.id === a.charge);
    return <li key={i}><Wallet size={15} /><span>{c ? `${monthName(c.month)} · ${c.type}` : a.charge}</span><b>{money(a.amount)}</b></li>;
  })}</ul>}</div>;
}
