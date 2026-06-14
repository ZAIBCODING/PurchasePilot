"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ProductSearchBar from "./ProductSearchBar";

export default function HeaderBar({
  showSearch = true,
  showLinks = false,
  rightButtonText = "Sign In",
}) {
  const router = useRouter();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  function goHomeAndReset() {
    window.location.href = "/";
  }

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsSearchOpen(false);
      }
    }

    if (isSearchOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSearchOpen]);

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-blue-100/70 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-5 md:px-8">
          {/* Logo */}
          <button
            type="button"
            onClick={goHomeAndReset}
            className="text-lg font-black tracking-tight transition-transform duration-300 hover:scale-[1.03]"
          >
            <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 bg-clip-text text-transparent">
              PurchasePilot
            </span>
          </button>

          {/* Middle area */}
          <div className="flex justify-center">
            {showSearch && (
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="hidden h-10 w-full max-w-md items-center rounded-full border border-blue-100 bg-white/75 px-4 text-left text-sm font-medium text-gray-400 shadow-sm shadow-blue-100/40 backdrop-blur-md transition-all duration-300 hover:border-blue-200 hover:bg-white hover:shadow-blue-200/60 md:flex"
              >
                <svg
                  className="mr-3 h-4 w-4 text-gray-400"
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
                Search for laptops, mice, monitors...
              </button>
            )}

            {showLinks && (
              <nav className="hidden items-center gap-8 md:flex">
                <button
                  type="button"
                  onClick={() => router.push("/find/laptops")}
                  className="text-sm font-semibold tracking-wide text-gray-500 transition-colors duration-300 hover:text-blue-500"
                >
                  Laptops
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/find/keyboards")}
                  className="text-sm font-semibold tracking-wide text-gray-500 transition-colors duration-300 hover:text-blue-500"
                >
                  Keyboards
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/find/mice")}
                  className="text-sm font-semibold tracking-wide text-gray-500 transition-colors duration-300 hover:text-blue-500"
                >
                  Mice
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/find/monitors")}
                  className="text-sm font-semibold tracking-wide text-gray-500 transition-colors duration-300 hover:text-blue-500"
                >
                  Monitors
                </button>
              </nav>
            )}
          </div>

          {/* Right Button */}
          <button
            type="button"
            className="rounded-full border border-blue-200/70 bg-white/70 px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm backdrop-blur-md transition-all duration-300 hover:border-blue-300 hover:bg-white hover:text-blue-500 hover:shadow-blue-200/50"
          >
            {rightButtonText}
          </button>
        </div>
      </header>

      {isSearchOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          {/* Faded background */}
          <button
            type="button"
            aria-label="Close search"
            onClick={() => setIsSearchOpen(false)}
            className="absolute inset-0 bg-slate-900/25 backdrop-blur-sm"
          />

          {/* Modal content */}
          <div className="relative z-10 w-full max-w-4xl rounded-[2rem] border border-white/70 bg-white/75 px-4 py-10 shadow-2xl shadow-blue-200/60 backdrop-blur-2xl md:px-8 md:py-12">
            <button
              type="button"
              onClick={() => setIsSearchOpen(false)}
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-blue-100 bg-white/80 text-gray-400 shadow-sm transition-all duration-300 hover:text-blue-500 hover:shadow-blue-100"
            >
              ×
            </button>

            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-blue-500">
                Search PurchasePilot
              </p>

              <h2 className="mt-3 text-3xl font-black tracking-tight text-gray-900 md:text-4xl">
                What are you looking for?
              </h2>

              <p className="mt-3 text-sm font-medium leading-relaxed text-gray-500 md:text-base">
                Search a product category, then answer a few questions to find
                the best match.
              </p>
            </div>

            <ProductSearchBar
              autoFocus
              className="mt-8"
              onSearchComplete={() => setIsSearchOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}
