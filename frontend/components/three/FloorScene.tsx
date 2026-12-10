"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { CORE, PLATE, formatPrice, isPenthouse, rectToPlate, unitsFor, type Room, type Unit } from "@/lib/project";
import { useStore } from "@/lib/store";
import { stoneTexture, woodTexture } from "./textures";

export const FS = 0.25; // floor scene: metres -> units
export const toWorld = (px: number, py: number) => ({ x: (px - PLATE.w / 2) * FS, z: -(py - PLATE.d / 2) * FS });
const WALL_H = 0.3;
const WALL_T = 0.035;
const noRaycast = () => null;

let hideTimer: ReturnType<typeof setTimeout> | undefined;
export const cancelHide = () => clearTimeout(hideTimer);
export const scheduleHide = (id: string) => {
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    const s = useStore.getState();
    if (s.hoverUnit?.id === id) s.setHoverUnit(null);
  }, 260);
};

function useMaterials() {
  return useMemo(() => {
    const wood = woodTexture([1, 1]);
    const stone = stoneTexture([1, 1]);
    return {
      bed: new THREE.MeshStandardMaterial({ map: wood, color: "#f2e6d6", roughness: 0.65 }),
      living: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.6 }),
      wet: new THREE.MeshStandardMaterial({ map: stone, color: "#dfe6ea", roughness: 0.35 }),
      service: new THREE.MeshStandardMaterial({ map: stone, color: "#ebe5da", roughness: 0.6 }),
      outdoor: new THREE.MeshStandardMaterial({ color: "#a99e8c", roughness: 0.9 }),
      sold: new THREE.MeshStandardMaterial({ color: "#a7a49f", roughness: 0.9 }),
      reserved: new THREE.MeshStandardMaterial({ map: wood, color: "#d9c7a3", roughness: 0.8 }),
      wall: new THREE.MeshStandardMaterial({ color: "#faf8f3", roughness: 0.8 }),
      glow: new THREE.MeshStandardMaterial({ color: "#e2b65c", emissive: "#e2b65c", emissiveIntensity: 1.2, transparent: true, opacity: 0.9 }),
      rail: new THREE.MeshStandardMaterial({ color: "#d7e7ef", transparent: true, opacity: 0.4, roughness: 0.05 }),
    };
  }, []);
}

type Mats = ReturnType<typeof useMaterials>;

function Walls({ rooms, unit, mat }: { rooms: Room[]; unit: Unit; mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const segments = useMemo(() => {
    const out: { x: number; z: number; sx: number; sz: number }[] = [];
    for (const r of rooms) {
      const p = rectToPlate(unit.slot, unit.type, r);
      const a = toWorld(p.x, p.y);
      const b = toWorld(p.x + p.w, p.y + p.d);
      const x0 = Math.min(a.x, b.x) + WALL_T / 2,
        x1 = Math.max(a.x, b.x) - WALL_T / 2;
      const z0 = Math.min(a.z, b.z) + WALL_T / 2,
        z1 = Math.max(a.z, b.z) - WALL_T / 2;
      out.push(
        { x: (x0 + x1) / 2, z: z0, sx: x1 - x0 + WALL_T, sz: WALL_T },
        { x: (x0 + x1) / 2, z: z1, sx: x1 - x0 + WALL_T, sz: WALL_T },
        { x: x0, z: (z0 + z1) / 2, sx: WALL_T, sz: z1 - z0 },
        { x: x1, z: (z0 + z1) / 2, sx: WALL_T, sz: z1 - z0 },
      );
    }
    return out;
  }, [rooms, unit]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    segments.forEach((s, i) => {
      m.compose(new THREE.Vector3(s.x, WALL_H / 2, s.z), new THREE.Quaternion(), new THREE.Vector3(s.sx, WALL_H, s.sz));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [segments]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, segments.length]} material={mat} castShadow receiveShadow raycast={noRaycast}>
      <boxGeometry />
    </instancedMesh>
  );
}

function RectMesh({ unit, r, material, y = 0.01, h = 0.02, raycast = true }: { unit: Unit; r: Room; material: THREE.Material; y?: number; h?: number; raycast?: boolean }) {
  const p = rectToPlate(unit.slot, unit.type, r);
  const c = toWorld(p.x + p.w / 2, p.y + p.d / 2);
  return (
    <mesh position={[c.x, y, c.z]} material={material} receiveShadow raycast={raycast ? undefined : noRaycast}>
      <boxGeometry args={[p.w * FS - 0.005, h, p.d * FS - 0.005]} />
    </mesh>
  );
}

export function unitCenter(u: Unit) {
  const p = rectToPlate(u.slot, u.type, { x: 0, y: 0, w: u.type.w, d: u.type.d });
  return toWorld(p.x + p.w / 2, p.y + p.d / 2);
}

function UnitBlock({ unit, mats }: { unit: Unit; mats: Mats }) {
  const group = useRef<THREE.Group>(null);
  const step = useStore((s) => s.step);
  const hovered = useStore((s) => s.hoverUnit?.id === unit.id);
  const selected = useStore((s) => s.unit?.id === unit.id && s.step === "apartment");
  const setHover = useStore((s) => s.setHoverUnit);
  const openApartment = useStore((s) => s.openApartment);
  const lifted = hovered || selected;
  const dimmed = step === "apartment" && !selected;

  useFrame((_, dt) => {
    if (!group.current) return;
    const target = lifted ? 0.12 : 0;
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, target, 8, dt);
  });

  const floorMat = (kind: Room["kind"]) => {
    if (unit.status === "Sold") return mats.sold;
    if (unit.status === "Reserved" && (kind === "bed" || kind === "living")) return mats.reserved;
    return mats[kind ?? "service"];
  };

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (step !== "floor") return;
    cancelHide();
    setHover(unit);
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    document.body.style.cursor = "";
    if (step === "floor") scheduleHide(unit.id);
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (step !== "floor") return;
    // Touch: first tap shows the card, the card's button opens the plan. Mouse: click opens the plan.
    if ((e.nativeEvent as PointerEvent).pointerType === "touch" && useStore.getState().hoverUnit?.id !== unit.id) {
      cancelHide();
      setHover(unit);
      return;
    }
    openApartment(unit);
  };

  const outline = rectToPlate(unit.slot, unit.type, { x: 0, y: 0, w: unit.type.w, d: unit.type.d });
  const oc = toWorld(outline.x + outline.w / 2, outline.y + outline.d / 2);
  const c = unitCenter(unit);

  return (
    <group ref={group} onPointerOver={over} onPointerOut={out} onClick={click}>
      {lifted && (
        <mesh position={[oc.x, -0.005, oc.z]} material={mats.glow} raycast={noRaycast}>
          <boxGeometry args={[outline.w * FS + 0.12, 0.02, outline.d * FS + 0.12]} />
        </mesh>
      )}
      {unit.type.rooms.map((r, i) => (
        <RectMesh key={i} unit={unit} r={r} material={floorMat(r.kind)} />
      ))}
      {unit.type.outdoor.map((r, i) => (
        <group key={`o${i}`}>
          <RectMesh unit={unit} r={r} material={mats.outdoor} raycast={false} />
          <RectMesh unit={unit} r={r} material={mats.rail} y={0.11} h={0.2} raycast={false} />
        </group>
      ))}
      <Walls rooms={unit.type.rooms} unit={unit} mat={mats.wall} />
      {!dimmed && (
        <Html position={[c.x, WALL_H + 0.25, c.z]} center zIndexRange={[15, 0]} pointerEvents="none">
          <div className={`unit-badge ${unit.status.toLowerCase()} ${lifted ? "lifted" : ""}`}>
            <b>{unit.slot.code}</b> {unit.type.label}
          </div>
        </Html>
      )}
    </group>
  );
}

function HoverCard() {
  const unit = useStore((s) => s.hoverUnit);
  const step = useStore((s) => s.step);
  const openApartment = useStore((s) => s.openApartment);
  const openBooking = useStore((s) => s.openBooking);
  if (!unit || step !== "floor") return null;
  const c = unitCenter(unit);
  return (
    <Html position={[c.x, WALL_H + 0.3, c.z]} zIndexRange={[40, 30]} style={{ pointerEvents: "none" }}>
      <div className="unit-card" onPointerEnter={cancelHide} onPointerLeave={() => scheduleHide(unit.id)}>
        <div className="unit-card-head">
          <span className="eyebrow">Apartment {unit.id}</span>
          <span className={`status ${unit.status.toLowerCase()}`}>{unit.status}</span>
        </div>
        <h3>{unit.type.label}</h3>
        <dl>
          <div><dt>Area</dt><dd>{unit.area} m²<small> · {Math.round(unit.area * 10.764)} ft²</small></dd></div>
          <div><dt>Bedrooms</dt><dd>{unit.type.bedrooms}</dd></div>
          <div><dt>Bathrooms</dt><dd>{unit.type.bathrooms}</dd></div>
          <div><dt>Balconies</dt><dd>{unit.type.balconies}</dd></div>
          <div><dt>Aspect</dt><dd>{unit.slot.orientation}</dd></div>
          <div><dt>Price</dt><dd>{unit.status === "Sold" ? "—" : formatPrice(unit.price)}</dd></div>
        </dl>
        <div className="unit-card-actions">
          <button className="btn btn-gold" onClick={() => openApartment(unit)}>View floor plan</button>
          {unit.status !== "Sold" && (
            <button className="btn btn-ghost" onClick={() => openBooking(unit)}>Book</button>
          )}
        </div>
      </div>
    </Html>
  );
}

function Core({ penthouse }: { penthouse: boolean }) {
  const blocks = penthouse ? CORE.penthouse : CORE.typical;
  return (
    <group>
      {blocks.map((b) => {
        const c = toWorld(b.x + b.w / 2, b.y + b.d / 2);
        const isCorridor = b.label === "Corridor";
        return (
          <group key={b.label}>
            <mesh position={[c.x, 0.01, c.z]} receiveShadow raycast={noRaycast}>
              <boxGeometry args={[b.w * FS, 0.02, b.d * FS]} />
              <meshStandardMaterial color={isCorridor ? "#cfc6b6" : "#b8b0a2"} roughness={0.8} />
            </mesh>
            {!isCorridor && (
              <>
                {/* lift shafts + stairs */}
                {[-1, 1].map((s) => (
                  <mesh key={s} position={[c.x + s * b.w * FS * 0.22, 0.32, c.z - (penthouse ? 0 : b.d * FS * 0.18)]} castShadow raycast={noRaycast}>
                    <boxGeometry args={[b.w * FS * 0.36, 0.64, (penthouse ? 3 : 4) * FS]} />
                    <meshStandardMaterial color="#4a4e55" roughness={0.6} metalness={0.2} />
                  </mesh>
                ))}
                <Html position={[c.x, 0.85, c.z]} center pointerEvents="none" zIndexRange={[10, 0]}>
                  <div className="core-tag">{b.label}</div>
                </Html>
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}

export function FloorScene() {
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level) ?? 1;
  const mats = useMaterials();
  const units = useMemo(() => unitsFor(tower, level), [tower, level]);
  const penthouse = isPenthouse(level);

  useEffect(() => () => useStore.getState().setHoverUnit(null), []);

  return (
    <group>
      {/* floor slab */}
      <mesh position={[0, -0.09, 0]} receiveShadow castShadow raycast={noRaycast}>
        <boxGeometry args={[PLATE.w * FS + 1.3, 0.16, PLATE.d * FS + 1.3]} />
        <meshStandardMaterial color="#e7e1d6" roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.172, 0]} raycast={noRaycast}>
        <boxGeometry args={[PLATE.w * FS + 1.34, 0.012, PLATE.d * FS + 1.34]} />
        <meshStandardMaterial color="#c9a25e" emissive="#e2b65c" emissiveIntensity={0.6} metalness={0.6} />
      </mesh>
      <Core penthouse={penthouse} />
      {units.map((u) => (
        <UnitBlock key={u.id} unit={u} mats={mats} />
      ))}
      <HoverCard />
      {/* compass */}
      <Html position={[PLATE.w * FS * 0.5 + 0.9, 0, -PLATE.d * FS * 0.5]} center pointerEvents="none" zIndexRange={[5, 0]}>
        <div className="compass">N<span>↑</span></div>
      </Html>
      <Html position={[0, 0, PLATE.d * FS * 0.5 + 1.05]} center pointerEvents="none" zIndexRange={[5, 0]}>
        <div className="core-tag subtle">River side · South</div>
      </Html>
      {/* a hint of the city far below */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -40, 0]} raycast={noRaycast}>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial color="#5f6b58" roughness={1} />
      </mesh>
    </group>
  );
}
