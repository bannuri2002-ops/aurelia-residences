"use client";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { useStore, type TourRoom } from "@/lib/store";
import { facadeTexture, rugTexture, stoneTexture, windowsTexture, woodTexture } from "./textures";

// 360° tour: each room is real geometry around a fixed camera, so you can drag to look in every direction.
// Units are metres. Eye height is 1.6 m at the origin.

const noRaycast = () => null;
type V3 = [number, number, number];

function Box({ p, s, c, m, r = 0.7, metal = 0, e, ei = 0, shadow = true }: { p: V3; s: V3; c?: string; m?: THREE.Material; r?: number; metal?: number; e?: string; ei?: number; shadow?: boolean }) {
  return (
    <mesh position={p} castShadow={shadow} receiveShadow material={m} raycast={noRaycast}>
      <boxGeometry args={s} />
      {!m && <meshStandardMaterial color={c} roughness={r} metalness={metal} emissive={e ?? "#000"} emissiveIntensity={ei} />}
    </mesh>
  );
}

function Feature({ p, children }: { p: V3; children: ReactNode }) {
  return (
    <Html position={p} center zIndexRange={[10, 0]} pointerEvents="none">
      <div className="hotspot">
        <i />
        <span>{children}</span>
      </div>
    </Html>
  );
}

function Skyline({ floorY = -38 }: { floorY?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const night = useStore((s) => s.light === "night");
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: facadeTexture(),
        emissiveMap: windowsTexture(),
        emissive: new THREE.Color("#ffd49a"),
        roughness: 0.8,
      }),
    [],
  );
  useLayoutEffect(() => {
    mat.color.set(night ? "#3a4150" : "#ffffff");
    mat.emissiveIntensity = night ? 1.4 : 0;
  }, [night, mat]);
  const towers = useMemo(() => {
    const out: [number, number, number, number, number][] = [];
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2;
      const dist = 45 + rnd() * 140;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      if (z < -30 && z > -110 && Math.abs(x) < 160) continue; // keep the river view open to the south
      const h = 8 + rnd() * (dist > 110 ? 90 : 45);
      out.push([x, z, 6 + rnd() * 10, h, 6 + rnd() * 10]);
    }
    return out;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    towers.forEach(([x, z, w, h, d], i) => {
      m.compose(new THREE.Vector3(x, floorY + h / 2, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [towers, floorY]);
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, towers.length]} material={mat} raycast={noRaycast}>
        <boxGeometry />
      </instancedMesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, floorY, 0]} raycast={noRaycast}>
        <planeGeometry args={[800, 800]} />
        <meshStandardMaterial color={night ? "#11151c" : "#6f7a62"} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, floorY + 0.2, -70]} raycast={noRaycast}>
        <planeGeometry args={[800, 70]} />
        <meshStandardMaterial color={night ? "#0c1a2a" : "#4f86a6"} roughness={0.1} metalness={0.5} />
      </mesh>
    </group>
  );
}

/** Floor-to-ceiling glazing along one wall, with mullions and a slim sill. */
function GlassWall({ length, h, p, rotY = 0 }: { length: number; h: number; p: V3; rotY?: number }) {
  const mullions = Math.round(length / 1.5);
  return (
    <group position={p} rotation-y={rotY}>
      {Array.from({ length: mullions + 1 }, (_, i) => (
        <Box key={i} p={[-length / 2 + (i * length) / mullions, h / 2, 0]} s={[0.05, h, 0.08]} c="#2c2f33" r={0.4} metal={0.5} />
      ))}
      <Box p={[0, 0.04, 0]} s={[length, 0.08, 0.14]} c="#2c2f33" r={0.4} metal={0.5} />
      <Box p={[0, h - 0.05, 0]} s={[length, 0.1, 0.14]} c="#2c2f33" r={0.4} metal={0.5} />
      <mesh position={[0, h / 2, 0]} raycast={noRaycast}>
        <planeGeometry args={[length, h]} />
        <meshPhysicalMaterial color="#dfeef5" transparent opacity={0.08} roughness={0} metalness={0} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** Soft fill from the ceiling downlights so interiors read well in every lighting mode. */
function RoomLight({ h }: { h: number }) {
  const mode = useStore((s) => s.light);
  const k = mode === "night" ? 1 : mode === "sunset" ? 0.6 : 0.35;
  return (
    <>
      <pointLight position={[0, h - 0.3, 0]} intensity={9 * k} distance={9} decay={1.6} color="#ffe2b8" />
      <pointLight position={[0, 0.6, 0]} intensity={2.5 * k} distance={6} decay={1.6} color="#fff0dc" />
    </>
  );
}

function Shell({ w, d, h, glass, floor, children }: { w: number; d: number; h: number; glass: ("north" | "west" | "east")[]; floor: THREE.Material; children: ReactNode }) {
  const wall = "#efeae1";
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={floor} raycast={noRaycast}>
        <planeGeometry args={[w, d]} />
      </mesh>
      <Box p={[0, h + 0.05, 0]} s={[w + 0.2, 0.1, d + 0.2]} c="#f7f5f0" e="#fff6e6" ei={0.12} shadow={false} />
      <RoomLight h={h} />
      {/* recessed ceiling lights */}
      {[-1, 0, 1].flatMap((i) =>
        [-1, 1].map((j) => (
          <mesh key={`${i}${j}`} position={[(i * w) / 3.4, h - 0.001, (j * d) / 4]} rotation-x={Math.PI / 2} raycast={noRaycast}>
            <circleGeometry args={[0.07, 16]} />
            <meshStandardMaterial color="#fff" emissive="#fff3dc" emissiveIntensity={2} />
          </mesh>
        )),
      )}
      {/* north is -z: the view wall */}
      {glass.includes("north") ? <GlassWall length={w} h={h} p={[0, 0, -d / 2]} /> : <Box p={[0, h / 2, -d / 2 - 0.05]} s={[w, h, 0.1]} c={wall} r={0.9} />}
      <Box p={[0, h / 2, d / 2 + 0.05]} s={[w, h, 0.1]} c={wall} r={0.9} />
      {glass.includes("west") ? <GlassWall length={d} h={h} p={[-w / 2, 0, 0]} rotY={Math.PI / 2} /> : <Box p={[-w / 2 - 0.05, h / 2, 0]} s={[0.1, h, d]} c={wall} r={0.9} />}
      {glass.includes("east") ? <GlassWall length={d} h={h} p={[w / 2, 0, 0]} rotY={Math.PI / 2} /> : <Box p={[w / 2 + 0.05, h / 2, 0]} s={[0.1, h, d]} c={wall} r={0.9} />}
      {/* skirting */}
      <Box p={[0, 0.04, d / 2 - 0.01]} s={[w, 0.08, 0.02]} c="#d9d2c5" />
      {children}
    </group>
  );
}

function Plant({ p, s = 1 }: { p: V3; s?: number }) {
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0.22, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.18, 0.14, 0.44, 20]} />
        <meshStandardMaterial color="#d6cfc2" roughness={0.6} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.3) * 0.12, 0.75 + (i % 3) * 0.18, Math.sin(i * 1.3) * 0.12]} castShadow raycast={noRaycast}>
          <icosahedronGeometry args={[0.2 + (i % 2) * 0.06, 1]} />
          <meshStandardMaterial color={i % 2 ? "#3f6b3a" : "#4f7d45"} flatShading roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Pendant({ p, night }: { p: V3; night: boolean }) {
  return (
    <group position={p}>
      <Box p={[0, 0.4, 0]} s={[0.01, 0.8, 0.01]} c="#222" shadow={false} />
      <mesh raycast={noRaycast}>
        <sphereGeometry args={[0.16, 24, 16]} />
        <meshStandardMaterial color="#fff4de" emissive="#ffcf86" emissiveIntensity={night ? 2.5 : 0.6} />
      </mesh>
    </group>
  );
}

function Chair({ p, rotY = 0, c = "#4b4038" }: { p: V3; rotY?: number; c?: string }) {
  return (
    <group position={p} rotation-y={rotY}>
      <Box p={[0, 0.45, 0]} s={[0.46, 0.06, 0.46]} c={c} />
      <Box p={[0, 0.72, -0.21]} s={[0.46, 0.5, 0.05]} c={c} />
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} p={[x * 0.2, 0.21, z * 0.2]} s={[0.035, 0.42, 0.035]} c="#2b2622" />))}
    </group>
  );
}

function Living({ night }: { night: boolean }) {
  const floor = useMemo(() => new THREE.MeshStandardMaterial({ map: woodTexture([3, 2.4]), roughness: 0.55 }), []);
  const rug = useMemo(() => new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }), []);
  const marble = useMemo(() => new THREE.MeshStandardMaterial({ map: stoneTexture([1, 1], [240, 238, 232]), roughness: 0.15 }), []);
  const W = 9,
    D = 7,
    H = 3;
  return (
    <Shell w={W} d={D} h={H} glass={["north", "west"]} floor={floor}>
      {/* living zone */}
      <mesh rotation-x={-Math.PI / 2} position={[-2, 0.005, -1.4]} material={rug} receiveShadow raycast={noRaycast}>
        <planeGeometry args={[3.4, 2.6]} />
      </mesh>
      <group position={[-2, 0, -0.35]}>
        <Box p={[0, 0.22, 0]} s={[2.6, 0.44, 0.95]} c="#c8bfb0" r={0.95} />
        <Box p={[0, 0.6, 0.38]} s={[2.6, 0.5, 0.2]} c="#c8bfb0" r={0.95} />
        <Box p={[-1.2, 0.45, 0]} s={[0.2, 0.5, 0.95]} c="#c8bfb0" r={0.95} />
        <Box p={[1.2, 0.45, 0]} s={[0.2, 0.5, 0.95]} c="#c8bfb0" r={0.95} />
        <Box p={[-0.6, 0.5, 0.15]} s={[0.45, 0.35, 0.12]} c="#a7855b" r={1} />
        <Box p={[0.5, 0.5, 0.15]} s={[0.45, 0.35, 0.12]} c="#5f6b5a" r={1} />
      </group>
      <Box p={[-2, 0.2, -1.55]} s={[1.2, 0.06, 0.7]} m={marble} />
      <Box p={[-2, 0.09, -1.55]} s={[1.0, 0.18, 0.5]} c="#2d2925" />
      <Chair p={[-3.6, 0, -1.7]} rotY={Math.PI / 2} c="#7a5a3e" />
      <Plant p={[-4, 0, -3]} s={1.3} />
      {/* floor lamp */}
      <group position={[-3.6, 0, -0.3]}>
        <Box p={[0, 0.8, 0]} s={[0.03, 1.6, 0.03]} c="#222" />
        <mesh position={[0, 1.6, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.15, 0.22, 0.28, 24, 1, true]} />
          <meshStandardMaterial color="#f3e8d5" emissive="#ffd590" emissiveIntensity={night ? 1.8 : 0.2} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* media wall (east) */}
      <Box p={[W / 2 - 0.25, 0.25, -1.2]} s={[0.45, 0.5, 2.8]} c="#5a4636" r={0.5} />
      <Box p={[W / 2 - 0.03, 1.45, -1.2]} s={[0.04, 0.85, 1.5]} c="#111" r={0.2} metal={0.3} />
      {/* dining */}
      <Box p={[2, 0.74, -1.6]} s={[2.1, 0.05, 0.95]} c="#6b4a30" r={0.45} />
      {[-0.85, 0.85].map((x) => (
        <Box key={x} p={[2 + x, 0.36, -1.6]} s={[0.08, 0.72, 0.7]} c="#2b2622" />
      ))}
      {[-0.6, 0, 0.6].map((x) => (
        <group key={x}>
          <Chair p={[2 + x, 0, -2.25]} c="#d8cdbd" />
          <Chair p={[2 + x, 0, -0.95]} rotY={Math.PI} c="#d8cdbd" />
        </group>
      ))}
      <Pendant p={[1.6, 2.1, -1.6]} night={night} />
      <Pendant p={[2.4, 2.1, -1.6]} night={night} />
      {/* kitchen along the south wall */}
      <Box p={[1.2, 0.45, D / 2 - 0.32]} s={[5.6, 0.9, 0.62]} c="#ece7de" r={0.5} />
      <Box p={[1.2, 0.92, D / 2 - 0.32]} s={[5.6, 0.04, 0.64]} m={marble} />
      <Box p={[1.2, 1.55, D / 2 - 0.3]} s={[5.6, 0.7, 0.04]} m={marble} />
      <Box p={[1.2, 2.3, D / 2 - 0.2]} s={[5.6, 0.75, 0.38]} c="#ece7de" r={0.5} />
      <Box p={[-2.15, 1.1, D / 2 - 0.35]} s={[1, 2.2, 0.7]} c="#c9c2b6" r={0.3} metal={0.4} />
      {/* island */}
      <Box p={[1.2, 0.45, 1.6]} s={[2.8, 0.9, 1]} c="#3b3530" r={0.4} />
      <Box p={[1.2, 0.93, 1.6]} s={[3, 0.05, 1.1]} m={marble} />
      {[-0.8, 0, 0.8].map((x) => (
        <group key={x} position={[1.2 + x, 0, 1.0]}>
          <Box p={[0, 0.65, 0]} s={[0.36, 0.05, 0.36]} c="#7a5a3e" />
          <Box p={[0, 0.32, 0]} s={[0.04, 0.64, 0.04]} c="#222" />
        </group>
      ))}
      <Pendant p={[0.6, 2.2, 1.6]} night={night} />
      <Pendant p={[1.8, 2.2, 1.6]} night={night} />
      {/* art */}
      <Box p={[W / 2 - 0.02, 1.7, 1.9]} s={[0.03, 1, 1.4]} c="#c46d3f" shadow={false} />
      <Feature p={[1.2, 1.25, 1.6]}>Calacatta quartz island · 3 m</Feature>
      <Feature p={[-1, 2.2, -D / 2 + 0.2]}>Floor-to-ceiling glazing, river view</Feature>
      <Feature p={[-2.15, 2.4, D / 2 - 0.35]}>Integrated Miele appliances</Feature>
      {night && (
        <>
          <pointLight position={[1.2, 2.4, 1.6]} intensity={6} distance={6} color="#ffd8a0" />
          <pointLight position={[-2, 2.4, -1]} intensity={5} distance={6} color="#ffd8a0" />
          <pointLight position={[2, 2.2, -1.6]} intensity={4} distance={5} color="#ffd8a0" />
        </>
      )}
    </Shell>
  );
}

function Bedroom({ night }: { night: boolean }) {
  const floor = useMemo(() => new THREE.MeshStandardMaterial({ map: woodTexture([2, 1.8]), color: "#efe3d2", roughness: 0.6 }), []);
  const rug = useMemo(() => new THREE.MeshStandardMaterial({ map: rugTexture("#e6ddd0", "#c9b8a0"), roughness: 1 }), []);
  const W = 6,
    D = 5.6,
    H = 3;
  return (
    <Shell w={W} d={D} h={H} glass={["north"]} floor={floor}>
      <mesh rotation-x={-Math.PI / 2} position={[0.3, 0.005, 1.3]} material={rug} receiveShadow raycast={noRaycast}>
        <planeGeometry args={[3.2, 2.6]} />
      </mesh>
      {/* bed against the south wall */}
      <group position={[0.3, 0, D / 2 - 1.15]}>
        <Box p={[0, 0.2, 0]} s={[1.9, 0.4, 2.1]} c="#6b5442" />
        <Box p={[0, 0.5, 0]} s={[1.84, 0.22, 2.04]} c="#f6f3ee" r={1} />
        <Box p={[0, 0.62, -0.35]} s={[1.86, 0.05, 1.3]} c="#9aa3a8" r={1} />
        <Box p={[0, 0.95, 1.08]} s={[2.2, 1.3, 0.1]} c="#a68a6b" r={0.9} />
        {[-0.45, 0.45].map((x) => (
          <Box key={x} p={[x, 0.7, 0.8]} s={[0.7, 0.16, 0.36]} c="#fbfaf7" r={1} />
        ))}
        {[-1.4, 1.4].map((x) => (
          <group key={x} position={[x, 0, 0.75]}>
            <Box p={[0, 0.28, 0]} s={[0.5, 0.56, 0.45]} c="#5a4636" />
            <mesh position={[0, 0.78, 0]} raycast={noRaycast}>
              <cylinderGeometry args={[0.12, 0.16, 0.22, 20]} />
              <meshStandardMaterial color="#f3e8d5" emissive="#ffd590" emissiveIntensity={night ? 1.6 : 0.15} />
            </mesh>
          </group>
        ))}
      </group>
      <Box p={[0.3, 2.1, D / 2 - 0.02]} s={[1.6, 0.8, 0.03]} c="#7c8d86" shadow={false} />
      {/* wardrobe wall */}
      <Box p={[-W / 2 + 0.33, 1.25, 0.6]} s={[0.62, 2.5, 3.6]} c="#d9cfc0" r={0.6} />
      {[-0.6, 0.3, 1.2, 2.1].map((z, i) => (
        <Box key={i} p={[-W / 2 + 0.65, 1.25, z - 0.45]} s={[0.02, 0.7, 0.02]} c="#9a7d52" metal={0.6} />
      ))}
      {/* desk by the window */}
      <Box p={[2.1, 0.74, -D / 2 + 0.6]} s={[1.3, 0.04, 0.6]} c="#6b4a30" />
      <Box p={[1.5, 0.36, -D / 2 + 0.6]} s={[0.04, 0.72, 0.55]} c="#2b2622" />
      <Box p={[2.7, 0.36, -D / 2 + 0.6]} s={[0.04, 0.72, 0.55]} c="#2b2622" />
      <Chair p={[2.1, 0, -D / 2 + 1.15]} rotY={Math.PI} c="#c8bfb0" />
      {/* lounge chair + curtains */}
      <Chair p={[-1.6, 0, -D / 2 + 0.9]} rotY={0.6} c="#8a6a4c" />
      <Plant p={[-2.5, 0, -D / 2 + 0.4]} />
      <Box p={[-W / 2 + 0.25, H / 2, -D / 2 + 0.15]} s={[0.5, H - 0.1, 0.06]} c="#e9e1d3" r={1} />
      <Box p={[W / 2 - 0.25, H / 2, -D / 2 + 0.15]} s={[0.5, H - 0.1, 0.06]} c="#e9e1d3" r={1} />
      <Feature p={[-W / 2 + 0.7, 2.7, 0.6]}>Walk-through wardrobe, 3.6 m</Feature>
      <Feature p={[0.3, 1.3, D / 2 - 1.2]}>King bed · fits 2.2 × 2.1 m</Feature>
      <Feature p={[0, 2.3, -D / 2 + 0.2]}>North light, blackout blinds</Feature>
      {night && (
        <>
          <pointLight position={[0.3, 1.2, D / 2 - 0.5]} intensity={3} distance={4} color="#ffcf8a" />
          <pointLight position={[0, 2.6, 0]} intensity={2.5} distance={6} color="#ffe0b0" />
        </>
      )}
    </Shell>
  );
}

function Terrace({ night }: { night: boolean }) {
  const deck = useMemo(() => new THREE.MeshStandardMaterial({ map: stoneTexture([4, 2.4], [205, 198, 186]), roughness: 0.8 }), []);
  const W = 10,
    D = 5;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={deck} raycast={noRaycast}>
        <planeGeometry args={[W, D]} />
      </mesh>
      <Box p={[0, -0.15, 0]} s={[W + 0.2, 0.3, D + 0.2]} c="#e6e0d4" />
      {/* building wall behind (south) with sliding doors */}
      <Box p={[0, 1.6, D / 2 + 0.1]} s={[W, 3.2, 0.2]} c="#e6e0d4" r={0.8} />
      <GlassWall length={5} h={2.8} p={[-1.5, 0, D / 2 - 0.02]} />
      {/* glass balustrade on three sides */}
      {[
        { p: [0, 0.55, -D / 2] as V3, l: W, r: 0 },
        { p: [-W / 2, 0.55, 0] as V3, l: D, r: Math.PI / 2 },
        { p: [W / 2, 0.55, 0] as V3, l: D, r: Math.PI / 2 },
      ].map((b, i) => (
        <group key={i} position={b.p} rotation-y={b.r}>
          <mesh raycast={noRaycast}>
            <boxGeometry args={[b.l, 1.1, 0.02]} />
            <meshPhysicalMaterial color="#cfe6ef" transparent opacity={0.25} roughness={0} />
          </mesh>
          <Box p={[0, 0.56, 0]} s={[b.l, 0.04, 0.06]} c="#2c2f33" metal={0.6} r={0.3} />
        </group>
      ))}
      {/* loungers */}
      {[-3.4, -2.2].map((x) => (
        <group key={x} position={[x, 0, -1.2]}>
          <Box p={[0, 0.25, 0]} s={[0.7, 0.12, 1.9]} c="#f2efe9" r={1} />
          <Box p={[0, 0.45, 0.75]} s={[0.7, 0.45, 0.1]} c="#f2efe9" r={1} />
          <Box p={[0, 0.1, 0]} s={[0.6, 0.2, 1.7]} c="#7a5a3e" />
        </group>
      ))}
      {/* outdoor dining + pergola */}
      <Box p={[3.4, 0.74, -0.2]} s={[1.8, 0.05, 0.9]} c="#7a5a3e" />
      <Box p={[3.4, 0.36, -0.2]} s={[0.1, 0.72, 0.1]} c="#2b2622" />
      {[-0.5, 0.5].map((x) => (
        <group key={x}>
          <Chair p={[3.4 + x, 0, -0.85]} c="#e1d8c8" />
          <Chair p={[3.4 + x, 0, 0.45]} rotY={Math.PI} c="#e1d8c8" />
        </group>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <Box key={i} p={[2.1 + i * 0.32, 2.6, -0.2]} s={[0.06, 0.12, 2.4]} c="#9a7d52" />
      ))}
      {[[2.0, -1.3], [4.7, -1.3], [2.0, 0.9], [4.7, 0.9]].map(([x, z], i) => (
        <Box key={i} p={[x, 1.3, z]} s={[0.08, 2.6, 0.08]} c="#2c2f33" metal={0.6} />
      ))}
      {[-4.5, 4.5].map((x) => (
        <group key={x}>
          <Box p={[x, 0.3, 1.8]} s={[0.8, 0.6, 1.2]} c="#cfc6b6" />
          <Plant p={[x, 0.2, 1.8]} s={1.1} />
        </group>
      ))}
      <Feature p={[0, 1.4, -D / 2]}>38 m² terrace, unobstructed river view</Feature>
      <Feature p={[3.4, 2.9, -0.2]}>Bronze pergola with lighting</Feature>
      {night && <pointLight position={[3.4, 2.4, -0.2]} intensity={4} distance={5} color="#ffcf8a" />}
    </group>
  );
}

export const ROOMS: { id: TourRoom; label: string }[] = [
  { id: "living", label: "Living + Kitchen" },
  { id: "bedroom", label: "Master Bedroom" },
  { id: "terrace", label: "Terrace" },
];

export function TourScene() {
  const room = useStore((s) => s.tourRoom);
  const night = useStore((s) => s.light === "night");
  return (
    <group>
      <Skyline />
      {room === "living" && <Living night={night} />}
      {room === "bedroom" && <Bedroom night={night} />}
      {room === "terrace" && <Terrace night={night} />}
    </group>
  );
}
