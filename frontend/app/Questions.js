"use client";

import { useState } from "react";

export default function Question({ questions }) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const [laptops, setLaptops] = useState([]);

  if (questions.length === 0) {
    return <p>No questions loaded yet.</p>;
  }

  const currentQuestion = questions[currentQuestionIndex];

  const isFirstQuestion = currentQuestionIndex === 0;
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const hasAnsweredCurrent = answers[currentQuestion.id] !== undefined;

  const baseButtonClass =
    "font-medium py-2 px-4 rounded-md transition-colors duration-200 border";

  const enabledButtonClass =
    "border-blue-600 text-blue-600 hover:bg-blue-50 cursor-pointer";

  const disabledButtonClass =
    "border-gray-300 text-gray-400 opacity-50 cursor-not-allowed";

  function nextQuestion() {
    if (!hasAnsweredCurrent || done) return;

    if (!isLastQuestion) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      console.log("Finished all questions");
      setDone(true);
    }
  }

  function skipQuestion() {
    if (done) return;

    setAnswers((prev) => {
      const updated = { ...prev };
      delete updated[currentQuestion.id];
      return updated;
    });

    if (!isLastQuestion) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      console.log("Finished all questions");
      setDone(true);
    }
  }

  function lastQuestion() {
    if (isFirstQuestion) return;

    setDone(false);
    setCurrentQuestionIndex(currentQuestionIndex - 1);
  }

  function handleOptionClick(option) {
    console.log("Selected option:", option);

    const updatedAnswers = {
      ...answers,
      [currentQuestion.id]: option,
    };

    setAnswers(updatedAnswers);
  }

  // async function findLaptops() {
  //   try {
  //     const response = await fetch("http://127.0.0.1:8000/api/laptops");
  //     const data = await response.json();
  //     console.log(data);
  //     console.log("Is laptops an array?", Array.isArray(laptops));
  //     setLaptops(data);
  //   } catch (error) {
  //     console.error("Error fetching questions:", error);
  //   }
  // }

  async function findLaptops() {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/recommendations/laptops",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json", // Alert server you are sending JSON
          },
          body: JSON.stringify({ answers }), // Turn your object into a string
        },
      );

      if (!response.ok) {
        throw new Error("Network response failure");
      }

      const data = await response.json();
      console.log("Success:", data);
      setLaptops(data);
    } catch (error) {
      console.error("Error sending data:", error);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <div className="space-y-6 rounded-xl border p-6 shadow-sm">
        <div className="space-y-2">
          <p className="text-sm">
            Question {currentQuestionIndex + 1} of {questions.length}
          </p>

          <p className="text-xl font-semibold leading-relaxed">
            {currentQuestion.question}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {currentQuestion.options.map((option) => (
            <button
              key={option}
              onClick={() => handleOptionClick(option)}
              className="rounded border-2 border-black bg-white px-4 py-3 text-left text-black transition duration-150 hover:bg-gray-100 active:scale-95"
            >
              {option}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={lastQuestion}
              disabled={isFirstQuestion}
              className={`${baseButtonClass} ${
                isFirstQuestion ? disabledButtonClass : enabledButtonClass
              }`}
            >
              Back
            </button>

            {!done && (
              <button
                onClick={nextQuestion}
                disabled={!hasAnsweredCurrent}
                className={`${baseButtonClass} ${
                  hasAnsweredCurrent ? enabledButtonClass : disabledButtonClass
                }`}
              >
                {isLastQuestion ? "Finish" : "Next"}
              </button>
            )}

            {!done && (
              <button
                onClick={skipQuestion}
                className={`${baseButtonClass} ${enabledButtonClass}`}
              >
                Skip
              </button>
            )}
          </div>

          {done && (
            <button
              onClick={findLaptops}
              className="rounded-md border px-4 py-2 font-medium"
            >
              Find Laptop
            </button>
          )}
        </div>
      </div>

      {Object.keys(answers).length > 0 && (
        <div className="mt-6 space-y-2 rounded-xl border p-4">
          <p className="font-medium">Your answers:</p>

          {Object.entries(answers).map(([questionId, answer]) => (
            <div key={questionId} className="flex gap-2">
              <span className="font-medium">{questionId}:</span>
              <span>{answer}</span>
            </div>
          ))}
        </div>
      )}

      <div className="w-full max-w-3xl space-y-4">
        {laptops.map((laptop) => (
          <div
            key={laptop.id}
            className="rounded-lg border border-gray-300 bg-white p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-black">
                  {laptop.brand} {laptop.model}
                </h2>

                <p className="text-sm text-gray-600">
                  {laptop.category} • {laptop.operating_system}
                </p>
              </div>

              <div className="text-right">
                <p className="text-lg font-bold text-black">
                  ${laptop.price} {laptop.currency}
                </p>

                <p className="text-xs text-gray-500">
                  Updated: {laptop.last_updated}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-gray-700">
              <p>
                <span className="font-medium text-black">Screen:</span>{" "}
                {laptop.screen_size_label}
              </p>

              <p>
                <span className="font-medium text-black">RAM:</span>{" "}
                {laptop.ram_label}
              </p>

              <p>
                <span className="font-medium text-black">Storage:</span>{" "}
                {laptop.storage}GB {laptop.storage_type}
              </p>

              <p>
                <span className="font-medium text-black">Processor:</span>{" "}
                {laptop.processor}
              </p>

              <p>
                <span className="font-medium text-black">GPU:</span>{" "}
                {laptop.gpu}
              </p>

              <p>
                <span className="font-medium text-black">OS:</span>{" "}
                {laptop.operating_system}
              </p>
            </div>

            <div className="mt-4">
              <p className="text-sm font-medium text-black">Best for:</p>
              <p className="text-sm text-gray-700">
                {laptop.use_case.join(", ")}
              </p>
            </div>

            <div className="mt-3">
              <p className="text-sm font-medium text-black">Strengths:</p>
              <p className="text-sm text-gray-700">
                {laptop.strengths.join(", ")}
              </p>
            </div>

            <div className="mt-3">
              <p className="text-sm font-medium text-black">Weaknesses:</p>
              <p className="text-sm text-gray-700">
                {laptop.weaknesses.join(", ")}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
