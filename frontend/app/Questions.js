"use client";

import { useState } from "react";

export default function Question({ questions }) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  if (questions.length === 0) {
    return <p>No questions loaded yet.</p>;
  }

  const currentQuestion = questions[currentQuestionIndex];

  function handleOptionClick(option) {
    console.log("Selected option:", option);

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      console.log("Finished all questions");
    }
  }

  return (
    <div>
      <p className="text-xl">{currentQuestion.question}</p>

      <div className="flex flex-row flex-nowrap gap-2 overflow-x-auto">
        {currentQuestion.options.map((option) => (
          <button
            key={option}
            onClick={() => handleOptionClick(option)}
            className="bg-white border-2 border-black text-black py-2 px-4 rounded hover:bg-gray-100 transition duration-150 active:scale-95"
          >
            {option}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-gray-500">
        Question {currentQuestionIndex + 1} of {questions.length}
      </p>
    </div>
  );
}
