
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase-server";
import * as art from "./art";

const tools = [
  {
    name: "Video Downloader",
    description: "Download videos from supported platforms.",
    href: "/video-downloader",
    icon: "▶",
    image: art.thumbVideo,
    tag: "POPULAR",
    tone: "violet",
  },
  {
    name: "Thumbnail Downloader",
    description: "Get high-quality video thumbnails.",
    href: "/thumbnail-downloader",
    icon: "▧",
    tag: "FREE",
    tone: "pink",
  },
  {
    name: "AI Thumbnail Maker",
    description: "Create eye-catching thumbnails with AI.",
    href: "/ai-thumbnail-maker",
    icon: "✦",
    image: art.thumbAi,
    tag: "AI POWERED",
    tone: "violet",
  },
  {
    name: "Image Compressor",
    description: "Reduce image size while preserving quality.",
    href: "/image-compressor",
    icon: "◈",
    tag: "FREE",
    tone: "green",
  },
  {
    name: "Image Resizer",
    description: "Resize images for any platform.",
    href: "/image-resizer",
    icon: "⌗",
    tag: "FREE",
    tone: "blue",
  },
  {
    name: "Background Remover",
    description: "Remove image backgrounds in seconds.",
    href: "/background-remover",
    icon: "◐",
    tag: "FREE",
    tone: "pink",
  },
];

const card =
  "rounded-2xl border border-white/[0.08] bg-[#14121d]";

export default async function DashboardPage() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/auth");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("email, credits, free_trial_used, created_at")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    console.error("Dashboard profile error:", profileError);

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#09090e] px-6 text-white">
        <div className={`${card} max-w-md p-10 text-center`}>
          <h1 className="text-2xl font-bold">Account unavailable</h1>
          <p className="mt-3 text-sm text-white/50">
            We couldn't load your account information.
          </p>
          <Link href="/" className="mt-6 inline-block text-violet-300">
            Back to home →
          </Link>
        </div>
      </main>
    );
  }

  const email = profile.email ?? user.email ?? "—";
  const initial = email !== "—" ? email[0].toUpperCase() : "U";
  const credits = profile.credits ?? 0;
  const freeTrialAvailable = !profile.free_trial_used;

  const memberSince = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
    : "—";

  return (
    <main className="min-h-screen bg-[#09090e] text-white">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="hidden w-[250px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0d0c13] p-5 lg:flex">
          <Link href="/" className="mb-12 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-xl font-black">
              C
            </span>
            <span>
              <span className="block text-sm font-black tracking-[0.16em]">
                CREATORLY<span className="text-violet-400">.</span>
              </span>
              <span className="mt-1 block text-[8px] tracking-[0.22em] text-white/35">
                CREATIVE WORKSPACE
              </span>
            </span>
          </Link>

          <p className="mb-3 px-3 text-[9px] font-bold tracking-[0.2em] text-white/30">
            WORKSPACE
          </p>

          <nav className="space-y-1">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 rounded-xl border border-violet-400/20 bg-violet-500/15 px-4 py-3 text-xs font-semibold text-violet-200"
            >
              <span>◈</span> Dashboard
            </Link>
            <Link
              href="/ai-thumbnail-maker"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-xs text-white/55 transition hover:bg-white/5 hover:text-white"
            >
              <span>✦</span> AI Studio
            </Link>
            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-xs text-white/55 transition hover:bg-white/5 hover:text-white"
            >
              <span>▦</span> All Tools
            </Link>
          </nav>

          <p className="mb-3 mt-10 px-3 text-[9px] font-bold tracking-[0.2em] text-white/30">
            ACCOUNT
          </p>

          <div className={`${card} p-4`}>
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-violet-500/20 text-sm font-bold text-violet-200">
                {initial}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold">My Account</p>
                <p className="mt-1 truncate text-[9px] text-white/40">
                  {email}
                </p>
              </div>
            </div>
            <div className="mt-4 border-t border-white/[0.07] pt-3 text-[9px] text-[#c5f36a]">
              ● Account active
            </div>
          </div>

          <div className="relative mt-auto overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#271b3c] to-[#11101a] p-5">
            <Image
              src={art.crownSmall}
              alt=""
              width={70}
              height={70}
              unoptimized
              className="ml-auto h-12 w-auto object-contain"
            />
            <h3 className="mt-3 text-sm font-bold">Create without limits.</h3>
            <p className="mt-2 text-[10px] leading-5 text-white/45">
              Explore your creative possibilities with CREATORLY.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block text-[10px] font-bold text-violet-200"
            >
              Explore tools ↗
            </Link>
          </div>
        </aside>

        {/* MAIN */}
        <div className="min-w-0 flex-1">

          {/* HEADER */}
          <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-white/[0.07] bg-[#09090e]/90 px-5 backdrop-blur-xl sm:px-9">
            <div>
              <p className="hidden text-[9px] tracking-[0.2em] text-white/35 sm:block">
                CREATOR WORKSPACE / DASHBOARD
              </p>
              <Link href="/" className="text-sm font-black tracking-widest lg:hidden">
                CREATORLY<span className="text-violet-400">.</span>
              </Link>
            </div>

            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="hidden text-[10px] text-white/50 transition hover:text-white sm:block"
              >
                Explore website ↗
              </Link>
              <span className="grid h-9 w-9 place-items-center rounded-full border border-violet-400/30 bg-violet-500/15 text-xs font-bold text-violet-200">
                {initial}
              </span>
              <form action="/api/auth/signout" method="post">
                <button
                  type="submit"
                  className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-white/50 transition hover:border-red-400/40 hover:text-red-300"
                >
                  Sign out
                </button>
              </form>
            </div>
          </header>

          <div className="mx-auto max-w-[1450px] space-y-9 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">

            {/* HERO */}
            <section className="relative isolate min-h-[330px] overflow-hidden rounded-[26px] border border-white/10 bg-gradient-to-br from-[#1b1428] via-[#15111f] to-[#101018]">
              <div className="absolute -right-20 -top-32 -z-10 h-96 w-96 rounded-full bg-violet-600/20 blur-[100px]" />
              <div className="absolute bottom-[-100px] left-1/3 -z-10 h-64 w-64 rounded-full bg-fuchsia-500/10 blur-[90px]" />

              <div className="relative grid min-h-[330px] items-center gap-5 p-7 sm:p-10 lg:grid-cols-[1fr_340px] lg:px-12">
                <div className="relative z-10">
                  <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-400/10 px-3 py-2 text-[9px] font-bold tracking-[0.16em] text-violet-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#c5f36a]" />
                    YOUR CREATIVE COMMAND CENTER
                  </span>

                  <p className="mt-7 text-[10px] font-bold tracking-[0.2em] text-white/40">
                    WELCOME TO YOUR WORKSPACE
                  </p>

                  <h1 className="mt-3 max-w-xl text-4xl font-black leading-[1.08] tracking-[-0.05em] sm:text-5xl">
                    Think bigger.
                    <br />
                    <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-pink-300 bg-clip-text text-transparent">
                      Create beyond.
                    </span>
                  </h1>

                  <p className="mt-5 max-w-md text-xs leading-6 text-white/50 sm:text-sm">
                    Your creative workspace is ready. Discover powerful tools
                    to create, transform and elevate your content.
                  </p>

                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link
                      href="/ai-thumbnail-maker"
                      className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-3 text-[10px] font-bold shadow-lg shadow-violet-900/30 transition hover:brightness-110"
                    >
                      ✦ CREATE WITH AI ↗
                    </Link>
                    <Link
                      href="/"
                      className="rounded-xl border border-white/15 px-5 py-3 text-[10px] font-bold text-white/75 transition hover:bg-white/5"
                    >
                      EXPLORE TOOLS
                    </Link>
                  </div>
                </div>

                <div className="relative hidden h-[260px] items-center justify-center lg:flex">
                  <div className="absolute inset-0 rounded-full bg-violet-500/10 blur-3xl" />
                  <Image
                    src={art.laptop}
                    alt="CREATORLY creative workspace artwork"
                    width={440}
                    height={300}
                    unoptimized
                    priority
                    className="relative z-10 max-h-[270px] w-full object-contain drop-shadow-[0_20px_45px_rgba(0,0,0,0.4)]"
                  />
                </div>
              </div>
            </section>

            {/* STATS */}
            <section>
              <div className="mb-5 flex items-end justify-between">
                <div>
                  <p className="text-[9px] font-bold tracking-[0.2em] text-violet-400">
                    YOUR OVERVIEW
                  </p>
                  <h2 className="mt-2 text-xl font-bold tracking-tight">
                    Workspace at a glance
                  </h2>
                </div>
                <span className="text-[9px] text-white/30">ACCOUNT SUMMARY</span>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="relative min-h-[155px] overflow-hidden rounded-2xl border border-fuchsia-400/20 bg-gradient-to-br from-[#25172e] to-[#14121d] p-5">
                  <Image
                    src={art.coins}
                    alt=""
                    width={100}
                    height={100}
                    unoptimized
                    className="absolute right-3 top-4 h-20 w-20 object-contain opacity-80"
                  />
                  <p className="text-[9px] font-bold tracking-[0.18em] text-fuchsia-200/70">
                    CREATOR CURRENCY
                  </p>
                  <p className="mt-5 text-4xl font-black tabular-nums">
                    {credits}
                  </p>
                  <p className="mt-1 text-[10px] text-white/45">
                    Available credits
                  </p>
                </div>

                <div className="relative min-h-[155px] overflow-hidden rounded-2xl border border-green-400/15 bg-gradient-to-br from-[#14231d] to-[#11151a] p-5">
                  <Image
                    src={art.gift}
                    alt=""
                    width={100}
                    height={100}
                    unoptimized
                    className="absolute right-3 top-4 h-20 w-20 object-contain opacity-80"
                  />
                  <p className="text-[9px] font-bold tracking-[0.18em] text-green-300/70">
                    WELCOME PERK
                  </p>
                  <p className="mt-5 text-xl font-bold">
                    {freeTrialAvailable ? "Available" : "Already used"}
                  </p>
                  <p className="mt-2 text-[10px] text-white/45">
                    {freeTrialAvailable
                      ? "Your free generation is ready."
                      : "Your free generation has been used."}
                  </p>
                </div>

                <div className="relative min-h-[155px] overflow-hidden rounded-2xl border border-violet-400/15 bg-gradient-to-br from-[#1c1830] to-[#11121b] p-5">
                  <Image
                    src={art.calendar}
                    alt=""
                    width={100}
                    height={100}
                    unoptimized
                    className="absolute right-3 top-4 h-20 w-20 object-contain opacity-80"
                  />
                  <p className="text-[9px] font-bold tracking-[0.18em] text-violet-300/70">
                    MEMBERSHIP
                  </p>
                  <p className="mt-5 text-2xl font-bold">{memberSince}</p>
                  <p className="mt-2 text-[10px] text-white/45">
                    Member since
                  </p>
                </div>
              </div>
            </section>

            {/* TOOLS */}
            <section>
              <div className="mb-5 flex items-end justify-between">
                <div>
                  <p className="text-[9px] font-bold tracking-[0.2em] text-violet-400">
                    THE TOOLKIT
                  </p>
                  <h2 className="mt-2 text-xl font-bold tracking-tight">
                    Your creative studio
                  </h2>
                  <p className="mt-2 text-[11px] text-white/40">
                    Everything you need to create better content.
                  </p>
                </div>
                <Link
                  href="/"
                  className="text-[10px] font-bold text-violet-300 transition hover:text-white"
                >
                  ALL TOOLS ↗
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {tools.map((tool) => (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#14121d] transition duration-300 hover:-translate-y-1 hover:border-violet-400/40 hover:bg-[#191522]"
                  >
                    <div className="relative flex h-[135px] items-center justify-center overflow-hidden bg-gradient-to-br from-[#241a35] via-[#171421] to-[#111018]">
                      {tool.image ? (
                        <Image
                          src={tool.image}
                          alt=""
                          width={260}
                          height={150}
                          unoptimized
                          className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                        />
                      ) : (
                        <>
                          <div className="absolute h-28 w-28 rounded-full bg-violet-500/15 blur-3xl" />
                          <span className="relative grid h-16 w-16 place-items-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-3xl text-violet-200 shadow-xl">
                            {tool.icon}
                          </span>
                        </>
                      )}
                      <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[8px] font-bold tracking-wider text-white/80 backdrop-blur">
                        {tool.tag}
                      </span>
                      <span className="absolute bottom-3 right-3 grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/40 text-sm text-white backdrop-blur transition group-hover:bg-violet-500">
                        ↗
                      </span>
                    </div>

                    <div className="p-5">
                      <h3 className="text-sm font-bold">{tool.name}</h3>
                      <p className="mt-2 min-h-10 text-[11px] leading-5 text-white/45">
                        {tool.description}
                      </p>
                      <div className="mt-4 border-t border-white/[0.07] pt-3 text-[9px] font-bold tracking-wider text-violet-300">
                        OPEN TOOL →
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* ACCOUNT */}
            <section>
              <div className="mb-5">
                <p className="text-[9px] font-bold tracking-[0.2em] text-violet-400">
                  ACCOUNT
                </p>
                <h2 className="mt-2 text-xl font-bold">Your account details</h2>
              </div>

              <div className={`${card} grid gap-6 p-6 sm:grid-cols-3`}>
                <div>
                  <p className="text-[9px] font-bold tracking-wider text-white/35">
                    EMAIL ADDRESS
                  </p>
                  <p className="mt-2 break-all text-xs font-semibold">{email}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold tracking-wider text-white/35">
                    MEMBER SINCE
                  </p>
                  <p className="mt-2 text-xs font-semibold">{memberSince}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold tracking-wider text-white/35">
                    ACCOUNT STATUS
                  </p>
                  <p className="mt-2 text-xs font-semibold text-[#c5f36a]">
                    ● Active
                  </p>
                </div>
              </div>
            </section>

            <footer className="border-t border-white/[0.07] py-6 text-center text-[9px] tracking-wider text-white/25">
              © {new Date().getFullYear()} CREATORLY. BUILT FOR CREATORS.
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
