export default function RecommendationLoading({ category = "products" }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f6f8fb] text-gray-900">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(59,130,246,0.14),transparent_30%),radial-gradient(circle_at_30%_30%,rgba(34,211,238,0.14),transparent_28%),radial-gradient(circle_at_70%_28%,rgba(139,92,246,0.15),transparent_28%)]" />

        <div className="absolute left-1/2 top-[-8%] h-[520px] w-[1000px] -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-300/28 via-blue-300/22 to-violet-300/28 blur-3xl" />

        <div className="absolute inset-0 opacity-[0.025] bg-[linear-gradient(to_right,#6366f1_1px,transparent_1px),linear-gradient(to_bottom,#6366f1_1px,transparent_1px)] bg-[size:72px_72px]" />
      </div>

      <section className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="relative">
          <div className="absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-300/20 blur-3xl" />

          <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-white/70 bg-white/55 shadow-2xl shadow-blue-200/60 backdrop-blur-xl">
            <div className="absolute h-24 w-24 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500" />
            <div className="absolute h-16 w-16 animate-ping rounded-full bg-blue-300/20" />
            <div className="h-11 w-11 rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 shadow-lg shadow-blue-300/60" />
          </div>

          <span className="absolute -left-9 top-4 h-3 w-3 animate-pulse rounded-full bg-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.8)]" />
          <span className="absolute -right-8 top-12 h-2.5 w-2.5 animate-pulse rounded-full bg-violet-300 shadow-[0_0_18px_rgba(139,92,246,0.8)]" />
          <span className="absolute bottom-1 left-1 h-2 w-2 animate-pulse rounded-full bg-blue-300 shadow-[0_0_18px_rgba(96,165,250,0.8)]" />
          <span className="absolute bottom-7 -right-4 h-2 w-2 animate-pulse rounded-full bg-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.8)]" />
        </div>

        <p className="mt-10 text-xs font-semibold uppercase tracking-[0.35em] text-blue-500">
          Finding Matches
        </p>

        <h1 className="mt-4 text-3xl font-black tracking-tight text-gray-900 md:text-4xl">
          Building your best {category} shortlist
        </h1>

        <p className="mt-4 max-w-xl text-base font-medium leading-relaxed text-gray-500">
          PurchasePilot is comparing your answers with product specs, tradeoffs,
          and fit scores.
        </p>

        <div className="mt-8 flex items-center gap-2">
          <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-blue-500 [animation-delay:120ms]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-violet-500 [animation-delay:240ms]" />
        </div>
      </section>
    </main>
  );
}
