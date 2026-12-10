"use client";
import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import { useState } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { SceneRoot, sceneOf } from "./three/SceneRoot";
import { TopBar, LightSwitch, Steps, Loader, SceneFade, AboutPanel } from "./ui/Chrome";
import { Hero, FloorPicker, FloorPanel, TourUI, TowerLabels } from "./ui/StepPanels";
import { PlanView } from "./ui/PlanView";
import { BookingModal } from "./ui/BookingModal";

export default function Experience() {
  const step = useStore((s) => s.step);
  const light = useStore((s) => s.light);
  const setReady = useStore((s) => s.setReady);
  const [dpr, setDpr] = useState(1.5);
  const scene = sceneOf(step);

  return (
    <main className={`app step-${step} light-${light}`}>
      <div className="canvas-wrap">
        <Canvas
          shadows
          dpr={dpr}
          camera={{ position: [26, 16, 34], fov: 40, near: 0.05, far: 2000 }}
          gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
          onCreated={({ gl }) => {
            gl.toneMappingExposure = 1.0;
            requestAnimationFrame(() => requestAnimationFrame(setReady));
          }}
          onPointerMissed={() => useStore.getState().setHoverUnit(null)}
        >
          {/* Drop resolution on slower machines instead of dropping frames. */}
          <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(Math.min(window.devicePixelRatio, 1.75))} />
          <AdaptiveDpr />
          <Suspense fallback={null}>
            <SceneRoot />
          </Suspense>
        </Canvas>
      </div>

      <SceneFade sceneKey={scene} />
      <TopBar />

      {step === "building" && (
        <>
          <TowerLabels />
          <Hero />
          <FloorPicker />
        </>
      )}
      {step === "floor" && <FloorPanel />}
      {step === "apartment" && <PlanView />}
      {step === "tour" && <TourUI />}

      <footer className="bottom-bar">
        <Steps />
        <LightSwitch />
      </footer>

      <AboutPanel />
      <BookingModal />
      <Loader />
    </main>
  );
}
