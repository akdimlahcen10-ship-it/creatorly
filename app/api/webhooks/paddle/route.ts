import { NextRequest, NextResponse } from "next/server";
import { Environment, Paddle } from "@paddle/paddle-node-sdk";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

const apiKey = process.env.PADDLE_API_KEY;
const webhookSecret = process.env.PADDLE_WEBHOOK_SECRET;

const environment =
  process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production"
    ? Environment.production
    : Environment.sandbox;

const paddle = apiKey
  ? new Paddle(apiKey, { environment })
  : null;

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as JsonObject;
  }

  return {};
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0
    ? value
    : null;
}

function getCustomData(data: JsonObject): JsonObject {
  return asObject(data.custom_data);
}

function getPriceId(data: JsonObject): string | null {
  const items = Array.isArray(data.items) ? data.items : [];
  const firstItem = asObject(items[0]);
  const price = asObject(firstItem.price);

  return asString(price.id);
}

async function saveSubscription(
  eventId: string,
  eventType: string,
  data: JsonObject,
) {
  const subscriptionId = asString(data.id);

  if (!subscriptionId) {
    throw new Error("Subscription ID is missing.");
  }

  const customData = getCustomData(data);

  let userId = asString(customData.user_id);
  let planId = asString(customData.plan_id);

  // Preserve the existing account association if custom_data is absent.
  const { data: existing } = await supabaseAdmin
    .from("subscriptions")
    .select("user_id, plan_id")
    .eq("paddle_subscription_id", subscriptionId)
    .maybeSingle();

  userId = userId ?? existing?.user_id ?? null;
  planId = planId ?? existing?.plan_id ?? null;

  if (!planId) {
    const priceId = getPriceId(data);

    if (priceId) {
      const { data: plan } = await supabaseAdmin
        .from("plans")
        .select("id")
        .eq("paddle_price_id", priceId)
        .eq("is_active", true)
        .maybeSingle();

      planId = plan?.id ?? null;
    }
  }

  if (!userId || !planId) {
    throw new Error(
      "Could not identify the user or plan for this subscription.",
    );
  }

  const currentPeriod = asObject(data.current_billing_period);
  const scheduledChange = asObject(data.scheduled_change);

  const status = asString(data.status) ?? "active";

  const allowedStatuses = [
    "pending",
    "trialing",
    "active",
    "past_due",
    "paused",
    "canceled",
    "expired",
  ];

  if (!allowedStatuses.includes(status)) {
    throw new Error(`Unsupported subscription status: ${status}`);
  }

  const subscriptionRow = {
    user_id: userId,
    plan_id: planId,
    paddle_subscription_id: subscriptionId,
    status,
    current_period_start:
      asString(currentPeriod.starts_at),
    current_period_end:
      asString(currentPeriod.ends_at),
    cancel_at_period_end:
      scheduledChange.action === "cancel",
    canceled_at:
      status === "canceled"
        ? asString(data.updated_at) ?? new Date().toISOString()
        : null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabaseAdmin
    .from("subscriptions")
    .upsert(subscriptionRow, {
      onConflict: "paddle_subscription_id",
    });

  if (error) {
    throw error;
  }

  const { error: eventUpdateError } = await supabaseAdmin
    .from("webhook_events")
    .update({
      processing_status: "processed",
      processed_at: new Date().toISOString(),
      error_message: null,
    })
    .eq("event_id", eventId);

  if (eventUpdateError) {
    throw eventUpdateError;
  }
}

async function processTransaction(
  eventId: string,
  eventType: string,
  occurredAt: string | null,
  data: JsonObject,
) {
  const customData = getCustomData(data);

  const userId = asString(customData.user_id);
  const planId = asString(customData.plan_id);
  const transactionId = asString(data.id);
  const currency = asString(data.currency_code);

  const details = asObject(data.details);
  const totals = asObject(details.totals);
  const amountValue = totals.total;

  const amount =
    typeof amountValue === "string" ||
    typeof amountValue === "number"
      ? Number(amountValue)
      : NaN;

  if (
    !userId ||
    !planId ||
    !transactionId ||
    !currency ||
    !Number.isSafeInteger(amount) ||
    amount < 0
  ) {
    throw new Error(
      "Transaction is missing valid payment or account information.",
    );
  }

  // The current SQL payment function supports Pro and Premium only.
  const { data: plan, error: planError } = await supabaseAdmin
    .from("plans")
    .select("id, code")
    .eq("id", planId)
    .eq("is_active", true)
    .single();

  if (planError || !plan) {
    throw new Error("The transaction plan could not be found.");
  }

  if (plan.code !== "pro" && plan.code !== "premium") {
    throw new Error(
      "The current payment SQL function supports Pro and Premium only. Ad-Free needs its own fulfillment logic.",
    );
  }

  const { error } = await supabaseAdmin.rpc(
    "process_paddle_payment",
    {
      p_event_id: eventId,
      p_event_type: eventType,
      p_transaction_id: transactionId,
      p_user_id: userId,
      p_plan_id: planId,
      p_amount: amount,
      p_currency: currency.toUpperCase(),
      p_paid_at: occurredAt,
    },
  );

  if (error) {
    throw error;
  }

  // Attach the transaction to its subscription when Paddle provides one.
  const subscriptionId = asString(data.subscription_id);

  if (subscriptionId) {
    const { data: subscription } = await supabaseAdmin
      .from("subscriptions")
      .select("id")
      .eq("paddle_subscription_id", subscriptionId)
      .maybeSingle();

    if (subscription?.id) {
      const { error: paymentUpdateError } = await supabaseAdmin
        .from("payments")
        .update({ subscription_id: subscription.id })
        .eq("paddle_transaction_id", transactionId);

      if (paymentUpdateError) {
        throw paymentUpdateError;
      }
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!paddle || !webhookSecret) {
      console.error("Paddle webhook configuration is missing.");

      return NextResponse.json(
        { error: "Webhook configuration error." },
        { status: 500 },
      );
    }

    const rawBody = await request.text();
    const signature = request.headers.get("Paddle-Signature") ?? "";

    if (!signature || !rawBody) {
      return NextResponse.json(
        { error: "Missing webhook signature or body." },
        { status: 400 },
      );
    }

    let event: JsonObject;

    try {
      const verifiedEvent = await paddle.webhooks.unmarshal(
        rawBody,
        webhookSecret,
        signature,
      );

      event = verifiedEvent as unknown as JsonObject;
    } catch (error) {
      console.error("Paddle signature verification failed:", error);

      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 },
      );
    }

    const eventId = asString(event.eventId);
    const eventType = asString(event.eventType);
    const occurredAt = asString(event.occurredAt);
    const data = asObject(event.data);

    if (!eventId || !eventType) {
      return NextResponse.json(
        { error: "Missing event information." },
        { status: 400 },
      );
    }

    console.log("Verified Paddle event:", eventType, eventId);

    if (eventType === "transaction.completed") {
      await processTransaction(
        eventId,
        eventType,
        occurredAt,
        data,
      );

      return NextResponse.json({
        success: true,
        received: true,
        eventId,
        eventType,
      });
    }

    const subscriptionEvents = [
      "subscription.created",
      "subscription.updated",
      "subscription.activated",
      "subscription.resumed",
      "subscription.paused",
      "subscription.past_due",
      "subscription.canceled",
    ];

    if (subscriptionEvents.includes(eventType)) {
      const { error: insertError } = await supabaseAdmin
        .from("webhook_events")
        .insert({
          event_id: eventId,
          event_type: eventType,
          processing_status: "processing",
        });

      if (insertError?.code === "23505") {
        return NextResponse.json({
          success: true,
          duplicate: true,
          eventId,
        });
      }

      if (insertError) {
        throw insertError;
      }

      try {
        await saveSubscription(eventId, eventType, data);
      } catch (error) {
        await supabaseAdmin
          .from("webhook_events")
          .update({
            processing_status: "failed",
            error_message:
              error instanceof Error
                ? error.message.slice(0, 1000)
                : "Subscription processing failed.",
          })
          .eq("event_id", eventId);

        throw error;
      }

      return NextResponse.json({
        success: true,
        received: true,
        eventId,
        eventType,
      });
    }

    // Acknowledge events that this application does not need.
    return NextResponse.json({
      success: true,
      ignored: true,
      eventId,
      eventType,
    });
  } catch (error) {
    console.error("Paddle webhook processing error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 },
    );
  }
}