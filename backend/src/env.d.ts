// Minimal ambient type for the Bun global, so the code type-checks without bun-types
// (Vercel's builder runs tsc before installing devDependencies).
declare const Bun: { version: string };
