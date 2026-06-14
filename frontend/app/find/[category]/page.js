"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Question from "@/app/components/Questions";
import HeaderBar from "@/app/components/HeaderBar";
import QuestionPageLoading from "@/app/components/QuestionPageLoading";

export default function ProductFinderPage() {
  const params = useParams();
  const category = params.category;

  const [questions, setQuestions] = useState([]);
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

        const response = await fetch(
          `http://127.0.0.1:8000/api/questions/${category}`,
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
        <Question questions={questions} category={category} />
      </section>
    </main>
  );
}
