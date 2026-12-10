"use client";
import { Environment, Lightformer, Sky, Stars } from "@react-three/drei";
import { useStore, type LightMode } from "@/lib/store";

export const LIGHT_PRESETS: Record<
  LightMode,
  { sun: [number, number, number]; sunColor: string; sunIntensity: number; ambient: number; hemiSky: string; hemiGround: string; fog: string; env: number }
> = {
  day: { sun: [30, 45, 25], sunColor: "#fff6e8", sunIntensity: 2.6, ambient: 0.45, hemiSky: "#cfe3ff", hemiGround: "#6b6352", fog: "#c9dbea", env: 1 },
  sunset: { sun: [45, 3.2, -18], sunColor: "#ffb070", sunIntensity: 2.1, ambient: 0.3, hemiSky: "#ffc9a0", hemiGround: "#3e3140", fog: "#e7b392", env: 0.8 },
  night: { sun: [-25, 30, -20], sunColor: "#8ea6ff", sunIntensity: 0.35, ambient: 0.12, hemiSky: "#22304f", hemiGround: "#0b0d12", fog: "#0a0e18", env: 0.25 },
};

/** Sky, sun and reflections shared by every scene. `shadowSize` is the half-size of the shadow camera. */
export function Lighting({ shadowSize = 14, fogNear = 30, fogFar = 110 }: { shadowSize?: number; fogNear?: number; fogFar?: number }) {
  const mode = useStore((s) => s.light);
  const p = LIGHT_PRESETS[mode];

  return (
    <>
      {mode === "night" ? (
        <>
          <color attach="background" args={["#060912"]} />
          <Stars radius={150} depth={40} count={2500} factor={4} fade speed={0.4} />
        </>
      ) : (
        <Sky
          distance={4500}
          sunPosition={p.sun}
          turbidity={mode === "sunset" ? 10 : 4}
          rayleigh={mode === "sunset" ? 3.2 : 1.2}
          mieCoefficient={0.006}
          mieDirectionalG={0.85}
        />
      )}
      <fog attach="fog" args={[p.fog, fogNear, fogFar]} />
      <ambientLight intensity={p.ambient} />
      <hemisphereLight args={[p.hemiSky, p.hemiGround, mode === "night" ? 0.25 : 0.55]} />
      <directionalLight
        position={p.sun}
        intensity={p.sunIntensity}
        color={p.sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-shadowSize}
        shadow-camera-right={shadowSize}
        shadow-camera-top={shadowSize}
        shadow-camera-bottom={-shadowSize}
        shadow-camera-far={150}
      />
      {/* Local light-formers give glass something to reflect without downloading an HDRI. */}
      <Environment resolution={256} environmentIntensity={p.env}>
        <Lightformer form="rect" intensity={mode === "night" ? 0.6 : 2.5} color={p.hemiSky} position={[0, 12, -10]} scale={[30, 8, 1]} />
        <Lightformer form="rect" intensity={mode === "night" ? 0.3 : 1.5} color={p.sunColor} position={[12, 4, 8]} rotation-y={-Math.PI / 3} scale={[12, 6, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[-12, 3, 4]} rotation-y={Math.PI / 2} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={0.6} color={p.hemiGround} position={[0, -6, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
      </Environment>
    </>
  );
}
