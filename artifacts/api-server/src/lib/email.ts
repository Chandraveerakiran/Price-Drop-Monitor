import nodemailer, { type Transporter } from "nodemailer";
import { logger } from "./logger";

export interface PriceDropEmailData {
  to: string;
  userName: string | null;
  productTitle: string;
  store: "amazon" | "flipkart";
  imageUrl: string | null;
  productUrl: string;
  currency: string;
  currentPrice: number;
  targetPrice: number;
  originalPrice: number;
  savings: number;
}

interface EmailSender {
  send(data: PriceDropEmailData): Promise<void>;
}

function fmtMoney(n: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${currency} ${n.toFixed(0)}`;
  }
}

function buildHtml(d: PriceDropEmailData): string {
  const greeting = d.userName ? `Hello ${d.userName},` : "Hello,";
  const storeLabel = d.store === "amazon" ? "Amazon India" : "Flipkart";
  const img = d.imageUrl
    ? `<img src="${d.imageUrl}" alt="" style="max-width:240px;border-radius:12px;display:block;margin:0 auto 24px;" />`
    : "";
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f5f7fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a2332;">
  <div style="max-width:560px;margin:0 auto;padding:32px 16px;">
    <div style="background:#0f766e;color:#fff;padding:24px;border-radius:16px 16px 0 0;text-align:center;">
      <div style="font-size:13px;letter-spacing:2px;opacity:.85;text-transform:uppercase;">PriceDrop Alert</div>
      <div style="font-size:24px;font-weight:700;margin-top:6px;">Price Dropped!</div>
    </div>
    <div style="background:#fff;padding:32px 28px;border-radius:0 0 16px 16px;box-shadow:0 6px 24px rgba(15,118,110,.08);">
      <p style="margin:0 0 16px;font-size:16px;">${greeting}</p>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.5;color:#445;">Good news — your tracked product just hit your target price.</p>
      ${img}
      <div style="font-size:17px;font-weight:600;margin-bottom:6px;">${escapeHtml(d.productTitle)}</div>
      <div style="font-size:13px;color:#667;text-transform:uppercase;letter-spacing:1px;margin-bottom:24px;">${storeLabel}</div>

      <table style="width:100%;border-collapse:collapse;margin-bottom:28px;">
        <tr><td style="padding:8px 0;color:#667;font-size:14px;">Current price</td><td style="padding:8px 0;text-align:right;font-size:18px;font-weight:700;color:#0f766e;">${fmtMoney(d.currentPrice, d.currency)}</td></tr>
        <tr><td style="padding:8px 0;color:#667;font-size:14px;">Your target price</td><td style="padding:8px 0;text-align:right;font-size:14px;">${fmtMoney(d.targetPrice, d.currency)}</td></tr>
        <tr><td style="padding:8px 0;color:#667;font-size:14px;">Original price when added</td><td style="padding:8px 0;text-align:right;font-size:14px;text-decoration:line-through;color:#889;">${fmtMoney(d.originalPrice, d.currency)}</td></tr>
        <tr><td style="padding:12px 0 0;font-weight:600;font-size:14px;border-top:1px solid #eef0f4;">You save</td><td style="padding:12px 0 0;text-align:right;font-weight:700;font-size:18px;color:#0f766e;border-top:1px solid #eef0f4;">${fmtMoney(d.savings, d.currency)}</td></tr>
      </table>

      <div style="text-align:center;">
        <a href="${d.productUrl}" style="display:inline-block;background:#0f766e;color:#fff;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;">Buy Now</a>
      </div>
      <p style="margin:24px 0 0;text-align:center;font-size:12px;color:#889;"><a href="${d.productUrl}" style="color:#0f766e;">${d.productUrl}</a></p>
    </div>
    <div style="text-align:center;margin-top:24px;font-size:13px;color:#889;">Happy savings with PriceDrop Alert</div>
  </div>
</body></html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildText(d: PriceDropEmailData): string {
  const greeting = d.userName ? `Hello ${d.userName},` : "Hello,";
  const storeLabel = d.store === "amazon" ? "Amazon India" : "Flipkart";
  return `${greeting}

Good news! Your tracked product has dropped in price.

Product: ${d.productTitle}
Store: ${storeLabel}

Current Price: ${fmtMoney(d.currentPrice, d.currency)}
Your Target Price: ${fmtMoney(d.targetPrice, d.currency)}
Original Price When Added: ${fmtMoney(d.originalPrice, d.currency)}

You Save: ${fmtMoney(d.savings, d.currency)}

Buy Now: ${d.productUrl}

Happy savings with PriceDrop Alert`;
}

class ResendSender implements EmailSender {
  constructor(
    private apiKey: string,
    private from: string,
  ) {}
  async send(d: PriceDropEmailData): Promise<void> {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: [d.to],
        subject: "Price Dropped! Save on your tracked product",
        html: buildHtml(d),
        text: buildText(d),
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Resend ${res.status}: ${body.slice(0, 300)}`);
    }
  }
}

class SmtpSender implements EmailSender {
  constructor(
    private transporter: Transporter,
    private from: string,
  ) {}
  async send(d: PriceDropEmailData): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to: d.to,
      subject: "Price Dropped! Save on your tracked product",
      html: buildHtml(d),
      text: buildText(d),
    });
  }
}

class NoopSender implements EmailSender {
  async send(d: PriceDropEmailData): Promise<void> {
    logger.warn(
      {
        to: d.to,
        product: d.productTitle,
      },
      "[email-noop] No email provider configured. Configure RESEND_API_KEY or SMTP_* env vars to actually deliver alerts.",
    );
  }
}

let cachedSender: EmailSender | null = null;

function pickSender(): EmailSender {
  if (cachedSender) return cachedSender;

  const resendKey = process.env["RESEND_API_KEY"];
  const fromAddr =
    process.env["EMAIL_FROM"] || "PriceDrop Alert <onboarding@resend.dev>";

  if (resendKey) {
    logger.info("Using Resend email sender");
    cachedSender = new ResendSender(resendKey, fromAddr);
    return cachedSender;
  }

  const smtpHost = process.env["SMTP_HOST"];
  const smtpUser = process.env["SMTP_USER"];
  const smtpPass = process.env["SMTP_PASS"];
  if (smtpHost && smtpUser && smtpPass) {
    logger.info({ host: smtpHost }, "Using SMTP email sender");
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env["SMTP_PORT"] || 587),
      secure: process.env["SMTP_SECURE"] === "true",
      auth: { user: smtpUser, pass: smtpPass },
    });
    cachedSender = new SmtpSender(transporter, fromAddr);
    return cachedSender;
  }

  logger.warn(
    "No email provider configured. Set RESEND_API_KEY (preferred) or SMTP_HOST/SMTP_USER/SMTP_PASS to enable email delivery.",
  );
  cachedSender = new NoopSender();
  return cachedSender;
}

export async function sendPriceDropEmail(
  d: PriceDropEmailData,
): Promise<{ ok: boolean; error?: string }> {
  if (!d.to) return { ok: false, error: "No recipient email" };
  try {
    await pickSender().send(d);
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown email error";
    logger.error({ err, to: d.to }, "Failed to send price drop email");
    return { ok: false, error: message };
  }
}

export function emailProviderConfigured(): boolean {
  return Boolean(
    process.env["RESEND_API_KEY"] ||
      (process.env["SMTP_HOST"] &&
        process.env["SMTP_USER"] &&
        process.env["SMTP_PASS"]),
  );
}
