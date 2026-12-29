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
  const supabase = useMemo(() => createClient(), []);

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

    const checkSession = async () => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (!mounted) return;

      setIsAuthenticated(!error && !!user);
      setAuthLoading(false);
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      setIsAuthenticated(!!session?.user);
      setAuthLoading(false);
      setAccountMenuOpen(false);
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
                      href="/dashboard"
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
                      Dashboard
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