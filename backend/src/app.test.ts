import { describe, expect, it } from "bun:test";

// Must be set before the app (and its config) is imported.
process.env.SMTP_USER = "test@example.com";
process.env.SMTP_PASS = "x";
const { createApp } = await import("./routes");

const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

const valid = () => ({
  name: "Ada Lovelace",
  email: "ada@example.com",
  phone: "+1 555 010 2030",
  preferredDate: tomorrow(),
  message: "Interested in a corner unit.",
  tower: "A",
  level: 12,
  unit: "A-1201",
  unitType: "3 Bed Corner",
});

const post = (app: { handle: (r: Request) => Promise<Response> }, body: unknown, ip = "1.1.1.1") =>
  app.handle(
    new Request("http://localhost/api/viewings", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );

describe("POST /api/viewings", () => {
  it("sends emails for a valid booking", async () => {
    const sent: unknown[] = [];
    const app = createApp(async (b) => (sent.push(b), { messageId: "1", confirmationSent: true }));
    const res = await post(app, valid());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, confirmationSent: true });
    expect(sent).toHaveLength(1);
  });

  it("rejects an invalid email", async () => {
    const app = createApp(async () => ({ messageId: "1", confirmationSent: true }));
    const res = await post(app, { ...valid(), email: "not-an-email" }, "2.2.2.2");
    expect(res.status).toBe(422);
  });

  it("rejects a date in the past", async () => {
    const app = createApp(async () => ({ messageId: "1", confirmationSent: true }));
    const res = await post(app, { ...valid(), preferredDate: "2020-01-01" }, "3.3.3.3");
    expect(res.status).toBe(422);
  });

  it("silently drops honeypot submissions", async () => {
    let called = false;
    const app = createApp(async () => ((called = true), { messageId: "1", confirmationSent: true }));
    const res = await post(app, { ...valid(), company: "spam inc" }, "4.4.4.4");
    expect(res.status).toBe(200);
    expect(called).toBe(false);
  });

  it("rate limits after 5 requests", async () => {
    const app = createApp(async () => ({ messageId: "1", confirmationSent: true }));
    for (let i = 0; i < 5; i++) expect((await post(app, valid(), "5.5.5.5")).status).toBe(200);
    expect((await post(app, valid(), "5.5.5.5")).status).toBe(429);
  });

  it("returns 502 when SMTP fails", async () => {
    const app = createApp(async () => {
      throw new Error("boom");
    });
    expect((await post(app, valid(), "6.6.6.6")).status).toBe(502);
  });
});
