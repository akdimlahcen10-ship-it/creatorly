"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase";

type ToolCategory = "video" | "image" | "ai";

type Tool = {
  id: string;
  title: string;
  description: string;
  category: string;
  categories: ToolCategory[];
  isNew?: boolean;
};

type CreatorProfile = {
  email: string;
  credits: number;
  free_trial_used: boolean;
  created_at: string;
};

const TOOLS: Tool[] = [
  {
    id: "video-downloader",
    title: "Video Downloader",
    description: "Save videos from supported platforms in a few simple steps.",
    category: "Video",
    categories: ["video"],
  },
  {
    id: "thumbnail-downloader",
    title: "Thumbnail Downloader",
    description: "Find and save a video's thumbnail in high quality.",
    category: "Video · Image",
    categories: ["video", "image"],
  },
  {
    id: "ai-thumbnail-maker",
    title: "AI Thumbnail Maker",
    description: "Turn a creative idea into a thumbnail concept that stands out.",
    category: "AI · Image",
    categories: ["ai", "image"],
    isNew: true,
  },
  {
    id: "image-compressor",
    title: "Image Compressor",
    description: "Make image files lighter while keeping them looking sharp.",
    category: "Image",
    categories: ["image"],
  },
  {
    id: "image-resizer",
    title: "Image Resizer",
    description: "Prepare image dimensions for platforms, projects and layouts.",
    category: "Image",
    categories: ["image"],
  },
  {
    id: "background-remover",
    title: "Background Remover",
    description: "Create clean cutouts for product images and visual content.",
    category: "AI · Image",
    categories: ["image", "ai"],
  },
];

const FILTERS: { id: "all" | ToolCategory; label: string }[] = [
  { id: "all", label: "All tools" },
  { id: "video", label: "Video" },
  { id: "image", label: "Image" },
  { id: "ai", label: "AI tools" },
];

export default function HomePage() {
  const [activeFilter, setActiveFilter] = useState<"all" | ToolCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [welcomeChecked, setWelcomeChecked] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const hasVisited = window.localStorage.getItem("creatorly-welcome-seen-v2");
    setShowWelcome(hasVisited !== "true");
    setWelcomeChecked(true);
  }, []);

  const handleGetStarted = () => {
    window.localStorage.setItem("creatorly-welcome-seen-v2", "true");
    window.location.href = "/auth";
  };

  const visibleTools = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return TOOLS.filter((tool) => {
      const matchesCategory =
        activeFilter === "all" ||
        tool.categories.includes(activeFilter);

      const searchable =
        `${tool.title} ${tool.description} ${tool.category}`.toLowerCase();

      return matchesCategory && searchable.includes(query);
    });
  }, [activeFilter, searchQuery]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return;
      }

      event.preventDefault();
      document.getElementById("tool-search-input")?.focus();
    };

    document.addEventListener("keydown", handleShortcut);

    return () => {
      document.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadProfile = async (userId: string) => {
      setProfileLoading(true);

      const { data, error } = await supabase
        .from("profiles")
        .select("email, credits, free_trial_used, created_at")
        .eq("id", userId)
        .single();

      if (!mounted) return;

      if (error || !data) {
        setProfile(null);
      } else {
        setProfile({
          email: data.email ?? "",
          credits: Number(data.credits ?? 0),
          free_trial_used: Boolean(data.free_trial_used),
          created_at: data.created_at ?? "",
        });
      }

      setProfileLoading(false);
    };

    const checkSession = async () => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (!mounted) return;

      const authenticated = !error && !!user;
      setIsAuthenticated(authenticated);
      setAuthLoading(false);

      if (authenticated && user) {
        await loadProfile(user.id);
      } else {
        setProfile(null);
        setProfileLoading(false);
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      const user = session?.user;
      setIsAuthenticated(!!user);
      setAccountMenuOpen(false);

      if (user) {
        void loadProfile(user.id);
      } else {
        setProfile(null);
        setProfileLoading(false);
      }

      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const closeMenu = () => {
    setMenuOpen(false);
    setAccountMenuOpen(false);
  };
  const currentYear = new Date().getFullYear();

  if (!welcomeChecked) {
    return (
      <main
        aria-label="Loading Creatorly"
        style={{
          minHeight: "100svh",
          display: "grid",
          placeItems: "center",
          background: "#090910",
          color: "#f7f6fb",
        }}
      >
        <span style={{ color: "#d8ff35", fontSize: "13px", letterSpacing: "0.18em" }}>
          CREATORLY
        </span>
      </main>
    );
  }

  if (showWelcome) {
    return (
      <main
        className="creatorly-welcome"
        style={{
          position: "relative",
          isolation: "isolate",
          minHeight: "100svh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          background:
            "radial-gradient(ellipse at 78% 38%, rgba(137, 72, 205, 0.22), transparent 34%), radial-gradient(ellipse at 12% 88%, rgba(216,255,53,0.08), transparent 30%), #090910",
          color: "#f7f6fb",
          padding: "clamp(22px, 5vw, 64px)",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            width: "min(58vw, 680px)",
            aspectRatio: "1",
            borderRadius: "50%",
            border: "1px solid rgba(210,164,255,0.12)",
            right: "-13%",
            top: "12%",
            boxShadow:
              "0 0 100px rgba(168,85,247,0.12), inset 0 0 100px rgba(168,85,247,0.06)",
            zIndex: -1,
          }}
        />
        <header
          style={{
            width: "100%",
            maxWidth: "1320px",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <a
            href="#welcome"
            aria-label="Creatorly"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "11px",
              color: "#f7f6fb",
              textDecoration: "none",
              fontSize: "15px",
              fontWeight: 800,
              letterSpacing: "0.13em",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: "31px",
                height: "31px",
                display: "inline-block",
                borderRadius: "10px",
                border: "1px solid rgba(216,255,53,0.5)",
                background:
                  "linear-gradient(145deg, rgba(216,255,53,0.22), rgba(168,85,247,0.22))",
                boxShadow: "0 0 25px rgba(216,255,53,0.08)",
              }}
            />
            CREATORLY
          </a>
          <span
            style={{
              color: "rgba(247,246,251,0.48)",
              fontSize: "11px",
              letterSpacing: "0.16em",
            }}
          >
            THE CREATOR TOOLKIT
          </span>
        </header>

        <section
          id="welcome"
          style={{
            width: "100%",
            maxWidth: "1320px",
            flex: 1,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.05fr) minmax(280px, 0.95fr)",
            alignItems: "center",
            gap: "clamp(30px, 7vw, 100px)",
            padding: "clamp(65px, 10vh, 120px) 0",
          }}
        >
          <div style={{ maxWidth: "650px" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "9px",
                padding: "9px 13px",
                border: "1px solid rgba(216,255,53,0.2)",
                borderRadius: "999px",
                background: "rgba(216,255,53,0.055)",
                color: "#d8ff35",
                fontSize: "11px",
                fontWeight: 750,
                letterSpacing: "0.14em",
              }}
            >
              <span aria-hidden="true">✦</span>
              YOUR CREATIVE SPACE STARTS HERE
            </div>

            <h1
              style={{
                margin: "28px 0 20px",
                fontSize: "clamp(48px, 7.4vw, 94px)",
                lineHeight: 0.99,
                letterSpacing: "-0.075em",
                fontWeight: 800,
              }}
            >
              Create more.
              <br />
              <span
                style={{
                  background: "linear-gradient(95deg, #d8ff35 5%, #c5a0ff 75%)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                Do more.
              </span>
            </h1>

            <p
              style={{
                maxWidth: "520px",
                margin: "0",
                color: "#a5a2b4",
                fontSize: "clamp(15px, 1.5vw, 18px)",
                lineHeight: 1.8,
              }}
            >
              Everything you need to create, refine and share better content.
              Discover powerful tools built to keep your creative workflow moving.
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "17px",
                marginTop: "35px",
              }}
            >
              <button
                type="button"
                onClick={handleGetStarted}
                style={{
                  minHeight: "56px",
                  padding: "0 27px",
                  border: "1px solid #d8ff35",
                  borderRadius: "12px",
                  background: "#d8ff35",
                  color: "#10110a",
                  fontSize: "14px",
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 10px 36px rgba(216,255,53,0.14)",
                }}
              >
                Get Started <span aria-hidden="true" style={{ marginLeft: "12px" }}>↗</span>
              </button>
              <span style={{ color: "rgba(247,246,251,0.48)", fontSize: "12px" }}>
                Your next idea starts here.
              </span>
            </div>
          </div>

          <div
            aria-hidden="true"
            style={{
              position: "relative",
              minHeight: "clamp(300px, 40vw, 540px)",
              display: "grid",
              placeItems: "center",
              marginLeft: "-4%",
            }}
          >
            <div
              style={{
                position: "absolute",
                width: "min(110%, 620px)",
                aspectRatio: "1",
                borderRadius: "50%",
                background:
                  "radial-gradient(circle, rgba(168,85,247,0.22), rgba(168,85,247,0.06) 48%, transparent 72%)",
                filter: "blur(12px)",
              }}
            />
            <img
              src="/creatorly/creatorly-welcome-hero.png"
              alt="A glowing laptop displaying a creative studio, surrounded by video, image and AI tool icons"
              width="1536"
              height="1024"
              fetchPriority="high"
              style={{
                position: "relative",
                display: "block",
                width: "min(116%, 690px)",
                maxWidth: "none",
                height: "auto",
                objectFit: "contain",
                filter:
                  "drop-shadow(0 28px 55px rgba(0,0,0,0.42)) drop-shadow(0 0 35px rgba(168,85,247,0.16))",
                transform: "translateX(1%)",
              }}
            />
          </div>
        </section>

        <footer
          style={{
            width: "100%",
            maxWidth: "1320px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            gap: "15px",
            flexWrap: "wrap",
            color: "rgba(247,246,251,0.38)",
            fontSize: "11px",
            letterSpacing: "0.04em",
          }}
        >
          <span>© {new Date().getFullYear()} CREATORLY</span>
          <span>TOOLS THAT MOVE IDEAS FORWARD</span>
        </footer>
        <style jsx>{`
          @media (max-width: 760px) {
            .creatorly-welcome section {
              grid-template-columns: minmax(0, 1fr) !important;
              padding-top: 62px !important;
              padding-bottom: 54px !important;
            }
            .creatorly-welcome section > div:last-child {
              min-height: 300px !important;
            }
          }
        `}</style>
      </main>
    );
  }

  return (
    <>
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      <header className="site-header">
        <nav className="nav container" aria-label="Main navigation">
          <a
            className="brand"
            href="#home"
            aria-label="Creatorly home"
            onClick={closeMenu}
          >
            <span className="brand-mark" aria-hidden="true">
              <span />
            </span>
            <span>CREATORLY</span>
          </a>

          <div
            className={`nav-links${menuOpen ? " is-open" : ""}`}
            id="primary-navigation"
          >
            <a
              className="nav-link active"
              href="#home"
              aria-current="page"
              onClick={closeMenu}
            >
              Home
            </a>

            <a className="nav-link" href="#tools" onClick={closeMenu}>
              Tools
            </a>

            <a className="nav-link" href="#workspace" onClick={closeMenu}>
              AI Studio <span className="nav-new">NEW</span>
            </a>

            <a className="nav-link" href="#resources" onClick={closeMenu}>
              Resources
            </a>
          </div>

          <div className="nav-actions">
            {authLoading ? (
              <span
                className="sign-in"
                aria-label="Checking account"
                aria-busy="true"
                style={{ opacity: 0.55, cursor: "default" }}
              >
                Loading...
              </span>
            ) : isAuthenticated ? (
              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  className="sign-in"
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "9px",
                    cursor: "pointer",
                    background: "transparent",
                    border: "none",
                    font: "inherit",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: "29px",
                      height: "29px",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "50%",
                      background: "rgba(190, 255, 90, 0.12)",
                      border: "1px solid rgba(190, 255, 90, 0.3)",
                      color: "#c5ff65",
                      fontSize: "14px",
                    }}
                  >
                    ♙
                  </span>
                  My Account
                  <span aria-hidden="true" style={{ fontSize: "10px", opacity: 0.7 }}>
                    ▼
                  </span>
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Account menu"
                    style={{
                      position: "absolute",
                      top: "calc(100% + 14px)",
                      right: 0,
                      width: "205px",
                      padding: "8px",
                      borderRadius: "14px",
                      background: "#151820",
                      border: "1px solid rgba(255,255,255,0.11)",
                      boxShadow: "0 18px 45px rgba(0,0,0,0.4)",
                      zIndex: 100,
                    }}
                  >
                    <a
                      href="/#creator-workspace"
                      role="menuitem"
                      onClick={closeMenu}
                      style={{
                        display: "block",
                        padding: "12px 13px",
                        borderRadius: "9px",
                        color: "#f5f5f5",
                        textDecoration: "none",
                        fontSize: "14px",
                        transition: "background 0.2s",
                      }}
                    >
                      <span style={{ marginRight: "10px" }}>◈</span>
                      Creator Workspace
                    </a>

                    <div
                      style={{
                        height: "1px",
                        background: "rgba(255,255,255,0.09)",
                        margin: "5px 3px",
                      }}
                    />

                    <form action="/auth/signout" method="post">
                      <button
                        type="submit"
                        role="menuitem"
                        style={{
                          width: "100%",
                          display: "block",
                          padding: "12px 13px",
                          border: "none",
                          borderRadius: "9px",
                          background: "transparent",
                          color: "#ff8d8d",
                          textAlign: "left",
                          fontSize: "14px",
                          cursor: "pointer",
                        }}
                      >
                        <span style={{ marginRight: "10px" }}>↪</span>
                        Sign out
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ) : (
              <a className="sign-in" href="/auth">
                Sign in
              </a>
            )}

            <a className="button button-lime button-small" href="#tools">
              Explore tools <span aria-hidden="true">↗</span>
            </a>
          </div>

          <button
            className="menu-toggle"
            type="button"
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>
        </nav>
      </header>

      <main>
        <section className="hero container" id="home">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-spark">✦</span>
              THE CREATOR TOOLKIT
            </div>

            <h1>
              Your ideas.
              <br />
              Your tools.
              <br />
              <span>One creative space.</span>
            </h1>

            <p className="hero-description">
              Everything you need to create, refine and share better content —
              brought together in one focused workspace.
            </p>

            <div className="hero-actions">
              <a className="button button-lime" href="#tools">
                Explore all tools <span aria-hidden="true">↗</span>
              </a>

              <a className="button button-quiet" href="#workspace">
                <span className="play-icon" aria-hidden="true">
                  ▶
                </span>
                Discover Creatorly
              </a>
            </div>

            <div className="hero-proof" aria-label="Creatorly benefits">
              <div className="proof-item">
                <span className="proof-icon">✦</span>
                <span>Made for creators</span>
              </div>

              <span className="proof-divider" aria-hidden="true" />

              <div className="proof-item">
                <span className="proof-icon">◈</span>
                <span>Simple by design</span>
              </div>
            </div>
          </div>

          <div className="hero-visual" id="workspace">
            <div className="visual-glow" aria-hidden="true" />
            <div className="visual-orbit orbit-one" aria-hidden="true" />
            <div className="visual-orbit orbit-two" aria-hidden="true" />

            <div className="visual-window">
              <div className="window-topline">
                <div className="window-dots">
                  <i />
                  <i />
                  <i />
                </div>

                <span>CREATORLY WORKSPACE</span>

                <span className="window-live">
                  <i /> YOUR CREATIVE HUB
                </span>
              </div>

              <img
                className="dashboard-preview"
                src="/creatorly/dashboard.jpg"
                alt="Preview of the Creatorly creative tools dashboard"
                width="845"
                height="504"
              />
            </div>

            <div className="floating-note note-top">
              <span className="note-spark">✦</span>
              <span>
                <b>One workspace</b>
                <small>Built around your workflow</small>
              </span>
            </div>

            <div className="floating-note note-bottom">
              <span className="note-check">✓</span>
              <span>
                <b>Creator-first tools</b>
                <small>Everything in one place</small>
              </span>
            </div>

            <span className="visual-caption">
              CREATE WITHOUT THE CLUTTER <span>—</span> 01 / 03
            </span>
          </div>
        </section>

        {isAuthenticated && (
          <section
            className="container"
            id="creator-workspace"
            aria-labelledby="creator-workspace-title"
            style={{ paddingTop: "34px", paddingBottom: "54px" }}
          >
            <div
              style={{
                position: "relative",
                overflow: "hidden",
                padding: "clamp(22px, 4vw, 38px)",
                borderRadius: "26px",
                border: "1px solid rgba(216,255,53,0.18)",
                background:
                  "radial-gradient(circle at 100% 0%, rgba(168,85,247,0.16), transparent 34%), linear-gradient(135deg, rgba(25,24,39,0.98), rgba(15,15,24,0.98))",
                boxShadow: "0 24px 70px rgba(0,0,0,0.22)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "18px",
                  marginBottom: "27px",
                }}
              >
                <div>
                  <div className="eyebrow section-eyebrow">
                    <span className="eyebrow-spark">✦</span>
                    YOUR CREATIVE SPACE
                  </div>
                  <h2
                    id="creator-workspace-title"
                    style={{
                      margin: "10px 0 7px",
                      fontSize: "clamp(25px, 3vw, 36px)",
                      letterSpacing: "-0.045em",
                    }}
                  >
                    Welcome back<span>.</span>
                  </h2>
                  <p style={{ margin: 0, color: "var(--muted)" }}>
                    Your tools and account details, all in one place.
                  </p>
                </div>

                <a className="button button-lime" href="#tools">
                  Open a tool <span aria-hidden="true">↗</span>
                </a>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                  gap: "14px",
                }}
              >
                <div
                  style={{
                    padding: "21px",
                    borderRadius: "18px",
                    background: "rgba(255,255,255,0.035)",
                    border: "1px solid rgba(255,255,255,0.075)",
                  }}
                >
                  <div style={{ color: "var(--muted)", fontSize: "13px", marginBottom: "13px" }}>
                    AVAILABLE CREDITS
                  </div>
                  <div style={{ fontSize: "clamp(28px, 4vw, 38px)", fontWeight: 750, letterSpacing: "-0.04em" }}>
                    {profileLoading ? "—" : profile ? profile.credits.toLocaleString() : "—"}
                  </div>
                  <div style={{ color: "var(--subtle)", fontSize: "12px", marginTop: "7px" }}>
                    {profileLoading
                      ? "Loading account balance"
                      : profile
                        ? "Credits available in your account"
                        : "Account balance unavailable"}
                  </div>
                </div>

                <div
                  style={{
                    padding: "21px",
                    borderRadius: "18px",
                    background: "rgba(255,255,255,0.035)",
                    border: "1px solid rgba(255,255,255,0.075)",
                  }}
                >
                  <div style={{ color: "var(--muted)", fontSize: "13px", marginBottom: "13px" }}>
                    ACCOUNT EMAIL
                  </div>
                  <div
                    title={profile?.email ?? ""}
                    style={{
                      fontSize: "15px",
                      fontWeight: 650,
                      overflowWrap: "anywhere",
                      minHeight: "38px",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    {profileLoading ? "Loading..." : profile?.email || "Not available"}
                  </div>
                  <div style={{ color: "var(--subtle)", fontSize: "12px", marginTop: "7px" }}>
                    Your signed-in account
                  </div>
                </div>

                <div
                  style={{
                    padding: "21px",
                    borderRadius: "18px",
                    background: "rgba(255,255,255,0.035)",
                    border: "1px solid rgba(255,255,255,0.075)",
                  }}
                >
                  <div style={{ color: "var(--muted)", fontSize: "13px", marginBottom: "13px" }}>
                    FREE TRIAL
                  </div>
                  <div style={{ fontSize: "17px", fontWeight: 700, minHeight: "38px", display: "flex", alignItems: "center" }}>
                    {profileLoading
                      ? "Loading..."
                      : profile
                        ? profile.free_trial_used
                          ? "Already used"
                          : "Available"
                        : "Not available"}
                  </div>
                  <div style={{ color: "var(--subtle)", fontSize: "12px", marginTop: "7px" }}>
                    Based on your account status
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "14px",
                  marginTop: "22px",
                  paddingTop: "19px",
                  borderTop: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <span style={{ color: "var(--muted)", fontSize: "13px" }}>
                  Choose a tool below and keep creating.
                </span>
                <a
                  href="#tools"
                  style={{
                    color: "var(--lime)",
                    textDecoration: "none",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                >
                  Browse all tools <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </section>
        )}

        <section className="tools-section" id="tools">
          <div className="container">
            <div className="section-heading">
              <div>
                <div className="eyebrow section-eyebrow">
                  A BETTER WAY TO CREATE
                </div>

                <h2>
                  Tools for every part
                  <br className="mobile-break" /> of your workflow
                  <span>.</span>
                </h2>
              </div>

              <p>
                Explore a growing collection of tools designed to make your
                creative work feel effortless.
              </p>
            </div>

            <div className="tool-controls">
              <div
                className="filter-tabs"
                role="group"
                aria-label="Filter tools by category"
              >
                {FILTERS.map((filter) => (
                  <button
                    className={`filter-tab${
                      activeFilter === filter.id ? " is-active" : ""
                    }`}
                    type="button"
                    key={filter.id}
                    aria-pressed={activeFilter === filter.id}
                    onClick={() => setActiveFilter(filter.id)}
                  >
                    {filter.label}
                    {filter.id === "all" && <span>06</span>}
                  </button>
                ))}
              </div>

              <label className="tool-search">
                <span className="search-icon" aria-hidden="true">
                  ⌕
                </span>

                <input
                  id="tool-search-input"
                  type="search"
                  placeholder="Search tools..."
                  autoComplete="off"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />

                <kbd>/</kbd>
              </label>
            </div>

            {visibleTools.length > 0 ? (
              <div className="tool-grid" id="tool-grid" aria-live="polite">
                {visibleTools.map((tool) => (
                  <article className="tool-card" key={tool.id}>
                    <div className="tool-art-wrap">
                      <img
                        className="tool-art"
                        src={`/creatorly/${tool.id}.jpg`}
                        alt={`${tool.title} preview`}
                        loading="lazy"
                      />
                    </div>

                    <div className="tool-card-top">
                      <span className="tool-category">{tool.category}</span>

                      {tool.isNew && (
                        <span className="tool-badge">NEW</span>
                      )}
                    </div>

                    <h3>{tool.title}</h3>
                    <p>{tool.description}</p>

                    <a
                      className="tool-card-bottom"
                      href={`/${tool.id}`}
                      aria-label={`Explore ${tool.title}`}
                    >
                      <span>Explore tool</span>
                      <span className="tool-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <span>⌕</span>
                <h3>No tools found</h3>
                <p>
                  Try another search or choose a different category.
                </p>

                <button
                  className="reset-filter"
                  type="button"
                  onClick={() => {
                    setActiveFilter("all");
                    setSearchQuery("");
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}

            <div className="tools-footnote">
              <span className="footnote-line" />
              <span>MORE TOOLS. MORE POSSIBILITIES.</span>
              <span className="footnote-line" />
            </div>
          </div>
        </section>

        <section className="closing-section container" id="resources">
          <div className="closing-panel">
            <div className="closing-orb" aria-hidden="true" />

            <div className="closing-copy">
              <span className="eyebrow">
                YOUR CREATIVE WORKFLOW, REIMAGINED
              </span>

              <h2>
                Make room for
                <br />
                <span>your next big idea.</span>
              </h2>

              <p>
                Start with the tools you need. Discover what you can create
                next.
              </p>
            </div>

            <a className="button button-lime" href="#tools">
              Find your tool <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <a className="brand footer-brand" href="#home">
            <span className="brand-mark" aria-hidden="true">
              <span />
            </span>
            <span>CREATORLY</span>
          </a>

          <p>One space for everything you create.</p>

          <span className="footer-copy">
            © {currentYear} Creatorly. All rights reserved.
          </span>
        </div>
      </footer>
    </>
  );
}