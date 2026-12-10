// All project data lives here: towers, levels, apartments and their room layouts.
// Coordinates: a floor plate is 36 m (east-west) x 22 m (north-south).

export const PROJECT = {
  name: "Aurelia Residences",
  tagline: "Twin towers above the river. Light on every side.",
  location: "Riverside Quarter · Jersey City, NJ",
  completion: "Q4 2028",
  developer: "Aurelia Living (fictional)",
};

export const TOWERS = ["A", "B"] as const;
export type TowerId = (typeof TOWERS)[number];

export const LEVELS = 20; // residential levels 1..20, level 20 = penthouse level
export const PLATE = { w: 36, d: 22 };
export const FLOOR_HEIGHT_M = 3.3;

export type Status = "Available" | "Reserved" | "Sold";

export interface Room {
  name: string;
  x: number;
  y: number;
  w: number;
  d: number;
  kind?: "wet" | "living" | "bed" | "service" | "outdoor";
}

export interface UnitType {
  key: string;
  label: string;
  w: number; // canonical plan width (m)
  d: number; // canonical plan depth (m)
  bedrooms: number;
  bathrooms: number;
  balconies: number;
  basePrice: number;
  rooms: Room[];
  /** Balconies are drawn outside the unit outline in canonical coordinates. */
  outdoor: Room[];
  entry: { x: number; y: number }; // door position on the corridor edge, canonical coords
}

// Canonical orientation for plans: corridor along the TOP edge (y = 0), facade along the bottom,
// corner units also have a facade on the LEFT edge. SVG coordinates: x right, y down, metres.
export const UNIT_TYPES: Record<string, UnitType> = {
  A: {
    key: "A",
    label: "3 Bed Corner",
    w: 15,
    d: 10,
    bedrooms: 3,
    bathrooms: 3,
    balconies: 2,
    basePrice: 1_450_000,
    entry: { x: 7.7, y: 0 },
    rooms: [
      { name: "Bedroom 3", x: 0, y: 0, w: 4, d: 4, kind: "bed" },
      { name: "Bath 2", x: 4, y: 0, w: 2.4, d: 2.4, kind: "wet" },
      { name: "Bath 3", x: 4, y: 2.4, w: 2.4, d: 1.6, kind: "wet" },
      { name: "Foyer", x: 6.4, y: 0, w: 2.6, d: 4, kind: "service" },
      { name: "Kitchen", x: 9, y: 0, w: 6, d: 4, kind: "living" },
      { name: "Bedroom 2", x: 0, y: 4, w: 3.6, d: 6, kind: "bed" },
      { name: "Ensuite", x: 3.6, y: 4, w: 2.2, d: 2.6, kind: "wet" },
      { name: "Walk-in", x: 3.6, y: 6.6, w: 2.2, d: 3.4, kind: "service" },
      { name: "Master Bedroom", x: 5.8, y: 4, w: 3.6, d: 6, kind: "bed" },
      { name: "Living & Dining", x: 9.4, y: 4, w: 5.6, d: 6, kind: "living" },
    ],
    outdoor: [
      { name: "Balcony", x: 9.4, y: 10, w: 5.6, d: 1.6, kind: "outdoor" },
      { name: "Balcony", x: -1.6, y: 4, w: 1.6, d: 6, kind: "outdoor" },
    ],
  },
  B: {
    key: "B",
    label: "2 Bed Corner",
    w: 12,
    d: 10,
    bedrooms: 2,
    bathrooms: 2,
    balconies: 2,
    basePrice: 1_090_000,
    entry: { x: 8.6, y: 0 },
    rooms: [
      { name: "Bedroom 2", x: 0, y: 0, w: 4, d: 4.5, kind: "bed" },
      { name: "Bath 2", x: 4, y: 0, w: 2.6, d: 2.5, kind: "wet" },
      { name: "Storage", x: 4, y: 2.5, w: 2.6, d: 2, kind: "service" },
      { name: "Kitchen", x: 6.6, y: 0, w: 5.4, d: 4.5, kind: "living" },
      { name: "Master Bedroom", x: 0, y: 4.5, w: 4.4, d: 5.5, kind: "bed" },
      { name: "Ensuite", x: 4.4, y: 4.5, w: 2.2, d: 2.6, kind: "wet" },
      { name: "Walk-in", x: 4.4, y: 7.1, w: 2.2, d: 2.9, kind: "service" },
      { name: "Living & Dining", x: 6.6, y: 4.5, w: 5.4, d: 5.5, kind: "living" },
    ],
    outdoor: [
      { name: "Balcony", x: 6.6, y: 10, w: 5.4, d: 1.6, kind: "outdoor" },
      { name: "Balcony", x: -1.6, y: 4.5, w: 1.6, d: 5.5, kind: "outdoor" },
    ],
  },
  C: {
    key: "C",
    label: "2 Bed + Study",
    w: 12,
    d: 10,
    bedrooms: 2,
    bathrooms: 2,
    balconies: 1,
    basePrice: 980_000,
    entry: { x: 6, y: 0 },
    rooms: [
      { name: "Study", x: 0, y: 0, w: 3.6, d: 3.6, kind: "bed" },
      { name: "Bath 2", x: 3.6, y: 0, w: 2.2, d: 2.6, kind: "wet" },
      { name: "Foyer", x: 5.8, y: 0, w: 2, d: 3.6, kind: "service" },
      { name: "Kitchen", x: 7.8, y: 0, w: 4.2, d: 3.6, kind: "living" },
      { name: "Laundry", x: 3.6, y: 2.6, w: 2.2, d: 1, kind: "service" },
      { name: "Bedroom 2", x: 0, y: 3.6, w: 3.6, d: 6.4, kind: "bed" },
      { name: "Master Bedroom", x: 3.6, y: 3.6, w: 3.8, d: 6.4, kind: "bed" },
      { name: "Living & Dining", x: 7.4, y: 3.6, w: 4.6, d: 6.4, kind: "living" },
    ],
    outdoor: [{ name: "Balcony", x: 3.6, y: 10, w: 8.4, d: 1.6, kind: "outdoor" }],
  },
  P: {
    key: "P",
    label: "4 Bed Penthouse",
    w: 15,
    d: 22,
    bedrooms: 4,
    bathrooms: 4,
    balconies: 3,
    basePrice: 3_950_000,
    entry: { x: 15, y: 11 },
    rooms: [
      { name: "Master Suite", x: 0, y: 0, w: 8, d: 6, kind: "bed" },
      { name: "Dressing", x: 8, y: 0, w: 3.5, d: 3, kind: "service" },
      { name: "Master Bath", x: 8, y: 3, w: 3.5, d: 3, kind: "wet" },
      { name: "Bedroom 2", x: 11.5, y: 0, w: 3.5, d: 6, kind: "bed" },
      { name: "Family Room", x: 0, y: 6, w: 6, d: 5, kind: "living" },
      { name: "Bath 2", x: 6, y: 6, w: 2.5, d: 2.5, kind: "wet" },
      { name: "Powder", x: 6, y: 8.5, w: 2.5, d: 2.5, kind: "wet" },
      { name: "Gallery", x: 8.5, y: 6, w: 6.5, d: 5, kind: "service" },
      { name: "Great Room", x: 0, y: 11, w: 9, d: 7, kind: "living" },
      { name: "Kitchen", x: 9, y: 11, w: 6, d: 4.5, kind: "living" },
      { name: "Bath 3", x: 9, y: 15.5, w: 2.5, d: 2.5, kind: "wet" },
      { name: "Bedroom 4", x: 11.5, y: 15.5, w: 3.5, d: 6.5, kind: "bed" },
      { name: "Bedroom 3", x: 0, y: 18, w: 5, d: 4, kind: "bed" },
      { name: "Bath 4", x: 5, y: 18, w: 2.5, d: 4, kind: "wet" },
      { name: "Wine Room", x: 7.5, y: 18, w: 4, d: 4, kind: "service" },
    ],
    outdoor: [
      { name: "Sky Terrace", x: -2.4, y: 6, w: 2.4, d: 12, kind: "outdoor" },
      { name: "Terrace", x: 0, y: -1.8, w: 11.5, d: 1.8, kind: "outdoor" },
      { name: "Terrace", x: 0, y: 22, w: 11.5, d: 1.8, kind: "outdoor" },
    ],
  },
};

export interface UnitSlot {
  code: string; // "01".."05"
  type: string;
  // position on the floor plate (plate coords, y = north, metres)
  x0: number;
  y0: number;
  flipX: boolean; // mirror plan horizontally
  flipY: boolean; // corridor on the south side of the unit (north units)
  orientation: string;
}

export const TYPICAL_SLOTS: UnitSlot[] = [
  { code: "01", type: "A", x0: 0, y0: 12, flipX: false, flipY: true, orientation: "North-west" },
  { code: "02", type: "A", x0: 21, y0: 12, flipX: true, flipY: true, orientation: "North-east" },
  { code: "03", type: "B", x0: 0, y0: 0, flipX: false, flipY: false, orientation: "South-west" },
  { code: "04", type: "C", x0: 12, y0: 0, flipX: false, flipY: false, orientation: "South (river)" },
  { code: "05", type: "B", x0: 24, y0: 0, flipX: true, flipY: false, orientation: "South-east" },
];

export const PENTHOUSE_SLOTS: UnitSlot[] = [
  { code: "01", type: "P", x0: 0, y0: 0, flipX: false, flipY: false, orientation: "West · full height" },
  { code: "02", type: "P", x0: 21, y0: 0, flipX: true, flipY: false, orientation: "East · full height" },
];

// Shared core (lifts, stairs) and corridor, plate coords
export const CORE = { typical: [
  { x: 15, y: 12, w: 6, d: 10, label: "Core" },
  { x: 0, y: 10, w: 36, d: 2, label: "Corridor" },
], penthouse: [{ x: 15, y: 0, w: 6, d: 22, label: "Private lift lobby" }] };

export interface Unit {
  id: string; // e.g. A-1204
  tower: TowerId;
  level: number;
  slot: UnitSlot;
  type: UnitType;
  area: number; // internal m²
  outdoorArea: number;
  status: Status;
  price: number;
}

/** Deterministic pseudo-random number in [0,1) from a string, so availability is stable across reloads. */
function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10_000) / 10_000;
}

export const levelName = (level: number) => (level === LEVELS ? "Penthouse Level" : `Level ${level}`);
export const isPenthouse = (level: number) => level === LEVELS;

const roomArea = (rooms: Room[]) => rooms.reduce((sum, r) => sum + r.w * r.d, 0);

export function unitsFor(tower: TowerId, level: number): Unit[] {
  const slots = isPenthouse(level) ? PENTHOUSE_SLOTS : TYPICAL_SLOTS;
  return slots.map((slot) => {
    const type = UNIT_TYPES[slot.type];
    const id = `${tower}-${String(level).padStart(2, "0")}${slot.code}`;
    const r = hash01(id);
    // Lower floors have sold faster in this fictional launch.
    const soldBias = level < 8 ? 0.45 : level < 14 ? 0.3 : 0.18;
    const status: Status = r < soldBias ? "Sold" : r < soldBias + 0.15 ? "Reserved" : "Available";
    const price = Math.round((type.basePrice * (1 + (level - 1) * 0.018) * (slot.flipX ? 1.02 : 1)) / 5000) * 5000;
    return {
      id,
      tower,
      level,
      slot,
      type,
      area: Math.round(type.w * type.d),
      outdoorArea: Math.round(roomArea(type.outdoor)),
      status,
      price,
    };
  });
}

export const availableOn = (tower: TowerId, level: number) =>
  unitsFor(tower, level).filter((u) => u.status === "Available").length;

export const formatPrice = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}K`;

/** Map a canonical plan point to plate coordinates (y = north). */
export function toPlate(slot: UnitSlot, type: UnitType, x: number, y: number) {
  const px = slot.x0 + (slot.flipX ? type.w - x : x);
  const py = slot.flipY ? slot.y0 + y : slot.y0 + (type.d - y);
  return { x: px, y: py };
}

/** Rectangle (canonical) to plate rectangle: returns min corner + size. */
export function rectToPlate(slot: UnitSlot, type: UnitType, r: { x: number; y: number; w: number; d: number }) {
  const a = toPlate(slot, type, r.x, r.y);
  const b = toPlate(slot, type, r.x + r.w, r.y + r.d);
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), d: Math.abs(b.y - a.y) };
}
