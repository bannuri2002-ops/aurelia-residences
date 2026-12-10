import { create } from "zustand";
import type { TowerId, Unit } from "./project";

export type Step = "building" | "floor" | "apartment" | "tour";
export type LightMode = "day" | "sunset" | "night";
export type TourRoom = "living" | "bedroom" | "terrace";
export type Panel = null | "about" | "contact";

interface BookingContext {
  open: boolean;
  unit: Unit | null;
}

interface State {
  step: Step;
  tower: TowerId;
  level: number | null; // selected level (lit on the model)
  hoverLevel: { tower: TowerId; level: number } | null;
  unit: Unit | null; // selected apartment
  hoverUnit: Unit | null;
  tourRoom: TourRoom;
  light: LightMode;
  panel: Panel;
  booking: BookingContext;
  ready: boolean;

  setTower: (t: TowerId) => void;
  selectLevel: (tower: TowerId, level: number | null) => void;
  setHoverLevel: (h: State["hoverLevel"]) => void;
  openFloor: () => void;
  setHoverUnit: (u: Unit | null) => void;
  openApartment: (u: Unit) => void;
  openTour: (room?: TourRoom) => void;
  setTourRoom: (r: TourRoom) => void;
  goTo: (s: Step) => void;
  setLight: (m: LightMode) => void;
  setPanel: (p: Panel) => void;
  openBooking: (unit?: Unit | null) => void;
  closeBooking: () => void;
  setReady: () => void;
}

export const useStore = create<State>((set, get) => ({
  step: "building",
  tower: "A",
  level: null,
  hoverLevel: null,
  unit: null,
  hoverUnit: null,
  tourRoom: "living",
  light: "sunset",
  panel: null,
  booking: { open: false, unit: null },
  ready: false,

  setTower: (tower) => set({ tower }),
  selectLevel: (tower, level) => set({ tower, level, unit: null }),
  setHoverLevel: (hoverLevel) => set({ hoverLevel }),
  openFloor: () => get().level && set({ step: "floor", hoverUnit: null }),
  setHoverUnit: (hoverUnit) => set({ hoverUnit }),
  openApartment: (unit) => set({ unit, step: "apartment", hoverUnit: null }),
  openTour: (room) => set({ step: "tour", tourRoom: room ?? get().tourRoom }),
  setTourRoom: (tourRoom) => set({ tourRoom }),
  goTo: (step) => set({ step, hoverUnit: null }),
  setLight: (light) => set({ light }),
  setPanel: (panel) => set({ panel }),
  openBooking: (unit = null) => set({ booking: { open: true, unit }, panel: null }),
  closeBooking: () => set((s) => ({ booking: { ...s.booking, open: false } })),
  setReady: () => set({ ready: true }),
}));
