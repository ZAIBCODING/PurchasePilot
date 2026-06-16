"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { API_BASE_URL } from "@/app/lib/api";

function normalizeUniversalQuestions(intent) {
  const searchHints = intent.search_hints ?? {};

  return (intent.questions ?? []).map((question) => {
    if (question.type !== "price_range") {
      return question;
    }

    const min =
      Number.isFinite(question.min) && question.min !== null
        ? question.min
        : (searchHints.price_min ?? 0);
    const max =
      Number.isFinite(question.max) && question.max !== null
        ? question.max
        : (searchHints.price_max ?? Math.max(min + 300, 1000));

    return {
      ...question,
      min,
      max,
      step: question.step ?? 25,
      default_min: question.default_min ?? min,
      default_max: question.default_max ?? max,
      currency: question.currency ?? "CAD",
    };
  });
}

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

  return Array.from({ length: 32 }, (_, index) => {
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

export default function ProductSearchBar({
  autoFocus = false,
  placeholder = "Ex: 4K gaming laptop",
  className = "",
  onSearchComplete,
}) {
  const router = useRouter();
  const inputRef = useRef(null);

  const [query, setQuery] = useState("");
  const [twinkles, setTwinkles] = useState([]);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  async function handleSearch(event) {
    event.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery || isDiscovering) {
      return;
    }

    setError("");
    setIsDiscovering(true);
    setTwinkles(createTwinkles());

    const twinkleTimer = setTimeout(() => {
      setTwinkles([]);
    }, 1900);

    try {
      const response = await fetch(`${API_BASE_URL}/api/universal/understand`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: trimmedQuery,
        }),
      });

      if (!response.ok) {
        let errorMessage = "Search could not be started right now.";

        try {
          const errorData = await response.json();

          if (errorData?.detail) {
            errorMessage = errorData.detail;
          }
        } catch {
          const errorText = await response.text();
          console.log("Search understanding error:", errorText);
        }

        throw new Error(errorMessage);
      }

      const intent = await response.json();

      const categorySlug =
        intent.category_slug?.trim().toLowerCase().replace(/\s+/g, "-") ||
        "products";

      const questions = normalizeUniversalQuestions(intent);

      if (!Array.isArray(questions) || questions.length === 0) {
        throw new Error(
          "PurchasePilot could not generate questions for this search.",
        );
      }

      const searchData = {
        query: trimmedQuery,
        intent: {
          ...intent,
          category_slug: categorySlug,
          questions,
        },
        questions,
        universal: true,
        createdAt: Date.now(),
      };

      sessionStorage.setItem(
        `purchasepilot-search-${categorySlug}`,
        JSON.stringify(searchData),
      );

      sessionStorage.setItem(
        "purchasepilot-universal-search",
        JSON.stringify(searchData),
      );

      setTimeout(() => {
        onSearchComplete?.();
        router.push(`/find/${encodeURIComponent(categorySlug)}?universal=true`);
      }, 700);
    } catch (searchError) {
      console.error("Error starting product search:", searchError);

      setError(
        searchError.message ||
          "Search could not be started right now. Try again in a moment.",
      );

      setIsDiscovering(false);
      setTwinkles([]);
      clearTimeout(twinkleTimer);
    }
  }

  return (
    <div className={`w-full ${className}`}>
      <form onSubmit={handleSearch} className="mx-auto w-full max-w-3xl px-4">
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
              ref={inputRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={placeholder}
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

        {error && (
          <p className="mt-3 text-center text-sm font-medium text-blue-500">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
