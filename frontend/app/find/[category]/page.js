"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Question from "@/app/components/Questions";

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
    <div>
      <h1 className="text-2xl font-bold text-center mt-8">
        Find the best {category}
      </h1>

      <Question questions={questions} category={category} />
    </div>
  );
}
