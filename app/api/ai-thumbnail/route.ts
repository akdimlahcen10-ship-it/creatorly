
import { fal } from "@fal-ai/client";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export const runtime = "nodejs";
export const maxDuration = 120;

const ALLOWED_STYLES = [
  "Cinematic",
  "Gaming",
  "Minimal",
  "Business",
  "Anime",
  "MrBeast Style",
];

const ALLOWED_COLORS = [
  "#8B5CF6",
  "#3B82F6",
  "#EF4444",
  "#F97316",
  "#10B981",
];

const STYLE_PROMPTS: Record<string, string> = {
  Cinematic:
    "Premium cinematic photography, dramatic movie lighting, realistic details, atmospheric depth, professional color grading",
  Gaming:
    "High-end gaming thumbnail, dramatic 3D characters, dynamic action composition, vibrant lighting, polished game artwork",
  Minimal:
    "Premium minimalist composition, clean visual hierarchy, elegant typography space, refined lighting, sophisticated design",
  Business:
    "Professional business editorial design, premium studio lighting, clean composition, confident visual storytelling",
  Anime:
    "High-quality anime illustration, expressive characters, detailed artwork, cinematic lighting, dynamic composition",
  "MrBeast Style":
    "High-energy viral creator thumbnail aesthetic, expressive subject, bold vibrant colors, dramatic contrast, eye-catching composition",
};

function buildPrompt(
  prompt: string,
  title: string,
  style: string,
  color: string
) {
  const titleInstruction = title
    ? `The thumbnail headline should read exactly: "${title}". Make it large, clear, visually striking and correctly spelled.`
    : "Create a strong visual composition with no mandatory headline text.";

  return `
Create an original, professional YouTube thumbnail.

MAIN IDEA:
${prompt}

VISUAL STYLE:
${STYLE_PROMPTS[style]}

ACCENT COLOR:
Use ${color} as the main accent color while maintaining a balanced, premium color palette.

HEADLINE:
${titleInstruction}

COMPOSITION:
- Landscape 16:9 YouTube thumbnail.
- Strong focal point and clear subject.
- Professional visual hierarchy.
- Excellent contrast and readable composition.
- Detailed lighting and polished finishing.
- Important elements must remain inside the frame.
- Designed to attract attention at small thumbnail size.

QUALITY:
High-quality professional digital artwork.
Clean edges, rich details and refined visual presentation.
Avoid watermarks, logos, unwanted text and visual clutter.

Create one finished thumbnail, not a mockup.
`;
}

export async function POST(request: NextRequest) {
  let supabase: Awaited<ReturnType<typeof createClient>> | null = null;
  let reservationId: string | null = null;
  let failureStatus = 500;
  let failureMessage =
    "Image generation failed. Please try again in a moment.";

  try {
    if (!process.env.FAL_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: "Image generation is not configured on the server.",
        },
        { status: 500 }
      );
    }

    supabase = await createClient();

    // 1. Verify authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Please sign in to generate thumbnails.",
        },
        { status: 401 }
      );
    }

    // 2. Validate request
    const body = await request.json();

    const {
      prompt,
      title = "",
      style = "Cinematic",
      color = "#8B5CF6",
      referenceImage,
    } = body;

    if (typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: "Please describe your thumbnail idea.",
        },
        { status: 400 }
      );
    }

    if (prompt.length > 1500) {
      return NextResponse.json(
        {
          success: false,
          error: "Your description is too long. Maximum 1500 characters.",
        },
        { status: 400 }
      );
    }

    if (typeof title !== "string" || title.length > 60) {
      return NextResponse.json(
        {
          success: false,
          error: "The thumbnail title must be 60 characters or less.",
        },
        { status: 400 }
      );
    }

    if (
      typeof style !== "string" ||
      !ALLOWED_STYLES.includes(style)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid thumbnail style.",
        },
        { status: 400 }
      );
    }

    if (
      typeof color !== "string" ||
      !ALLOWED_COLORS.includes(color)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid accent color.",
        },
        { status: 400 }
      );
    }

    if (referenceImage) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Reference image generation is not enabled yet. Please remove the reference image and try again.",
        },
        { status: 400 }
      );
    }

    // 3. Reserve free trial or one credit atomically
    const { data: reservationData, error: reservationError } =
      await supabase.rpc("reserve_generation");

    if (reservationError) {
      console.error("Generation reservation error:", reservationError);

      if (
        reservationError.message.includes(
          "No free trial or credits available"
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              "You have used your free generation. Please purchase credits to continue.",
            code: "INSUFFICIENT_CREDITS",
          },
          { status: 402 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: "Unable to reserve your generation. Please try again.",
        },
        { status: 500 }
      );
    }

    const reservation = Array.isArray(reservationData)
      ? reservationData[0]
      : null;

    reservationId = reservation?.reservation_id ?? null;

    if (!reservationId) {
      throw new Error("Generation reservation was not returned.");
    }

    // 4. Generate thumbnail with fal.ai
    fal.config({
      credentials: process.env.FAL_KEY,
    });

    const result = await fal.subscribe("google/nano-banana-3", {
      input: {
        prompt: buildPrompt(
          prompt.trim(),
          title.trim(),
          style,
          color
        ),
        num_images: 1,
        aspect_ratio: "16:9",
        resolution: "1K",
        output_format: "png",
      },
      logs: false,
    });

    const imageUrl = result.data?.images?.[0]?.url;

    if (!imageUrl) {
      failureStatus = 502;
      failureMessage =
        "The AI model did not return an image. Please try again.";
      throw new Error("AI model returned no image.");
    }

    // 5. Complete reservation after successful generation
    const { data: completed, error: completeError } =
      await supabase.rpc("complete_generation", {
        p_reservation_id: reservationId,
      });

    if (completeError || completed !== true) {
      console.error("Generation completion error:", completeError);
      throw new Error("Unable to complete generation reservation.");
    }

    reservationId = null;

    return NextResponse.json({
      success: true,
      imageUrl,
    });
  } catch (error) {
    console.error("AI Thumbnail Generation Error:", error);

    // 6. Refund reservation if generation failed
    if (supabase && reservationId) {
      const { error: releaseError } = await supabase.rpc(
        "release_generation",
        {
          p_reservation_id: reservationId,
        }
      );

      if (releaseError) {
        console.error("Generation refund error:", releaseError);
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: failureMessage,
      },
      { status: failureStatus }
    );
  }
}
