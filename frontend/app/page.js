"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [query, setQuery] = useState("");
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [twinkles, setTwinkles] = useState([]);

  const router = useRouter();

  const categoryButtonClass =
    "rounded-xl relative flex h-[56px] w-44 items-center justify-center overflow-hidden bg-gradient-to-r from-sky-500/85 to-indigo-500/85 text-white text-sm font-semibold tracking-wide shadow-xl shadow-blue-300/40 transition-all duration-300 before:absolute before:h-0 before:w-0 before:rounded-full before:bg-white/20 before:duration-[800ms] before:ease-out hover:scale-105 hover:shadow-blue-400/60 hover:before:h-56 hover:before:w-56 transition-transform duration-150 ease-in-out hover:scale-105 active:scale-95 focus:outline-none";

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
    <main className="min-h-screen bg-white text-gray-900">
      <header className="px-4">
        <div className="mt-14 text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.35em] text-blue-500">
            AI Product Finder
          </p>

          <h1 className="text-6xl font-black tracking-tight">
            <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 bg-clip-text text-transparent drop-shadow-lg">
              PurchasePilot
            </span>
          </h1>

          <p className="mt-4 mb-16 text-lg font-medium tracking-wide text-gray-500">
            Find the best products faster
          </p>
        </div>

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

        <form onSubmit={handleSearch} className="mx-auto mt-12 max-w-2xl px-4">
          <div className="relative flex items-center">
            <div className="pointer-events-none absolute left-5 top-1/2 z-20 -translate-y-1/2">
              <svg
                className="h-6 w-6 text-gray-400 transition-colors duration-300"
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
              className="h-16 w-full rounded-2xl border border-gray-300 bg-white pl-16 pr-56 text-lg font-medium tracking-wide text-gray-800 shadow-md transition-all duration-500 ease-in-out hover:scale-[1.03] hover:shadow-violet-400/60 active:scale-95 focus:outline-none disabled:opacity-80"
            />

            <div className="absolute right-3 top-1/2 -translate-y-1/2">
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
                className="relative flex h-12 w-44 items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 text-sm font-bold tracking-wide text-white shadow-lg shadow-blue-300/50 transition-all duration-500 ease-in-out hover:scale-[1.03] hover:shadow-violet-400/60 active:scale-95 focus:outline-none disabled:opacity-80"
              >
                <Sparkles size={18} className="relative z-10" />

                <span className="relative z-10">
                  {isDiscovering ? "Finding..." : "Find Best Match"}
                </span>
              </button>
            </div>
          </div>
        </form>
      </header>
    </main>
  );
}
