import nodemailer from "nodemailer";
import { ContactMessage } from "@/types/portfolio";

const DEFAULT_RECIPIENT = "nirmalyaghosh2127@gmail.com";

export interface EmailDeliveryResult {
  delivered: boolean;
  provider?: "resend" | "gmail" | "smtp" | "web3forms";
  error?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatIstDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function buildEmailBodies(record: ContactMessage) {
  const istTime = formatIstDateTime(record.receivedAt);
  const firstName = record.name.split(/\s+/)[0] || record.name;

  // Concise subject so mobile Gmail never truncates away the sender or topic
  const emailSubject = record.subject
    ? `${record.subject} — ${record.name}`
    : `New Portfolio Inquiry from ${record.name}`;

  const cleanSnippet = record.message.replace(/\s+/g, " ").trim().slice(0, 120);
  const preheaderText = `"${cleanSnippet}${record.message.length > 120 ? "..." : ""}" — ${record.email} · ${istTime} IST`;

  const replySubject = encodeURIComponent(`Re: ${record.subject || "Your Portfolio Inquiry"}`);
  const replyMailto = `mailto:${encodeURIComponent(record.email)}?subject=${replySubject}`;

  const text = [
    `NEW PORTFOLIO INQUIRY`,
    `========================================`,
    `From: ${record.name} <${record.email}>`,
    record.subject ? `Topic: ${record.subject}` : null,
    `Received: ${istTime} IST`,
    ``,
    `Message:`,
    record.message,
    ``,
    `----------------------------------------`,
    `Reply directly to ${record.email} to respond to ${firstName}.`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif; color: #0f172a;">
        <!-- Inbox Preheader Snippet (replaces generic header text in Gmail preview) -->
        <div style="display: none; font-size: 1px; color: #f1f5f9; line-height: 1px; max-height: 0; max-width: 0; opacity: 0; overflow: hidden; mso-hide: all;">
          ${escapeHtml(preheaderText)}
          &#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
        </div>

        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
          <tr>
            <td style="padding: 20px 24px; background: linear-gradient(135deg, #0b1220 0%, #1e3a8a 100%); color: #ffffff;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #93c5fd;">
                    NG · PORTFOLIO INBOX
                  </td>
                  <td align="right" style="font-size: 11px; color: #cbd5e1;">
                    ${escapeHtml(istTime)} IST
                  </td>
                </tr>
              </table>
              <h1 style="margin: 10px 0 0; font-size: 20px; font-weight: 700; line-height: 1.3; color: #ffffff;">
                ${escapeHtml(record.subject || `New Message from ${record.name}`)}
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding: 24px;">
              <!-- Message Content First -->
              <div style="border-left: 3px solid #2563eb; background: #f8fafc; border-radius: 0 12px 12px 0; padding: 16px 18px; margin-bottom: 20px;">
                <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #475569;">
                  Message
                </p>
                <div style="font-size: 15px; line-height: 1.65; color: #0f172a; white-space: pre-wrap;">${escapeHtml(record.message)}</div>
              </div>

              <!-- Structured Sender Metadata -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; margin-bottom: 22px;">
                <tr>
                  <td style="padding: 10px 14px; font-size: 12px; color: #64748b; border-bottom: 1px solid #f1f5f9; width: 96px;">Sender</td>
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #0f172a; border-bottom: 1px solid #f1f5f9;">${escapeHtml(record.name)}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-size: 12px; color: #64748b; border-bottom: 1px solid #f1f5f9;">Reply-To</td>
                  <td style="padding: 10px 14px; font-size: 13px; border-bottom: 1px solid #f1f5f9;">
                    <a href="mailto:${escapeHtml(record.email)}" style="color: #1d4ed8; font-weight: 600; text-decoration: none;">${escapeHtml(record.email)}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 10px 14px; font-size: 12px; color: #64748b;">Topic</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #334155;">${escapeHtml(record.subject || "General Portfolio Inquiry")}</td>
                </tr>
              </table>

              <!-- Primary Quick Reply CTA -->
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="border-radius: 10px; background: #2563eb;">
                    <a href="${replyMailto}" style="display: inline-block; padding: 11px 20px; font-size: 13px; font-weight: 600; color: #ffffff; text-decoration: none;">
                      Reply to ${escapeHtml(firstName)} &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding: 14px 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
              Sent via <a href="https://nirmalya-portfolio.vercel.app" style="color: #1d4ed8; text-decoration: none; font-weight: 600;">nirmalya-portfolio.vercel.app</a> · Message ID: ${escapeHtml(record.id)}
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return { emailSubject, text, html };
}

/**
 * Returns true if at least one automated direct-email transport is configured.
 */
export function hasEmailTransportConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY ||
      process.env.GMAIL_APP_PASSWORD ||
      (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) ||
      process.env.WEB3FORMS_ACCESS_KEY
  );
}

/**
 * Sends a portfolio contact form submission directly to the owner's email inbox.
 */
export async function sendPortfolioContactEmail(
  record: ContactMessage,
  recipientInput?: string
): Promise<EmailDeliveryResult> {
  const recipient = (
    recipientInput ||
    process.env.OWNER_EMAIL ||
    DEFAULT_RECIPIENT
  ).trim();
  const { emailSubject, text, html } = buildEmailBodies(record);

  if (process.env.RESEND_API_KEY) {
    try {
      const fromAddress =
        process.env.RESEND_FROM || "Nirmalya Portfolio <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [recipient],
          reply_to: record.email,
          subject: emailSubject,
          text,
          html,
        }),
      });
      if (res.ok) {
        return { delivered: true, provider: "resend" };
      }
      const errText = await res.text().catch(() => "Resend error");
      return { delivered: false, provider: "resend", error: errText };
    } catch (err) {
      return {
        delivered: false,
        provider: "resend",
        error: err instanceof Error ? err.message : "Resend request failed",
      };
    }
  }

  if (process.env.GMAIL_APP_PASSWORD) {
    try {
      const gmailUser = (process.env.GMAIL_USER || recipient).trim();
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, ""),
        },
      });
      const safeDisplayName = record.name.replace(/["<>]/g, "").trim();
      await transporter.sendMail({
        from: `"${safeDisplayName} (Portfolio)" <${gmailUser}>`,
        to: recipient,
        replyTo: `"${safeDisplayName}" <${record.email}>`,
        subject: emailSubject,
        text,
        html,
      });
      return { delivered: true, provider: "gmail" };
    } catch (err) {
      return {
        delivered: false,
        provider: "gmail",
        error: err instanceof Error ? err.message : "Gmail SMTP send failed",
      };
    }
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      const safeDisplayName = record.name.replace(/["<>]/g, "").trim();
      await transporter.sendMail({
        from: `"${safeDisplayName} (Portfolio)" <${process.env.SMTP_USER}>`,
        to: recipient,
        replyTo: `"${safeDisplayName}" <${record.email}>`,
        subject: emailSubject,
        text,
        html,
      });
      return { delivered: true, provider: "smtp" };
    } catch (err) {
      return {
        delivered: false,
        provider: "smtp",
        error: err instanceof Error ? err.message : "SMTP send failed",
      };
    }
  }

  if (process.env.WEB3FORMS_ACCESS_KEY) {
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: process.env.WEB3FORMS_ACCESS_KEY,
          name: record.name,
          email: record.email,
          subject: emailSubject,
          message: text,
        }),
      });
      const json = (await res.json()) as { success?: boolean; message?: string };
      if (res.ok && json.success) {
        return { delivered: true, provider: "web3forms" };
      }
      return {
        delivered: false,
        provider: "web3forms",
        error: json.message || "Web3Forms delivery failed",
      };
    } catch (err) {
      return {
        delivered: false,
        provider: "web3forms",
        error: err instanceof Error ? err.message : "Web3Forms request failed",
      };
    }
  }

  return { delivered: false, error: "No automated email transport configured." };
}
