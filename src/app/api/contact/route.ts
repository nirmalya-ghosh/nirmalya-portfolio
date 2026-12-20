import {claimSecuritySlot} from "@/lib/security-store";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { hasEmailTransportConfigured, sendPortfolioContactEmail } from "@/lib/mailer";
import { ContactPayloadError, readContactPayload, reserveContactSubmission } from "@/lib/contact-limits";
import { readStore, updatePortfolioStore } from "@/lib/storage";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function GET() {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner authentication required." }, { status: 401 });
  }

  const store = await readStore();
  return NextResponse.json({ messages: store.contactMessages || [] });
}

export async function POST(req: NextRequest) {
  try {
    const { name, email, subject, message } = await readContactPayload(req);

    if (name.length > 100 || email.length > 254 || subject.length > 160 || message.length > 4000) {
      return NextResponse.json({ error: "Use up to 100 characters for your name, 160 for the subject, and 4,000 for the message." }, { status: 400 });
    }

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Please enter your name (at least 2 characters).", field: "name" },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address.", field: "email" },
        { status: 400 }
      );
    }

    if (!message) {
      return NextResponse.json(
        {
          error: "Please enter a message.",
          field: "message",
        },
        { status: 400 }
      );
    }

    const retryAfter = await reserveContactSubmission(req);
    if (retryAfter) {
      return NextResponse.json({ error: "Too many messages. Please try again in a few minutes." }, {
        status: 429, headers: { "Retry-After": String(retryAfter) },
      });
    }

    const submission=req.headers.get("idempotency-key")
 if(submission&&/^[a-f0-9-]{36}$/.test(submission)&&!await claimSecuritySlot("contact","submission:"+submission,Date.now()+86400000))return NextResponse.json({error:"Submission already received. Check delivery before retrying."},{status:409})
    const record = {
      id: `msg-${randomUUID()}`,
      name,
      email,
      subject: subject || undefined,
      message,
      receivedAt: new Date().toISOString(),
    };

    const recipient = await updatePortfolioStore((store) => {
      store.contactMessages = [record, ...(store.contactMessages ?? [])].slice(0, 100);
      return process.env.OWNER_EMAIL || store.content.contact.email || "nirmalyaghosh2127@gmail.com";
    });

    let emailDelivered = false;
    let provider: string | undefined;

    if (hasEmailTransportConfigured()) {
      const delivery = await sendPortfolioContactEmail(record, recipient);
      emailDelivered = delivery.delivered;
      provider = delivery.provider;
      if (!delivery.delivered) {
        console.error("[contact] Email delivery failed:", delivery.error);
        return NextResponse.json(
          {
            error: `Message saved to inbox, but email delivery failed. Please check SMTP/Resend settings or write to ${recipient}.`,
            savedToInbox: true,
          },
          { status: 502 }
        );
      }
    }

    if (process.env.CONTACT_WEBHOOK_URL) {
      await fetch(process.env.CONTACT_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      }).catch(() => null);
    }

    return NextResponse.json({
      ok: true,
      id: record.id,
      receivedAt: record.receivedAt,
      emailDelivered,
      provider,
      recipient,
      message: emailDelivered
        ? `Message sent directly to ${recipient}! Nirmalya will get back to you shortly.`
        : `Saved to Nirmalya's inbox (direct email delivery awaiting server SMTP/Resend key).`,
    });
  } catch (error) {
    if (error instanceof ContactPayloadError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to send message right now." }, { status: 503 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireOwnerSession();
  } catch {
    return NextResponse.json({ error: "Owner authentication required." }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Message id is required." }, { status: 400 });
  }

  const messages = await updatePortfolioStore((store) => {
    store.contactMessages = (store.contactMessages ?? []).filter((message) => message.id !== id);
    return store.contactMessages;
  });
  return NextResponse.json({ ok: true, messages });
}
