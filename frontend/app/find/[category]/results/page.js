"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import HeaderBar from "@/app/components/HeaderBar";

function formatAnswer(answer) {
  if (Array.isArray(answer)) {
    return answer.length > 0 ? answer.join(", ") : "Skipped";
  }

  if (answer && typeof answer === "object") {
    return `${answer.min} - ${answer.max}`;
  }

  return answer || "Skipped";
}

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const category = params.category;

  const [resultData, setResultData] = useState(null);

  useEffect(() => {
    const saved = sessionStorage.getItem(`purchasepilot-results-${category}`);

    if (!saved) {
      return;
    }

    const timer = setTimeout(() => {
      setResultData(JSON.parse(saved));
    }, 0);

    return () => clearTimeout(timer);
  }, [category]);

  if (!resultData) {
    return (
      <main className="min-h-screen bg-[#f6f8fb]">
        <HeaderBar />

        <section className="mx-auto max-w-3xl px-6 py-20 text-center">
          <h1 className="text-3xl font-black tracking-tight text-gray-900">
            No results found.
          </h1>

          <p className="mt-4 text-gray-500">
            Start the product finder again to generate recommendations.
          </p>

          <button
            type="button"
            onClick={() => router.push(`/find/${category}`)}
            className="mt-8 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-300/40"
          >
            Start Finder
          </button>
        </section>
      </main>
    );
  }

  const { questions, answers, products } = resultData;

  return (
    <main className="min-h-screen bg-[#f6f8fb] text-gray-900">
      <HeaderBar />

      <section className="relative mx-auto max-w-6xl px-4 py-10">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden">
          <div className="absolute left-1/2 top-6 h-[360px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-300/18 via-blue-300/18 to-violet-300/18 blur-3xl" />
        </div>

        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-blue-500">
            PurchasePilot Results
          </p>

          <h1 className="mt-4 text-4xl font-black tracking-tight text-gray-900">
            Your best {category} matches
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-relaxed text-gray-500">
            Here is your product profile and the recommendations generated from
            your answers.
          </p>
        </div>

        <div className="mt-10 overflow-hidden rounded-[2rem] border border-white/70 bg-white/75 shadow-xl shadow-blue-100/50 backdrop-blur-xl">
          <div className="border-b border-blue-100/70 bg-white/50 px-6 py-5">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-500">
              Your Answers
            </p>

            <h2 className="mt-2 text-2xl font-black tracking-tight text-gray-900">
              Product profile
            </h2>
          </div>

          <div className="grid gap-3 p-5 md:grid-cols-2 md:p-6">
            {questions.map((question) => (
              <div
                key={question.id}
                className="rounded-2xl border border-blue-100 bg-white/70 p-4 shadow-sm shadow-blue-100/30"
              >
                <p className="text-sm font-bold leading-relaxed text-gray-900">
                  {question.question}
                </p>

                <p className="mt-2 text-sm font-medium text-gray-500">
                  {formatAnswer(answers[question.id])}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 space-y-5">
          {products.map((product) => (
            <div
              key={`${category}-${product.id}`}
              className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-xl shadow-blue-100/50 backdrop-blur-xl"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.25em] text-blue-500">
                    Match #{product.rank}
                  </p>

                  <h2 className="mt-2 text-2xl font-black tracking-tight text-gray-900">
                    {product.brand} {product.model}
                  </h2>

                  <p className="mt-2 text-sm font-semibold text-gray-500">
                    Match score: {product.match_score}/100
                  </p>
                </div>

                <p className="text-xl font-black tracking-tight text-gray-900">
                  ${product.price} {product.currency}
                </p>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-blue-50/45 p-4">
                  <p className="text-sm font-black text-gray-900">
                    Why this matches
                  </p>

                  <p className="mt-2 text-sm leading-6 text-gray-600">
                    {product.reason}
                  </p>
                </div>

                <div className="rounded-2xl bg-blue-50/45 p-4">
                  <p className="text-sm font-black text-gray-900">Tradeoff</p>

                  <p className="mt-2 text-sm leading-6 text-gray-600">
                    {product.tradeoff}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
