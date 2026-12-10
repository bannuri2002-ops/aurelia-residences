"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { sendBooking } from "@/lib/api";
import { PROJECT, levelName } from "@/lib/project";
import { useStore } from "@/lib/store";

type Fields = { name: string; email: string; phone: string; preferredDate: string; message: string; company: string };
type Errors = Partial<Record<keyof Fields, string>>;

const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "Please enter a valid email.";
  if (!/^[+0-9 ()\-.]{7,25}$/.test(f.phone.trim())) e.phone = "Please enter a valid phone number.";
  if (!f.preferredDate) e.preferredDate = "Please pick a date.";
  else if (f.preferredDate < today()) e.preferredDate = "Please choose today or a later date.";
  if (f.message.length > 1000) e.message = "Please keep the message under 1000 characters.";
  return e;
}

export function BookingModal() {
  const { open, unit } = useStore((s) => s.booking);
  const close = useStore((s) => s.closeBooking);
  const [fields, setFields] = useState<Fields>({ name: "", email: "", phone: "", preferredDate: "", message: "", company: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [serverError, setServerError] = useState("");
  const [includeUnit, setIncludeUnit] = useState(true);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setState("idle");
    setServerError("");
    setErrors({});
    setIncludeUnit(true);
    const t = setTimeout(() => first.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (!open) return null;

  const set = (k: keyof Fields) => (e: { target: { value: string } }) => {
    setFields((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v = validate(fields);
    setErrors(v);
    if (Object.keys(v).length) return;
    setState("sending");
    setServerError("");
    const u = includeUnit ? unit : null;
    const res = await sendBooking({
      name: fields.name.trim(),
      email: fields.email.trim(),
      phone: fields.phone.trim(),
      preferredDate: fields.preferredDate,
      message: fields.message.trim() || undefined,
      company: fields.company || undefined,
      ...(u ? { tower: u.tower, level: u.level, unit: u.id, unitType: u.type.label } : {}),
    });
    if (res.ok) {
      setState("sent");
      setFields((f) => ({ ...f, message: "", preferredDate: "" }));
    } else {
      setState("error");
      setServerError(res.error || "Something went wrong.");
      if (res.field && res.field in fields) setErrors({ [res.field]: res.error });
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <aside className="modal-aside">
          <span className="eyebrow">Sales gallery</span>
          <h3>{PROJECT.name}</h3>
          <p>{PROJECT.location}</p>
          <ul>
            <li><span>Phone</span>+1 (201) 555-0148</li>
            <li><span>Email</span>sales@aurelia-residences.example</li>
            <li><span>Hours</span>Mon–Sat, 10:00–18:00</li>
          </ul>
          <p className="fineprint">Viewings take about 45 minutes and include the show apartment on Level 12.</p>
        </aside>
        <div className="modal-main">
          <button className="modal-close" onClick={close} aria-label="Close">×</button>
          {state === "sent" ? (
            <div className="sent">
              <div className="sent-mark">✓</div>
              <h2 id="booking-title">Request received</h2>
              <p>Thank you, {fields.name.split(" ")[0]}. We&apos;ve emailed our sales team and sent a confirmation to <b>{fields.email}</b>. We&apos;ll call you within one working day to confirm the time.</p>
              <button className="btn btn-gold" onClick={close}>Back to the residences</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h2 id="booking-title">Book a viewing</h2>
              {unit && (
                <label className={`unit-chip ${includeUnit ? "" : "off"}`}>
                  <input type="checkbox" checked={includeUnit} onChange={(e) => setIncludeUnit(e.target.checked)} />
                  <span>
                    {unit.id} · {unit.type.label} · Tower {unit.tower}, {levelName(unit.level)}
                  </span>
                </label>
              )}
              <div className="grid2">
                <Field label="Full name" error={errors.name}>
                  <input ref={first} value={fields.name} onChange={set("name")} autoComplete="name" />
                </Field>
                <Field label="Email" error={errors.email}>
                  <input type="email" value={fields.email} onChange={set("email")} autoComplete="email" />
                </Field>
                <Field label="Phone" error={errors.phone}>
                  <input type="tel" value={fields.phone} onChange={set("phone")} autoComplete="tel" placeholder="+1 201 555 0100" />
                </Field>
                <Field label="Preferred date" error={errors.preferredDate}>
                  <input type="date" min={today()} value={fields.preferredDate} onChange={set("preferredDate")} />
                </Field>
              </div>
              <Field label="Message (optional)" error={errors.message}>
                <textarea rows={3} value={fields.message} onChange={set("message")} placeholder="Anything we should know? Preferred time, budget, questions…" />
              </Field>
              {/* honeypot, hidden from people */}
              <input className="hp" tabIndex={-1} autoComplete="off" value={fields.company} onChange={set("company")} aria-hidden="true" />
              {state === "error" && <p className="form-error" role="alert">{serverError}</p>}
              <button className="btn btn-gold wide" disabled={state === "sending"}>
                {state === "sending" ? "Sending…" : "Request viewing"}
              </button>
              <p className="fineprint">We only use your details to arrange this viewing.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className={`field ${error ? "has-error" : ""}`}>
      <span>{label}</span>
      {children}
      {error && <em>{error}</em>}
    </label>
  );
}
