import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  Dna,
  Megaphone,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { BrandMark } from "../components/common/BrandMark";
import { Button } from "../components/common/Button";
import { useAuth } from "../hooks/useAuth";

const workflowCapabilities = [
  {
    icon: Dna,
    title: "Brand DNA Engine",
    description:
      "Centralize tone, target audience, products, and hashtag guardrails per workspace.",
    status: "Live Day 1"
  },
  {
    icon: Megaphone,
    title: "AI Campaign Generator",
    description:
      "Turn one brief into tailored copy for LinkedIn, X, Instagram, and long-form blogs.",
    status: "Day 2"
  },
  {
    icon: CheckSquare,
    title: "Intelligent Approvals",
    description:
      "Route drafts through Marketing Manager review queues with RBAC enforcement.",
    status: "Day 3"
  },
  {
    icon: CalendarClock,
    title: "Automated Scheduling",
    description:
      "Queue approved posts on a visual calendar with background publishing.",
    status: "Day 4"
  }
];

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-ink-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-hairline/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="focus:outline-none">
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-ink-600 md:flex">
            <a href="#top" className="font-medium text-ink-900 hover:text-terracotta-500">
              Home
            </a>
            <a href="#strategy" className="hover:text-ink-900">
              Features
            </a>
            <div
              className="relative"
              onMouseEnter={() => setMenuOpen(true)}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 hover:text-ink-900"
              >
                Workflow
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {menuOpen ? (
                <div className="absolute left-1/2 top-full w-[440px] -translate-x-1/2 pt-3">
                  <div className="grid grid-cols-2 gap-3 rounded-2xl border border-hairline bg-white p-4 shadow-[0_12px_36px_rgba(24,24,27,0.08)]">
                    {workflowCapabilities.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.title}
                          className="flex items-start gap-2.5 rounded-xl p-2 hover:bg-ivory"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-peach text-terracotta-500">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-ink-900">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-ink-500">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
            <a href="#numbers" className="hover:text-ink-900">
              Architecture
            </a>
            <Link to="/login" className="hover:text-ink-900">
              Sign in
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="md">
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden text-sm font-medium text-ink-700 hover:text-ink-900 sm:inline-block"
                >
                  Sign in
                </Link>
                <Link to="/register">
                  <Button size="md">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="mx-auto max-w-4xl px-4 pb-12 pt-16 text-center sm:px-6 sm:pt-24">
        <h1 className="font-serif text-4xl font-normal tracking-tight text-ink-900 sm:text-5xl md:text-[54px] md:leading-[1.12]">
          Let MARKFLOW AI Handle{" "}
          <span className="text-terracotta-500">Your Marketing 24/7.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-500 sm:text-lg">
          MARKFLOW AI, your intelligent marketing workspace, unifies Brand DNA,
          multi-channel campaigns, editorial approvals, and scheduling —
          automatically.
        </p>

        <div className="mt-8 flex flex-col items-center gap-3">
          <Link to={isAuthenticated ? "/dashboard" : "/register"}>
            <Button size="lg" className="px-7 py-3 text-sm">
              {isAuthenticated ? "Go to Workspace" : "Get Started"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <p className="text-xs text-ink-500">
            One brief. Every channel. One intelligent workflow.
          </p>
        </div>
      </section>

      {/* Warm Peach Architectural Showcase Card */}
      <section id="strategy" className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <div className="bg-editorial-showcase rounded-[28px] border border-hairline px-6 py-12 text-center sm:px-12 sm:py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-terracotta-500" />
            AI Marketing Strategy
          </span>

          <h2 className="mx-auto mt-5 max-w-2xl font-serif text-3xl font-normal leading-tight text-ink-900 sm:text-4xl">
            Your best marketing strategy,{" "}
            <span className="text-terracotta-500">
              built from your own data.
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-ink-600">
            Every workspace maintains isolated Brand DNA profiles, role-based
            permissions, and editorial guardrails before generating a single post.
          </p>

          <div className="mx-auto mt-10 grid max-w-4xl gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
            {workflowCapabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-2xl border border-hairline bg-white/95 p-5 shadow-[0_4px_20px_rgba(24,24,27,0.04)]"
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-peach text-terracotta-500">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="rounded-full border border-hairline bg-ivory px-2 py-0.5 text-[10px] font-medium text-ink-600">
                        {item.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-ink-900">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-500">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Banner Strip */}
      <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-hairline bg-ivory px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <p className="font-serif text-xl font-normal text-ink-900">
            From Strategy to Execution. One Intelligent{" "}
            <span className="text-terracotta-500">MARKFLOW AI.</span>
          </p>
          <Link to={isAuthenticated ? "/dashboard" : "/register"}>
            <Button size="md">
              {isAuthenticated ? "Open Dashboard" : "Get Started"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Platform Architecture Highlights */}
      <section id="numbers" className="mx-auto max-w-5xl px-4 pb-20 text-center sm:px-6">
        <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-ivory px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-700">
          <span className="h-1.5 w-1.5 rounded-full bg-terracotta-500" />
          Foundation Architecture
        </span>
        <h2 className="mt-4 font-serif text-3xl font-normal text-ink-900 sm:text-4xl">
          Built for Teams. Powered by{" "}
          <span className="text-terracotta-500">Brand DNA.</span>
        </h2>

        <div className="mt-10 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-hairline bg-white p-6">
            <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-peach text-terracotta-500">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <p className="font-serif text-3xl text-ink-900">3 Roles</p>
            <p className="mt-1 text-xs font-medium text-ink-700">
              Backend RBAC Middleware
            </p>
            <p className="mt-1 text-xs text-ink-500">
              Admin, Marketing Manager, and Content Creator isolation.
            </p>
          </div>

          <div className="rounded-2xl border border-hairline bg-white p-6">
            <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-peach text-terracotta-500">
              <Dna className="h-4 w-4" />
            </div>
            <p className="font-serif text-3xl text-ink-900">12 Fields</p>
            <p className="mt-1 text-xs font-medium text-ink-700">
              Brand DNA Schema
            </p>
            <p className="mt-1 text-xs text-ink-500">
              Tone, writing style, audience, products, and hashtag rules.
            </p>
          </div>

          <div className="rounded-2xl border border-hairline bg-white p-6">
            <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-peach text-terracotta-500">
              <Sparkles className="h-4 w-4" />
            </div>
            <p className="font-serif text-3xl text-ink-900">4 Channels</p>
            <p className="mt-1 text-xs font-medium text-ink-700">
              Multi-Platform Ready
            </p>
            <p className="mt-1 text-xs text-ink-500">
              LinkedIn, X/Twitter, Instagram, and long-form blog workflows.
            </p>
          </div>

          <div className="rounded-2xl border border-hairline bg-white p-6">
            <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-peach text-terracotta-500">
              <BarChart3 className="h-4 w-4" />
            </div>
            <p className="font-serif text-3xl text-ink-900">9 Models</p>
            <p className="mt-1 text-xs font-medium text-ink-700">
              MongoDB Foundation
            </p>
            <p className="mt-1 text-xs text-ink-500">
              Workspace-scoped collections ready for Days 2–5 modules.
            </p>
          </div>
        </div>
      </section>

      {/* Dark Charcoal Footer */}
      <footer className="bg-ink-950 text-white">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
          <div>
            <BrandMark dark />
            <p className="mt-2 text-xs text-ink-400">
              One brief. Every channel. One intelligent workflow.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs text-ink-400">
            <Link to="/login" className="hover:text-white">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-white">
              Create Workspace
            </Link>
            <Link to="/dashboard" className="hover:text-white">
              Dashboard
            </Link>
            <Link to="/brand-dna" className="hover:text-white">
              Brand DNA
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
