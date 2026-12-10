"use client";
import { formatPrice, levelName, type Room, type Unit } from "@/lib/project";
import { useStore } from "@/lib/store";

const FILL: Record<NonNullable<Room["kind"]>, string> = {
  living: "#f3ead9",
  bed: "#efe6f0",
  wet: "#dde9ef",
  service: "#ece8e1",
  outdoor: "url(#hatch)",
};

/** Detailed 2D plan of one apartment, drawn from the same room data the 3D floor uses. */
export function PlanSvg({ unit }: { unit: Unit }) {
  const { type, slot } = unit;
  const W = type.w;
  const D = type.d;
  const fx = (r: { x: number; w: number }) => (slot.flipX ? W - r.x - r.w : r.x);
  const pad = 2.6;
  const corridorTop = type.key !== "P";
  const vb = `${-pad} ${-pad} ${W + pad * 2} ${D + pad * 2}`;
  const entryX = slot.flipX ? W - type.entry.x : type.entry.x;

  return (
    <svg className="plan-svg" viewBox={vb} role="img" aria-label={`Floor plan of apartment ${unit.id}`}>
      <defs>
        <pattern id="hatch" width="0.4" height="0.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="0.4" height="0.4" fill="#f7f4ee" />
          <line x1="0" y1="0" x2="0" y2="0.4" stroke="#c9bfae" strokeWidth="0.06" />
        </pattern>
      </defs>

      {/* corridor / lift lobby context */}
      {corridorTop ? (
        <g>
          <rect x={-pad} y={-1.6} width={W + pad * 2} height={1.6} fill="#e6e1d8" />
          <text x={W / 2} y={-0.6} className="plan-ctx">CORRIDOR</text>
        </g>
      ) : (
        <g>
          <rect x={slot.flipX ? -pad : W} y={-pad} width={pad} height={D + pad * 2} fill="#e6e1d8" />
          <text x={slot.flipX ? -pad / 2 : W + pad / 2} y={D / 2} className="plan-ctx" transform={`rotate(-90 ${slot.flipX ? -pad / 2 : W + pad / 2} ${D / 2})`}>
            PRIVATE LIFT LOBBY
          </text>
        </g>
      )}

      {type.outdoor.map((r, i) => (
        <g key={`o${i}`}>
          <rect x={fx(r)} y={r.y} width={r.w} height={r.d} fill={FILL.outdoor} stroke="#a99e8c" strokeWidth={0.06} />
          <text x={fx(r) + r.w / 2} y={r.y + r.d / 2 + 0.15} className="plan-label small">{r.name}</text>
        </g>
      ))}

      {type.rooms.map((r, i) => {
        const x = fx(r);
        const small = r.w < 2.6 || r.d < 2.6;
        return (
          <g key={i}>
            <rect x={x} y={r.y} width={r.w} height={r.d} fill={FILL[r.kind ?? "service"]} stroke="#2b2824" strokeWidth={0.14} />
            <text x={x + r.w / 2} y={r.y + r.d / 2 - (small ? 0 : 0.15)} className={`plan-label ${small ? "small" : ""}`}>
              {r.name}
            </text>
            {!small && (
              <text x={x + r.w / 2} y={r.y + r.d / 2 + 0.45} className="plan-dim">
                {r.w.toFixed(1)} × {r.d.toFixed(1)} m
              </text>
            )}
          </g>
        );
      })}

      {/* outer wall */}
      <rect x={0} y={0} width={W} height={D} fill="none" stroke="#14130f" strokeWidth={0.3} />

      {/* entry door */}
      {corridorTop ? (
        <g>
          <rect x={entryX - 0.5} y={-0.2} width={1} height={0.4} fill="#fff" />
          <path d={`M ${entryX - 0.5} 0 A 1 1 0 0 1 ${entryX + 0.5} 0.9`} fill="none" stroke="#b08a43" strokeWidth={0.06} />
          <text x={entryX} y={-0.25 - 1.6} className="plan-entry">▼ ENTRY</text>
        </g>
      ) : (
        <g>
          <rect x={(slot.flipX ? 0 : W) - 0.2} y={type.entry.y - 0.5} width={0.4} height={1} fill="#fff" />
        </g>
      )}

      {/* overall dimensions */}
      <g className="plan-dimline">
        <line x1={0} y1={D + 1.4} x2={W} y2={D + 1.4} />
        <line x1={0} y1={D + 1.1} x2={0} y2={D + 1.7} />
        <line x1={W} y1={D + 1.1} x2={W} y2={D + 1.7} />
        <text x={W / 2} y={D + 2.1} className="plan-dim">{W.toFixed(1)} m</text>
      </g>
      <text x={-pad + 0.6} y={D + pad - 0.5} className="plan-north">N ↑</text>
    </svg>
  );
}

export function PlanView() {
  const unit = useStore((s) => s.unit);
  const goTo = useStore((s) => s.goTo);
  const openTour = useStore((s) => s.openTour);
  const openBooking = useStore((s) => s.openBooking);
  if (!unit) return null;
  const { type } = unit;
  const ft2 = Math.round(unit.area * 10.764);

  return (
    <section className="plan-panel panel" aria-label="Apartment plan">
      <div className="plan-head">
        <button className="link-back" onClick={() => goTo("floor")}>← {levelName(unit.level)}</button>
        <span className={`status ${unit.status.toLowerCase()}`}>{unit.status}</span>
      </div>
      <div className="plan-body">
        <div className="plan-drawing">
          <PlanSvg unit={unit} />
        </div>
        <div className="plan-info">
          <span className="eyebrow">Apartment {unit.id} · Tower {unit.tower}</span>
          <h2>{type.label}</h2>
          <p className="muted">{unit.slot.orientation} aspect on {levelName(unit.level).toLowerCase()}, {(unit.level * 3.3 + 7).toFixed(0)} m above the river.</p>
          <div className="stats">
            <div><b>{unit.area}</b><span>m² interior</span></div>
            <div><b>{ft2.toLocaleString()}</b><span>ft² interior</span></div>
            <div><b>{unit.outdoorArea}</b><span>m² outdoor</span></div>
            <div><b>{type.bedrooms}</b><span>Bedrooms</span></div>
            <div><b>{type.bathrooms}</b><span>Bathrooms</span></div>
            <div><b>{type.balconies}</b><span>{type.key === "P" ? "Terraces" : "Balconies"}</span></div>
          </div>
          <div className="price-row">
            <span>{unit.status === "Sold" ? "Sold" : "Guide price"}</span>
            <b>{unit.status === "Sold" ? "—" : formatPrice(unit.price)}</b>
          </div>
          <div className="actions">
            <button className="btn btn-gold" onClick={() => openBooking(unit)} disabled={unit.status === "Sold"}>
              {unit.status === "Sold" ? "Sold, view similar" : "Book a viewing"}
            </button>
            <button className="btn btn-ghost" onClick={() => openTour("living")}>360° room tour</button>
          </div>
          <p className="fineprint">Plans are indicative. Areas are measured to the internal face of walls.</p>
        </div>
      </div>
    </section>
  );
}
