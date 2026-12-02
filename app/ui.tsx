"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Building2, ChevronDown, X } from "lucide-react";
import { initials } from "./data";

export function Badge({ value }: { value: string }) {
  const tone = ["Paid", "Confirmed", "Occupied", "Settled", "Active"].includes(value) ? "green"
    : ["Overdue", "Failed", "Reversed"].includes(value) ? "red"
    : ["Pending", "Part paid", "Unmatched", "Awaiting settlement", "Maintenance"].includes(value) ? "amber"
    : ["Available", "Scheduled", "Portfolio"].includes(value) ? "purple" : "gray";
  return <span className={`badge ${tone}`}><i />{value}</span>;
}

export function Avatar({ name, index = 0, box = false }: { name: string; index?: number; box?: boolean }) {
  return <span aria-hidden="true" className={`avatar tone-${index % 5}${box ? " box" : ""}`}>{initials(name)}</span>;
}

export function Select({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <span className="selectWrap"><select {...props}>{children}</select><ChevronDown size={15} aria-hidden="true" /></span>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><span className="emptyIcon"><Building2 size={20} /></span><strong>{title}</strong>{children && <p>{children}</p>}</div>;
}

export function Modal({ title, description, onClose, children }: { title: string; description?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);
  return <dialog ref={ref} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="modalInner">
      <header className="modalHead"><div><h2 id={titleId}>{title}</h2>{description && <p>{description}</p>}</div><button className="iconBtn" onClick={onClose} aria-label="Close dialog"><X size={20} /></button></header>
      {children}
    </div>
  </dialog>;
}
