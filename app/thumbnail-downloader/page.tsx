
"use client";

import { useState } from "react";

const qualities = [
  {
    name: "Maximum Quality",
    label: "1280 × 720",
    file: "maxresdefault",
    note: "Best available resolution",
    tag: "BEST QUALITY",
  },
  {
    name: "High Quality",
    label: "640 × 480",
    file: "sddefault",
    note: "Great for most projects",
    tag: "HIGH DETAIL",
  },
  {
    name: "Standard Quality",
    label: "480 × 360",
    file: "hqdefault",
    note: "Balanced image quality",
    tag: "STANDARD",
  },
  {
    name: "Medium Quality",
    label: "320 × 180",
    file: "mqdefault",
    note: "Smaller image size",
    tag: "LIGHTWEIGHT",
  },
];

function getVideoId(input: string): string | null {
  const value = input.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(value)) return value;

  try {
    const url = new URL(
      value.includes("://") ? value : `https://${value}`
    );

    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    const allowedHosts = [
      "youtube.com",
      "m.youtube.com",
      "youtu.be",
      "youtube-nocookie.com",
    ];

    if (!allowedHosts.includes(host) && !host.endsWith(".youtube.com")) {
      return null;
    }

    let id = "";

    if (host === "youtu.be") {
      id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    } else {
      id = url.searchParams.get("v") ?? "";

      if (!id) {
        const parts = url.pathname.split("/").filter(Boolean);

        const marker = parts.findIndex((part) =>
          ["shorts", "embed", "live", "v"].includes(part)
        );

        if (marker >= 0) {
          id = parts[marker + 1] ?? "";
        }
      }
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export default function ThumbnailDownloader() {
  const [input, setInput] = useState("");
  const [videoId, setVideoId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);

  function handleSearch() {
    setError("");
    setFailed([]);
    setVideoId("");

    const id = getVideoId(input);

    if (!id) {
      setError(
        "Please enter a valid YouTube video, Shorts, or youtu.be URL."
      );
      return;
    }

    setLoading(true);

    const image = new Image();

    image.onload = () => {
      setVideoId(id);
      setLoading(false);
    };

    image.onerror = () => {
      setError(
        "We couldn't find a thumbnail for this video. Check the link and try again."
      );
      setLoading(false);
    };

    image.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  }

  async function downloadThumbnail(file: string) {
    if (!videoId) return;

    const url = `https://i.ytimg.com/vi/${videoId}/${file}.jpg`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Thumbnail unavailable");
      }

      const blob = await response.blob();

      if (!blob.type.startsWith("image/")) {
        throw new Error("Invalid image response");
      }

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = blobUrl;
      link.download = `creatorly-thumbnail-${file}.jpg`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  function clearSearch() {
    setInput("");
    setVideoId("");
    setError("");
    setFailed([]);
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#080910] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-52 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-violet-600/[0.10] blur-[150px]" />
        <div className="absolute right-[-200px] top-[45%] h-[400px] w-[400px] rounded-full bg-indigo-600/[0.07] blur-[130px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 py-6 sm:px-8">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-white/[0.08] pb-6">
          <a
            href="/"
            aria-label="CREATORLY home"
            className="inline-flex items-center"
          >
            <img
              src="/creatorly-logo.png"
              alt="CREATORLY"
              className="h-9 w-auto object-contain"
            />
          </a>

          <div className="flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/[0.07] px-3 py-2">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            <span className="text-[10px] font-bold tracking-[0.18em] text-violet-200">
              CREATOR TOOLKIT
            </span>
          </div>
        </header>

        {/* Hero */}
        <section className="mx-auto max-w-3xl py-16 text-center sm:py-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            YouTube creator tool
          </div>

          <h1 className="mt-7 text-4xl font-black tracking-tight sm:text-6xl">
            YouTube Thumbnail
            <span className="mt-2 block bg-gradient-to-r from-violet-300 via-indigo-300 to-sky-300 bg-clip-text text-transparent">
              Downloader
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
            Extract and download YouTube video thumbnails in multiple
            resolutions. Get the image you need in seconds.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-500">
            <span className="flex items-center gap-2">
              <span className="text-emerald-400">✓</span>
              Free to use
            </span>
            <span className="flex items-center gap-2">
              <span className="text-emerald-400">✓</span>
              Multiple resolutions
            </span>
            <span className="flex items-center gap-2">
              <span className="text-emerald-400">✓</span>
              No installation
            </span>
          </div>
        </section>

        {/* Search */}
        <section className="mx-auto max-w-4xl rounded-[28px] border border-white/[0.09] bg-gradient-to-b from-[#171725] to-[#101019] p-5 shadow-[0_30px_100px_rgba(0,0,0,0.35)] sm:p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10 text-xl text-violet-300">
              ↗
            </div>

            <div>
              <h2 className="text-base font-bold">Paste your video link</h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter a YouTube URL to extract its thumbnails.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !loading) {
                    handleSearch();
                  }
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                aria-label="YouTube video URL"
                className="w-full rounded-2xl border border-white/10 bg-black/30 px-5 py-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400/60 focus:ring-4 focus:ring-violet-500/10"
              />
            </div>

            <button
              onClick={handleSearch}
              disabled={loading || !input.trim()}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-8 py-4 text-sm font-bold shadow-lg shadow-violet-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Checking...
                </>
              ) : (
                <>
                  Get thumbnails
                  <span className="text-lg">→</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/[0.08] px-4 py-3 text-sm text-rose-300"
            >
              {error}
            </div>
          )}

          {videoId && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/15 text-xs">
                  ✓
                </span>
                Thumbnail source found successfully
              </span>

              <button
                onClick={clearSearch}
                className="text-xs font-semibold text-slate-400 transition hover:text-white"
              >
                Try another video ↗
              </button>
            </div>
          )}

          <p className="mt-5 text-center text-[11px] text-slate-600">
            Supports YouTube videos, Shorts, embedded videos and youtu.be links.
          </p>
        </section>

        {/* Results */}
        {videoId && (
          <section className="mx-auto mt-14 max-w-6xl">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-violet-300">
                  Your results
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  Available thumbnails
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Choose your preferred resolution and save the image.
                </p>
              </div>

              <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-slate-400">
                4 formats available
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {qualities.map((quality, index) => {
                const unavailable = failed.includes(quality.file);

                return (
                  <article
                    key={quality.file}
                    className="group overflow-hidden rounded-3xl border border-white/[0.09] bg-[#12121c] p-4 transition duration-300 hover:-translate-y-1 hover:border-violet-400/30 hover:shadow-[0_20px_60px_rgba(109,40,217,0.10)] sm:p-5"
                  >
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-violet-400">
                            0{index + 1}
                          </span>
                          <h3 className="text-base font-bold">
                            {quality.name}
                          </h3>
                        </div>

                        <p className="mt-2 text-xs text-slate-500">
                          {quality.note}
                        </p>
                      </div>

                      <span className="shrink-0 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[9px] font-bold tracking-wider text-slate-400">
                        {quality.tag}
                      </span>
                    </div>

                    <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-white/[0.07] bg-[#090910]">
                      {!unavailable ? (
                        <img
                          src={`https://i.ytimg.com/vi/${videoId}/${quality.file}.jpg`}
                          alt={`${quality.name} YouTube thumbnail`}
                          className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.02]"
                          onError={() =>
                            setFailed((old) =>
                              old.includes(quality.file)
                                ? old
                                : [...old, quality.file]
                            )
                          }
                        />
                      ) : (
                        <div className="px-6 text-center">
                          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.05] text-lg text-slate-500">
                            —
                          </div>
                          <p className="text-sm font-semibold text-slate-300">
                            Resolution unavailable
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Try one of the other available sizes.
                          </p>
                        </div>
                      )}

                      {!unavailable && (
                        <div className="absolute bottom-3 left-3 rounded-lg border border-white/10 bg-black/70 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-md">
                          {quality.label}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-300">
                          Image resolution
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {quality.label}
                        </p>
                      </div>

                      <button
                        onClick={() => downloadThumbnail(quality.file)}
                        disabled={unavailable}
                        className="flex items-center justify-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/[0.09] px-5 py-3 text-xs font-bold text-violet-200 transition hover:border-violet-400/50 hover:bg-violet-500/[0.16] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span className="text-base">↓</span>
                        Download
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Features */}
        <section className="mx-auto mt-20 grid max-w-6xl gap-4 border-t border-white/[0.07] pt-10 sm:grid-cols-3">
          {[
            {
              number: "01",
              title: "Multiple resolutions",
              description:
                "Choose from different thumbnail sizes to match your project.",
            },
            {
              number: "02",
              title: "Instant preview",
              description:
                "Preview available thumbnails before downloading them.",
            },
            {
              number: "03",
              title: "Simple and fast",
              description:
                "Extract images directly in your browser without installing software.",
            },
          ].map((feature) => (
            <div
              key={feature.number}
              className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 transition hover:border-violet-400/20 hover:bg-violet-500/[0.03]"
            >
              <span className="text-xs font-bold tracking-widest text-violet-400">
                {feature.number}
              </span>

              <h3 className="mt-4 text-sm font-bold">{feature.title}</h3>

              <p className="mt-2 text-xs leading-6 text-slate-500">
                {feature.description}
              </p>
            </div>
          ))}
        </section>

        {/* Footer */}
        <footer className="mt-14 border-t border-white/[0.07] py-8 text-center">
          <img
            src="/creatorly-logo.png"
            alt="CREATORLY"
            className="mx-auto mb-4 h-7 w-auto opacity-60"
          />

          <p className="text-[11px] leading-6 text-slate-600">
            Only download and reuse thumbnails you have permission to use.
          </p>

          <p className="text-[11px] leading-6 text-slate-600">
            YouTube is a trademark of Google LLC. CREATORLY is not affiliated with YouTube.
          </p>

          <p className="mt-3 text-[10px] tracking-wider text-slate-700">
            © {new Date().getFullYear()} CREATORLY. ALL RIGHTS RESERVED.
          </p>
        </footer>
      </div>
    </main>
  );
}
