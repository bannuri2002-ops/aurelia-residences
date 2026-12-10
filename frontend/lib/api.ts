export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");

export interface BookingPayload {
  name: string;
  email: string;
  phone: string;
  preferredDate: string;
  message?: string;
  tower?: string;
  level?: number;
  unit?: string;
  unitType?: string;
  company?: string; // honeypot
}

export async function sendBooking(payload: BookingPayload): Promise<{ ok: boolean; error?: string; field?: string; confirmationSent?: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);
  try {
    const res = await fetch(`${API_URL}/api/viewings`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || `Request failed (${res.status})`, field: data.field };
    return { ok: true, confirmationSent: data.confirmationSent };
  } catch (err) {
    const aborted = (err as Error).name === "AbortError";
    return { ok: false, error: aborted ? "The server took too long to respond. Please try again." : "Couldn't reach the server. Check your connection and try again." };
  } finally {
    clearTimeout(timer);
  }
}
