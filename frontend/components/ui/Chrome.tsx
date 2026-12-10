"use client";
import { useEffect, useState } from "react";
import { PROJECT, levelName } from "@/lib/project";
import { useStore, type LightMode, type Step } from "@/lib/store";

export function TopBar() {
  const goTo = useStore((s) => s.goTo);
  const setPanel = useStore((s) => s.setPanel);
  const openBooking = useStore((s) => s.openBooking);
  const unit = useStore((s) => s.unit);
  const step = useStore((s) => s.step);
  return (
    <header className="topbar">
      <button className="brand" onClick={() => goTo("building")} aria-label={`${PROJECT.name} home`}>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 4 L34 36 H28 L20 16 L12 36 H6 Z" fill="currentColor" />
          <rect x="15" y="26" width="10" height="2.4" fill="currentColor" />
        </svg>
        <span>
          AURELIA<small>RESIDENCES</small>
        </span>
      </button>
      <nav>
        <button onClick={() => goTo("building")}>Residences</button>
        <button onClick={() => setPanel("about")}>About</button>
        <button onClick={() => openBooking(null)}>Contact</button>
        <button className="btn btn-gold sm" onClick={() => openBooking(step === "building" ? null : unit)}>
          Book a viewing
        </button>
      </nav>
    </header>
  );
}

const MODES: { id: LightMode; label: string; icon: string }[] = [
  { id: "day", label: "Day", icon: "☀" },
  { id: "sunset", label: "Sunset", icon: "◐" },
  { id: "night", label: "Night", icon: "☾" },
];

export function LightSwitch() {
  const light = useStore((s) => s.light);
  const setLight = useStore((s) => s.setLight);
  return (
    <div className="light-switch" role="radiogroup" aria-label="Lighting">
      {MODES.map((m) => (
        <button key={m.id} role="radio" aria-checked={light === m.id} className={light === m.id ? "on" : ""} onClick={() => setLight(m.id)}>
          <span aria-hidden="true">{m.icon}</span>
          {m.label}
        </button>
      ))}
    </div>
  );
}

export function Steps() {
  const step = useStore((s) => s.step);
  const level = useStore((s) => s.level);
  const unit = useStore((s) => s.unit);
  const tower = useStore((s) => s.tower);
  const goTo = useStore((s) => s.goTo);
  const openFloor = useStore((s) => s.openFloor);
  const order: Step[] = ["building", "floor", "apartment", "tour"];
  const idx = order.indexOf(step);
  const items: { id: Step; label: string; enabled: boolean; go: () => void }[] = [
    { id: "building", label: "Towers", enabled: true, go: () => goTo("building") },
    { id: "floor", label: level ? `${tower} · ${levelName(level)}` : "Floor", enabled: !!level, go: openFloor },
    { id: "apartment", label: unit ? `Apt ${unit.id}` : "Apartment", enabled: !!unit, go: () => goTo("apartment") },
    { id: "tour", label: "360° Tour", enabled: !!unit, go: () => goTo("tour") },
  ];
  return (
    <ol className="steps" aria-label="Progress">
      {items.map((it, i) => (
        <li key={it.id} className={`${i === idx ? "current" : ""} ${i < idx ? "done" : ""}`}>
          <button disabled={!it.enabled || i === idx} onClick={it.go}>
            <i>{i + 1}</i>
            <span>{it.label}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

export function Loader() {
  const ready = useStore((s) => s.ready);
  const [minDone, setMinDone] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), 1300);
    return () => clearTimeout(t);
  }, []);
  const hide = ready && minDone;
  useEffect(() => {
    if (!hide) return;
    const t = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(t);
  }, [hide]);
  if (gone) return null;
  return (
    <div className={`loader ${hide ? "hide" : ""}`} aria-live="polite">
      <div className="loader-inner">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 4 L34 36 H28 L20 16 L12 36 H6 Z" fill="currentColor" />
          <rect x="15" y="26" width="10" height="2.4" fill="currentColor" />
        </svg>
        <p>{PROJECT.name}</p>
        <div className="loader-bar"><span /></div>
        <small>Preparing the towers…</small>
      </div>
    </div>
  );
}

/** Short fade to black whenever we switch between the building, floor and tour scenes. */
export function SceneFade({ sceneKey }: { sceneKey: string }) {
  return <div key={sceneKey} className="scene-fade" aria-hidden="true" />;
}

export function AboutPanel() {
  const panel = useStore((s) => s.panel);
  const setPanel = useStore((s) => s.setPanel);
  const openBooking = useStore((s) => s.openBooking);
  useEffect(() => {
    if (panel !== "about") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, setPanel]);
  if (panel !== "about") return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setPanel(null)}>
      <article className="about panel" role="dialog" aria-modal="true" aria-labelledby="about-title">
        <button className="modal-close" onClick={() => setPanel(null)} aria-label="Close">×</button>
        <span className="eyebrow">About the project</span>
        <h2 id="about-title">Two towers, one riverside garden.</h2>
        <p>
          {PROJECT.name} is a pair of 20-storey residential towers on the Hudson waterfront. Bronze fins shade every floor,
          and floor-to-ceiling glazing frames the river and the skyline. Between the towers, a landscaped podium holds a
          heated pool, a residents&apos; garden and the lobby lounge.
        </p>
        <div className="facts">
          <div><b>2</b><span>Towers</span></div>
          <div><b>196</b><span>Residences</span></div>
          <div><b>20</b><span>Levels each</span></div>
          <div><b>{PROJECT.completion}</b><span>Completion</span></div>
        </div>
        <h4>Amenities</h4>
        <ul className="amenities">
          <li>Podium pool & sun deck</li>
          <li>24/7 concierge & valet</li>
          <li>Residents&apos; gym and spa</li>
          <li>Private dining room</li>
          <li>Riverside promenade</li>
          <li>EV charging for every space</li>
        </ul>
        <p className="fineprint">
          {PROJECT.developer}. Aurelia Residences is a fictional project built for a software engineering assignment.
          Prices and availability are illustrative.
        </p>
        <button className="btn btn-gold" onClick={() => openBooking(null)}>Book a viewing</button>
      </article>
    </div>
  );
}
