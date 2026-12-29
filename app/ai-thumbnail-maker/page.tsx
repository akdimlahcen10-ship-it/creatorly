
"use client";

import { useRef, useState } from "react";
import {
  FiImage,
  FiUploadCloud,
  FiDownload,
  FiStar,
  FiX,
  FiType,
  FiMonitor,
  FiZap,
  FiRefreshCw,
  FiCheck,
  FiArrowUpRight,
  FiLayers,
  FiSettings,
} from "react-icons/fi";

const styles = [
  { name: "Cinematic", description: "Movie-inspired visuals", icon: "◈" },
  { name: "Gaming", description: "Dynamic gaming artwork", icon: "✦" },
  { name: "Minimal", description: "Clean and elegant", icon: "◇" },
  { name: "Business", description: "Professional and modern", icon: "▤" },
  { name: "Anime", description: "Expressive anime artwork", icon: "✧" },
  { name: "MrBeast Style", description: "Bold viral aesthetic", icon: "⚡" },
];

const colors = [
  { name: "Violet", value: "#8B5CF6" },
  { name: "Blue", value: "#3B82F6" },
  { name: "Red", value: "#EF4444" },
  { name: "Orange", value: "#F97316" },
  { name: "Green", value: "#10B981" },
];

export default function AIThumbnailMaker() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState("");
  const [style, setStyle] = useState("Cinematic");
  const [color, setColor] = useState("#8B5CF6");
  const [reference, setReference] = useState("");
  const [preview, setPreview] = useState("");
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState("");

  function handleReference(file?: File) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("Image size must be less than 10 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setReference(String(reader.result));
      setMessage("");
    };

    reader.readAsDataURL(file);
  }

  async function generateThumbnail() {
    if (!prompt.trim()) {
      setMessage("Please describe your thumbnail idea first.");
      return;
    }

    setGenerating(true);
    setMessage("");

    try {
      const response = await fetch("/api/ai-thumbnail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          title,
          style,
          color,
          referenceImage: reference || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.imageUrl) {
        throw new Error(
          data.error || "Thumbnail generation is not available yet."
        );
      }

      setPreview(data.imageUrl);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  }

  function downloadThumbnail() {
    if (!preview) return;

    const link = document.createElement("a");
    link.href = preview;
    link.download = "creatorly-ai-thumbnail.png";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.click();
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080910] text-white">
      {/* Background atmosphere */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-64 left-1/2 h-[650px] w-[850px] -translate-x-1/2 rounded-full bg-violet-600/[0.10] blur-[160px]" />
        <div className="absolute right-[-250px] top-[35%] h-[500px] w-[500px] rounded-full bg-indigo-600/[0.08] blur-[150px]" />
        <div className="absolute bottom-[-250px] left-[-200px] h-[500px] w-[500px] rounded-full bg-blue-600/[0.05] blur-[150px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        {/* Navigation */}
        <nav className="flex items-center justify-between border-b border-white/[0.08] py-6">
          <a href="/" aria-label="CREATORLY home">
            <img
              src="/creatorly-logo.webp"
              alt="CREATORLY"
              className="h-11 w-auto object-contain"
            />
          </a>

          <a
            href="/"
            className="group flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-violet-400/40 hover:bg-violet-500/[0.07] hover:text-white"
          >
            <span>←</span>
            Back to tools
          </a>
        </nav>

        {/* Hero */}
        <section className="mx-auto max-w-3xl py-14 text-center sm:py-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">
            <FiStar />
            CREATORLY AI STUDIO
          </div>

          <h1 className="mt-7 text-4xl font-black leading-[1.12] tracking-tight sm:text-6xl">
            Your vision.
            <span className="mt-2 block bg-gradient-to-r from-violet-300 via-fuchsia-300 to-indigo-300 bg-clip-text text-transparent">
              Designed to stand out.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
            Transform your ideas into professional YouTube thumbnails.
            Choose your creative direction and let AI bring it to life.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {["AI-powered creation", "16:9 format", "High-quality output"].map(
              (item) => (
                <span
                  key={item}
                  className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-[10px] font-medium text-slate-400"
                >
                  <FiCheck className="text-emerald-400" />
                  {item}
                </span>
              )
            )}
          </div>
        </section>

        {/* Main workspace */}
        <section className="grid items-start gap-6 pb-16 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Settings panel */}
          <div className="rounded-[28px] border border-white/[0.09] bg-gradient-to-b from-[#171725] to-[#101019] p-5 shadow-[0_25px_80px_rgba(0,0,0,0.3)] sm:p-8">
            <div className="mb-8 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/[0.09] text-xl text-violet-300">
                  <FiSettings />
                </div>

                <div>
                  <h2 className="text-base font-bold">Creative workspace</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Configure your thumbnail
                  </p>
                </div>
              </div>

              <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[9px] font-bold tracking-wider text-slate-500">
                AI STUDIO
              </span>
            </div>

            {/* Main prompt */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-200">
                  Describe your idea
                </label>
                <span className="text-[10px] font-medium text-slate-600">
                  REQUIRED
                </span>
              </div>

              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe your thumbnail in detail. Example: A mysterious character standing in a futuristic city at night, dramatic cinematic lighting, glowing purple atmosphere..."
                rows={6}
                maxLength={1500}
                className="w-full resize-none rounded-2xl border border-white/[0.09] bg-[#090910] p-5 text-sm leading-7 text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400/50 focus:ring-4 focus:ring-violet-500/[0.07]"
              />

              <div className="mt-2 flex items-center justify-between">
                <p className="text-[10px] text-slate-600">
                  Be descriptive for better results.
                </p>
                <span className="text-[10px] tabular-nums text-slate-600">
                  {prompt.length}/1500
                </span>
              </div>
            </div>

            {/* Headline */}
            <div className="mt-7">
              <div className="mb-3 flex items-center gap-2">
                <FiType className="text-violet-400" />
                <label className="text-sm font-semibold text-slate-200">
                  Thumbnail headline
                </label>
                <span className="text-[10px] text-slate-600">OPTIONAL</span>
              </div>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter your thumbnail headline..."
                maxLength={60}
                className="w-full rounded-xl border border-white/[0.09] bg-[#090910] px-4 py-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400/50 focus:ring-4 focus:ring-violet-500/[0.07]"
              />

              <div className="mt-2 text-right text-[10px] text-slate-600">
                {title.length}/60
              </div>
            </div>

            {/* Visual style */}
            <div className="mt-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-200">
                    Visual direction
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Select the style of your artwork
                  </p>
                </div>
                <FiLayers className="text-lg text-violet-400" />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {styles.map((item) => {
                  const active = style === item.name;

                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setStyle(item.name)}
                      className={`group rounded-2xl border p-3 text-left transition duration-200 ${
                        active
                          ? "border-violet-400/50 bg-violet-500/[0.12] shadow-[0_0_25px_rgba(139,92,246,0.08)]"
                          : "border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span
                          className={`text-xl ${
                            active ? "text-violet-300" : "text-slate-500"
                          }`}
                        >
                          {item.icon}
                        </span>

                        {active && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-400 text-[10px] text-white">
                            <FiCheck />
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-xs font-bold ${
                          active ? "text-violet-200" : "text-slate-300"
                        }`}
                      >
                        {item.name}
                      </p>

                      <p className="mt-1 text-[10px] leading-4 text-slate-600">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent color */}
            <div className="mt-8">
              <h3 className="text-sm font-semibold text-slate-200">
                Accent color
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Choose the dominant color for your design.
              </p>

              <div className="mt-4 flex flex-wrap gap-4">
                {colors.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    title={item.name}
                    aria-label={item.name}
                    aria-pressed={color === item.value}
                    onClick={() => setColor(item.value)}
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition duration-200 hover:scale-110 ${
                      color === item.value
                        ? "ring-2 ring-white ring-offset-4 ring-offset-[#171725]"
                        : ""
                    }`}
                    style={{ backgroundColor: item.value }}
                  >
                    {color === item.value && (
                      <FiCheck className="text-sm text-white" />
                    )}
                  </button>
                ))}
              </div>

              <p className="mt-3 text-[10px] text-slate-500">
                Selected: {colors.find((item) => item.value === color)?.name}
              </p>
            </div>

            {/* Reference image */}
            <div className="mt-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-200">
                    Reference image
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Optional image · Maximum 10 MB
                  </p>
                </div>

                <span className="rounded-full border border-white/[0.07] px-3 py-1 text-[9px] font-semibold text-slate-500">
                  PNG · JPG · WEBP
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleReference(e.target.files?.[0])}
              />

              {reference ? (
                <div className="relative overflow-hidden rounded-2xl border border-violet-400/30 bg-[#090910]">
                  <img
                    src={reference}
                    alt="Reference image"
                    className="h-44 w-full object-contain"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setReference("");
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                    }}
                    className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-black/70 text-white transition hover:bg-rose-500"
                    aria-label="Remove reference image"
                  >
                    <FiX />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.14] bg-white/[0.015] px-5 py-8 transition hover:border-violet-400/40 hover:bg-violet-500/[0.04]"
                >
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/[0.08] text-xl text-violet-300">
                    <FiUploadCloud />
                  </div>

                  <span className="text-sm font-semibold text-slate-300">
                    Upload reference image
                  </span>

                  <span className="mt-2 text-xs text-slate-600">
                    Click to browse files
                  </span>
                </button>
              )}
            </div>

            {/* Error message */}
            {message && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-sm leading-6 text-amber-200"
              >
                {message}
              </div>
            )}

            {/* Generate */}
            <button
              type="button"
              onClick={generateThumbnail}
              disabled={generating || !prompt.trim()}
              className="mt-8 flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-4 text-sm font-bold shadow-[0_12px_35px_rgba(109,40,217,0.22)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              {generating ? (
                <>
                  <FiRefreshCw className="animate-spin text-lg" />
                  Creating your thumbnail...
                </>
              ) : (
                <>
                  <FiZap className="text-lg" />
                  Generate Thumbnail
                  <FiArrowUpRight className="text-lg" />
                </>
              )}
            </button>

            <p className="mt-4 text-center text-[10px] leading-5 text-slate-600">
              Your generation uses the available AI generation allowance.
            </p>
          </div>

          {/* Preview panel */}
          <div className="flex flex-col rounded-[28px] border border-white/[0.09] bg-gradient-to-b from-[#171725] to-[#101019] p-5 shadow-[0_25px_80px_rgba(0,0,0,0.3)] sm:p-8 lg:sticky lg:top-6">
            <div className="mb-7 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-violet-400" />
                  <h2 className="text-base font-bold">Output preview</h2>
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  Your generated thumbnail appears here.
                </p>
              </div>

              <span className="rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-3 py-1.5 text-[10px] font-bold tracking-wider text-violet-300">
                16:9
              </span>
            </div>

            <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-white/[0.09] bg-[#090910]">
              {preview ? (
                <>
                  <img
                    src={preview}
                    alt="Generated AI thumbnail"
                    className="h-full w-full object-contain"
                  />

                  <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full border border-emerald-400/20 bg-black/75 px-3 py-1.5 text-[10px] font-semibold text-emerald-300 backdrop-blur">
                    <FiCheck />
                    Generation complete
                  </div>
                </>
              ) : (
                <div className="px-6 text-center">
                  <div className="relative mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.12] to-indigo-500/[0.06] text-3xl text-violet-300">
                    <FiImage />
                    <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#171725] text-xs text-violet-300">
                      <FiStar />
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-200">
                    Your canvas awaits
                  </h3>

                  <p className="mx-auto mt-3 max-w-xs text-xs leading-6 text-slate-500">
                    Describe your idea, choose a style and generate your
                    next professional thumbnail.
                  </p>

                  <div className="mx-auto mt-6 flex max-w-[200px] items-center justify-center gap-2">
                    <span className="h-1 w-8 rounded-full bg-violet-500/50" />
                    <span className="h-1 w-8 rounded-full bg-white/10" />
                    <span className="h-1 w-8 rounded-full bg-white/10" />
                  </div>
                </div>
              )}
            </div>

            {/* Output information */}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <FiMonitor className="mb-3 text-lg text-violet-400" />
                <p className="text-xs font-semibold text-slate-300">
                  YouTube format
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  Landscape · 16:9
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <FiZap className="mb-3 text-lg text-indigo-400" />
                <p className="text-xs font-semibold text-slate-300">
                  AI generation
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  Powered by Fal.ai
                </p>
              </div>
            </div>

            {/* Download */}
            <button
              type="button"
              onClick={downloadThumbnail}
              disabled={!preview}
              className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/[0.07] px-5 py-4 text-sm font-bold text-violet-200 transition hover:border-violet-400/40 hover:bg-violet-500/[0.13] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiDownload />
              Download Thumbnail
            </button>

            <p className="mt-4 text-center text-[10px] leading-5 text-slate-600">
              Your generated image is provided in PNG format.
            </p>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/[0.07] py-8 text-center">
          <img
            src="/creatorly-logo.webp"
            alt="CREATORLY"
            className="mx-auto h-9 w-auto object-contain"
          />

          <p className="mt-3 text-[10px] text-slate-600">
            Built for creators. Designed for impact.
          </p>

          <p className="mt-2 text-[10px] text-slate-700">
            © {new Date().getFullYear()} CREATORLY. All rights reserved.
          </p>
        </footer>
      </div>
    </main>
  );
}
