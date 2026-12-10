"use client";
import dynamic from "next/dynamic";

// WebGL only exists in the browser, so the 3D experience is rendered client-side.
const Experience = dynamic(() => import("./Experience"), { ssr: false });

export default function ClientExperience() {
  return <Experience />;
}
