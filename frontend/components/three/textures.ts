"use client";
import * as THREE from "three";

// Small procedural textures drawn on a canvas, so the site ships no image downloads.

const cache = new Map<string, THREE.Texture>();

function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  cache.set(key, tex);
  return tex;
}

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** Oak planks for interiors. */
export const woodTexture = (repeat: [number, number] = [2, 2]) =>
  canvasTexture(`wood-${repeat}`, 1024, 1024, (ctx) => {
    const r = rng(7);
    const plankH = 64;
    for (let y = 0; y < 1024; y += plankH) {
      let x = -Math.floor(r() * 400);
      while (x < 1024) {
        const len = 300 + r() * 400;
        const tone = 150 + r() * 35;
        ctx.fillStyle = `rgb(${tone + 40},${tone + 8},${tone - 40})`;
        ctx.fillRect(x, y, len, plankH);
        // grain
        for (let g = 0; g < 14; g++) {
          ctx.strokeStyle = `rgba(80,50,20,${0.05 + r() * 0.08})`;
          ctx.lineWidth = 1 + r() * 2;
          ctx.beginPath();
          const gy = y + r() * plankH;
          ctx.moveTo(x, gy);
          ctx.bezierCurveTo(x + len / 3, gy + (r() - 0.5) * 10, x + (2 * len) / 3, gy + (r() - 0.5) * 10, x + len, gy);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(60,40,20,0.55)";
        ctx.fillRect(x, y, 2, plankH);
        x += len;
      }
      ctx.fillStyle = "rgba(50,30,15,0.5)";
      ctx.fillRect(0, y, 1024, 2);
    }
  }, repeat);

/** Large-format stone tiles for bathrooms, terrace and the plaza. */
export const stoneTexture = (repeat: [number, number] = [2, 2], base = [226, 221, 211]) =>
  canvasTexture(`stone-${repeat}-${base}`, 512, 512, (ctx) => {
    const r = rng(11);
    ctx.fillStyle = `rgb(${base})`;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2500; i++) {
      const v = (r() - 0.5) * 18;
      ctx.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.5)`;
      ctx.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 256) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
  }, repeat);

/** Lit windows for skyline buildings (used as emissive map at night). */
export const windowsTexture = () =>
  canvasTexture("windows", 256, 512, (ctx) => {
    const r = rng(23);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 256, 512);
    for (let y = 6; y < 512; y += 16) {
      for (let x = 6; x < 256; x += 14) {
        if (r() < 0.38) {
          const warm = 200 + r() * 55;
          ctx.fillStyle = `rgb(${warm},${warm * 0.82},${warm * 0.55})`;
          ctx.fillRect(x, y, 8, 9);
        }
      }
    }
  });

/** Facade grid used on skyline buildings by day. */
export const facadeTexture = () =>
  canvasTexture("facade", 256, 512, (ctx) => {
    ctx.fillStyle = "#c9ccd1";
    ctx.fillRect(0, 0, 256, 512);
    for (let y = 6; y < 512; y += 16) {
      for (let x = 6; x < 256; x += 14) {
        ctx.fillStyle = "#7d8792";
        ctx.fillRect(x, y, 8, 9);
      }
    }
  });

/** Woven rug pattern. */
export const rugTexture = (a = "#d8cbb5", b = "#b9a888") =>
  canvasTexture(`rug-${a}-${b}`, 256, 256, (ctx) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = b;
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, 200, 200);
    const r = rng(5);
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = `rgba(0,0,0,${r() * 0.05})`;
      ctx.fillRect(r() * 256, r() * 256, 1, 2);
    }
  });
