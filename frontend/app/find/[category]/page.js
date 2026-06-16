"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { API_BASE_URL } from "@/app/lib/api";
import Question from "@/app/components/Questions";
import HeaderBar from "@/app/components/HeaderBar";
import QuestionPageLoading from "@/app/components/QuestionPageLoading";

function normalizeUniversalQuestions(searchSession) {
  const searchHints = searchSession?.intent?.search_hints ?? {};

  return (searchSession?.questions ?? []).map((question) => {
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

export default function ProductFinderPage() {
  const params = useParams();
  const category = params.category;

  const [questions, setQuestions] = useState([]);
  const [searchSession, setSearchSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPageLoading, setIsPageLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsPageLoading(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, [category]);

  useEffect(() => {
    async function fetchQuestions() {
      try {
        setLoading(true);
        setSearchSession(null);

        const savedSearch = sessionStorage.getItem(
          `purchasepilot-search-${category}`,
        );

        if (savedSearch) {
          const parsedSearch = JSON.parse(savedSearch);
          const normalizedQuestions = normalizeUniversalQuestions(parsedSearch);

          setSearchSession({
            ...parsedSearch,
            questions: normalizedQuestions,
            intent: {
              ...parsedSearch.intent,
              questions: normalizedQuestions,
            },
          });
          setQuestions(normalizedQuestions);
          return;
        }

        const response = await fetch(
          `${API_BASE_URL}/api/questions/${category}`,
        );

        const data = await response.json();
        setQuestions(data);
      } catch (error) {
        console.error("Error fetching questions:", error);
        setQuestions([]);
      } finally {
        setLoading(false);
      }
    }

    if (category) {
      fetchQuestions();
    }
  }, [category]);

  if (isPageLoading || loading) {
    return (
      <QuestionPageLoading
        title={`Preparing ${category} questions`}
        subtitle="PurchasePilot is setting up the best product finder for you."
      />
    );
  }

  if (!questions.length) {
    return (
      <main className="min-h-screen bg-[#f6f8fb]">
        <HeaderBar />

        <section className="px-4 py-20 text-center">
          <h1 className="text-3xl font-black tracking-tight text-gray-900">
            No questions found.
          </h1>

          <p className="mt-4 text-gray-500">
            Try choosing another product category.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f8fb]">
      <HeaderBar />

      <section className="px-4 py-2">
        <Question
          questions={questions}
          category={category}
          searchSession={searchSession}
        />
      </section>
    </main>
  );
}
