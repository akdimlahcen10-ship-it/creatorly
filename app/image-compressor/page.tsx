"use client";

import { useRef, useState } from "react";

type OutputFormat = "image/webp" | "image/jpeg" | "image/png";

const OUTPUT_FORMATS: { label: string; value: OutputFormat; detail: string }[] = [
  { label: "WebP", value: "image/webp", detail: "Best balance" },
  { label: "JPG", value: "image/jpeg", detail: "Photographs" },
  { label: "PNG", value: "image/png", detail: "Lossless" },
];

export default function ImageCompressor() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState("");
  const [resultType, setResultType] = useState("");
  const [originalSize, setOriginalSize] = useState(0);
  const [compressedSize, setCompressedSize] = useState(0);
  const [quality, setQuality] = useState(75);
  const [format, setFormat] = useState<OutputFormat>("image/webp");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const clearResult = () => {
    if (result) URL.revokeObjectURL(result);
    setResult("");
    setResultType("");
    setCompressedSize(0);
  };

  const selectFile = (selected?: File) => {
    if (!selected) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      return;
    }

    if (selected.size > 25 * 1024 * 1024) {
      setError("Maximum image size is 25 MB.");
      return;
    }

    if (preview) URL.revokeObjectURL(preview);
    clearResult();
    setError("");
    setFile(selected);
    setOriginalSize(selected.size);
    setPreview(URL.createObjectURL(selected));
  };

  const compressImage = async () => {
    if (!file || loading) return;

    setLoading(true);
    setError("");
    clearResult();

    let imageUrl = "";

    try {
      imageUrl = URL.createObjectURL(file);
      const image = new Image();

      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Image loading failed."));
        image.src = imageUrl;
      });

      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is not supported.");

      if (format === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      context.drawImage(image, 0, 0);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (output) => {
            if (output) resolve(output);
            else reject(new Error("Image conversion failed."));
          },
          format,
          format === "image/png" ? undefined : quality / 100
        );
      });

      const outputUrl = URL.createObjectURL(blob);
      setResult(outputUrl);
      setResultType(blob.type || format);
      setCompressedSize(blob.size);
    } catch (processingError) {
      setError(
        processingError instanceof Error
          ? processingError.message
          : "Unable to process this image. Please try another file."
      );
    } finally {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      setLoading(false);
    }
  };

  const downloadImage = () => {
    if (!result || !resultType) return;

    const extension = resultType.split("/")[1] || "png";
    const link = document.createElement("a");
    link.href = result;
    link.download = `creatorly-compressed-image.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    clearResult();
    setFile(null);
    setPreview("");
    setError("");
    setOriginalSize(0);
    setCompressedSize(0);
    if (inputRef.current) inputRef.current.value = "";
  };

  const saved =
    originalSize > 0 && compressedSize > 0
      ? ((originalSize - compressedSize) / originalSize) * 100
      : 0;
  const isSmaller = saved > 0;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#08090f] text-white selection:bg-violet-400/30">
      {/* Ambient studio background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-48 -top-56 h-[620px] w-[620px] rounded-full bg-violet-600/[0.13] blur-[150px]" />
        <div className="absolute -right-56 top-[28%] h-[620px] w-[620px] rounded-full bg-indigo-500/[0.09] blur-[160px]" />
        <div className="absolute bottom-[-300px] left-[28%] h-[560px] w-[560px] rounded-full bg-fuchsia-500/[0.055] blur-[150px]" />
        <div className="absolute inset-0 opacity-[0.13] [background-image:linear-gradient(rgba(255,255,255,.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.045)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:linear-gradient(to_bottom,black,transparent_78%)]" />
      </div>

      {/* Top navigation */}
      <header className="relative z-20 border-b border-white/[0.07] bg-[#08090f]/75 backdrop-blur-2xl">
        <nav className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 md:px-8" aria-label="Main navigation">
          <a href="/" className="group flex items-center" aria-label="Creatorly home">
            <img
              src="/creatorly-logo.png"
              alt="CREATORLY"
              width={205}
              height={48}
              className="h-auto w-[170px] object-contain transition-opacity group-hover:opacity-85 sm:w-[185px]"
            />
          </a>

          <div className="hidden items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-4 py-2 text-[11px] font-medium text-white/45 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.8)]" />
            Your creative workspace
          </div>

          <a href="/#tools" className="rounded-full border border-white/10 px-4 py-2.5 text-[11px] font-bold text-white/65 transition hover:border-violet-400/40 hover:bg-violet-400/[0.06] hover:text-white">
            <span aria-hidden="true">←</span> All tools
          </a>
        </nav>
      </header>

      <div className="relative z-10 mx-auto max-w-[1320px] px-5 pb-12 pt-9 md:px-8 md:pt-12">
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/30">
          <a href="/" className="transition hover:text-white/70">Creatorly</a>
          <span className="text-white/15">/</span>
          <a href="/#tools" className="transition hover:text-white/70">Image tools</a>
          <span className="text-white/15">/</span>
          <span className="text-violet-300">Image compressor</span>
        </div>

        {/* Editorial heading */}
        <section className="mb-10 grid gap-8 border-b border-white/[0.07] pb-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-end">
          <div className="max-w-[760px]">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[0.07] px-3.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-200">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-300" />
              Image optimization
            </div>
            <h1 className="text-[42px] font-black leading-[0.98] tracking-[-0.065em] sm:text-6xl lg:text-[68px]">
              Less weight.
              <span className="mt-2 block bg-gradient-to-r from-violet-300 via-fuchsia-300 to-indigo-300 bg-clip-text text-transparent">
                More impact.
              </span>
            </h1>
            <p className="mt-5 max-w-[570px] text-sm leading-7 text-white/45 md:text-[15px]">
              Make your images lighter without compromising the look. Fine-tune
              quality, choose your format and export in seconds.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { value: "25 MB", label: "FILE LIMIT" },
              { value: "3", label: "FORMATS" },
              { value: "100%", label: "PRIVATE" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3 py-4">
                <p className="text-lg font-black tracking-tight text-white sm:text-xl">{item.value}</p>
                <p className="mt-1 text-[8px] font-extrabold tracking-[0.13em] text-white/30">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {!file ? (
          /* Upload state */
          <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_285px]">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                selectFile(event.dataTransfer.files[0]);
              }}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  inputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Choose an image to compress"
              className={`group relative flex min-h-[390px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[30px] border border-dashed px-6 py-12 text-center outline-none transition duration-300 focus-visible:ring-2 focus-visible:ring-violet-400 ${
                dragging
                  ? "border-violet-300 bg-violet-400/[0.09]"
                  : "border-white/[0.14] bg-[#10111b]/85 hover:border-violet-400/50 hover:bg-[#131321]"
              }`}
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60">
                <div className="absolute left-1/2 top-0 h-64 w-64 -translate-x-1/2 rounded-full bg-violet-500/[0.08] blur-[90px]" />
                <div className="absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,.16)_0.7px,transparent_0.7px)] [background-size:18px_18px] opacity-20" />
              </div>

              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => selectFile(event.target.files?.[0])}
              />

              <div className="relative mb-7 grid h-[82px] w-[82px] place-items-center rounded-[26px] border border-violet-300/20 bg-gradient-to-br from-violet-400/15 to-indigo-500/[0.06] text-violet-200 shadow-[0_12px_55px_rgba(139,92,246,.12)] transition duration-300 group-hover:-translate-y-1 group-hover:scale-[1.04]">
                <svg width="35" height="35" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
                  <path d="M12 16V4m-5 5 5-5 5 5" />
                  <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                </svg>
              </div>

              <span className="relative text-[9px] font-extrabold uppercase tracking-[0.24em] text-violet-300">
                {dragging ? "Release to upload" : "Drop your image"}
              </span>
              <h2 className="relative mt-3 text-2xl font-black tracking-[-0.04em] sm:text-3xl">
                Start with an image
              </h2>
              <p className="relative mt-3 max-w-[390px] text-xs leading-6 text-white/40 sm:text-sm">
                Drag and drop your image here, or browse files on your device.
              </p>

              <span className="relative mt-8 inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-7 py-4 text-xs font-extrabold text-white shadow-lg shadow-violet-900/30 transition group-hover:-translate-y-0.5 group-hover:shadow-violet-700/30">
                Choose image <span className="text-base">↗</span>
              </span>
              <span className="relative mt-6 text-[9px] font-bold uppercase tracking-[0.16em] text-white/25">
                JPG <span className="mx-1.5 text-violet-300/60">·</span> PNG <span className="mx-1.5 text-violet-300/60">·</span> WEBP <span className="mx-1.5 text-violet-300/60">/</span> UP TO 25 MB
              </span>
            </div>

            <aside className="flex flex-col rounded-[26px] border border-white/[0.07] bg-[#10111b]/85 p-6">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-300">How it works</p>
                <h2 className="mt-3 text-xl font-black tracking-tight">Three simple steps.</h2>
              </div>
              <div className="mt-7 space-y-6">
                {[
                  ["01", "Upload", "Choose a JPG, PNG or WebP image."],
                  ["02", "Optimize", "Set the format and quality you need."],
                  ["03", "Download", "Preview the result and save it."],
                ].map(([number, title, description]) => (
                  <div key={number} className="flex gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-violet-400/20 bg-violet-400/[0.07] text-[10px] font-black text-violet-200">{number}</span>
                    <div>
                      <p className="text-xs font-extrabold text-white/85">{title}</p>
                      <p className="mt-1 text-[11px] leading-5 text-white/35">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-auto pt-8">
                <div className="rounded-2xl border border-emerald-400/10 bg-emerald-400/[0.045] p-4">
                  <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    PRIVATE BY DESIGN
                  </div>
                  <p className="mt-2 text-[10px] leading-5 text-white/35">
                    Your image is processed locally in your browser. It is not uploaded to a server.
                  </p>
                </div>
              </div>
            </aside>
          </section>
        ) : (
          /* Editing state */
          <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_350px]">
            <div className="overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#10111b]/90">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-5 md:px-7">
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-300">Your workspace / 01</p>
                  <h2 className="mt-1 text-lg font-black tracking-tight">Image comparison</h2>
                </div>
                <button type="button" onClick={reset} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] font-bold text-white/50 transition hover:border-rose-400/30 hover:text-rose-300">
                  Remove image ×
                </button>
              </div>

              <div className="p-5 md:p-7">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white/85">{file.name}</p>
                    <p className="mt-1 text-[10px] text-white/35">{formatSize(originalSize)} · Original file</p>
                  </div>
                  <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">Ready to optimize</span>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="min-w-0">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-extrabold">Original</span>
                      <span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Before</span>
                    </div>
                    <div className="flex h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-white/[0.07] bg-[#08090f] p-3">
                      <img src={preview} alt="Original image preview" className="max-h-full max-w-full object-contain" />
                    </div>
                    <p className="mt-3 text-[9px] font-bold uppercase tracking-wider text-white/30">Original size</p>
                    <p className="mt-1 text-lg font-black">{formatSize(originalSize)}</p>
                  </div>

                  <div className="min-w-0">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-extrabold">Optimized</span>
                      <span className="text-[9px] font-bold uppercase tracking-widest text-violet-300">After</span>
                    </div>
                    <div className="flex h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-violet-400/20 bg-[#08090f] p-3">
                      {result ? (
                        <img src={result} alt="Compressed image preview" className="max-h-full max-w-full object-contain" />
                      ) : (
                        <div className="px-5 text-center">
                          <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl border border-violet-400/15 bg-violet-400/[0.06] text-lg text-violet-200">✦</span>
                          <p className="text-xs text-white/35">Your optimized preview will appear here.</p>
                        </div>
                      )}
                    </div>
                    <p className="mt-3 text-[9px] font-bold uppercase tracking-wider text-white/30">New size</p>
                    <p className="mt-1 text-lg font-black text-violet-200">{result ? formatSize(compressedSize) : "Waiting for compression"}</p>
                  </div>
                </div>

                {result && (
                  <div className="mt-6 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.045] p-5">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="text-[9px] font-extrabold uppercase tracking-[0.17em] text-white/40">{isSmaller ? "Space saved" : "Size comparison"}</p>
                        <p className={`mt-1 text-4xl font-black tracking-tight ${isSmaller ? "text-emerald-300" : "text-amber-300"}`}>{isSmaller ? `${saved.toFixed(1)}%` : "0%"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] font-extrabold uppercase tracking-[0.17em] text-white/40">Difference</p>
                        <p className="mt-1 text-lg font-extrabold">{formatSize(Math.abs(originalSize - compressedSize))}</p>
                      </div>
                    </div>
                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-emerald-300 transition-all" style={{ width: `${Math.min(Math.max(saved, 0), 100)}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <aside className="rounded-[28px] border border-white/[0.08] bg-[#10111b]/95 p-5 md:p-6">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-300">Your workspace / 02</p>
              <h2 className="mt-2 text-2xl font-black tracking-[-0.04em]">Export settings</h2>
              <p className="mt-2 text-xs leading-5 text-white/40">Choose how your optimized image should look and feel.</p>

              <div className="mt-8">
                <div className="mb-4 flex items-center justify-between">
                  <label htmlFor="quality-range" className="text-xs font-extrabold">Image quality</label>
                  <span className="rounded-lg border border-violet-400/20 bg-violet-400/[0.08] px-3 py-1.5 text-xs font-black text-violet-200">{quality}%</span>
                </div>
                <input
                  id="quality-range"
                  type="range"
                  min="10"
                  max="100"
                  step="1"
                  value={quality}
                  disabled={format === "image/png"}
                  onChange={(event) => {
                    setQuality(Number(event.target.value));
                    clearResult();
                  }}
                  className="w-full cursor-pointer accent-violet-400 disabled:opacity-40"
                />
                <div className="mt-2 flex justify-between text-[9px] font-medium text-white/30">
                  <span>Smaller file</span>
                  <span>Higher quality</span>
                </div>
                {format === "image/png" && (
                  <p className="mt-3 rounded-xl border border-amber-300/15 bg-amber-300/[0.05] p-3 text-[10px] leading-5 text-amber-200">
                    PNG uses lossless compression. The quality slider does not apply.
                  </p>
                )}
              </div>

              <div className="mt-8">
                <p className="mb-3 text-xs font-extrabold">Output format</p>
                <div className="grid grid-cols-3 gap-2">
                  {OUTPUT_FORMATS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setFormat(item.value);
                        clearResult();
                      }}
                      aria-pressed={format === item.value}
                      className={`rounded-xl border px-2 py-3 text-center transition ${
                        format === item.value
                          ? "border-violet-400/50 bg-violet-400/[0.11] text-violet-200"
                          : "border-white/[0.08] bg-white/[0.02] text-white/45 hover:border-white/20 hover:text-white/75"
                      }`}
                    >
                      <span className="block text-xs font-black">{item.label}</span>
                      <span className="mt-1 block text-[8px] font-medium opacity-55">{item.detail}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={compressImage}
                disabled={loading}
                className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 py-4 text-xs font-black text-white shadow-lg shadow-violet-900/25 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-wait disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Optimizing image…
                  </>
                ) : (
                  <>✦ <span>Compress image</span></>
                )}
              </button>

              {result && (
                <button
                  type="button"
                  onClick={downloadImage}
                  className="mt-3 w-full rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] py-4 text-xs font-extrabold text-emerald-300 transition hover:bg-emerald-400/[0.12]"
                >
                  ↓ Download optimized image
                </button>
              )}

              <button
                type="button"
                onClick={reset}
                className="mt-3 w-full rounded-xl border border-white/[0.08] py-3 text-[10px] font-bold text-white/40 transition hover:bg-white/[0.04] hover:text-white"
              >
                Reset workspace
              </button>

              <div className="mt-7 space-y-3 border-t border-white/[0.07] pt-5">
                {["Processed locally in your browser", "No account required", "JPG, PNG and WebP supported"].map((item) => (
                  <p key={item} className="flex items-center gap-2 text-[10px] font-medium text-white/40">
                    <span className="text-emerald-300">✓</span>{item}
                  </p>
                ))}
              </div>
            </aside>
          </section>
        )}

        {error && (
          <div role="alert" className="mt-5 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] p-4 text-xs text-rose-300">
            {error}
          </div>
        )}

        <footer className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/[0.07] pt-7 text-center sm:flex-row sm:text-left">
          <a href="/" className="text-sm font-extrabold tracking-[-0.03em]">Creatorly<span className="text-violet-400">.</span></a>
          <p className="text-[11px] text-white/35">Powerful creative tools. One place.</p>
          <p className="text-[10px] text-white/25">© {new Date().getFullYear()} Creatorly. All rights reserved.</p>
        </footer>
      </div>
    </main>
  );
}
