
"use client";

import { useRef, useState } from "react";
import {
  SiYoutube,
  SiTiktok,
  SiInstagram,
} from "react-icons/si";
import {
  FiLink,
  FiClipboard,
  FiX,
  FiArrowRight,
  FiShield,
  FiZap,
  FiDownload,
  FiCheckCircle,
  FiLoader,
  FiVideo,
  FiRefreshCw,
  FiExternalLink,
  FiCheck,
  FiAlertCircle,
} from "react-icons/fi";

type Platform =
  | "YouTube"
  | "TikTok"
  | "Instagram"
  | "Direct Video"
  | "Unknown";

type SocialPlatform = "YouTube" | "TikTok" | "Instagram";
type Status = "idle" | "success" | "error";

const platforms: {
  name: SocialPlatform;
  Icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
  color: string;
  description: string;
}[] = [
  {
    name: "YouTube",
    Icon: SiYoutube,
    color: "#FF334F",
    description: "Videos and Shorts",
  },
  {
    name: "TikTok",
    Icon: SiTiktok,
    color: "#FFFFFF",
    description: "TikTok videos",
  },
  {
    name: "Instagram",
    Icon: SiInstagram,
    color: "#E1306C",
    description: "Reels and videos",
  },
];

const qualities = ["360p", "480p", "720p", "1080p", "1440p", "2160p"];

export default function VideoDownloaderPage() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [url, setUrl] = useState("");
  const [platform, setPlatform] = useState<Platform>("Unknown");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  const [downloadAvailable, setDownloadAvailable] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [downloadUrl, setDownloadUrl] = useState("");
  const [filename, setFilename] = useState("creatorly-video.mp4");
  const [thumbnail, setThumbnail] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [quality, setQuality] = useState("720p");

  function resetResult() {
    setMessage("");
    setStatus("idle");
    setPlatform("Unknown");
    setDownloadAvailable(false);
    setDownloadUrl("");
    setFilename("creatorly-video.mp4");
    setThumbnail("");
    setVideoTitle("");
  }

  function selectPlatform(selected: SocialPlatform) {
    setUrl("");
    resetResult();
    setPlatform(selected);

    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }

  async function analyzeLink() {
    const value = url.trim();
    resetResult();

    if (!value) {
      setMessage("Please paste a video link first.");
      setStatus("error");
      return;
    }

    let parsed: URL;

    try {
      parsed = new URL(value);
    } catch {
      setMessage("Please enter a valid video URL.");
      setStatus("error");
      return;
    }

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password
    ) {
      setMessage("Please use a valid HTTPS video link.");
      setStatus("error");
      return;
    }

    setAnalyzing(true);
    setMessage("Analyzing your video link...");

    try {
      const host = parsed.hostname.toLowerCase();

      const isYouTube =
        host === "youtube.com" ||
        host.endsWith(".youtube.com") ||
        host === "youtu.be";

      const isTikTok =
        host === "tiktok.com" ||
        host.endsWith(".tiktok.com");

      const isInstagram =
        host === "instagram.com" ||
        host.endsWith(".instagram.com");

      const isSocial = isYouTube || isTikTok || isInstagram;

      if (isSocial) {
        const detectedPlatform: Platform = isYouTube
          ? "YouTube"
          : isTikTok
            ? "TikTok"
            : "Instagram";

        setPlatform(detectedPlatform);

        const response = await fetch("/api/fetch", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url: value,
            format: quality,
          }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.error || "Unable to retrieve this video."
          );
        }

        if (!data.downloadUrl) {
          throw new Error("No download link was returned.");
        }

        setDownloadUrl(data.downloadUrl);

        setFilename(
          typeof data.filename === "string"
            ? data.filename
            : `creatorly-${detectedPlatform.toLowerCase()}-video.mp4`
        );

        setThumbnail(
          typeof data.thumbnail === "string"
            ? data.thumbnail
            : ""
        );

        setVideoTitle(
          typeof data.title === "string"
            ? data.title
            : ""
        );

        setDownloadAvailable(true);
        setStatus("success");
        setMessage("Your video is ready to download.");
        return;
      }

      const response = await fetch("/api/video/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: value }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Unsupported video link."
        );
      }

      setPlatform(data.platform);
      setDownloadAvailable(Boolean(data.downloadAvailable));
      setStatus("success");
      setMessage(data.message || "Link recognized successfully.");
    } catch (error) {
      setPlatform("Unknown");
      setStatus("error");

      setMessage(
        error instanceof Error
          ? error.message
          : "Connection failed. Please try again."
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function pasteLink() {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text);
      resetResult();
    } catch {
      setMessage(
        "Clipboard access unavailable. Please paste your link manually."
      );
      setStatus("error");
    }
  }

  function clearLink() {
    setUrl("");
    resetResult();
  }

  async function downloadVideo() {
    if (downloading) return;

    if (platform === "Direct Video") {
      await downloadDirectVideo();
      return;
    }

    if (!url.trim()) {
      setMessage("Please analyze the video first.");
      setStatus("error");
      return;
    }

    setDownloading(true);
    setMessage("Preparing your video download...");
    setStatus("idle");

    try {
      const response = await fetch("/api/fetch/download", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: url.trim(),
          format: quality,
        }),
      });

      if (!response.ok) {
        let errorMessage = "Unable to download this video.";

        try {
          const data = await response.json();

          if (typeof data?.error === "string") {
            errorMessage = data.error;
          }
        } catch {
          // Keep default error message.
        }

        throw new Error(errorMessage);
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("The downloaded video is empty.");
      }

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      const contentDisposition = response.headers.get(
        "Content-Disposition"
      );

      const filenameMatch = contentDisposition?.match(
        /filename="([^"]+)"/i
      );

      link.href = objectUrl;
      link.download =
        filenameMatch?.[1] ||
        filename ||
        "creatorly-video.mp4";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 60000);

      setMessage("Your video download has started.");
      setStatus("success");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Download failed. Please try again."
      );

      setStatus("error");
    } finally {
      setDownloading(false);
    }
  }

  async function downloadDirectVideo() {
    const value = url.trim();

    if (!value || downloading) return;

    setDownloading(true);
    setMessage("Preparing your video download...");
    setStatus("idle");

    try {
      const response = await fetch(
        `/api/video/download?url=${encodeURIComponent(value)}`,
        { method: "GET" }
      );

      if (!response.ok) {
        let errorMessage = "The video could not be downloaded.";

        try {
          const data = await response.json();

          if (typeof data?.error === "string") {
            errorMessage = data.error;
          }
        } catch {
          // Keep default error.
        }

        throw new Error(errorMessage);
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("The downloaded video is empty.");
      }

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = objectUrl;

      const videoUrl = new URL(value);

      const extension =
        videoUrl.pathname.match(/\.(mp4|webm|mov|m4v)$/i)?.[1]?.toLowerCase() ||
        "mp4";

      link.download = `creatorly-video.${extension}`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 60000);

      setMessage("Your video download has started.");
      setStatus("success");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Download failed. Please try again."
      );

      setStatus("error");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#08080D] text-white selection:bg-violet-500/30">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-violet-700/[0.12] blur-[150px]" />
        <div className="absolute -right-40 top-60 h-[500px] w-[500px] rounded-full bg-blue-600/[0.09] blur-[150px]" />
        <div className="absolute bottom-0 left-1/2 h-[350px] w-[700px] -translate-x-1/2 rounded-full bg-fuchsia-600/[0.05] blur-[150px]" />
      </div>

      <nav className="relative z-10 border-b border-white/[0.07] bg-[#08080D]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <a href="/" className="flex items-center">
            <img
              src="/creatorly-logo.png"
              alt="CREATORLY"
              className="h-9 w-auto object-contain sm:h-11"
            />
          </a>

          <div className="flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-3 py-2 text-[10px] font-bold tracking-[0.16em] text-violet-300 sm:px-4 sm:text-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_10px_#a78bfa]" />
            CREATOR TOOLS
          </div>
        </div>
      </nav>

      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-24 pt-14 sm:px-8 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300 sm:text-xs">
            <FiZap className="text-sm" />
            CREATORLY VIDEO STUDIO
          </div>

          <h1 className="text-4xl font-black leading-[1.1] tracking-[-0.045em] sm:text-6xl lg:text-[76px]">
            Your video.
            <br />
            <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-blue-300 bg-clip-text text-transparent">
              Ready to save.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-gray-400 sm:text-base">
            One simple workspace for your video links.
            Paste, preview and download supported videos
            with a smooth creator-focused experience.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[11px] font-medium text-gray-500">
            <span className="flex items-center gap-2">
              <FiCheckCircle className="text-violet-400" />
              Simple workflow
            </span>
            <span className="flex items-center gap-2">
              <FiShield className="text-violet-400" />
              Secure connection
            </span>
            <span className="flex items-center gap-2">
              <FiZap className="text-violet-400" />
              Creator focused
            </span>
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-4xl">
          <div className="overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#11111A]/90 shadow-[0_30px_100px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4 sm:px-8">
              <div>
                <p className="text-sm font-bold text-white">
                  Video downloader
                </p>
                <p className="mt-1 text-[11px] text-gray-500">
                  Paste your link to get started
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[10px] font-semibold text-gray-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                READY
              </div>
            </div>

            <div className="p-5 sm:p-8">
              <label
                htmlFor="video-url"
                className="mb-3 block text-xs font-bold uppercase tracking-[0.13em] text-gray-400"
              >
                Video URL
              </label>

              <div className="group flex min-h-[62px] items-center gap-3 rounded-2xl border border-white/[0.09] bg-[#09090F] px-4 transition-all duration-300 focus-within:border-violet-400/50 focus-within:shadow-[0_0_30px_rgba(139,92,246,0.09)] sm:px-5">
                <FiLink className="shrink-0 text-lg text-violet-400" />

                <input
                  id="video-url"
                  ref={inputRef}
                  type="url"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    resetResult();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !analyzing) {
                      analyzeLink();
                    }
                  }}
                  placeholder="https://..."
                  className="min-w-0 flex-1 bg-transparent py-4 text-sm text-white outline-none placeholder:text-gray-600"
                />

                {url && (
                  <button
                    type="button"
                    onClick={clearLink}
                    aria-label="Clear link"
                    className="rounded-lg p-2 text-gray-500 transition hover:bg-white/[0.07] hover:text-white"
                  >
                    <FiX />
                  </button>
                )}

                <button
                  type="button"
                  onClick={pasteLink}
                  className="hidden items-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-gray-300 transition hover:border-violet-400/30 hover:bg-violet-500/[0.08] hover:text-white sm:flex"
                >
                  <FiClipboard />
                  Paste
                </button>
              </div>

              {platform === "YouTube" && (
                <div className="mt-6">
                  <label
                    htmlFor="video-quality"
                    className="mb-2 block text-xs font-bold uppercase tracking-[0.13em] text-gray-400"
                  >
                    Video quality
                  </label>

                  <div className="relative">
                    <select
                      id="video-quality"
                      value={quality}
                      onChange={(e) => setQuality(e.target.value)}
                      className="w-full appearance-none rounded-xl border border-white/[0.09] bg-[#09090F] px-4 py-3.5 text-sm text-white outline-none transition focus:border-violet-400/50"
                    >
                      {qualities.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                      <FiArrowRight className="rotate-90" />
                    </span>
                  </div>

                  <p className="mt-2 text-[11px] text-gray-600">
                    Actual quality depends on the source video and provider availability.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={analyzeLink}
                disabled={analyzing || downloading}
                className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-violet-600 via-violet-600 to-blue-600 px-5 py-4 text-sm font-bold text-white shadow-[0_10px_35px_rgba(124,58,237,0.2)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_12px_40px_rgba(124,58,237,0.3)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {analyzing ? (
                  <>
                    <FiLoader className="animate-spin text-lg" />
                    Analyzing video...
                  </>
                ) : (
                  <>
                    Get download link
                    <FiArrowRight className="text-lg" />
                  </>
                )}
              </button>

              {message && (
                <div
                  className={`mt-5 flex items-start gap-3 rounded-xl border p-4 text-sm leading-6 ${
                    status === "success"
                      ? "border-emerald-500/20 bg-emerald-500/[0.07] text-emerald-200"
                      : status === "error"
                        ? "border-red-500/20 bg-red-500/[0.07] text-red-200"
                        : "border-violet-500/20 bg-violet-500/[0.07] text-violet-200"
                  }`}
                >
                  <span className="mt-0.5 shrink-0">
                    {status === "success" ? (
                      <FiCheckCircle className="text-lg" />
                    ) : status === "error" ? (
                      <FiAlertCircle className="text-lg" />
                    ) : (
                      <FiLoader className="animate-spin text-lg" />
                    )}
                  </span>

                  <div>
                    <p className="font-bold">
                      {status === "success"
                        ? `${platform} detected`
                        : status === "error"
                          ? "Unable to process link"
                          : "Processing"}
                    </p>
                    <p className="mt-0.5 opacity-80">{message}</p>
                  </div>
                </div>
              )}

              {status === "success" && downloadUrl && (
                <div className="mt-6 overflow-hidden rounded-2xl border border-white/[0.09] bg-[#09090F]">
                  {thumbnail ? (
                    <div className="relative">
                      <img
                        src={thumbnail}
                        alt="Video thumbnail"
                        className="max-h-[360px] w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur-md">
                        <FiVideo />
                        VIDEO PREVIEW
                      </div>
                    </div>
                  ) : null}

                  <div className="p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
                          Video information
                        </p>

                        <h3 className="mt-2 break-words text-base font-bold text-white">
                          {videoTitle || "Your video is ready"}
                        </h3>

                        <p className="mt-2 text-xs text-gray-500">
                          {platform}
                          {platform === "YouTube" ? ` · ${quality}` : ""}
                        </p>
                      </div>

                      <span className="flex shrink-0 items-center gap-2 self-start rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 text-[10px] font-bold text-emerald-300 sm:self-center">
                        <FiCheck />
                        READY
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={downloadVideo}
                      disabled={downloading || !downloadAvailable}
                      className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl border border-emerald-400/20 bg-gradient-to-r from-emerald-500/15 to-teal-500/10 px-5 py-4 text-sm font-bold text-emerald-200 transition-all duration-300 hover:border-emerald-300/40 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {downloading ? (
                        <>
                          <FiLoader className="animate-spin text-lg" />
                          Preparing download...
                        </>
                      ) : (
                        <>
                          <FiDownload className="text-lg" />
                          Download video
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {status === "success" &&
                platform !== "Direct Video" &&
                !downloadAvailable && (
                  <p className="mt-4 text-xs text-gray-500">
                    No downloadable video is available for this link.
                  </p>
                )}
            </div>
          </div>
        </div>

        <div className="mx-auto mt-16 max-w-5xl">
          <div className="mb-8 text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.23em] text-violet-300">
              Supported platforms
            </p>
            <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
              One tool. Three platforms.
            </h2>
            <p className="mt-3 text-sm text-gray-500">
              Select a platform and paste your video link.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {platforms.map((item) => {
              const Icon = item.Icon;
              const selected = platform === item.name;

              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => selectPlatform(item.name)}
                  aria-pressed={selected}
                  className={`group relative overflow-hidden rounded-2xl border p-6 text-left transition-all duration-300 ${
                    selected
                      ? "border-violet-400/50 bg-violet-500/[0.08] shadow-[0_10px_40px_rgba(139,92,246,0.08)]"
                      : "border-white/[0.08] bg-white/[0.025] hover:-translate-y-1 hover:border-violet-400/30 hover:bg-white/[0.045]"
                  }`}
                >
                  <div
                    className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full opacity-[0.06] blur-3xl transition-opacity group-hover:opacity-[0.13]"
                    style={{ backgroundColor: item.color }}
                  />

                  <div className="relative flex items-center justify-between">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04]"
                    >
                      <Icon size={25} style={{ color: item.color }} />
                    </div>

                    {selected ? (
                      <span className="flex items-center gap-1.5 rounded-full border border-violet-400/20 bg-violet-400/[0.08] px-2.5 py-1 text-[9px] font-bold text-violet-200">
                        <FiCheckCircle />
                        SELECTED
                      </span>
                    ) : (
                      <FiArrowRight className="text-gray-600 transition-all group-hover:translate-x-1 group-hover:text-violet-300" />
                    )}
                  </div>

                  <h3 className="relative mt-5 text-base font-bold">
                    {item.name}
                  </h3>

                  <p className="relative mt-1.5 text-xs text-gray-500">
                    {item.description}
                  </p>

                  <p className="relative mt-5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-300">
                    {selected ? "Platform selected" : "Select platform"}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mx-auto mt-16 grid max-w-4xl gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/15 bg-violet-500/[0.08]">
              <FiZap className="text-violet-300" />
            </div>
            <h3 className="text-sm font-bold">Simple workflow</h3>
            <p className="mt-2 text-xs leading-6 text-gray-500">
              Paste your link and retrieve available video information.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-blue-400/15 bg-blue-500/[0.08]">
              <FiShield className="text-blue-300" />
            </div>
            <h3 className="text-sm font-bold">Privacy focused</h3>
            <p className="mt-2 text-xs leading-6 text-gray-500">
              Your provider API key stays on the server.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-fuchsia-400/15 bg-fuchsia-500/[0.08]">
              <FiDownload className="text-fuchsia-300" />
            </div>
            <h3 className="text-sm font-bold">Creator friendly</h3>
            <p className="mt-2 text-xs leading-6 text-gray-500">
              A focused workspace for supported video links.
            </p>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-4xl items-start gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 text-left">
          <FiVideo className="mt-0.5 shrink-0 text-xl text-violet-300" />
          <div>
            <p className="text-xs font-bold text-gray-300">
              Respect content ownership
            </p>
            <p className="mt-1 text-xs leading-6 text-gray-500">
              Only download videos you own or have permission to use.
              Private or unavailable content cannot be retrieved.
            </p>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/[0.07] bg-[#08080D]/80 px-5 py-8 text-center">
        <p className="text-xs text-gray-600">
          © CREATORLY. Built for creators.
        </p>
      </footer>
    </main>
  );
}
