import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import { config, smtpConfigured } from "./config";
import { sendBookingEmails, verifySmtp } from "./mailer";
import type { Booking } from "./templates";

type Sender = (b: Booking) => Promise<{ messageId: string; confirmationSent: boolean }>;

/** Very small in-memory rate limiter: N requests per window per IP. Good enough for one instance. */
function rateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string) => {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}

const todayUtc = () => new Date().toISOString().slice(0, 10);

const BookingBody = t.Object({
  name: t.String({ minLength: 2, maxLength: 80 }),
  email: t.String({ format: "email", maxLength: 120 }),
  phone: t.String({ minLength: 7, maxLength: 25, pattern: "^[+0-9 ()\\-.]{7,25}$" }),
  preferredDate: t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }),
  message: t.Optional(t.String({ maxLength: 1000 })),
  tower: t.Optional(t.String({ maxLength: 4 })),
  level: t.Optional(t.Number({ minimum: 0, maximum: 100 })),
  unit: t.Optional(t.String({ maxLength: 12 })),
  unitType: t.Optional(t.String({ maxLength: 40 })),
  // Honeypot: real users never see or fill this field.
  company: t.Optional(t.String({ maxLength: 200 })),
});

export function createApp(send: Sender = sendBookingEmails) {
  const allow = rateLimiter(5, 10 * 60 * 1000);

  return new Elysia()
    .use(
      cors({
        origin: (request) => {
          const origin = request.headers.get("origin");
          if (!origin) return true;
          return config.allowedOrigins.includes("*") || config.allowedOrigins.includes(origin.replace(/\/$/, ""));
        },
        methods: ["GET", "POST", "OPTIONS"],
        allowedHeaders: ["Content-Type"],
        maxAge: 600,
      }),
    )
    .onError(({ code, error, set }) => {
      if (code === "VALIDATION") {
        set.status = 422;
        const first = (error as { all?: { path?: string; summary?: string; message?: string }[] }).all?.[0];
        const field = first?.path?.replace(/^\//, "") || "input";
        return { ok: false, error: `Please check the ${field} field.`, field };
      }
      if (code === "NOT_FOUND") {
        set.status = 404;
        return { ok: false, error: "Not found" };
      }
      console.error("[api] unexpected error:", error);
      set.status = 500;
      return { ok: false, error: "Something went wrong. Please try again." };
    })
    .get("/", () => ({ name: "Aurelia Residences API", runtime: `Bun ${Bun.version}`, docs: "/health" }))
    .get("/health", async ({ query }) => ({
      ok: true,
      smtpConfigured: smtpConfigured(),
      // Live SMTP login check only on demand: /health?smtp=1
      smtpReachable: query.smtp === "1" ? await verifySmtp() : undefined,
    }))
    .post(
      "/api/viewings",
      async ({ body, set, request, server }) => {
        if (body.company) {
          // Bot filled the honeypot: pretend success, send nothing.
          return { ok: true };
        }
        const ip =
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          server?.requestIP(request)?.address ||
          "unknown";
        if (!allow(ip)) {
          set.status = 429;
          return { ok: false, error: "Too many requests. Please try again in a few minutes." };
        }
        if (body.preferredDate < todayUtc()) {
          set.status = 422;
          return { ok: false, error: "Please choose a date from today onwards.", field: "preferredDate" };
        }
        if (!smtpConfigured()) {
          set.status = 503;
          return { ok: false, error: "Email service is not configured on the server." };
        }
        const { company: _hp, ...booking } = body;
        const clean: Booking = { ...booking, name: booking.name.trim(), message: booking.message?.trim() };
        try {
          const result = await send(clean);
          return { ok: true, confirmationSent: result.confirmationSent };
        } catch (err) {
          console.error("[api] sending failed:", (err as Error).message);
          set.status = 502;
          return { ok: false, error: "We couldn't send your request right now. Please try again shortly." };
        }
      },
      { body: BookingBody },
    );
}
