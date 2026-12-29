
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";

export default async function DashboardPage() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/auth");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("email, credits, free_trial_used, created_at")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    console.error("Dashboard profile error:", profileError);

    return (
      <main className="min-h-screen bg-[#08090d] text-white flex items-center justify-center px-6">
        <div className="max-w-md text-center rounded-3xl border border-white/10 bg-[#11131a] p-10">
          <div className="text-4xl mb-5">⚠</div>
          <h1 className="text-2xl font-bold mb-3">
            Account setup incomplete
          </h1>
          <p className="text-gray-400 mb-6">
            We couldn't load your account information. Please try again.
          </p>
          <Link
            href="/"
            className="inline-flex rounded-xl bg-white text-black px-6 py-3 font-semibold"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const freeTrialAvailable = !profile.free_trial_used;

  const memberSince = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";

  const email = profile.email ?? user.email ?? "—";

  const initial = email !== "—" ? email.charAt(0).toUpperCase() : "U";

  return (
    <main className="min-h-screen bg-[#08090d] text-white selection:bg-violet-500/30">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden lg:flex w-[260px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0b0c12] px-6 py-8">
          <Link href="/" className="flex items-center gap-3 mb-14">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-lg font-black shadow-lg shadow-violet-500/20">
              C
            </span>
            <span className="text-xl font-black tracking-[0.12em]">
              CREATORLY<span className="text-violet-400">.</span>
            </span>
          </Link>

          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-600">
            Workspace
          </p>

          <nav className="space-y-2">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-violet-300"
            >
              <span className="text-lg">◈</span>
              Overview
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-400" />
            </Link>

            <Link
              href="/ai-thumbnail-maker"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 transition hover:bg-white/[0.04] hover:text-white"
            >
              <span className="text-lg">✧</span>
              AI Studio
              <span className="ml-auto text-[9px] font-bold text-violet-400">
                NEW
              </span>
            </Link>

            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 transition hover:bg-white/[0.04] hover:text-white"
            >
              <span className="text-lg">▦</span>
              Explore Tools
            </Link>
          </nav>

          <div className="mt-auto">
            <div className="mb-6 rounded-2xl border border-violet-500/15 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/[0.04] p-5">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                ✦
              </div>
              <h3 className="mb-2 text-sm font-semibold">
                Create something amazing.
              </h3>
              <p className="text-xs leading-5 text-gray-500">
                Turn your ideas into professional content with Creatorly AI.
              </p>
              <Link
                href="/ai-thumbnail-maker"
                className="mt-4 inline-flex text-xs font-semibold text-violet-300 hover:text-violet-200"
              >
                Start creating →
              </Link>
            </div>

            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-3 text-sm text-gray-500 transition hover:text-white"
            >
              <span>←</span>
              Back to website
            </Link>
          </div>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1">

          {/* Topbar */}
          <header className="flex h-[76px] items-center justify-between border-b border-white/[0.07] px-5 sm:px-8 lg:px-10">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="text-lg font-black tracking-wider lg:hidden"
              >
                CREATORLY<span className="text-violet-400">.</span>
              </Link>
              <div className="hidden lg:block">
                <p className="text-xs text-gray-500">
                  Workspace / <span className="text-gray-300">Overview</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <div className="hidden sm:flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-xs text-gray-400">Account active</span>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-violet-400/30 bg-violet-500/15 text-sm font-bold text-violet-300">
                {initial}
              </div>

              <form action="/api/auth/signout" method="post">
                <button
                  type="submit"
                  className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-gray-400 transition hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-300 sm:px-4 sm:text-sm"
                >
                  Sign out <span className="ml-1">↗</span>
                </button>
              </form>
            </div>
          </header>

          <div className="mx-auto max-w-[1250px] px-5 py-9 sm:px-8 lg:px-10 lg:py-12">

            {/* Welcome */}
            <section className="mb-10">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/[0.07] px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
                  Your creative workspace
                </span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-400 to-purple-300">Creator.</span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500 sm:text-base">
                Your creative workspace is ready. Manage your credits and continue creating.
              </p>
            </section>

            {/* Stats */}
            <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2">

              {/* Credits */}
              <div className="group relative overflow-hidden rounded-2xl border border-violet-500/20 bg-gradient-to-br from-[#19142a] via-[#14121e] to-[#101116] p-6 sm:p-8">
                <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-violet-600/10 blur-3xl transition group-hover:bg-violet-600/20" />

                <div className="relative">
                  <div className="mb-7 flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-xl text-violet-300">
                      ✧
                    </div>
                    <span className="rounded-full border border-violet-400/15 bg-violet-400/[0.07] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                      Your balance
                    </span>
                  </div>

                  <p className="text-sm font-medium text-gray-400">
                    Available Credits
                  </p>

                  <p className="mt-2 text-5xl font-bold tracking-tight tabular-nums">
                    {profile.credits ?? 0}
                  </p>

                  <p className="mt-4 text-xs text-gray-500">
                    Credits available in your account.
                  </p>
                </div>
              </div>

              {/* Free Trial */}
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11131a] p-6 sm:p-8">
                <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-fuchsia-500/[0.06] blur-3xl" />

                <div className="relative">
                  <div className="mb-7 flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-fuchsia-400/20 bg-fuchsia-500/10 text-xl text-fuchsia-300">
                      ✦
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                        freeTrialAvailable
                          ? "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300"
                          : "border-white/10 bg-white/[0.04] text-gray-400"
                      }`}
                    >
                      {freeTrialAvailable ? "Available" : "Completed"}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-gray-400">
                    Free Generation
                  </p>

                  <p className="mt-3 text-3xl font-bold tracking-tight">
                    {freeTrialAvailable ? "Ready to use" : "Already used"}
                  </p>

                  <p className="mt-4 text-xs text-gray-500">
                    {freeTrialAvailable
                      ? "You have one free generation available."
                      : "Your free generation has already been used."}
                  </p>
                </div>
              </div>
            </section>

            {/* Quick Actions */}
            <section className="mb-8">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold sm:text-xl">
                    Quick access
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Continue where your creativity takes you.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Link
                  href="/ai-thumbnail-maker"
                  className="group flex items-center justify-between gap-4 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/[0.10] to-transparent p-5 transition hover:border-violet-400/40 hover:bg-violet-500/[0.13]"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-xl text-violet-300">
                      ✧
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">
                        AI Thumbnail Maker
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Generate creative thumbnails with AI.
                      </p>
                    </div>
                  </div>
                  <span className="text-lg text-violet-300 transition group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <Link
                  href="/"
                  className="group flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#11131a] p-5 transition hover:border-white/20 hover:bg-[#161923]"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-xl text-gray-300">
                      ▦
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">
                        Explore All Tools
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Discover tools for your workflow.
                      </p>
                    </div>
                  </div>
                  <span className="text-lg text-gray-400 transition group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            </section>

            {/* Account Information */}
            <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11131a]">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-5 sm:px-7">
                <div>
                  <h2 className="text-base font-bold">
                    Account Information
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Your personal account details.
                  </p>
                </div>

                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.04] text-gray-400">
                  ⚙
                </div>
              </div>

              <div className="divide-y divide-white/[0.06] px-6 sm:px-7">
                <div className="flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04] text-sm text-gray-400">
                      @
                    </span>
                    <span className="text-sm text-gray-400">
                      Email address
                    </span>
                  </div>

                  <span className="break-all text-sm font-medium text-gray-200 sm:text-right">
                    {email}
                  </span>
                </div>

                <div className="flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04] text-sm text-gray-400">
                      ◷
                    </span>
                    <span className="text-sm text-gray-400">
                      Member since
                    </span>
                  </div>

                  <span className="text-sm font-medium text-gray-200 sm:text-right">
                    {memberSince}
                  </span>
                </div>

                <div className="flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04] text-sm text-gray-400">
                      ◈
                    </span>
                    <span className="text-sm text-gray-400">
                      Account status
                    </span>
                  </div>

                  <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-1 text-xs font-semibold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Active
                  </span>
                </div>
              </div>
            </section>

            {/* Footer */}
            <footer className="mt-10 flex flex-col gap-3 border-t border-white/[0.06] pt-6 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
              <p className="text-xs text-gray-600">
                © {new Date().getFullYear()} CREATORLY. All rights reserved.
              </p>

              <Link
                href="/"
                className="text-xs font-medium text-gray-500 transition hover:text-violet-300"
              >
                Back to Creatorly →
              </Link>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
