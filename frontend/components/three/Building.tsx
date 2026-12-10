"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { LEVELS, availableOn, levelName, type TowerId } from "@/lib/project";
import { useStore } from "@/lib/store";

export const SCALE = 0.1; // metres -> scene units
export const TOWER_W = 36 * SCALE;
export const TOWER_D = 22 * SCALE;
export const FH = 0.33; // floor-to-floor height in scene units
export const PODIUM = 0.5;
export const TOWER_POS: Record<TowerId, { x: number; z: number; rot: number }> = {
  A: { x: -3.5, z: 0.35, rot: 0.07 },
  B: { x: 3.5, z: -0.45, rot: -0.07 },
};
export const levelY = (level: number) => PODIUM + (level - 1) * FH + FH / 2;

const GOLD = new THREE.Color("#e2b65c");
const HOVER = new THREE.Color("#f6dfae");

function seeded(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

const noRaycast = () => null;

function Floor({ tower, level }: { tower: TowerId; level: number }) {
  const glassRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const selected = useStore((s) => s.level === level && s.tower === tower && s.step === "building");
  const hovered = useStore((s) => s.hoverLevel?.tower === tower && s.hoverLevel.level === level);
  const night = useStore((s) => s.light === "night");
  const setHover = useStore((s) => s.setHoverLevel);
  const select = useStore((s) => s.selectLevel);
  const nightGlow = useMemo(() => 0.15 + seeded(level * 7 + (tower === "A" ? 1 : 2)) * 0.55, [level, tower]);
  const penthouse = level === LEVELS;

  useLayoutEffect(() => {
    const m = glassRef.current;
    if (!m) return;
    if (selected) {
      m.emissive.copy(GOLD);
      m.emissiveIntensity = night ? 1.3 : 0.9;
      m.opacity = 0.95;
    } else if (hovered) {
      m.emissive.copy(HOVER);
      m.emissiveIntensity = night ? 0.9 : 0.5;
      m.opacity = 0.9;
    } else {
      m.emissive.set("#ffcf8a");
      m.emissiveIntensity = night ? nightGlow : 0;
      m.opacity = 0.82;
    }
  }, [selected, hovered, night, nightGlow]);

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHover({ tower, level });
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    const h = useStore.getState().hoverLevel;
    if (h?.tower === tower && h.level === level) setHover(null);
    document.body.style.cursor = "";
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    select(tower, level);
  };

  const y0 = PODIUM + (level - 1) * FH;
  const glassH = FH - 0.05;
  const inset = penthouse ? 0.25 : 0.02;

  return (
    <group position={[0, y0, 0]} onPointerOver={over} onPointerOut={out} onClick={click}>
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <boxGeometry args={[TOWER_W + 0.14, 0.05, TOWER_D + 0.14]} />
        <meshStandardMaterial color={selected ? "#f3d9a0" : "#e6e0d4"} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.05 + glassH / 2, 0]} castShadow>
        <boxGeometry args={[TOWER_W - inset * 2, glassH, TOWER_D - inset * 2]} />
        <meshPhysicalMaterial
          ref={glassRef}
          color="#7f97a6"
          metalness={0.35}
          roughness={0.08}
          transparent
          opacity={0.82}
          envMapIntensity={1.4}
        />
      </mesh>
      {/* glass balustrade on the river (south) side */}
      <mesh position={[0, 0.1, TOWER_D / 2 + 0.065]} raycast={noRaycast}>
        <boxGeometry args={[TOWER_W * 0.72, 0.1, 0.012]} />
        <meshStandardMaterial color="#cfe1ea" transparent opacity={0.45} roughness={0.1} />
      </mesh>
      {selected && (
        <Html position={[TOWER_W / 2 + 0.35, glassH / 2, 0]} center distanceFactor={14} zIndexRange={[20, 0]} pointerEvents="none">
          <div className="floor-tag selected">{levelName(level)}</div>
        </Html>
      )}
      {hovered && !selected && (
        <Html position={[TOWER_W / 2 + 0.35, glassH / 2, 0]} center distanceFactor={14} zIndexRange={[20, 0]} pointerEvents="none">
          <div className="floor-tag">
            Tower {tower} · {levelName(level)}
            <span>{availableOn(tower, level)} available</span>
          </div>
        </Html>
      )}
    </group>
  );
}

function Fins({ height }: { height: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const positions = useMemo(() => {
    const p: [number, number, number, number][] = []; // x, z, rotY
    for (let x = -TOWER_W / 2; x <= TOWER_W / 2 + 0.001; x += TOWER_W / 12) {
      p.push([x, TOWER_D / 2 + 0.075, 0, 0], [x, -TOWER_D / 2 - 0.075, 0, 0]);
    }
    for (let z = -TOWER_D / 2 + TOWER_D / 7; z < TOWER_D / 2 - 0.01; z += TOWER_D / 7) {
      p.push([TOWER_W / 2 + 0.075, z, 1, 0], [-TOWER_W / 2 - 0.075, z, 1, 0]);
    }
    return p;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    positions.forEach(([x, z, side], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), side ? Math.PI / 2 : 0);
      m.compose(new THREE.Vector3(x, PODIUM + height / 2, z), q, new THREE.Vector3(1, 1, 1));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [positions, height]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, positions.length]} castShadow raycast={noRaycast}>
      <boxGeometry args={[0.025, height, 0.06]} />
      <meshStandardMaterial color="#9a7d52" metalness={0.6} roughness={0.35} />
    </instancedMesh>
  );
}

function Tower({ id }: { id: TowerId }) {
  const { x, z, rot } = TOWER_POS[id];
  const height = LEVELS * FH;
  const night = useStore((s) => s.light === "night");
  const top = PODIUM + height;

  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      {Array.from({ length: LEVELS }, (_, i) => (
        <Floor key={i} tower={id} level={i + 1} />
      ))}
      <Fins height={height} />
      {/* crown */}
      <group position={[0, top, 0]}>
        <mesh position={[0, 0.03, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[TOWER_W + 0.18, 0.06, TOWER_D + 0.18]} />
          <meshStandardMaterial color="#e6e0d4" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.3, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[TOWER_W * 0.55, 0.5, TOWER_D * 0.55]} />
          <meshStandardMaterial color="#3a3f45" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.62, 0]} raycast={noRaycast}>
          <boxGeometry args={[TOWER_W + 0.18, 0.05, TOWER_D + 0.18]} />
          <meshStandardMaterial color="#c9a25e" emissive="#ffcf7a" emissiveIntensity={night ? 2.2 : 0.05} metalness={0.7} roughness={0.3} />
        </mesh>
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[(sx * (TOWER_W + 0.1)) / 2, 0.33, (sz * (TOWER_D + 0.1)) / 2]} raycast={noRaycast}>
              <boxGeometry args={[0.06, 0.6, 0.06]} />
              <meshStandardMaterial color="#9a7d52" metalness={0.6} roughness={0.35} />
            </mesh>
          )),
        )}
      </group>
    </group>
  );
}

function Trees({ points, scale = 1 }: { points: [number, number, number][]; scale?: number }) {
  const crowns = useRef<THREE.InstancedMesh>(null);
  const trunks = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    points.forEach(([x, z, s], i) => {
      const k = s * scale;
      m.compose(new THREE.Vector3(x, 0.32 * k, z), new THREE.Quaternion(), new THREE.Vector3(k, k, k));
      trunks.current!.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, 0.75 * k, z), new THREE.Quaternion(), new THREE.Vector3(k, k * 1.15, k));
      crowns.current!.setMatrixAt(i, m);
      c.setHSL(0.24 + seeded(i) * 0.07, 0.35, 0.28 + seeded(i + 9) * 0.1);
      crowns.current!.setColorAt(i, c);
    });
    trunks.current!.instanceMatrix.needsUpdate = true;
    crowns.current!.instanceMatrix.needsUpdate = true;
    if (crowns.current!.instanceColor) crowns.current!.instanceColor.needsUpdate = true;
  }, [points, scale]);
  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, points.length]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.03, 0.045, 0.64, 6]} />
        <meshStandardMaterial color="#5b4634" />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, points.length]} castShadow raycast={noRaycast}>
        <icosahedronGeometry args={[0.38, 1]} />
        <meshStandardMaterial roughness={0.9} flatShading />
      </instancedMesh>
    </group>
  );
}

function Context() {
  // Neighbouring city blocks, kept simple and low so the towers stay the hero.
  const ref = useRef<THREE.InstancedMesh>(null);
  const night = useStore((s) => s.light === "night");
  const blocks = useMemo(() => {
    const b: [number, number, number, number, number][] = [];
    let i = 0;
    for (let x = -60; x <= 60; x += 5.5) {
      for (let z = -60; z <= 60; z += 5.5) {
        i++;
        const inSite = Math.abs(x) < 13 && z > -13 && z < 8;
        const inRiver = z > 6 && z < 26;
        if (inSite || inRiver) continue;
        const r = seeded(i);
        if (r < 0.25) continue;
        const far = Math.hypot(x, z);
        const h = 0.6 + seeded(i + 3) * (far < 25 ? 2.5 : 5);
        b.push([x + (seeded(i + 5) - 0.5) * 1.2, z, 2.4 + r * 1.8, h, 2.4 + seeded(i + 1) * 1.8]);
      }
    }
    return b;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    blocks.forEach(([x, z, w, h, d], i) => {
      m.compose(new THREE.Vector3(x, h / 2, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [blocks]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, blocks.length]} receiveShadow raycast={noRaycast}>
      <boxGeometry />
      <meshStandardMaterial color={night ? "#2a2f3a" : "#cfccc6"} emissive="#ffc98a" emissiveIntensity={night ? 0.08 : 0} roughness={0.85} />
    </instancedMesh>
  );
}

function Lamps({ night }: { night: boolean }) {
  const xs = useMemo(() => Array.from({ length: 13 }, (_, i) => -12 + i * 2), []);
  return (
    <group>
      {xs.map((x) => (
        <group key={x} position={[x, 0, 5.4]}>
          <mesh position={[0, 0.25, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.015, 0.02, 0.5, 6]} />
            <meshStandardMaterial color="#2d2d2d" />
          </mesh>
          <mesh position={[0, 0.52, 0]} raycast={noRaycast}>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshStandardMaterial color="#fff2d0" emissive="#ffd590" emissiveIntensity={night ? 3 : 0.1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Site() {
  const night = useStore((s) => s.light === "night");
  const trees = useMemo(() => {
    const p: [number, number, number][] = [];
    // promenade
    for (let x = -12; x <= 12; x += 1.3) p.push([x + 0.3, 4.6 + seeded(x) * 0.3, 0.7 + seeded(x + 2) * 0.3]);
    // north boulevard
    for (let x = -12; x <= 12; x += 1.6) p.push([x, -5.2, 0.8 + seeded(x + 4) * 0.3]);
    // garden clusters
    for (let i = 0; i < 26; i++) {
      const a = seeded(i + 40) * Math.PI * 2;
      const r = 8 + seeded(i + 60) * 3.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 0.45 - 0.5;
      if (z > 4 || z < -4.8) continue;
      p.push([x, z, 0.6 + seeded(i) * 0.5]);
    }
    return p;
  }, []);

  return (
    <group>
      {/* grass */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, 0]} receiveShadow raycast={noRaycast}>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#6d7a57" roughness={1} />
      </mesh>
      {/* plaza */}
      <mesh position={[0, 0.01, -0.3]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[17, 0.02, 8.6]} />
        <meshStandardMaterial color="#d9d2c3" roughness={0.9} />
      </mesh>
      {/* podium linking the towers */}
      <mesh position={[0, PODIUM / 2, -0.05]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[11.6, PODIUM, 3.2]} />
        <meshStandardMaterial color="#2b2f35" roughness={0.3} metalness={0.4} emissive="#ffcf8a" emissiveIntensity={night ? 0.35 : 0} />
      </mesh>
      <mesh position={[0, PODIUM + 0.01, -0.05]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[11.8, 0.03, 3.4]} />
        <meshStandardMaterial color="#e6e0d4" roughness={0.7} />
      </mesh>
      {/* podium deck garden + pool */}
      <mesh position={[0, PODIUM + 0.03, -0.05]} raycast={noRaycast}>
        <boxGeometry args={[2.8, 0.02, 1.3]} />
        <meshStandardMaterial color="#49b4d4" emissive="#2bc4e8" emissiveIntensity={night ? 1.1 : 0.05} roughness={0.05} metalness={0.2} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.95, PODIUM + 0.04, 1.05]} raycast={noRaycast}>
          <boxGeometry args={[1.3, 0.05, 0.6]} />
          <meshStandardMaterial color="#5f7a46" roughness={1} />
        </mesh>
      ))}
      {/* river + promenade */}
      <mesh position={[0, 0.015, 5.6]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[400, 0.02, 1.4]} />
        <meshStandardMaterial color="#cfc6b5" roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 16]} raycast={noRaycast}>
        <planeGeometry args={[400, 19]} />
        <meshStandardMaterial color={night ? "#0d1c2c" : "#4a7d99"} roughness={0.08} metalness={0.55} />
      </mesh>
      {/* road */}
      <mesh position={[0, 0.012, -7]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[400, 0.02, 2.2]} />
        <meshStandardMaterial color="#3a3b3e" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.024, -7]} raycast={noRaycast}>
        <boxGeometry args={[400, 0.005, 0.05]} />
        <meshStandardMaterial color="#d8d3c0" />
      </mesh>
      <Trees points={trees} />
      <Lamps night={night} />
      <Context />
    </group>
  );
}

/**
 * Tower name labels are plain DOM buttons (rendered outside the canvas) that we move every frame.
 * This keeps them clickable and avoids mounting extra React roots inside the 3D scene.
 */
export const towerLabelEls: Partial<Record<TowerId, HTMLElement | null>> = {};
const tmp = new THREE.Vector3();
function TowerLabelTracker() {
  useFrame(({ camera, size }) => {
    (Object.keys(TOWER_POS) as TowerId[]).forEach((id) => {
      const el = towerLabelEls[id];
      if (!el) return;
      const t = TOWER_POS[id];
      tmp.set(t.x, PODIUM + LEVELS * FH + 1.1, t.z).project(camera);
      const visible = tmp.z < 1;
      el.style.opacity = visible ? "1" : "0";
      el.style.transform = `translate(-50%, -50%) translate(${((tmp.x + 1) / 2) * size.width}px, ${((1 - tmp.y) / 2) * size.height}px)`;
    });
  });
  return null;
}

export function Building() {
  // Clear hover state when leaving this scene so tooltips never get stuck.
  useEffect(() => () => useStore.getState().setHoverLevel(null), []);
  return (
    <group>
      <Site />
      <Tower id="A" />
      <Tower id="B" />
      <TowerLabelTracker />
    </group>
  );
}
