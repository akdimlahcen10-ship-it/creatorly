"use client";

import { useRef, useState } from "react";

type Format = "image/png" | "image/jpeg" | "image/webp";

const FORMATS: { value: Format; label: string; hint: string }[] = [
  { value: "image/webp", label: "WebP", hint: "Lightweight" },
  { value: "image/jpeg", label: "JPG", hint: "Photographs" },
  { value: "image/png", label: "PNG", hint: "Lossless" },
];

const PRESETS = [
  { label: "YouTube", detail: "Video thumbnail", size: "1280 × 720", width: 1280, height: 720 },
  { label: "Instagram", detail: "Square post", size: "1080 × 1080", width: 1080, height: 1080 },
  { label: "Portrait", detail: "Instagram portrait", size: "1080 × 1350", width: 1080, height: 1350 },
  { label: "Story / Reel", detail: "Vertical content", size: "1080 × 1920", width: 1080, height: 1920 },
];

export default function ImageResizer() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState("");
  const [originalSize, setOriginalSize] = useState({ width: 0, height: 0 });
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [locked, setLocked] = useState(true);
  const [format, setFormat] = useState<Format>("image/webp");
  const [quality, setQuality] = useState(90);
  const [outputSize, setOutputSize] = useState(0);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const ratio = originalSize.width && originalSize.height
    ? originalSize.width / originalSize.height
    : 1;

  const formatBytes = (bytes: number) => {
    if (!bytes) return "0 KB";
    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const clearResult = () => {
    if (result) URL.revokeObjectURL(result);
    setResult("");
    setOutputSize(0);
  };

  const loadFile = (selected?: File) => {
    if (!selected) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"].includes(selected.type)) {
      setError("Please choose a JPG, PNG, WebP, GIF or AVIF image.");
      return;
    }
    if (selected.size > 30 * 1024 * 1024) {
      setError("Maximum image size is 30 MB.");
      return;
    }

    const url = URL.createObjectURL(selected);
    const image = new Image();

    image.onload = () => {
      if (preview) URL.revokeObjectURL(preview);
      clearResult();
      setFile(selected);
      setPreview(url);
      setOriginalSize({ width: image.naturalWidth, height: image.naturalHeight });
      setWidth(image.naturalWidth);
      setHeight(image.naturalHeight);
      setError("");
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Unable to read this image. Please try another file.");
    };

    image.src = url;
  };

  const changeWidth = (value: number) => {
    const next = Math.max(1, Math.min(12000, value || 1));
    setWidth(next);
    if (locked) setHeight(Math.max(1, Math.round(next / ratio)));
    clearResult();
  };

  const changeHeight = (value: number) => {
    const next = Math.max(1, Math.min(12000, value || 1));
    setHeight(next);
    if (locked) setWidth(Math.max(1, Math.round(next * ratio)));
    clearResult();
  };

  const applyPreset = (w: number, h: number) => {
    setLocked(false);
    setWidth(w);
    setHeight(h);
    clearResult();
  };

  const resizeImage = () => {
    if (!preview || !width || !height || loading) return;
    if (width > 12000 || height > 12000) {
      setError("Maximum dimensions are 12,000 × 12,000 pixels.");
      return;
    }

    setLoading(true);
    setError("");
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");

      if (!context) {
        setError("Your browser could not process this image.");
        setLoading(false);
        return;
      }

      if (format === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
      }

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            setError("Image processing failed. Please try again.");
            setLoading(false);
            return;
          }
          if (result) URL.revokeObjectURL(result);
          setResult(URL.createObjectURL(blob));
          setOutputSize(blob.size);
          setLoading(false);
        },
        format,
        format === "image/png" ? undefined : quality / 100
      );
    };

    image.onerror = () => {
      setError("Could not load the image.");
      setLoading(false);
    };

    image.src = preview;
  };

  const downloadImage = () => {
    if (!result) return;
    const extension = format === "image/jpeg" ? "jpg" : format === "image/png" ? "png" : "webp";
    const link = document.createElement("a");
    link.href = result;
    link.download = `creatorly-resized-${width}x${height}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    clearResult();
    setFile(null);
    setPreview("");
    setOriginalSize({ width: 0, height: 0 });
    setWidth(0);
    setHeight(0);
    setOutputSize(0);
    setError("");
    setLocked(true);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#08090f] text-white selection:bg-violet-400/30">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-48 -top-56 h-[620px] w-[620px] rounded-full bg-violet-600/[0.13] blur-[150px]" />
        <div className="absolute -right-56 top-[28%] h-[620px] w-[620px] rounded-full bg-indigo-500/[0.09] blur-[160px]" />
        <div className="absolute bottom-[-300px] left-[28%] h-[560px] w-[560px] rounded-full bg-fuchsia-500/[0.055] blur-[150px]" />
        <div className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.045)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:linear-gradient(to_bottom,black,transparent_78%)]" />
      </div>

      <header className="relative z-20 border-b border-white/[0.07] bg-[#08090f]/75 backdrop-blur-2xl">
        <nav className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 md:px-8" aria-label="Main navigation">
          <a href="/" aria-label="Creatorly home" className="flex items-center">
            <img src="/creatorly-logo.png" alt="CREATORLY" className="h-9 w-auto max-w-[190px] object-contain" />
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

      <div className="relative z-10 mx-auto max-w-[1320px] px-5 pb-14 pt-9 md:px-8 md:pt-12">
        <div className="mb-8 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/30">
          <a href="/" className="transition hover:text-white/70">Creatorly</a>
          <span className="text-white/15">/</span>
          <a href="/#tools" className="transition hover:text-white/70">Image tools</a>
          <span className="text-white/15">/</span>
          <span className="text-violet-300">Image resizer</span>
        </div>

        <section className="mb-10 grid gap-8 border-b border-white/[0.07] pb-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-end">
          <div className="max-w-[760px]">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[0.07] px-3.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-200">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-300" />
              Image dimensions studio
            </div>
            <h1 className="text-[42px] font-black leading-[0.98] tracking-[-0.065em] sm:text-6xl lg:text-[68px]">
              Every size.
              <span className="mt-2 block bg-gradient-to-r from-violet-300 via-fuchsia-300 to-indigo-300 bg-clip-text text-transparent">Perfectly framed.</span>
            </h1>
            <p className="mt-5 max-w-[570px] text-sm leading-7 text-white/45 md:text-[15px]">
              Resize images for any platform with precise dimensions, smart presets and high-quality export controls.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[["12K", "MAX EDGE"], ["4", "PRESETS"], ["3", "FORMATS"]].map(([value, label]) => (
              <div key={label} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3 py-4">
                <p className="text-lg font-black tracking-tight text-white sm:text-xl">{value}</p>
                <p className="mt-1 text-[8px] font-extrabold tracking-[0.13em] text-white/30">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#10111b]/90 shadow-2xl shadow-black/20">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-5 md:px-7">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-300">Workspace / 01</p>
                <h2 className="mt-1 text-lg font-black tracking-tight">Image canvas</h2>
              </div>
              {file ? (
                <button type="button" onClick={reset} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] font-bold text-white/50 transition hover:border-rose-400/30 hover:text-rose-300">Remove image ×</button>
              ) : (
                <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.05] px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">Ready for upload</span>
              )}
            </div>

            {!preview ? (
              <div
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => { event.preventDefault(); setDragging(false); loadFile(event.dataTransfer.files[0]); }}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); inputRef.current?.click(); } }}
                role="button"
                tabIndex={0}
                aria-label="Choose an image to resize"
                className={`group relative mx-4 my-4 flex min-h-[390px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[24px] border border-dashed px-6 py-12 text-center outline-none transition duration-300 focus-visible:ring-2 focus-visible:ring-violet-400 md:mx-7 md:my-7 ${dragging ? "border-violet-300 bg-violet-400/[0.09]" : "border-white/[0.14] bg-[#0b0c14] hover:border-violet-400/50 hover:bg-[#121321]"}`}
              >
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60">
                  <div className="absolute left-1/2 top-0 h-64 w-64 -translate-x-1/2 rounded-full bg-violet-500/[0.08] blur-[90px]" />
                  <div className="absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,.16)_0.7px,transparent_0.7px)] [background-size:18px_18px] opacity-20" />
                </div>
                <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="hidden" onChange={(event) => loadFile(event.target.files?.[0])} />
                <div className="relative mb-7 grid h-[78px] w-[78px] place-items-center rounded-[24px] border border-violet-300/20 bg-gradient-to-br from-violet-400/15 to-indigo-500/[0.06] text-violet-200 shadow-[0_12px_55px_rgba(139,92,246,.12)] transition group-hover:-translate-y-1 group-hover:scale-[1.04]">
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
                    <path d="M12 16V4m-5 5 5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                  </svg>
                </div>
                <span className="relative text-[9px] font-extrabold uppercase tracking-[0.24em] text-violet-300">{dragging ? "Release to upload" : "Drop your image"}</span>
                <h3 className="relative mt-3 text-2xl font-black tracking-[-0.04em] sm:text-3xl">Bring your image in.</h3>
                <p className="relative mt-3 max-w-[390px] text-xs leading-6 text-white/40 sm:text-sm">Drag and drop an image here, or browse files on your device.</p>
                <span className="relative mt-8 inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-7 py-4 text-xs font-extrabold text-white shadow-lg shadow-violet-900/30 transition group-hover:-translate-y-0.5">Choose image <span className="text-base">↗</span></span>
                <span className="relative mt-6 text-[9px] font-bold uppercase tracking-[0.16em] text-white/25">JPG · PNG · WEBP · GIF · AVIF / UP TO 30 MB</span>
              </div>
            ) : (
              <div className="p-5 md:p-7">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white/85">{file?.name}</p>
                    <p className="mt-1 text-[10px] text-white/35">{formatBytes(file?.size || 0)} · Original dimensions {originalSize.width} × {originalSize.height} px</p>
                  </div>
                  <span className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">Image loaded</span>
                </div>
                <div className="flex min-h-[330px] items-center justify-center overflow-hidden rounded-2xl border border-white/[0.07] bg-[#08090f] p-4">
                  <img src={preview} alt="Original image preview" className="max-h-[430px] max-w-full rounded-lg object-contain" />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-white/30">Original width</p>
                    <p className="mt-1 text-lg font-black">{originalSize.width.toLocaleString()} <span className="text-xs font-medium text-white/35">px</span></p>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-white/30">Original height</p>
                    <p className="mt-1 text-lg font-black">{originalSize.height.toLocaleString()} <span className="text-xs font-medium text-white/35">px</span></p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <aside className="rounded-[28px] border border-white/[0.08] bg-[#10111b]/95 p-5 shadow-2xl shadow-black/20 md:p-6">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-300">Workspace / 02</p>
            <h2 className="mt-2 text-2xl font-black tracking-[-0.04em]">Resize controls</h2>
            <p className="mt-2 text-xs leading-5 text-white/40">Set exact dimensions or start with a ready-made size.</p>

            <div className="mt-7">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-extrabold">Quick presets</p>
                <span className="text-[9px] font-bold uppercase tracking-wider text-white/25">Social formats</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((item) => (
                  <button key={item.label} type="button" disabled={!file} onClick={() => applyPreset(item.width, item.height)} className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-left transition hover:border-violet-400/40 hover:bg-violet-400/[0.06] disabled:cursor-not-allowed disabled:opacity-35">
                    <span className="block text-[11px] font-extrabold text-white/85">{item.label}</span>
                    <span className="mt-1 block text-[9px] text-white/35">{item.detail}</span>
                    <span className="mt-2 block text-[9px] font-bold text-violet-200">{item.size}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-7 border-t border-white/[0.07] pt-6">
              <p className="mb-3 text-xs font-extrabold">Custom dimensions</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-2 block text-[10px] font-bold text-white/40">Width (px)</span>
                  <input type="number" min="1" max="12000" disabled={!file} value={width || ""} onChange={(event) => changeWidth(Number(event.target.value))} className="w-full rounded-xl border border-white/10 bg-[#090a12] px-3 py-3 text-base font-bold text-white outline-none transition focus:border-violet-400 disabled:opacity-35" />
                </label>
                <label className="block">
                  <span className="mb-2 block text-[10px] font-bold text-white/40">Height (px)</span>
                  <input type="number" min="1" max="12000" disabled={!file} value={height || ""} onChange={(event) => changeHeight(Number(event.target.value))} className="w-full rounded-xl border border-white/10 bg-[#090a12] px-3 py-3 text-base font-bold text-white outline-none transition focus:border-violet-400 disabled:opacity-35" />
                </label>
              </div>
              <button type="button" disabled={!file} onClick={() => setLocked(!locked)} className={`mt-3 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-[11px] font-bold transition disabled:opacity-35 ${locked ? "border-violet-400/30 bg-violet-400/[0.07] text-violet-200" : "border-white/10 bg-white/[0.025] text-white/45"}`}>
                <span>Maintain aspect ratio</span>
                <span className="text-sm">{locked ? "🔒 Locked" : "🔓 Unlocked"}</span>
              </button>
            </div>

            <div className="mt-7 border-t border-white/[0.07] pt-6">
              <p className="mb-3 text-xs font-extrabold">Output format</p>
              <div className="grid grid-cols-3 gap-2">
                {FORMATS.map((item) => (
                  <button key={item.value} type="button" disabled={!file} onClick={() => { setFormat(item.value); clearResult(); }} className={`rounded-xl border px-2 py-3 text-center transition disabled:opacity-35 ${format === item.value ? "border-violet-400/50 bg-violet-400/[0.11] text-violet-200" : "border-white/[0.08] bg-white/[0.02] text-white/45 hover:border-white/20 hover:text-white/75"}`}>
                    <span className="block text-[11px] font-black">{item.label}</span>
                    <span className="mt-1 block text-[8px] opacity-55">{item.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            {format !== "image/png" && (
              <div className="mt-7">
                <div className="mb-3 flex items-center justify-between">
                  <label htmlFor="resize-quality" className="text-xs font-extrabold">Image quality</label>
                  <span className="rounded-lg border border-violet-400/20 bg-violet-400/[0.08] px-3 py-1.5 text-xs font-black text-violet-200">{quality}%</span>
                </div>
                <input id="resize-quality" type="range" min="10" max="100" value={quality} disabled={!file} onChange={(event) => { setQuality(Number(event.target.value)); clearResult(); }} className="w-full cursor-pointer accent-violet-400 disabled:opacity-35" />
                <div className="mt-2 flex justify-between text-[9px] text-white/30"><span>Smaller file</span><span>Higher quality</span></div>
              </div>
            )}

            <button type="button" onClick={resizeImage} disabled={!file || loading || !width || !height} className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 py-4 text-xs font-black text-white shadow-lg shadow-violet-900/25 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35">
              {loading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> Processing image…</> : <>✦ Resize image</>}
            </button>

            {result && (
              <div className="mt-4 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.045] p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-emerald-300"><span>✓</span> Your image is ready</div>
                <img src={result} alt="Resized image preview" className="mb-4 max-h-40 w-full rounded-xl bg-black/20 object-contain" />
                <div className="mb-2 flex justify-between text-[10px] text-white/40"><span>Output dimensions</span><strong className="text-white">{width} × {height} px</strong></div>
                <div className="mb-4 flex justify-between text-[10px] text-white/40"><span>Output file size</span><strong className="text-white">{formatBytes(outputSize)}</strong></div>
                <button type="button" onClick={downloadImage} className="w-full rounded-xl bg-emerald-400 py-3.5 text-xs font-black text-[#06130c] transition hover:bg-emerald-300">↓ Download resized image</button>
              </div>
            )}
            {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] p-3 text-xs text-rose-300">{error}</p>}

            <div className="mt-6 space-y-2.5 border-t border-white/[0.07] pt-5">
              {["Processed locally in your browser", "No account required", "Precise dimensions up to 12,000 px"].map((item) => (
                <p key={item} className="flex items-center gap-2 text-[10px] font-medium text-white/40"><span className="text-emerald-300">✓</span>{item}</p>
              ))}
            </div>
          </aside>
        </section>

        <section className="mt-8 grid gap-3 md:grid-cols-3">
          {[
            ["01", "Precision sizing", "Set exact pixel dimensions for any creative project."],
            ["02", "Platform presets", "Start quickly with ready-made social media dimensions."],
            ["03", "Private processing", "Your image is resized directly in your browser."],
          ].map(([number, title, description]) => (
            <div key={number} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
              <span className="text-[9px] font-black tracking-[0.2em] text-violet-300">{number} / FEATURE</span>
              <h3 className="mt-2 text-sm font-extrabold">{title}</h3>
              <p className="mt-1 text-xs leading-5 text-white/35">{description}</p>
            </div>
          ))}
        </section>

        <footer className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/[0.07] pt-7 text-center sm:flex-row sm:text-left">
          <a href="/" className="flex items-center"><img src="/creatorly-logo.png" alt="CREATORLY" className="h-7 w-auto max-w-[150px] object-contain" /></a>
          <p className="text-[11px] text-white/35">Powerful creative tools. One place.</p>
          <p className="text-[10px] text-white/25">© {new Date().getFullYear()} Creatorly. All rights reserved.</p>
        </footer>
      </div>
    </main>
  );
}
