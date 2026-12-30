
import { NextRequest, NextResponse } from "next/server";
import {
  Environment,
  Paddle,
} from "@paddle/paddle-node-sdk";

import { createClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

const apiKey = process.env.PADDLE_API_KEY;

const environment =
  process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production"
    ? Environment.production
    : Environment.sandbox;

const paddle = apiKey
  ? new Paddle(apiKey, { environment })
  : null;

const ALLOWED_PLANS = [
  "pro",
  "premium",
  "ad_free_monthly",
  "ad_free_yearly",
] as const;

type PlanCode = (typeof ALLOWED_PLANS)[number];

export async function POST(request: NextRequest) {
  try {
    if (!paddle) {
      return NextResponse.json(
        { error: "Paddle is not configured." },
        { status: 500 },
      );
    }

    // Authenticate the current user.
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    // Parse request body.
    let body: { planCode?: string };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const planCode = body.planCode;

    if (
      !planCode ||
      !ALLOWED_PLANS.includes(planCode as PlanCode)
    ) {
      return NextResponse.json(
        { error: "Invalid subscription plan." },
        { status: 400 },
      );
    }

    // Read plan using the admin client to avoid RLS blocking.
    const { data: plan, error: planError } =
      await supabaseAdmin
        .from("plans")
        .select(
          "id, code, name, paddle_price_id, is_active, ads_free",
        )
        .eq("code", planCode)
        .eq("is_active", true)
        .maybeSingle();

    if (planError) {
      console.error("Supabase plan lookup failed:", {
        code: planError.code,
        message: planError.message,
      });

      return NextResponse.json(
        { error: "Unable to retrieve subscription plan." },
        { status: 500 },
      );
    }

    if (!plan) {
      console.error("Subscription plan not found:", planCode);

      return NextResponse.json(
        { error: "Subscription plan is unavailable." },
        { status: 404 },
      );
    }

    if (!plan.paddle_price_id) {
      console.error("Paddle price ID missing:", planCode);

      return NextResponse.json(
        { error: "Paddle price is not configured for this plan." },
        { status: 400 },
      );
    }

    // Create Paddle transaction.
    const transaction = await paddle.transactions.create({
      items: [
        {
          priceId: plan.paddle_price_id,
          quantity: 1,
        },
      ],
      collectionMode: "automatic",
      customData: {
        user_id: user.id,
        plan_id: plan.id,
        plan_code: plan.code,
        purpose: plan.ads_free
          ? "ad_free_subscription"
          : "credits_subscription",
      },
    });

    if (!transaction.checkout?.url) {
      console.error(
        "Paddle transaction has no checkout URL:",
        transaction.id,
      );

      return NextResponse.json(
        { error: "Unable to create checkout URL." },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      checkoutUrl: transaction.checkout.url,
      transactionId: transaction.id,
    });
  } catch (error) {
    console.error("Paddle checkout error:", error);

    return NextResponse.json(
      { error: "Unable to create checkout." },
      { status: 500 },
    );
  }
}
