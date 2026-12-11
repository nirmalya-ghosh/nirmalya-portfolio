import { NextRequest, NextResponse } from "next/server";
import { requireOwnerSession } from "@/lib/auth";
import { hasEmailTransportConfigured, sendPortfolioContactEmail } from "@/lib/mailer";
import { readStore, writeStore } from "@/lib/storage";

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
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    };

    const name = body.name?.trim() || "";
    const email = body.email?.trim() || "";
    const subject = body.subject?.trim() || "";
    const message = body.message?.trim() || "";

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

    const record = {
      id: `msg-${Date.now()}`,
      name,
      email,
      subject: subject || undefined,
      message,
      receivedAt: new Date().toISOString(),
    };

    const store = await readStore();
    store.contactMessages = [record, ...(store.contactMessages || [])].slice(0, 100);
    await writeStore(store);

    const recipient =
      process.env.OWNER_EMAIL || store.content.contact.email || "nirmalyaghosh2127@gmail.com";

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
  } catch {
    return NextResponse.json({ error: "Unable to send message." }, { status: 400 });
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

  const store = await readStore();
  store.contactMessages = (store.contactMessages || []).filter((m) => m.id !== id);
  await writeStore(store);

  return NextResponse.json({ ok: true, messages: store.contactMessages });
}
