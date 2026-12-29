
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";

export const runtime = "nodejs";

const WEBHOOK_SECRET = process.env.PADDLE_WEBHOOK_SECRET;

function verifyPaddleSignature(
  rawBody: string,
  signature: string,
): boolean {
  if (!WEBHOOK_SECRET || !signature) return false;

  const parts = signature.split(";");

  const timestamp = parts
    .find((part) => part.startsWith("ts="))
    ?.slice(3);

  const signatures = parts
    .filter((part) => part.startsWith("h1="))
    .map((part) => part.slice(3));

  if (!timestamp || signatures.length === 0) return false;

  const timestampNumber = Number(timestamp);

  if (!Number.isFinite(timestampNumber)) return false;

  // Reject signatures older than 5 minutes.
  if (Math.abs(Date.now() / 1000 - timestampNumber) > 300) {
    return false;
  }

  const signedPayload = `${timestamp}:${rawBody}`;

  const expectedSignature = createHmac("sha256", WEBHOOK_SECRET)
    .update(signedPayload)
    .digest("hex");

  return signatures.some((received) => {
    if (!/^[a-fA-F0-9]{64}$/.test(received)) return false;

    const expected = Buffer.from(expectedSignature, "hex");
    const actual = Buffer.from(received, "hex");

    return timingSafeEqual(expected, actual);
  });
}

export async function POST(request: NextRequest) {
  try {
    if (!WEBHOOK_SECRET) {
      console.error("Paddle webhook secret is missing.");

      return NextResponse.json(
        { error: "Webhook configuration error" },
        { status: 500 },
      );
    }

    const rawBody = await request.text();

    const signature = request.headers.get("Paddle-Signature");

    if (!signature || !verifyPaddleSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 },
      );
    }

    let event: {
      event_id?: string;
      event_type?: string;
      occurred_at?: string;
      data?: unknown;
    };

    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400 },
      );
    }

    if (!event.event_id || !event.event_type) {
      return NextResponse.json(
        { error: "Missing event information" },
        { status: 400 },
      );
    }

    console.log("Verified Paddle webhook:", {
      event_id: event.event_id,
      event_type: event.event_type,
    });

    // Event processing will be added in the next stage.

    return NextResponse.json({
      success: true,
      received: true,
      event_id: event.event_id,
      event_type: event.event_type,
    });
  } catch (error) {
    console.error("Paddle webhook error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
