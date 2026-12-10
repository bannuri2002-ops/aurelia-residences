"use client";
import { useMemo } from "react";
import { LEVELS, PROJECT, TOWERS, availableOn, formatPrice, levelName, unitsFor } from "@/lib/project";
import { useStore } from "@/lib/store";
import { ROOMS } from "@/components/three/TourScene";
import { towerLabelEls } from "@/components/three/Building";

/** Step 1: hero copy over the 3D towers. */
export function Hero() {
  const openBooking = useStore((s) => s.openBooking);
  const level = useStore((s) => s.level);
  return (
    <section className={`hero ${level ? "compact" : ""}`}>
      <span className="eyebrow">{PROJECT.location}</span>
      <h1>{PROJECT.name}</h1>
      <p className="tagline">{PROJECT.tagline}</p>
      <div className="hero-actions">
        <button className="btn btn-gold" onClick={() => openBooking(null)}>Book a viewing</button>
        <a className="btn btn-ghost" href="#floor-picker">Explore floors</a>
      </div>
      <p className="hint">Drag to orbit · scroll to zoom · hover a floor to see availability</p>
    </section>
  );
}

/** Step 2: pick a tower and a level; the chosen level lights up on the model. */
export function FloorPicker() {
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const setTower = useStore((s) => s.setTower);
  const select = useStore((s) => s.selectLevel);
  const setHover = useStore((s) => s.setHoverLevel);
  const hover = useStore((s) => s.hoverLevel);
  const openFloor = useStore((s) => s.openFloor);
  const levels = useMemo(() => Array.from({ length: LEVELS }, (_, i) => LEVELS - i), []);
  const selectedUnits = level ? unitsFor(tower, level) : [];
  const from = selectedUnits.filter((u) => u.status !== "Sold").map((u) => u.price);

  return (
    <aside className="picker panel" id="floor-picker" aria-label="Choose a floor">
      <div className="picker-head">
        <span className="eyebrow">Choose a floor</span>
        <div className="seg" role="tablist" aria-label="Tower">
          {TOWERS.map((t) => (
            <button key={t} role="tab" aria-selected={tower === t} className={tower === t ? "on" : ""} onClick={() => (level ? select(t, level) : setTower(t))}>
              Tower {t}
            </button>
          ))}
        </div>
      </div>
      <ul className="levels" onMouseLeave={() => setHover(null)}>
        {levels.map((l) => {
          const avail = availableOn(tower, l);
          const total = l === LEVELS ? 2 : 5;
          const active = level === l;
          const hovered = hover?.tower === tower && hover.level === l;
          return (
            <li key={l}>
              <button
                className={`${active ? "active" : ""} ${hovered ? "hovered" : ""}`}
                onMouseEnter={() => setHover({ tower, level: l })}
                onFocus={() => setHover({ tower, level: l })}
                onClick={() => select(tower, l)}
              >
                <span className="lv">{l === LEVELS ? "PH" : String(l).padStart(2, "0")}</span>
                <span className="bar" aria-hidden="true">
                  {Array.from({ length: total }, (_, i) => (
                    <i key={i} className={i < avail ? "a" : ""} />
                  ))}
                </span>
                <span className="av">{avail ? `${avail} avail.` : "Sold out"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {level ? (
        <div className="picker-foot">
          <div>
            <b>Tower {tower} · {levelName(level)}</b>
            <span>
              {selectedUnits.length} homes · {availableOn(tower, level)} available{from.length ? ` · from ${formatPrice(Math.min(...from))}` : ""}
            </span>
          </div>
          <button className="btn btn-gold" onClick={openFloor}>View floor plan</button>
        </div>
      ) : (
        <div className="picker-foot muted">Select a level to light it up on the model.</div>
      )}
    </aside>
  );
}

/** Step 3: floor overview. The 3D floor handles hover cards; this list keeps it usable by keyboard and on small screens. */
export function FloorPanel() {
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level) ?? 1;
  const goTo = useStore((s) => s.goTo);
  const hoverUnit = useStore((s) => s.hoverUnit);
  const setHoverUnit = useStore((s) => s.setHoverUnit);
  const openApartment = useStore((s) => s.openApartment);
  const select = useStore((s) => s.selectLevel);
  const openFloor = useStore((s) => s.openFloor);
  const units = useMemo(() => unitsFor(tower, level), [tower, level]);

  const change = (d: number) => {
    const next = Math.min(LEVELS, Math.max(1, level + d));
    select(tower, next);
    openFloor();
  };

  return (
    <aside className="floor-panel panel" aria-label="Apartments on this floor">
      <button className="link-back" onClick={() => goTo("building")}>← Back to towers</button>
      <div className="floor-title">
        <div>
          <span className="eyebrow">Tower {tower}</span>
          <h2>{levelName(level)}</h2>
        </div>
        <div className="level-step">
          <button onClick={() => change(-1)} disabled={level <= 1} aria-label="Floor below">▼</button>
          <button onClick={() => change(1)} disabled={level >= LEVELS} aria-label="Floor above">▲</button>
        </div>
      </div>
      <ul className="unit-list">
        {units.map((u) => (
          <li key={u.id}>
            <button
              className={hoverUnit?.id === u.id ? "hovered" : ""}
              onMouseEnter={() => setHoverUnit(u)}
              onMouseLeave={() => setHoverUnit(null)}
              onFocus={() => setHoverUnit(u)}
              onClick={() => openApartment(u)}
            >
              <span className="code">{u.slot.code}</span>
              <span className="what">
                <b>{u.type.label}</b>
                <small>{u.area} m² · {u.type.bedrooms} bd · {u.type.bathrooms} ba</small>
              </span>
              <span className={`status ${u.status.toLowerCase()}`}>{u.status}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="legend">
        <span><i className="available" />Available</span>
        <span><i className="reserved" />Reserved</span>
        <span><i className="sold" />Sold</span>
      </div>
      <p className="hint">Hover or tap an apartment on the plan for details. Click to open its floor plan.</p>
    </aside>
  );
}

/** Step 5: tabs for the 360° rooms. */
export function TourUI() {
  const room = useStore((s) => s.tourRoom);
  const setRoom = useStore((s) => s.setTourRoom);
  const goTo = useStore((s) => s.goTo);
  const unit = useStore((s) => s.unit);
  return (
    <>
      <div className="tour-top">
        <button className="link-back light" onClick={() => goTo(unit ? "apartment" : "building")}>← {unit ? "Floor plan" : "Towers"}</button>
        <div className="tabs" role="tablist" aria-label="Rooms">
          {ROOMS.map((r) => (
            <button key={r.id} role="tab" aria-selected={room === r.id} className={room === r.id ? "on" : ""} onClick={() => setRoom(r.id)}>
              {r.label}
            </button>
          ))}
        </div>
        <span className="tour-spacer" />
      </div>
      <div className="tour-hint" aria-hidden="true">
        <span>⟲</span> Drag to look around
      </div>
      {unit && <div className="tour-caption">Show apartment · finishes as in {unit.type.label} {unit.id}</div>}
    </>
  );
}

/** Clickable tower names that follow the 3D towers (positioned by TowerLabelTracker). */
export function TowerLabels() {
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const setTower = useStore((s) => s.setTower);
  const select = useStore((s) => s.selectLevel);
  return (
    <div className="tower-labels" aria-hidden="false">
      {TOWERS.map((t) => (
        <button
          key={t}
          ref={(el) => {
            towerLabelEls[t] = el;
          }}
          className={`tower-tag ${tower === t ? "active" : ""}`}
          onClick={() => (level ? select(t, level) : setTower(t))}
        >
          Tower {t}
        </button>
      ))}
    </div>
  );
}
