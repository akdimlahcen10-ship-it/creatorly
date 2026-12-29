
import { NextRequest, NextResponse } from "next/server";

type Platform =
  | "YouTube"
  | "TikTok"
  | "Instagram"
  | "Direct Video";

const DIRECT_VIDEO_HOSTS = new Set([
  "www.w3schools.com",
]);

function detectPlatform(url: URL): Platform | null {
  const host = url.hostname.toLowerCase();

  if (/\.(mp4|webm|mov|m4v)$/i.test(url.pathname)) {
    return "Direct Video";
  }

  if (
    [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "youtu.be",
    ].includes(host) ||
    host.endsWith(".youtube.com")
  ) {
    return "YouTube";
  }

  if (
    [
      "tiktok.com",
      "www.tiktok.com",
      "vm.tiktok.com",
      "vt.tiktok.com",
      "m.tiktok.com",
    ].includes(host)
  ) {
    return "TikTok";
  }

  if (
    [
      "instagram.com",
      "www.instagram.com",
      "m.instagram.com",
    ].includes(host)
  ) {
    return "Instagram";
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    let body: { url?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request body.",
        },
        { status: 400 }
      );
    }

    const value = body.url;

    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > 2048
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Please provide a valid video URL.",
        },
        { status: 400 }
      );
    }

    let parsed: URL;

    try {
      parsed = new URL(value.trim());
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid URL.",
        },
        { status: 400 }
      );
    }

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.port
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Use a valid HTTPS video URL.",
        },
        { status: 400 }
      );
    }

    const platform = detectPlatform(parsed);

    if (!platform) {
      return NextResponse.json(
        {
          success: false,
          error: "Unsupported video link.",
        },
        { status: 400 }
      );
    }

    const downloadAvailable =
      platform === "Direct Video" &&
      DIRECT_VIDEO_HOSTS.has(
        parsed.hostname.toLowerCase()
      );

    const message =
      platform === "Direct Video"
        ? downloadAvailable
          ? "Supported direct video link detected."
          : "This direct video host is not enabled. Use YouTube, TikTok or Instagram links instead."
        : `${platform} link recognized. Continue to retrieve the available video.`;

    return NextResponse.json({
      success: true,
      platform,
      url: parsed.toString(),
      downloadAvailable,
      message,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to analyze this link.",
      },
      { status: 500 }
    );
  }
}
