"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { API_BASE_URL } from "@/app/lib/api";
import Question from "@/app/components/Questions";
import HeaderBar from "@/app/components/HeaderBar";
import QuestionPageLoading from "@/app/components/QuestionPageLoading";

function getNumber(value, fallback) {
  const numberValue = Number(value);

  if (Number.isFinite(numberValue)) {
    return numberValue;
  }

  return fallback;
}

function normalizeUniversalQuestions(searchSession) {
  const searchHints = searchSession?.intent?.search_hints ?? {};
  const rawQuestions =
    Array.isArray(searchSession?.questions) &&
    searchSession.questions.length > 0
      ? searchSession.questions
      : Array.isArray(searchSession?.intent?.questions)
        ? searchSession.intent.questions
        : [];

  return rawQuestions.map((question) => {
    if (question.type === "price_range") {
      const hintMin = getNumber(searchHints.price_min, 0);
      const hintMax = getNumber(
        searchHints.price_max,
        Math.max(hintMin + 300, 1000),
      );

      const min = getNumber(question.min, hintMin);
      const max = getNumber(question.max, hintMax);

      const safeMax = max > min ? max : Math.max(min + 300, 1000);

      return {
        ...question,
        min,
        max: safeMax,
        step: getNumber(question.step, 25),
        default_min: getNumber(question.default_min, min),
        default_max: getNumber(question.default_max, safeMax),
        currency: question.currency ?? "CAD",
      };
    }

    if (
      (question.type === "single_choice" || question.type === "multi_choice") &&
      !Array.isArray(question.options)
    ) {
      return {
        ...question,
        options: ["No preference"],
      };
    }

    if (question.type === "custom_text") {
      return {
        ...question,
        max_length: question.max_length ?? 300,
        placeholder: question.placeholder ?? "Type your answer here",
      };
    }

    return question;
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
    setIsPageLoading(true);

    const timer = setTimeout(() => {
      setIsPageLoading(false);
    }, 700);

    return () => clearTimeout(timer);
  }, [category]);

  useEffect(() => {
    async function fetchQuestions() {
      try {
        setLoading(true);
        setSearchSession(null);
        setQuestions([]);

        const savedSearch =
          sessionStorage.getItem(`purchasepilot-search-${category}`) ||
          sessionStorage.getItem("purchasepilot-universal-search");

        if (savedSearch) {
          const parsedSearch = JSON.parse(savedSearch);
          const savedCategory = parsedSearch?.intent?.category_slug;

          const shouldUseSavedSearch =
            savedCategory === category ||
            parsedSearch?.universal === true ||
            parsedSearch?.query;

          if (shouldUseSavedSearch) {
            const normalizedQuestions =
              normalizeUniversalQuestions(parsedSearch);

            if (!normalizedQuestions.length) {
              throw new Error("Universal search did not include questions.");
            }

            const normalizedSearchSession = {
              ...parsedSearch,
              questions: normalizedQuestions,
              intent: {
                ...parsedSearch.intent,
                category_slug: category,
                questions: normalizedQuestions,
              },
              universal: true,
            };

            setSearchSession(normalizedSearchSession);
            setQuestions(normalizedQuestions);
            return;
          }
        }

        const response = await fetch(
          `${API_BASE_URL}/api/questions/${category}`,
        );

        if (!response.ok) {
          const errorText = await response.text();
          console.log("Question fetch error:", errorText);
          throw new Error("Question request failed");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Question response was not an array.");
        }

        setQuestions(data);
      } catch (error) {
        console.error("Error fetching questions:", error);
        setQuestions([]);
        setSearchSession(null);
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
            Try searching again from the homepage.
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
