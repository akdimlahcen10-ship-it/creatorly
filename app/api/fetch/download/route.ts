
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const API_BASE = "https://api.fastsaver.io/v1";
const MAX_FILE_SIZE = 300 * 1024 * 1024;

const VIDEO_FORMATS = new Set([
  "144p",
  "240p",
  "360p",
  "480p",
  "720p",
  "1080p",
  "1440p",
  "2160p",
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

function getPlatform(url: URL) {
  const host = url.hostname.toLowerCase();

  for (const [platform, hosts] of Object.entries(HOSTS)) {
    if (hosts.has(host)) return platform;
  }

  return null;
}

function safeHttpsUrl(value: unknown): URL | null {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > 2048
  ) {
    return null;
  }

  try {
    const url = new URL(value.trim());

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  let upstreamBody: ReadableStream<Uint8Array> | null = null;

  try {
    const apiKey = process.env.FASTSAVER_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "FastSaver API is not configured." },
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
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const videoUrl = safeHttpsUrl(body.url);

    if (!videoUrl) {
      return NextResponse.json(
        { error: "Enter a valid HTTPS video URL." },
        { status: 400 }
      );
    }

    const platform = getPlatform(videoUrl);

    if (!platform) {
      return NextResponse.json(
        { error: "Unsupported platform." },
        { status: 400 }
      );
    }

    const format =
      typeof body.format === "string"
        ? body.format
        : "720p";

    if (
      platform === "YouTube" &&
      !VIDEO_FORMATS.has(format)
    ) {
      return NextResponse.json(
        { error: "Choose a supported video quality." },
        { status: 400 }
      );
    }

    const headers = {
      "X-Api-Key": apiKey,
      Accept: "application/json",
    };

    const apiResponse =
      platform === "YouTube"
        ? await fetch(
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
          )
        : await fetch(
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

    let data: Record<string, unknown>;

    try {
      data = await apiResponse.json();
    } catch {
      return NextResponse.json(
        { error: "FastSaver returned an invalid response." },
        { status: 502 }
      );
    }

    if (!apiResponse.ok || data.ok !== true) {
      return NextResponse.json(
        {
          error:
            typeof data.detail === "string"
              ? data.detail
              : "FastSaver could not retrieve the video.",
        },
        { status: 502 }
      );
    }

    if (
      data.type !== undefined &&
      data.type !== "video"
    ) {
      return NextResponse.json(
        { error: "This link does not contain a single video." },
        { status: 422 }
      );
    }

    const fileUrl = safeHttpsUrl(data.download_url);

    if (!fileUrl) {
      return NextResponse.json(
        { error: "FastSaver returned an invalid download URL." },
        { status: 502 }
      );
    }

    const fileResponse = await fetch(
      fileUrl.toString(),
      {
        method: "GET",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(300000),
      }
    );

    if (!fileResponse.ok || !fileResponse.body) {
      return NextResponse.json(
        { error: "Could not retrieve the video file." },
        { status: 502 }
      );
    }

    upstreamBody = fileResponse.body;

    const mimeType = (
      fileResponse.headers.get("content-type") || ""
    )
      .split(";")[0]
      .trim()
      .toLowerCase();

    if (
      !mimeType.startsWith("video/") &&
      mimeType !== "application/octet-stream"
    ) {
      await upstreamBody.cancel();

      return NextResponse.json(
        { error: "The provider did not return a video file." },
        { status: 415 }
      );
    }

    const contentLength =
      fileResponse.headers.get("content-length");

    if (contentLength !== null) {
      const size = Number(contentLength);

      if (
        !Number.isSafeInteger(size) ||
        size <= 0 ||
        size > MAX_FILE_SIZE
      ) {
        await upstreamBody.cancel();

        return NextResponse.json(
          { error: "Video is invalid or exceeds the 300 MB limit." },
          { status: 413 }
        );
      }
    }

    const reader = upstreamBody.getReader();
    let totalBytes = 0;

    const limitedStream =
      new ReadableStream<Uint8Array>({
        async pull(controller) {
          try {
            const { done, value } = await reader.read();

            if (done) {
              controller.close();
              return;
            }

            totalBytes += value.byteLength;

            if (totalBytes > MAX_FILE_SIZE) {
              await reader.cancel();

              controller.error(
                new Error("Video exceeds the 300 MB limit.")
              );

              return;
            }

            controller.enqueue(value);
          } catch (error) {
            controller.error(error);
          }
        },

        async cancel(reason) {
          await reader.cancel(reason);
        },
      });

    const extension = mimeType.includes("webm")
      ? "webm"
      : mimeType.includes("quicktime")
        ? "mov"
        : "mp4";

    const filename =
      `creatorly-${platform.toLowerCase()}-video.${extension}`;

    return new NextResponse(limitedStream, {
      status: 200,
      headers: {
        "Content-Type":
          mimeType === "application/octet-stream"
            ? "video/mp4"
            : mimeType,

        "Content-Disposition":
          `attachment; filename="${filename}"`,

        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (upstreamBody) {
      try {
        await upstreamBody.cancel();
      } catch {
        // Stream may already be closed.
      }
    }

    const timedOut =
      error instanceof Error &&
      (error.name === "TimeoutError" ||
        error.name === "AbortError");

    return NextResponse.json(
      {
        error: timedOut
          ? "The download timed out. Please try again."
          : "Download failed. Please try again.",
      },
      { status: 502 }
    );
  }
}
