import { createApp } from "./routes";
import { config, smtpConfigured } from "./config";

const app = createApp();

// On Vercel the platform handles the server; everywhere else (local, Render, Railway, Fly) we listen ourselves.
if (!process.env.VERCEL) {
  app.listen({ port: config.port, hostname: "0.0.0.0" });
  console.log(`Aurelia API on http://localhost:${config.port} · SMTP configured: ${smtpConfigured()}`);
  console.log(`Allowed origins: ${config.allowedOrigins.join(", ")}`);
}

export default app;
