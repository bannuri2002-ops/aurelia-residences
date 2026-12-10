// Central place for configuration. Every secret comes from environment variables.
const env = (key: string, fallback = "") => (process.env[key] ?? fallback).trim();

export const config = {
  port: Number(env("PORT", "4000")),
  smtp: {
    host: env("SMTP_HOST", "smtp.gmail.com"),
    port: Number(env("SMTP_PORT", "465")),
    user: env("SMTP_USER"),
    pass: env("SMTP_PASS"),
  },
  mailTo: env("MAIL_TO") || env("SMTP_USER"),
  fromName: env("MAIL_FROM_NAME", "Aurelia Residences"),
  sendConfirmation: env("SEND_CONFIRMATION", "true") !== "false",
  allowedOrigins: env("ALLOWED_ORIGINS", "http://localhost:3000")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean),
};

export const smtpConfigured = () => Boolean(config.smtp.user && config.smtp.pass);
