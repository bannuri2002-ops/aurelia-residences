import nodemailer, { type Transporter } from "nodemailer";
import { config, smtpConfigured } from "./config";
import { teamEmail, visitorEmail, type Booking } from "./templates";

let transporter: Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465, // 465 = implicit TLS, 587 = STARTTLS
      auth: { user: config.smtp.user, pass: config.smtp.pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transporter;
}

export async function sendBookingEmails(b: Booking) {
  if (!smtpConfigured()) throw new Error("SMTP is not configured (SMTP_USER / SMTP_PASS missing)");
  const t = getTransporter();
  const from = `"${config.fromName}" <${config.smtp.user}>`;

  const team = teamEmail(b);
  const info = await t.sendMail({ from, to: config.mailTo, replyTo: b.email, ...team });

  let confirmationSent = false;
  if (config.sendConfirmation) {
    try {
      await t.sendMail({ from, to: b.email, replyTo: config.mailTo, ...visitorEmail(b) });
      confirmationSent = true;
    } catch (err) {
      // The booking itself went through; a failed courtesy email should not fail the request.
      console.error("[mail] confirmation email failed:", (err as Error).message);
    }
  }
  return { messageId: info.messageId, confirmationSent };
}

export async function verifySmtp() {
  if (!smtpConfigured()) return false;
  try {
    await getTransporter().verify();
    return true;
  } catch (err) {
    console.error("[mail] SMTP verify failed:", (err as Error).message);
    return false;
  }
}
