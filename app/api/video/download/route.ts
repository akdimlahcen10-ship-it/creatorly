
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const ALLOWED_HOSTS = new Set([
  "www.w3schools.com",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".mp4",
  ".webm",
  ".mov",
  ".m4v",
]);

const ALLOWED_CONTENT_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
  "application/octet-stream",
]);

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const DOWNLOAD_TIMEOUT = 30_000;

function getExtension(pathname: string): string {
  const match = pathname.toLowerCase().match(/\.(mp4|webm|mov|m4v)$/);
  return match ? `.${match[1]}` : "";
}

function validVideoUrl(value: string): URL | null {
  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      !ALLOWED_HOSTS.has(url.hostname.toLowerCase())
    ) {
      return null;
    }

    if (!ALLOWED_EXTENSIONS.has(getExtension(url.pathname))) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const rawUrl = request.nextUrl.searchParams.get("url");

    if (!rawUrl || rawUrl.length > 2048) {
      return NextResponse.json(
        {
          success: false,
          error: "A valid video URL is required.",
        },
        { status: 400 }
      );
    }

    const videoUrl = validVideoUrl(rawUrl);

    if (!videoUrl) {
      return NextResponse.json(
        {
          success: false,
          error: "This video URL is not supported.",
        },
        { status: 400 }
      );
    }

    const response = await fetch(videoUrl.toString(), {
      method: "GET",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT),
      headers: {
        "User-Agent": "CREATORLY/1.0",
      },
    });

    if (!response.ok || !response.body) {
      return NextResponse.json(
        {
          success: false,
          error: "Unable to retrieve the video.",
        },
        { status: 502 }
      );
    }

    const contentType = (
      response.headers.get("content-type") || ""
    )
      .split(";")[0]
      .trim()
      .toLowerCase();

    if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
      return NextResponse.json(
        {
          success: false,
          error: "The URL did not return a supported video file.",
        },
        { status: 415 }
      );
    }

    const contentLength = Number(
      response.headers.get("content-length") || 0
    );

    if (contentLength > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: "The video exceeds the 100MB limit.",
        },
        { status: 413 }
      );
    }

    const reader = response.body.getReader();
    let downloadedBytes = 0;

    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const { done, value } = await reader.read();

          if (done) {
            controller.close();
            return;
          }

          downloadedBytes += value.byteLength;

          if (downloadedBytes > MAX_FILE_SIZE) {
            await reader.cancel();

            controller.error(
              new Error("Video exceeds the 100MB limit.")
            );

            return;
          }

          controller.enqueue(value);
        } catch (error) {
          controller.error(error);
        }
      },

      async cancel() {
        await reader.cancel();
      },
    });

    const extension = getExtension(videoUrl.pathname);
    const filename = `creatorly-video${extension}`;

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Video download failed. Please try again.",
      },
      { status: 500 }
    );
  }
}
