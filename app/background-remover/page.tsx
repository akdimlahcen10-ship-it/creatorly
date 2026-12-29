"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { removeBackground } from "@imgly/background-removal";

type ImageDimensions = {
  width: number;
  height: number;
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const SUPPORTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const SUPPORTED_EXTENSIONS = ["png", "jpg", "jpeg", "webp"];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileExtension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export default function BackgroundRemoverPage() {
  const [file, setFile] = useState<File | null>(null);
  const [original, setOriginal] = useState("");
  const [result, setResult] = useState("");
  const [dimensions, setDimensions] = useState<ImageDimensions | null>(null);
  const [resultSize, setResultSize] = useState(0);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const originalUrlRef = useRef<string | null>(null);
  const resultUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    };
  }, []);

  async function selectFile(selected?: File) {
    if (!selected || loading) return;

    const extension = getFileExtension(selected.name);
    const validType = SUPPORTED_TYPES.includes(selected.type);
    const validExtension = SUPPORTED_EXTENSIONS.includes(extension);

    if (!validType && !validExtension) {
      setError("Please choose a PNG, JPG, JPEG or WebP image.");
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setError("This image is too large. The maximum file size is 20 MB.");
      return;
    }

    try {
      const bitmap = await createImageBitmap(selected);
      const nextDimensions = {
        width: bitmap.width,
        height: bitmap.height,
      };
      bitmap.close();

      if (nextDimensions.width * nextDimensions.height > 50_000_000) {
        setError("This image has too many pixels for reliable browser processing. Please use a smaller image.");
        return;
      }

      if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);

      const nextOriginalUrl = URL.createObjectURL(selected);
      originalUrlRef.current = nextOriginalUrl;
      resultUrlRef.current = null;

      setFile(selected);
      setOriginal(nextOriginalUrl);
      setResult("");
      setDimensions(nextDimensions);
      setResultSize(0);
      setStage("");
      setError("");
    } catch (cause) {
      console.error("Image loading error:", cause);
      setError("This image could not be opened. Please try another image.");
    }
  }

  async function handleRemoveBackground() {
    if (!file || loading) return;

    setLoading(true);
    setError("");
    setStage("Preparing the AI engine...");

    try {
      const blob = await removeBackground(file, {
        // Use the full ISNet model variant rather than the compact quantized option.
        // PNG keeps the subject's transparent pixels without lossy compression.
        model: "isnet",
        output: {
          format: "image/png",
        },
        progress: (key: string, current: number, total: number) => {
          if (total > 0 && current < total) {
            setStage("Loading AI resources for the first run...");
          } else {
            setStage("Analyzing the image and refining the edges...");
          }
          void key;
        },
      });

      if (!blob || blob.size === 0) {
        throw new Error("The background removal engine returned an empty image.");
      }

      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      const nextResultUrl = URL.createObjectURL(blob);
      resultUrlRef.current = nextResultUrl;

      setResult(nextResultUrl);
      setResultSize(blob.size);
      setStage("Your transparent image is ready.");
    } catch (cause) {
      console.error("Background removal error:", cause);
      setError(
        "We couldn't process this image. Try another photo, use a smaller image, or refresh the page and try again."
      );
      setStage("");
    } finally {
      setLoading(false);
    }
  }

  function downloadImage() {
    if (!result) return;

    const link = document.createElement("a");
    link.href = result;
    link.download = "creatorly-background-removed.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function reset() {
    if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);

    originalUrlRef.current = null;
    resultUrlRef.current = null;

    setFile(null);
    setOriginal("");
    setResult("");
    setDimensions(null);
    setResultSize(0);
    setStage("");
    setError("");

    if (inputRef.current) inputRef.current.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    void selectFile(event.dataTransfer.files?.[0]);
  }

  const checkerboardStyle = {
    backgroundColor: "#171722",
    backgroundImage:
      "linear-gradient(45deg, #252536 25%, transparent 25%), linear-gradient(-45deg, #252536 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #252536 75%), linear-gradient(-45deg, transparent 75%, #252536 75%)",
    backgroundSize: "22px 22px",
    backgroundPosition: "0 0, 0 11px, 11px -11px, -11px 0",
  } as const;

  return (
    <main className="min-h-screen overflow-hidden bg-[#080910] text-white">
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-48 top-20 h-96 w-96 rounded-full bg-violet-700/10 blur-[120px]" />
        <div className="absolute -right-48 top-[30rem] h-96 w-96 rounded-full bg-indigo-600/10 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between border-b border-white/[0.08] pb-5">
          <a href="/" aria-label="Creatorly homepage" className="inline-flex items-center">
            <img
              src="/creatorly-logo.png"
              alt="CREATORLY"
              className="h-9 w-auto object-contain sm:h-10"
            />
          </a>

          <div className="flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[0.07] px-3 py-2 sm:px-4">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.8)]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-200 sm:text-xs">
              AI Studio
            </span>
          </div>
        </header>

        <section className="mx-auto max-w-3xl pb-10 pt-14 text-center sm:pb-12 sm:pt-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200 sm:text-xs">
            <span className="text-violet-300">✦</span>
            AI Background Remover
          </div>

          <h1 className="mt-6 text-4xl font-black leading-[1.08] tracking-[-0.04em] sm:text-6xl">
            Remove the background.
            <span className="mt-2 block bg-gradient-to-r from-violet-300 via-indigo-300 to-blue-300 bg-clip-text text-transparent">
              Keep every detail.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
            Create clean, high-resolution transparent images with AI. Keep your subject,
            preserve the original dimensions, and download a crisp PNG.
          </p>
        </section>

        <section className="mx-auto max-w-6xl rounded-[28px] border border-white/[0.09] bg-[#10111b]/90 p-4 shadow-[0_24px_100px_rgba(0,0,0,0.4)] backdrop-blur-xl sm:p-7 lg:p-8">
          {!file ? (
            <div
              onDragEnter={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                event.preventDefault();
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setIsDragging(false);
                }
              }}
              onDrop={handleDrop}
              className={`flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed px-5 py-12 text-center transition duration-300 sm:min-h-[410px] ${
                isDragging
                  ? "border-violet-300 bg-violet-500/[0.12]"
                  : "border-white/15 bg-white/[0.018] hover:border-violet-400/50 hover:bg-violet-500/[0.035]"
              }`}
            >
              <div className="mb-7 flex h-[76px] w-[76px] items-center justify-center rounded-[25px] border border-violet-300/20 bg-gradient-to-br from-violet-500/20 to-indigo-500/10 shadow-[0_10px_50px_rgba(124,58,237,0.16)]">
                <svg viewBox="0 0 24 24" className="h-8 w-8 text-violet-200" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 16.5v1A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-1" />
                </svg>
              </div>

              <h2 className="text-2xl font-bold tracking-tight">Drop your image here</h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-slate-400">
                Upload a photo and let AI separate your subject from its background.
              </p>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-7 py-3 text-sm font-bold shadow-[0_10px_35px_rgba(109,40,217,0.25)] transition hover:-translate-y-0.5 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-violet-300 focus:ring-offset-2 focus:ring-offset-[#10111b]"
              >
                <span>Choose an image</span>
                <span aria-hidden="true">↗</span>
              </button>

              <p className="mt-5 text-xs text-slate-500">
                PNG, JPG, JPEG or WebP <span className="mx-1.5 text-slate-700">•</span> Up to 20 MB
              </p>
              <p className="mt-2 text-[11px] text-slate-600">
                Your image is processed in your browser.
              </p>
            </div>
          ) : (
            <div className="space-y-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <h2 className="text-lg font-bold">Image workspace</h2>
                  </div>
                  <p className="mt-1 max-w-[min(100%,36rem)] truncate text-xs text-slate-500">
                    {file.name} <span className="px-1 text-slate-700">•</span> {formatBytes(file.size)}
                    {dimensions ? ` • ${dimensions.width} × ${dimensions.height} px` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={reset}
                  disabled={loading}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ↺ <span className="ml-2">Start over</span>
                </button>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="min-w-0">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-slate-300">Original image</span>
                    <span className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[10px] font-semibold text-slate-500">BEFORE</span>
                  </div>
                  <div className="flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#090a11] p-3 sm:min-h-[370px]">
                    {original && (
                      <img
                        src={original}
                        alt="Original uploaded image"
                        className="max-h-[470px] w-full object-contain"
                      />
                    )}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-slate-300">Transparent result</span>
                    <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-2.5 py-1 text-[10px] font-semibold text-emerald-300">{result ? "READY" : "AFTER"}</span>
                  </div>
                  <div
                    className="flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] p-3 sm:min-h-[370px]"
                    style={checkerboardStyle}
                  >
                    {result ? (
                      <img
                        src={result}
                        alt="Image with background removed"
                        className="max-h-[470px] w-full object-contain"
                      />
                    ) : (
                      <div className="px-5 text-center">
                        {loading ? (
                          <>
                            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-violet-300" />
                            <p className="text-sm font-semibold text-white">Working on your image</p>
                            <p className="mt-2 max-w-xs text-xs leading-5 text-slate-400">{stage || "Preparing the AI engine..."}</p>
                          </>
                        ) : (
                          <>
                            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-xl text-violet-200">✦</div>
                            <p className="text-sm font-semibold text-slate-200">Your result will appear here</p>
                            <p className="mt-2 text-xs text-slate-500">The transparent preview will appear after processing.</p>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {loading && (
                <div className="rounded-2xl border border-violet-400/15 bg-violet-500/[0.055] p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-2 animate-pulse rounded-full bg-violet-300 shadow-[0_0_14px_rgba(196,181,253,0.8)]" />
                    <div>
                      <p className="text-sm font-semibold text-violet-100">AI background removal in progress</p>
                      <p className="mt-1 text-xs text-slate-400">{stage || "Please keep this tab open while the image is processed."}</p>
                    </div>
                  </div>
                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                    <div className="h-full w-2/5 animate-[creatorly-progress_1.6s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-violet-500 via-indigo-400 to-blue-400" />
                  </div>
                  <style jsx>{`
                    @keyframes creatorly-progress {
                      0% { transform: translateX(-110%); }
                      100% { transform: translateX(260%); }
                    }
                  `}</style>
                </div>
              )}

              {error && (
                <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-4 py-3 text-sm leading-6 text-rose-200">
                  {error}
                </div>
              )}

              {!result ? (
                <button
                  type="button"
                  onClick={handleRemoveBackground}
                  disabled={loading}
                  className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-violet-600 to-indigo-600 px-5 py-4 text-sm font-bold shadow-[0_12px_38px_rgba(109,40,217,0.2)] transition hover:-translate-y-0.5 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-violet-300 focus:ring-offset-2 focus:ring-offset-[#10111b] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Processing image...
                    </>
                  ) : (
                    <>✦ <span>Remove background with AI</span></>
                  )}
                </button>
              ) : (
                <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.045] p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-200">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400/15">✓</span>
                        Background removed successfully
                      </div>
                      <p className="mt-2 pl-8 text-xs text-slate-400">
                        Transparent PNG <span className="px-1 text-slate-600">•</span> {resultSize ? formatBytes(resultSize) : "Ready to download"}
                        {dimensions ? ` • ${dimensions.width} × ${dimensions.height} px` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={downloadImage}
                      className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-bold shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 hover:brightness-110"
                    >
                      <span aria-hidden="true">↓</span> Download PNG
                    </button>
                  </div>
                  <div className="mt-4 border-t border-white/[0.07] pt-4 text-right">
                    <button type="button" onClick={reset} className="text-xs font-semibold text-slate-400 transition hover:text-white">
                      Remove another background →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
            className="hidden"
            onChange={(event) => {
              void selectFile(event.target.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 py-10 sm:grid-cols-3 sm:py-12">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/15 bg-violet-500/10 text-lg text-violet-200">✦</div>
            <h3 className="text-sm font-bold text-white">AI-powered cutouts</h3>
            <p className="mt-2 text-xs leading-6 text-slate-500">Automatically identifies the main subject and separates it from the background.</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/15 bg-violet-500/10 text-lg text-violet-200">◇</div>
            <h3 className="text-sm font-bold text-white">Transparent PNG</h3>
            <p className="mt-2 text-xs leading-6 text-slate-500">Export with transparency preserved, ready for designs, product photos and thumbnails.</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/15 bg-violet-500/10 text-lg text-violet-200">⌁</div>
            <h3 className="text-sm font-bold text-white">Private browser processing</h3>
            <p className="mt-2 text-xs leading-6 text-slate-500">Image processing runs in your browser using the installed AI engine.</p>
          </div>
        </section>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-white/[0.07] py-7 text-center sm:flex-row sm:text-left">
          <a href="/" aria-label="Creatorly homepage" className="inline-flex items-center">
            <img src="/creatorly-logo.png" alt="CREATORLY" className="h-7 w-auto object-contain opacity-80" />
          </a>
          <p className="text-[11px] text-slate-600">© {new Date().getFullYear()} CREATORLY. Built for creators.</p>
        </footer>
      </div>
    </main>
  );
}
