# Aurelia Residences: interactive 3D real-estate site

A launch website for **Aurelia Residences**, a fictional pair of 20-storey residential towers on a riverfront. Visitors can orbit the towers in 3D, pick a floor, see which apartments are available, open a detailed floor plan, look around rooms in a 360° tour, and book a viewing. The booking sends a real email through a Bun + Elysia backend over SMTP.

- **Live site:** https://aurelia-residences-sandy.vercel.app
- **API (Bun + Elysia):** https://aurelia-api-green.vercel.app/health

| Step | What the visitor does |
| --- | --- |
| 1. 3D hero | Full-screen twin towers on a landscaped podium by the river. Drag to orbit, scroll to zoom. The model rotates slowly until the visitor touches it. |
| 2. Floor picker | Pick Tower A/B and a level from the side list, or hover and click a floor on the model. The chosen floor glows gold and gets a "Level 12" tag. Each level shows how many homes are available. |
| 3. Floor view | A 3D cut-away of the floor with every room's walls. Hovering (desktop) or tapping (mobile) an apartment lifts it and shows a card with type, area, bedrooms, bathrooms, balconies, aspect, price and availability. |
| 4. Apartment plan | An SVG floor plan drawn from the same room data as the 3D floor, with room labels, room sizes, balconies, entry and overall dimensions. Also shows key numbers, the guide price and a **Book a viewing** button. |
| 5. 360° tour | Living + Kitchen, Master Bedroom and Terrace. The camera stands in the room at eye height and you drag to look in every direction. Tabs switch rooms, and labelled hotspots point out features. |
| 6. Book a viewing | Name, email, phone, preferred date and message. The request is validated on the client and the server, then emailed to the sales inbox, and an automatic confirmation goes to the visitor. |

Extras: a day / sunset / night lighting switch (sky, sun, lit windows, pool and street lights), smooth camera moves between steps, a loading screen, a stepper to jump between steps, layouts for mobile and touch, and automatic resolution scaling on slower laptops.

## Architecture

```
┌──────────────────────────── frontend/ (Next.js 16, Vercel) ────────────────────────────┐
│  app/page.tsx ──► components/Experience.tsx  (client-only, one WebGL canvas)           │
│     three/SceneRoot   switches scene by step + CameraRig (smooth moves) + OrbitControls│
│     three/Building    towers, 40 clickable floors, fins, podium, river, city context   │
│     three/FloorScene  floor plate built from lib/project.ts room data, hover cards     │
│     three/TourScene   furnished rooms around the camera = 360° look-around             │
│     three/Lighting    day / sunset / night presets, sky, shadows, local reflections    │
│     ui/*              picker, floor list, SVG plan, tour tabs, booking modal           │
│  lib/project.ts  ← single source of truth: towers, levels, unit types, rooms, prices   │
│  lib/store.ts    ← zustand store: step, tower, level, unit, light mode, modals         │
└───────────────────────────────┬────────────────────────────────────────────────────────┘
                                │  POST /api/viewings  (JSON, CORS-restricted)
┌───────────────────────────────▼──────────── backend/ (Bun + Elysia) ───────────────────┐
│  src/routes.ts    routes, schema validation (Elysia `t`), honeypot, rate limit, errors │
│  src/mailer.ts    Nodemailer SMTP transport (Gmail app password)                       │
│  src/templates.ts HTML + plain-text emails for the sales team and the visitor          │
│  src/app.test.ts  bun test: happy path, validation, past dates, honeypot, 429, 502     │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

**How the contact email works**

1. The form validates input in the browser, then `POST`s JSON to `${NEXT_PUBLIC_API_URL}/api/viewings`. The apartment the visitor was looking at is included automatically, and they can untick it.
2. Elysia checks the body against a typed schema: email format, phone pattern, ISO date that isn't in the past, length limits. It drops honeypot submissions without saying so, rate-limits to 5 requests per 10 minutes per IP, and only accepts origins listed in `ALLOWED_ORIGINS`.
3. Nodemailer logs in to `smtp.gmail.com:465` (TLS) with `SMTP_USER` / `SMTP_PASS`, a Gmail **app password**. It sends:
   - **to the sales inbox** (`MAIL_TO`): every detail, with `Reply-To` set to the visitor
   - **to the visitor**: a branded confirmation. If this one fails, the booking still counts as successful and the error is logged.
4. The API returns clear status codes (`422` invalid input, `429` too many requests, `502` SMTP failure, `503` email not configured), and the form shows a friendly message for each.

**Design decisions**

- **All 3D is code, not downloaded models.** The towers, apartments and furniture are built from simple geometry, and textures (wood, stone, rugs, lit windows) are drawn on a canvas at runtime. The site downloads almost nothing besides JavaScript, loads fast, and has no licensing questions.
- **One data model drives the 3D floor, the hover cards and the 2D plans**, so they never disagree. Availability is generated from a seeded hash, so it stays the same across reloads.
- **The 360° tour uses real 3D rooms instead of panorama photos.** It reacts to the lighting switch (night shows lit skyline windows and warm interior lights) and has feature hotspots.
- **One WebGL canvas** for the whole site, with a short fade between scenes and camera moves that stop as soon as the visitor drags.

## Running locally

Requires [Bun](https://bun.sh) ≥ 1.1 and Node.js ≥ 20.

```bash
# 1. Backend
cd backend
cp .env.example .env        # fill in SMTP_USER / SMTP_PASS / MAIL_TO
bun install
bun run dev                 # http://localhost:4000  (GET /health)
bun test                    # 6 API tests

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:4000
npm install
npm run dev                 # http://localhost:3000
```

### Getting a Gmail app password

1. Turn on 2-Step Verification at <https://myaccount.google.com/security>.
2. Create an app password at <https://myaccount.google.com/apppasswords>.
3. Put the 16-character code in `SMTP_PASS`, and the Gmail address in `SMTP_USER`.

## Environment variables

**Backend** (`backend/.env`, or the hosting dashboard)

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `SMTP_USER` | yes | `you@gmail.com` | SMTP login, also the "from" address |
| `SMTP_PASS` | yes | 16-char app password | SMTP password, **never commit** |
| `SMTP_HOST` | no | `smtp.gmail.com` | SMTP server |
| `SMTP_PORT` | no | `465` | `465` (TLS) or `587` (STARTTLS) |
| `MAIL_TO` | no | `sales@…` | Inbox for viewing requests (defaults to `SMTP_USER`) |
| `MAIL_FROM_NAME` | no | `Aurelia Residences` | Display name on emails |
| `ALLOWED_ORIGINS` | yes in prod | `https://aurelia.vercel.app` | Comma-separated frontend origins for CORS |
| `SEND_CONFIRMATION` | no | `true` | Set `false` to skip the visitor confirmation |
| `PORT` | no | `4000` | Local / container port |

**Frontend** (`frontend/.env.local`, or Vercel project settings)

| Variable | Required | Example |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | yes | `https://aurelia-api.vercel.app` |

Secrets live only in environment variables. `.env*` files are git-ignored, and only `.env.example` files with placeholders are committed.

## Deployment

Both apps deploy from this monorepo as two Vercel projects.

**Frontend → Vercel**: import the repo, set **Root Directory** to `frontend` (Next.js is detected automatically), and add `NEXT_PUBLIC_API_URL`.

**Backend → Vercel (Bun runtime)**: import the same repo again as a second project, set **Root Directory** to `backend`, and use framework preset **Elysia**. `backend/vercel.json` sets `"bunVersion": "1.x"`, so functions run on Bun, and `src/index.ts` default-exports the Elysia app. Add the backend variables above, with `ALLOWED_ORIGINS` set to the frontend URL. Then check `https://<api>/health?smtp=1`, which runs a live SMTP login test.

**Alternative backend hosts**: `backend/Dockerfile` runs the API as a long-lived Bun server, and `render.yaml` is a Render Blueprint (New → Blueprint → pick this repo, fill in the secret variables). The same Dockerfile works on Railway and Fly.io.

## Assets and credits

| Asset | Source |
| --- | --- |
| Towers, site, city context, apartments, furniture, skyline | Built in code from three.js primitives (this repo) |
| Wood, stone, rug, facade and lit-window textures | Drawn on a `<canvas>` at runtime (`frontend/components/three/textures.ts`) |
| Sky | `Sky` shader from @react-three/drei (Preetham model) |
| Reflections | drei `Environment` with local `Lightformer`s, no HDRI download |
| Fonts | Cormorant Garamond and Manrope via Google Fonts (SIL Open Font License) |
| Libraries | Next.js, React, three.js, @react-three/fiber, @react-three/drei, zustand, Elysia, Nodemailer |

No third-party 3D models or photos are used. The project name, brand, prices and availability are invented for this assignment.

## Project structure

```
frontend/   Next.js app (3D experience + UI)
backend/    Bun + Elysia API (email), Dockerfile, vercel.json, tests
render.yaml optional Render blueprint for the backend
```
