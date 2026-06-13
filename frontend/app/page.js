"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";

const backgroundSparkles = [
  { left: "8%", top: "8%", size: "5px", delay: "0s", duration: "5.2s" },
  { left: "13%", top: "18%", size: "4px", delay: "0.5s", duration: "6.1s" },
  { left: "18%", top: "31%", size: "6px", delay: "1.1s", duration: "6.4s" },
  { left: "24%", top: "10%", size: "4px", delay: "0.8s", duration: "5.8s" },
  { left: "29%", top: "24%", size: "5px", delay: "1.4s", duration: "6.7s" },

  { left: "36%", top: "7%", size: "5px", delay: "0.4s", duration: "5.7s" },
  { left: "41%", top: "20%", size: "4px", delay: "1.2s", duration: "6.2s" },
  { left: "47%", top: "14%", size: "7px", delay: "0.7s", duration: "6.8s" },
  { left: "52%", top: "28%", size: "4px", delay: "1.6s", duration: "5.9s" },
  { left: "57%", top: "9%", size: "5px", delay: "0.9s", duration: "6.5s" },

  { left: "63%", top: "21%", size: "4px", delay: "1.3s", duration: "5.8s" },
  { left: "68%", top: "12%", size: "6px", delay: "0.6s", duration: "6.1s" },
  { left: "74%", top: "29%", size: "5px", delay: "1.5s", duration: "6.6s" },
  { left: "80%", top: "9%", size: "4px", delay: "0.3s", duration: "5.6s" },
  { left: "86%", top: "20%", size: "6px", delay: "1s", duration: "6.3s" },

  { left: "12%", top: "41%", size: "5px", delay: "1.8s", duration: "6.5s" },
  { left: "31%", top: "39%", size: "4px", delay: "0.2s", duration: "5.8s" },
  { left: "50%", top: "36%", size: "6px", delay: "1.1s", duration: "6.9s" },
  { left: "69%", top: "40%", size: "4px", delay: "0.7s", duration: "5.9s" },
  { left: "88%", top: "37%", size: "5px", delay: "1.4s", duration: "6.2s" },
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [twinkles, setTwinkles] = useState([]);

  const router = useRouter();

  const categoryButtonClass =
    "rounded-xl relative flex h-[56px] w-44 items-center justify-center overflow-hidden bg-gradient-to-r from-sky-500/85 to-indigo-500/85 text-white text-sm font-semibold tracking-wide shadow-xl shadow-blue-300/40 transition-all duration-500 ease-in-out before:absolute before:h-0 before:w-0 before:rounded-full before:bg-white/20 before:duration-[800ms] before:ease-out hover:scale-105 hover:shadow-blue-400/60 hover:before:h-56 hover:before:w-56 active:scale-95 focus:outline-none";

  const handleSearch = (e) => {
    e.preventDefault();

    const words = query.trim().toLowerCase().split(/\s+/);
    let category = null;

    for (const word of words) {
      if (
        word === "laptop" ||
        word === "laptops" ||
        word === "macbook" ||
        word === "mac" ||
        word === "chromebook"
      ) {
        category = "laptops";
        break;
      }

      if (word === "keyboard" || word === "keyboards") {
        category = "keyboards";
        break;
      }

      if (word === "mouse" || word === "mice" || word === "mouses") {
        category = "mice";
        break;
      }

      if (word === "monitor" || word === "monitors" || word === "display") {
        category = "monitors";
        break;
      }
    }

    if (!category) {
      console.log("No matching category found");
      return;
    }

    setIsDiscovering(true);
    setTwinkles(createTwinkles());

    setTimeout(() => {
      setTwinkles([]);
    }, 1900);

    setTimeout(() => {
      router.push(`/find/${category}`);
    }, 1500);
  };

  function createTwinkles() {
    const colors = [
      {
        color: "#ffffff",
        glow1: "rgba(255, 255, 255, 1)",
        glow2: "rgba(125, 211, 252, 0.95)",
        glow3: "rgba(139, 92, 246, 0.9)",
      },
      {
        color: "#67e8f9",
        glow1: "rgba(255, 255, 255, 1)",
        glow2: "rgba(103, 232, 249, 1)",
        glow3: "rgba(59, 130, 246, 0.9)",
      },
      {
        color: "#93c5fd",
        glow1: "rgba(255, 255, 255, 1)",
        glow2: "rgba(147, 197, 253, 1)",
        glow3: "rgba(59, 130, 246, 0.95)",
      },
      {
        color: "#c4b5fd",
        glow1: "rgba(255, 255, 255, 1)",
        glow2: "rgba(196, 181, 253, 1)",
        glow3: "rgba(139, 92, 246, 0.95)",
      },
    ];

    return Array.from({ length: 22 }, (_, index) => {
      const sparkleColor = colors[Math.floor(Math.random() * colors.length)];

      return {
        id: `${Date.now()}-${index}`,
        left: 10 + Math.random() * 80,
        size: 12 + Math.random() * 10,
        delay: Math.random() * 0.15,
        drift: -25 + Math.random() * 50,
        swing: 6 + Math.random() * 14,
        duration: 1500 + Math.random() * 400,
        symbol: Math.random() > 0.5 ? "✦" : "✧",
        ...sparkleColor,
      };
    });
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f6f8fb] text-gray-900">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(59,130,246,0.14),transparent_30%),radial-gradient(circle_at_28%_18%,rgba(34,211,238,0.15),transparent_26%),radial-gradient(circle_at_72%_18%,rgba(139,92,246,0.16),transparent_28%)]" />

        <div className="absolute left-1/2 top-[-8%] h-[620px] w-[1150px] -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-300/32 via-blue-300/24 to-violet-300/32 blur-3xl" />

        <div className="absolute inset-0 opacity-[0.025] bg-[linear-gradient(to_right,#6366f1_1px,transparent_1px),linear-gradient(to_bottom,#6366f1_1px,transparent_1px)] bg-[size:72px_72px]" />

        <svg
          className="absolute inset-0 hidden h-full w-full opacity-35 md:block"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="sideLineGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.15" />
              <stop offset="45%" stopColor="#0ea5e9" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.12" />
            </linearGradient>
          </defs>

          <g>
            <path
              d="M190 0 C150 95 130 160 145 245 C160 340 205 415 185 520 C170 610 150 720 165 900"
              stroke="url(#sideLineGradient)"
              strokeWidth="5"
              strokeLinecap="round"
              className="magical-side-line"
            />
            <path
              d="M105 130 C70 230 90 340 85 460 C80 560 75 650 95 760"
              stroke="url(#sideLineGradient)"
              strokeWidth="4"
              strokeLinecap="round"
              className="magical-side-line-delayed"
            />
            <path
              d="M245 180 C238 285 255 345 260 455 C265 535 270 610 250 675"
              stroke="url(#sideLineGradient)"
              strokeWidth="4"
              strokeLinecap="round"
              className="magical-side-line"
            />
          </g>

          <g transform="translate(1440 0) scale(-1 1)">
            <path
              d="M190 0 C150 95 130 160 145 245 C160 340 205 415 185 520 C170 610 150 720 165 900"
              stroke="url(#sideLineGradient)"
              strokeWidth="5"
              strokeLinecap="round"
              className="magical-side-line"
            />
            <path
              d="M105 130 C70 230 90 340 85 460 C80 560 75 650 95 760"
              stroke="url(#sideLineGradient)"
              strokeWidth="4"
              strokeLinecap="round"
              className="magical-side-line-delayed"
            />
            <path
              d="M245 180 C238 285 255 345 260 455 C265 535 270 610 250 675"
              stroke="url(#sideLineGradient)"
              strokeWidth="4"
              strokeLinecap="round"
              className="magical-side-line"
            />
          </g>
        </svg>

        {backgroundSparkles.map((sparkle, index) => (
          <span
            key={index}
            className="magical-bg-sparkle absolute rounded-full"
            style={{
              left: sparkle.left,
              top: sparkle.top,
              width: sparkle.size,
              height: sparkle.size,
              animationDelay: sparkle.delay,
              animationDuration: sparkle.duration,
            }}
          />
        ))}
      </div>

      <nav className="absolute left-0 top-0 z-20 w-full px-8 py-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <button
            onClick={() => router.push("/")}
            className="text-xl font-black tracking-tight"
          >
            <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 bg-clip-text text-transparent">
              PurchasePilot
            </span>
          </button>

          <div className="hidden items-center gap-10 md:flex">
            <a
              href="#how-it-works"
              className="text-sm font-semibold tracking-wide text-gray-500 transition-colors duration-300 hover:text-blue-500"
            >
              How it works
            </a>
            <a
              href="#benefits"
              className="text-sm font-semibold tracking-wide text-gray-500 transition-colors duration-300 hover:text-blue-500"
            >
              Benefits
            </a>
            <a
              href="#comparison"
              className="text-sm font-semibold tracking-wide text-gray-500 transition-colors duration-300 hover:text-blue-500"
            >
              Comparison
            </a>
            <a
              href="#faq"
              className="text-sm font-semibold tracking-wide text-gray-500 transition-colors duration-300 hover:text-blue-500"
            >
              FAQ
            </a>
          </div>

          <button className="rounded-full border border-blue-200/70 bg-white/60 px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm backdrop-blur-md transition-all duration-300 hover:border-blue-300 hover:bg-white/80 hover:text-blue-500">
            Sign In
          </button>
        </div>
      </nav>

      <section className="relative z-10 flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pt-28 pb-28 text-center md:pt-32 md:pb-32">
        {/* Hero decorative layer */}
        <div className="pointer-events-none absolute inset-0 z-0">
          {/* Main soft aura behind title/search */}
          <div className="absolute left-1/2 top-[38%] h-[520px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-cyan-300/20 via-blue-300/20 to-violet-300/20 blur-3xl" />

          {/* Extra side glow patches */}
          <div className="absolute left-[8%] top-[34%] h-56 w-56 rounded-full bg-cyan-300/20 blur-3xl" />
          <div className="absolute right-[8%] top-[34%] h-56 w-56 rounded-full bg-violet-300/20 blur-3xl" />

          {/* Faint rings behind hero */}
          <div className="absolute left-1/2 top-[39%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-300/10" />
          <div className="absolute left-1/2 top-[39%] h-[720px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/10" />

          {/* Floating AI glass shapes */}
          <div className="hidden lg:block">
            {/* Left glass panel */}
            <div className="hero-floating-chip absolute left-[10%] top-[30%] h-24 w-36 rounded-3xl border border-white/70 bg-white/35 shadow-xl shadow-cyan-100/60 backdrop-blur-md">
              <div className="absolute left-4 top-4 h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.9)]" />
              <div className="absolute left-10 top-5 h-[2px] w-16 rounded-full bg-gradient-to-r from-cyan-300/80 to-blue-400/20" />
              <div className="absolute left-5 top-12 h-2 w-20 rounded-full bg-blue-300/35" />
              <div className="absolute left-5 top-17 h-2 w-14 rounded-full bg-violet-300/30" />
              <div className="absolute right-5 bottom-5 h-8 w-8 rounded-2xl border border-cyan-300/40 bg-cyan-200/20" />
            </div>

            {/* Right glass panel */}
            <div className="hero-floating-chip-slow absolute right-[10%] top-[30%] h-24 w-36 rounded-3xl border border-white/70 bg-white/35 shadow-xl shadow-violet-100/60 backdrop-blur-md">
              <div className="absolute right-4 top-4 h-3 w-3 rounded-full bg-violet-300 shadow-[0_0_18px_rgba(139,92,246,0.9)]" />
              <div className="absolute right-10 top-5 h-[2px] w-16 rounded-full bg-gradient-to-l from-violet-300/80 to-blue-400/20" />
              <div className="absolute right-5 top-12 h-2 w-20 rounded-full bg-violet-300/35" />
              <div className="absolute right-5 top-17 h-2 w-14 rounded-full bg-cyan-300/30" />
              <div className="absolute left-5 bottom-5 h-8 w-8 rounded-2xl border border-violet-300/40 bg-violet-200/20" />
            </div>

            {/* Left AI node cluster */}
            <div className="hero-floating-chip-slower absolute left-[15%] top-[58%] h-28 w-28 rounded-[2rem] border border-white/60 bg-white/25 shadow-xl shadow-blue-100/50 backdrop-blur-md">
              <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-400 shadow-[0_0_18px_rgba(59,130,246,0.9)]" />

              <div className="absolute left-5 top-5 h-2.5 w-2.5 rounded-full bg-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.8)]" />
              <div className="absolute right-6 top-7 h-2.5 w-2.5 rounded-full bg-violet-300 shadow-[0_0_14px_rgba(139,92,246,0.8)]" />
              <div className="absolute bottom-6 left-7 h-2.5 w-2.5 rounded-full bg-blue-300 shadow-[0_0_14px_rgba(96,165,250,0.8)]" />
              <div className="absolute bottom-5 right-5 h-2.5 w-2.5 rounded-full bg-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.8)]" />

              <div className="absolute left-[30px] top-[30px] h-[1px] w-16 rotate-12 bg-cyan-300/50" />
              <div className="absolute left-[38px] top-[60px] h-[1px] w-14 -rotate-35 bg-blue-300/50" />
              <div className="absolute left-[55px] top-[34px] h-[1px] w-12 rotate-45 bg-violet-300/50" />
              <div className="absolute left-[60px] top-[64px] h-[1px] w-12 -rotate-12 bg-cyan-300/50" />
            </div>

            {/* Right AI crystal shape */}
            <div className="hero-floating-chip absolute right-[15%] top-[58%] h-28 w-28 rounded-[2rem] border border-white/60 bg-white/25 shadow-xl shadow-violet-100/50 backdrop-blur-md">
              <div className="absolute left-1/2 top-5 h-16 w-16 -translate-x-1/2 rotate-45 rounded-2xl border border-violet-300/40 bg-gradient-to-br from-cyan-200/25 via-blue-200/20 to-violet-300/25 shadow-[0_0_30px_rgba(139,92,246,0.25)]" />
              <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_18px_rgba(255,255,255,0.9),0_0_28px_rgba(139,92,246,0.55)]" />
              <div className="absolute bottom-5 left-1/2 h-[2px] w-14 -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-300/20 via-blue-400/60 to-violet-300/20" />
            </div>
          </div>
        </div>

        <div className="relative z-10 flex w-full translate-y-8 flex-col items-center md:translate-y-10">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.45em] text-blue-500">
            AI Product Finder
          </p>

          <h1 className="max-w-full overflow-hidden text-5xl font-black tracking-tight sm:text-6xl md:text-7xl">
            <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 bg-clip-text text-transparent drop-shadow-lg">
              PurchasePilot
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-center text-lg font-medium leading-relaxed tracking-wide text-gray-500">
            Search for tech products, answer a few smart questions, and get
            matched with products that actually fit what you need.
          </p>

          <form
            onSubmit={handleSearch}
            className="mx-auto mt-10 w-full max-w-3xl px-4"
          >
            <div className="group rounded-[1.35rem] bg-blue-300/45 p-[1px] shadow-[0_12px_38px_rgba(59,130,246,0.12)] transition-all duration-500 hover:bg-gradient-to-r hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500 hover:p-[2px] hover:shadow-[0_16px_45px_rgba(59,130,246,0.20)] focus-within:bg-gradient-to-r focus-within:from-cyan-400 focus-within:via-blue-500 focus-within:to-violet-500 focus-within:p-[2px]">
              <div className="relative rounded-[1.25rem] bg-white/85 backdrop-blur-md sm:flex sm:items-center">
                <div className="pointer-events-none absolute left-4 top-7 z-20 -translate-y-1/2 sm:left-5 sm:top-1/2">
                  <svg
                    className="h-6 w-6 text-gray-400 transition-colors duration-500 group-hover:text-blue-500 group-focus-within:text-blue-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>

                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ex: 4K gaming laptop"
                  className="relative z-10 h-14 w-full rounded-[1.25rem] border-none bg-transparent pl-12 pr-4 text-base font-medium tracking-wide text-gray-800 outline-none transition-all duration-500 placeholder:text-gray-400 sm:h-16 sm:pl-16 sm:pr-56 sm:text-lg"
                />

                <div className="relative z-20 mt-3 sm:absolute sm:right-3 sm:top-1/2 sm:mt-0 sm:-translate-y-1/2">
                  <div className="pointer-events-none absolute inset-x-0 bottom-full h-20 overflow-visible">
                    {twinkles.map((twinkle) => (
                      <span
                        key={twinkle.id}
                        className="twinkle-star absolute bottom-0 font-bold"
                        style={{
                          left: `${twinkle.left}%`,
                          fontSize: `${twinkle.size}px`,
                          animationDelay: `${twinkle.delay}s`,
                          animationDuration: `${twinkle.duration}ms`,
                          color: twinkle.color,
                          "--drift-x": `${twinkle.drift}px`,
                          "--swing-x": `${twinkle.swing}px`,
                          "--glow-1": twinkle.glow1,
                          "--glow-2": twinkle.glow2,
                          "--glow-3": twinkle.glow3,
                        }}
                      >
                        {twinkle.symbol}
                      </span>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={isDiscovering}
                    className="relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 text-sm font-bold tracking-wide text-white shadow-lg shadow-blue-300/50 transition-all duration-500 ease-in-out hover:scale-[1.03] hover:shadow-violet-400/60 active:scale-95 focus:outline-none disabled:opacity-80 sm:w-44"
                  >
                    <Sparkles size={18} className="relative z-10" />

                    <span className="relative z-10">
                      {isDiscovering ? "Finding..." : "Find Best Match"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </form>

          <div className="mt-20 flex flex-col items-center md:mt-24">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.35em] text-blue-500/80">
              Popular Searches
            </p>

            <div className="flex flex-wrap justify-center gap-4">
              <button
                onClick={() => router.push("/find/laptops")}
                className={categoryButtonClass}
              >
                <span className="relative z-10">Find Laptops</span>
              </button>

              <button
                onClick={() => router.push("/find/keyboards")}
                className={categoryButtonClass}
              >
                <span className="relative z-10">Find Keyboards</span>
              </button>

              <button
                onClick={() => router.push("/find/mice")}
                className={categoryButtonClass}
              >
                <span className="relative z-10">Find Mice</span>
              </button>

              <button
                onClick={() => router.push("/find/monitors")}
                className={categoryButtonClass}
              >
                <span className="relative z-10">Find Monitors</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="relative z-10 scroll-mt-24 border-y border-blue-100/70 bg-white/45 py-10 backdrop-blur-sm md:py-14"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-blue-500">
              How It Works
            </p>
            <h2 className="mt-4 text-4xl font-black tracking-tight text-gray-900">
              Find better products without endless research.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-gray-500">
              PurchasePilot turns your needs into a clear product shortlist,
              then explains why each option fits.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:mt-10 md:grid-cols-3 md:gap-5">
            <div className="rounded-3xl border border-white/70 bg-white/70 p-5 shadow-lg shadow-blue-100/50 backdrop-blur-md md:p-8">
              <p className="text-sm font-bold uppercase tracking-widest text-cyan-500">
                Step 01
              </p>
              <h3 className="mt-4 text-xl font-bold tracking-tight text-gray-900">
                Tell us what you need
              </h3>
              <p className="mt-3 text-sm leading-7 text-gray-500">
                Search naturally or choose a category like laptops, mice,
                keyboards, or monitors.
              </p>
            </div>

            <div className="rounded-3xl border border-white/70 bg-white/70 p-5 shadow-lg shadow-blue-100/50 backdrop-blur-md md:p-8">
              <p className="text-sm font-bold uppercase tracking-widest text-blue-500">
                Step 02
              </p>
              <h3 className="mt-4 text-xl font-bold tracking-tight text-gray-900">
                Answer smart questions
              </h3>
              <p className="mt-3 text-sm leading-7 text-gray-500">
                The quiz narrows down budget, performance, features, brands, and
                important tradeoffs.
              </p>
            </div>

            <div className="rounded-3xl border border-white/70 bg-white/70 p-5 shadow-lg shadow-blue-100/50 backdrop-blur-md md:p-8">
              <p className="text-sm font-bold uppercase tracking-widest text-violet-500">
                Step 03
              </p>
              <h3 className="mt-4 text-xl font-bold tracking-tight text-gray-900">
                Get your best matches
              </h3>
              <p className="mt-3 text-sm leading-7 text-gray-500">
                View ranked recommendations, explanations, tradeoffs, and
                product details.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="benefits"
        className="relative z-10 scroll-mt-24 bg-blue-50/45 py-10 md:py-12"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-blue-500">
              Benefits
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-gray-900 md:text-4xl">
              Shop with more clarity and less guesswork.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-gray-500">
              PurchasePilot keeps the research focused, compares the important
              details, and helps you avoid products that miss your needs.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-4 md:gap-5">
            <div className="rounded-3xl bg-white/65 p-5 shadow-md shadow-blue-100/40 backdrop-blur-md md:p-6">
              <h3 className="text-lg font-bold tracking-tight text-gray-900">
                Save time
              </h3>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Skip dozens of tabs and confusing product pages.
              </p>
            </div>

            <div className="rounded-3xl bg-white/65 p-5 shadow-md shadow-blue-100/40 backdrop-blur-md md:p-6">
              <h3 className="text-lg font-bold tracking-tight text-gray-900">
                Compare clearly
              </h3>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                See strengths, weaknesses, and why one product is better for
                you.
              </p>
            </div>

            <div className="rounded-3xl bg-white/65 p-5 shadow-md shadow-blue-100/40 backdrop-blur-md md:p-6">
              <h3 className="text-lg font-bold tracking-tight text-gray-900">
                Avoid bad picks
              </h3>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Get warnings when a product misses important requirements.
              </p>
            </div>

            <div className="rounded-3xl bg-white/65 p-5 shadow-md shadow-blue-100/40 backdrop-blur-md md:p-6">
              <h3 className="text-lg font-bold tracking-tight text-gray-900">
                Shop smarter
              </h3>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Later, connect results to Amazon and Best Buy buying links.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="comparison"
        className="relative z-10 scroll-mt-24 border-y border-blue-100/70 bg-white/50 py-10 backdrop-blur-sm md:py-14"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="rounded-[2rem] border border-white/70 bg-white/75 p-5 shadow-xl shadow-blue-100/50 backdrop-blur-md md:p-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-blue-500">
                Comparison
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight text-gray-900">
                Better than searching manually.
              </h2>
            </div>

            <div className="mt-8 grid gap-4 md:mt-10 md:grid-cols-3">
              <div className="rounded-2xl bg-gray-50 p-5">
                <p className="font-bold text-gray-900">Manual shopping</p>
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Many tabs, mixed reviews, unclear specs, and hard comparisons.
                </p>
              </div>

              <div className="rounded-2xl bg-blue-50 p-5 ring-1 ring-blue-100">
                <p className="font-bold text-blue-600">PurchasePilot</p>
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Guided questions, ranked matches, explanations, and tradeoffs.
                </p>
              </div>

              <div className="rounded-2xl bg-gray-50 p-5">
                <p className="font-bold text-gray-900">Basic filters</p>
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Filters show products, but they usually do not explain what is
                  best for your situation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="faq"
        className="relative z-10 scroll-mt-24 bg-blue-50/45 py-10 md:py-14"
      >
        <div className="mx-auto max-w-4xl px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-blue-500">
              FAQ
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-gray-900">
              Questions shoppers usually ask.
            </h2>
          </div>

          <div className="mt-8 space-y-3 md:mt-10 md:space-y-4">
            <details className="rounded-2xl bg-white/75 p-5 shadow-sm shadow-blue-100/50 backdrop-blur-md">
              <summary className="cursor-pointer font-bold text-gray-800">
                Is PurchasePilot free to use?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Yes. PurchasePilot is free for users. The goal is to help you
                find better tech products without paywalls, confusing research,
                or hidden fees.
              </p>
            </details>

            <details className="rounded-2xl bg-white/75 p-5 shadow-sm shadow-blue-100/50 backdrop-blur-md">
              <summary className="cursor-pointer font-bold text-gray-800">
                Are the results biased toward specific brands or stores?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                No. PurchasePilot is designed to recommend products based on
                your answers, needs, budget, and product specs. Future retailer
                links may help you buy products, but they should not decide
                which product is ranked first.
              </p>
            </details>

            <details className="rounded-2xl bg-white/75 p-5 shadow-sm shadow-blue-100/50 backdrop-blur-md">
              <summary className="cursor-pointer font-bold text-gray-800">
                What types of products can I find?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                PurchasePilot focuses on tech products with clear specs, such as
                laptops, monitors, keyboards, mice, and other electronics. More
                product categories can be added over time.
              </p>
            </details>

            <details className="rounded-2xl bg-white/75 p-5 shadow-sm shadow-blue-100/50 backdrop-blur-md">
              <summary className="cursor-pointer font-bold text-gray-800">
                Is my personal data safe?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Your search inputs and quiz answers are used to generate product
                recommendations. PurchasePilot should not sell your personal
                data or use your answers for anything unrelated to helping you
                find better matches.
              </p>
            </details>

            <details className="rounded-2xl bg-white/75 p-5 shadow-sm shadow-blue-100/50 backdrop-blur-md">
              <summary className="cursor-pointer font-bold text-gray-800">
                Does PurchasePilot buy the product for me?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                No. PurchasePilot helps you find, compare, and understand
                products. Buying links can be added later when retailer listings
                are connected.
              </p>
            </details>

            <details className="rounded-2xl bg-white/75 p-5 shadow-sm shadow-blue-100/50 backdrop-blur-md">
              <summary className="cursor-pointer font-bold text-gray-800">
                Does it only work for laptops?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                No. It can support laptops, keyboards, mice, monitors, and more
                categories later.
              </p>
            </details>

            <details className="rounded-2xl bg-white/75 p-5 shadow-sm shadow-blue-100/50 backdrop-blur-md">
              <summary className="cursor-pointer font-bold text-gray-800">
                Are the results personalized?
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Yes. The recommendations are based on your answers, budget,
                product preferences, and the specs that matter most to you.
              </p>
            </details>
          </div>
        </div>
      </section>

      <section className="relative z-10 border-y border-blue-100/70 bg-white/45 py-10 backdrop-blur-sm md:py-14">
        <div className="mx-auto max-w-5xl px-6">
          <div className="rounded-[2rem] bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 p-7 text-center shadow-2xl shadow-blue-300/40 md:p-10">
            <h2 className="text-3xl font-black tracking-tight text-white">
              Ready to find your best match?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/85">
              Start with a search or pick a category and let PurchasePilot
              narrow down the best options.
            </p>

            <button
              onClick={() => {
                window.scrollTo({
                  top: 0,
                  behavior: "smooth",
                });
              }}
              className="mt-6 rounded-xl bg-white px-6 py-3 text-sm font-bold tracking-wide text-blue-600 shadow-lg transition-all duration-300 hover:scale-105"
            >
              Start Finding Products
            </button>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-blue-100/70 px-6 py-10 text-center">
        <p className="text-sm font-semibold text-gray-500">
          PurchasePilot — AI product finder for smarter tech shopping.
        </p>
      </footer>
    </main>
  );
}
