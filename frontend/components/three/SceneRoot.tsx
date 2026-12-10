"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useStore, type Step } from "@/lib/store";
import { Building, TOWER_POS, levelY } from "./Building";
import { FloorScene, unitCenter } from "./FloorScene";
import { TourScene } from "./TourScene";
import { Lighting } from "./Lighting";

type Goal = { pos: THREE.Vector3; target: THREE.Vector3; speed: number };

const BUILDING_HOME = { pos: new THREE.Vector3(12.5, 6.5, 17), target: new THREE.Vector3(0, 3.4, 0) };

export const sceneOf = (step: Step) => (step === "building" ? "building" : step === "tour" ? "tour" : "floor");

/** Smooth camera moves between the steps. Any user drag cancels the move so it never fights the visitor. */
function CameraRig() {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const step = useStore((s) => s.step);
  const level = useStore((s) => s.level);
  const tower = useStore((s) => s.tower);
  const unit = useStore((s) => s.unit);
  const tourRoom = useStore((s) => s.tourRoom);
  const goal = useRef<Goal | null>(null);
  const prevScene = useRef<string | null>(null);

  useEffect(() => {
    if (!controls) return;
    const cancel = () => (goal.current = null);
    controls.addEventListener("start", cancel);
    return () => controls.removeEventListener("start", cancel);
  }, [controls]);

  useEffect(() => {
    if (!controls) return;
    const cam = camera as THREE.PerspectiveCamera;
    const scene = sceneOf(step);
    const entering = prevScene.current !== scene;
    prevScene.current = scene;
    const jump = (pos: THREE.Vector3, target: THREE.Vector3) => {
      cam.position.copy(pos);
      controls.target.copy(target);
      controls.update();
    };

    const fov = scene === "tour" ? 72 : 40;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    if (scene === "building") {
      if (level) {
        const t = TOWER_POS[tower];
        const target = new THREE.Vector3(t.x * 0.6, levelY(level), t.z);
        if (entering) jump(target.clone().add(new THREE.Vector3(14, 6, 18)), target);
        const offset = cam.position.clone().sub(controls.target);
        // Pull in to a comfortable distance and keep the visitor's viewing angle.
        offset.setLength(THREE.MathUtils.clamp(offset.length(), 11, 17));
        offset.y = Math.max(offset.y, 1.5);
        goal.current = { pos: target.clone().add(offset), target, speed: 3 };
      } else {
        if (entering) jump(new THREE.Vector3(26, 16, 34), BUILDING_HOME.target);
        goal.current = { pos: BUILDING_HOME.pos.clone(), target: BUILDING_HOME.target.clone(), speed: 1.6 };
      }
    } else if (scene === "floor") {
      if (step === "apartment" && unit) {
        const c = unitCenter(unit);
        const target = new THREE.Vector3(c.x, 0, c.z);
        goal.current = { pos: new THREE.Vector3(c.x * 0.7, 3.6, c.z + 3.2), target, speed: 3 };
      } else {
        if (entering) jump(new THREE.Vector3(0, 16, 9), new THREE.Vector3(0, 0, 0));
        goal.current = { pos: new THREE.Vector3(0, 6.8, 6.6), target: new THREE.Vector3(0, -0.3, 0.4), speed: 2.4 };
      }
    } else {
      // Tour: stand in the middle of the room at eye height and orbit a point just in front of the eye.
      jump(new THREE.Vector3(0, 1.6, 0.01), new THREE.Vector3(0, 1.6, 0));
      goal.current = null;
    }
  }, [step, level, tower, unit, tourRoom, controls, camera]);

  useFrame((_, dt) => {
    const g = goal.current;
    if (!g || !controls) return;
    const k = 1 - Math.exp(-g.speed * dt);
    camera.position.lerp(g.pos, k);
    controls.target.lerp(g.target, k);
    controls.update();
    if (camera.position.distanceTo(g.pos) < 0.02 && controls.target.distanceTo(g.target) < 0.02) goal.current = null;
  });

  return null;
}

function Controls() {
  const step = useStore((s) => s.step);
  const level = useStore((s) => s.level);
  const scene = sceneOf(step);
  const ref = useRef<OrbitControlsImpl>(null);
  // Slow showroom rotation until the visitor grabs the model or picks a floor.
  const [idle, setIdle] = useState(true);

  const common = { makeDefault: true, enableDamping: true, dampingFactor: 0.08, enablePan: false } as const;

  if (scene === "tour") {
    return <OrbitControls key="tour" ref={ref} {...common} enableZoom={false} rotateSpeed={-0.35} minPolarAngle={0.55} maxPolarAngle={2.3} />;
  }
  if (scene === "floor") {
    return <OrbitControls key="floor" ref={ref} {...common} minDistance={3} maxDistance={14} maxPolarAngle={1.25} />;
  }
  return (
    <OrbitControls
      key="building"
      ref={ref}
      {...common}
      minDistance={6}
      maxDistance={36}
      maxPolarAngle={1.47}
      autoRotate={!level && idle}
      autoRotateSpeed={0.35}
      onStart={() => setIdle(false)}
    />
  );
}

export function SceneRoot() {
  const step = useStore((s) => s.step);
  const scene = sceneOf(step);
  return (
    <>
      {scene === "building" && (
        <>
          <Lighting shadowSize={14} fogNear={35} fogFar={140} />
          <Building />
        </>
      )}
      {scene === "floor" && (
        <>
          <Lighting shadowSize={8} fogNear={40} fogFar={160} />
          <FloorScene />
        </>
      )}
      {scene === "tour" && (
        <>
          <Lighting shadowSize={9} fogNear={90} fogFar={420} />
          <TourScene />
        </>
      )}
      <Controls />
      <CameraRig />
    </>
  );
}
