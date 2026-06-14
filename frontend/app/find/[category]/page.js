"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Question from "@/app/components/Questions";
import HeaderBar from "@/app/components/HeaderBar";

export default function ProductFinderPage() {
  const params = useParams();
  const category = params.category;

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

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
      } finally {
        setLoading(false);
      }
    }

    if (category) {
      fetchQuestions();
    }
  }, [category]);

  if (loading) {
    return <p className="text-center mt-10">Loading questions...</p>;
  }

  if (!questions.length) {
    return <p className="text-center mt-10">No questions found.</p>;
  }

  return (
    <main className="min-h-screen bg-[#f6f8fb]">
      <HeaderBar />

      <section className="px-4 py-10">
        <h1 className="text-center text-3xl font-black tracking-tight text-gray-900">
          Find the best {category}
        </h1>

        <Question questions={questions} category={category} />
      </section>
    </main>
  );
}
