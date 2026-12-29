
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const API_BASE = "https://api.fastsaver.io/v1";
const MAX_URL_LENGTH = 2048;

const FORMATS = new Set([
  "144p",
  "240p",
  "360p",
  "480p",
  "720p",
  "1080p",
  "1440p",
  "2160p",
  "audio",
]);

const HOSTS: Record<string, Set<string>> = {
  YouTube: new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "youtube-nocookie.com",
  ]),
  TikTok: new Set([
    "tiktok.com",
    "www.tiktok.com",
    "vm.tiktok.com",
    "vt.tiktok.com",
    "m.tiktok.com",
  ]),
  Instagram: new Set([
    "instagram.com",
    "www.instagram.com",
    "m.instagram.com",
  ]),
};

function detectPlatform(url: URL) {
  const host = url.hostname.toLowerCase();

  for (const [platform, hosts] of Object.entries(HOSTS)) {
    if (hosts.has(host)) {
      return platform;
    }
  }

  return null;
}

function validHttpsUrl(value: unknown): URL | null {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > MAX_URL_LENGTH
  ) {
    return null;
  }

  try {
    const parsed = new URL(value.trim());

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.port
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.FASTSAVER_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: "FastSaver API is not configured.",
        },
        { status: 503 }
      );
    }

    let body: {
      url?: unknown;
      format?: unknown;
    };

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

    const videoUrl = validHttpsUrl(body.url);

    if (!videoUrl) {
      return NextResponse.json(
        {
          success: false,
          error: "Enter a valid HTTPS video URL.",
        },
        { status: 400 }
      );
    }

    const platform = detectPlatform(videoUrl);

    if (!platform) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Supported platforms are YouTube, TikTok and Instagram.",
        },
        { status: 400 }
      );
    }

    const format =
      typeof body.format === "string"
        ? body.format
        : "720p";

    if (
      platform === "YouTube" &&
      !FORMATS.has(format)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Select a supported video quality.",
        },
        { status: 400 }
      );
    }

    const headers = {
      "X-Api-Key": apiKey,
      Accept: "application/json",
    };

    let response: Response;

    if (platform === "YouTube") {
      response = await fetch(
        `${API_BASE}/youtube/download`,
        {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url: videoUrl.toString(),
            format,
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(35000),
        }
      );
    } else {
      response = await fetch(
        `${API_BASE}/fetch?url=${encodeURIComponent(
          videoUrl.toString()
        )}`,
        {
          method: "GET",
          headers,
          cache: "no-store",
          signal: AbortSignal.timeout(35000),
        }
      );
    }

    let data: Record<string, unknown>;

    try {
      data = await response.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "FastSaver returned an invalid response.",
        },
        { status: 502 }
      );
    }

    if (!response.ok || data.ok !== true) {
      return NextResponse.json(
        {
          success: false,
          error:
            typeof data.detail === "string"
              ? data.detail
              : "FastSaver could not retrieve this video.",
        },
        { status: 502 }
      );
    }

    if (
      data.type !== undefined &&
      data.type !== "video"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "This link does not contain a single video.",
        },
        { status: 422 }
      );
    }

  const downloadUrl = validHttpsUrl(
  data.download_url
);

if (!downloadUrl) {
  return NextResponse.json(
    {
      success: false,
      error: "FastSaver returned an invalid download URL.",
    },
    { status: 502 }
  );
}

    const thumbnails = data.thumbnails as
      | Record<string, unknown>
      | undefined;

    return NextResponse.json({
      success: true,
      platform,
      downloadUrl: downloadUrl.toString(),

      filename:
        typeof data.filename === "string"
          ? data.filename.slice(0, 180)
          : `creatorly-${platform.toLowerCase()}-video.mp4`,

      thumbnail:
        typeof data.thumbnail_url === "string"
          ? data.thumbnail_url
          : typeof thumbnails?.max === "string"
            ? thumbnails.max
            : "",

      title:
        typeof data.caption === "string"
          ? data.caption.slice(0, 500)
          : "",

      format:
        platform === "YouTube"
          ? format
          : null,
    });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === "TimeoutError" ||
        error.name === "AbortError");

    return NextResponse.json(
      {
        success: false,
        error: timedOut
          ? "The request timed out. Please try again."
          : "Unable to analyze this video right now.",
      },
      { status: 502 }
    );
  }
}
