"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Question from "@/app/components/Questions";

export default function ProductFinderPage() {
  const params = useParams();
  const category = params.category;

  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    async function fetchQuestions() {
      try {
        const response = await fetch(
          `http://127.0.0.1:8000/api/questions/${category}`,
        );

        const data = await response.json();
        setQuestions(data);
      } catch (error) {
        console.error("Error fetching questions:", error);
      }
    }

    fetchQuestions();
  }, [category]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-center mt-8">
        Find the best {category}
      </h1>

      <Question questions={questions} category={category} />
    </div>
  );
}
