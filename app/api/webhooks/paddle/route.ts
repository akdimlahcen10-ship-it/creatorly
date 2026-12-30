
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

type JsonObject = Record<string, any>;

function asObject(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0
    ? value
    : null;
}

// Supports both Paddle SDK camelCase and raw API snake_case.
function field(
  object: JsonObject,
  camel: string,
  snake: string,
): any {
  return object[camel] ?? object[snake];
}

function getCustomData(data: JsonObject): JsonObject {
  return asObject(field(data, "customData", "custom_data"));
}

function getPriceId(data: JsonObject): string | null {
  const items = Array.isArray(data.items) ? data.items : [];
  const firstItem = asObject(items[0]);
  const price = asObject(firstItem.price);

  return asString(price.id);
}

async function saveSubscription(
  eventId: string,
  data: JsonObject,
) {
  const subscriptionId = asString(data.id);

  if (!subscriptionId) {
    throw new Error("Subscription ID is missing.");
  }

  const customData = getCustomData(data);

  let userId = asString(customData.user_id);
  let planId = asString(customData.plan_id);

  const { data: existing, error: existingError } =
    await supabaseAdmin
      .from("subscriptions")
      .select("user_id, plan_id")
      .eq("paddle_subscription_id", subscriptionId)
      .maybeSingle();

  if (existingError) throw existingError;

  userId = userId ?? existing?.user_id ?? null;
  planId = planId ?? existing?.plan_id ?? null;

  if (!planId) {
    const priceId = getPriceId(data);

    if (priceId) {
      const { data: plan, error } = await supabaseAdmin
        .from("plans")
        .select("id")
        .eq("paddle_price_id", priceId)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;

      planId = plan?.id ?? null;
    }
  }

  if (!userId || !planId) {
    throw new Error(
      "Could not identify the user or plan for this subscription.",
    );
  }

  const currentPeriod = asObject(
    field(data, "currentBillingPeriod", "current_billing_period"),
  );

  const scheduledChange = asObject(
    field(data, "scheduledChange", "scheduled_change"),
  );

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

  const updatedAt =
    asString(field(data, "updatedAt", "updated_at")) ??
    new Date().toISOString();

  const subscriptionRow = {
    user_id: userId,
    plan_id: planId,
    paddle_subscription_id: subscriptionId,
    status,
    current_period_start:
      asString(field(currentPeriod, "startsAt", "starts_at")),
    current_period_end:
      asString(field(currentPeriod, "endsAt", "ends_at")),
    cancel_at_period_end: scheduledChange.action === "cancel",
    canceled_at:
      status === "canceled"
        ? updatedAt
        : null,
    updated_at: updatedAt,
  };

  const { error } = await supabaseAdmin
    .from("subscriptions")
    .upsert(subscriptionRow, {
      onConflict: "paddle_subscription_id",
    });

  if (error) throw error;

  const { error: eventError } = await supabaseAdmin
    .from("webhook_events")
    .update({
      processing_status: "processed",
      processed_at: new Date().toISOString(),
      error_message: null,
    })
    .eq("event_id", eventId);

  if (eventError) throw eventError;
}

async function processTransaction(
  eventId: string,
  eventType: string,
  occurredAt: string | null,
  data: JsonObject,
) {
  const customData = getCustomData(data);

  const transactionId = asString(data.id);
  const currency = asString(
    field(data, "currencyCode", "currency_code"),
  );

  let userId = asString(customData.user_id);
  let planId = asString(customData.plan_id);

  // Recover the plan from the Paddle price if necessary.
  const priceId = getPriceId(data);

  if (!planId && priceId) {
    const { data: planByPrice, error } = await supabaseAdmin
      .from("plans")
      .select("id")
      .eq("paddle_price_id", priceId)
      .eq("is_active", true)
      .maybeSingle();

    if (error) throw error;

    planId = planByPrice?.id ?? null;
  }

  const details = asObject(data.details);
  const totals = asObject(details.totals);

  const amountValue = field(totals, "total", "total");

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
      "Transaction is missing valid user, plan, amount, or currency information.",
    );
  }

  const { data: plan, error: planError } = await supabaseAdmin
    .from("plans")
    .select("id, code, is_active")
    .eq("id", planId)
    .eq("is_active", true)
    .single();

  if (planError || !plan) {
    throw new Error("The transaction plan could not be found.");
  }

  if (plan.code !== "pro" && plan.code !== "premium") {
    throw new Error(
      `Unsupported transaction plan for credit fulfillment: ${plan.code}`,
    );
  }

  const { error: rpcError } = await supabaseAdmin.rpc(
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

  if (rpcError) throw rpcError;

  const subscriptionId = asString(
    field(data, "subscriptionId", "subscription_id"),
  );

  if (subscriptionId) {
    const { data: subscription, error: subscriptionError } =
      await supabaseAdmin
        .from("subscriptions")
        .select("id")
        .eq("paddle_subscription_id", subscriptionId)
        .maybeSingle();

    if (subscriptionError) throw subscriptionError;

    if (subscription?.id) {
      const { error: paymentError } = await supabaseAdmin
        .from("payments")
        .update({ subscription_id: subscription.id })
        .eq("paddle_transaction_id", transactionId);

      if (paymentError) throw paymentError;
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
    const signature =
      request.headers.get("Paddle-Signature") ?? "";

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

    const eventId = asString(
      field(event, "eventId", "event_id"),
    );

    const eventType = asString(
      field(event, "eventType", "event_type"),
    );

    const occurredAt = asString(
      field(event, "occurredAt", "occurred_at"),
    );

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

      if (insertError) throw insertError;

      try {
        await saveSubscription(eventId, data);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Subscription processing failed.";

        await supabaseAdmin
          .from("webhook_events")
          .update({
            processing_status: "failed",
            error_message: message.slice(0, 1000),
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
