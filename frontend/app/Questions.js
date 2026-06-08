"use client";

import { useState } from "react";

function getDefaultPriceRange(question) {
  return {
    min: question.default_min ?? question.min ?? 0,
    max: question.default_max ?? question.max ?? 0,
  };
}

const categoryLabels = {
  laptops: "Laptop",
  keyboards: "Keyboard",
  mice: "Mouse",
};

function renderProductDetails(product, category) {
  if (category === "laptops") {
    return (
      <>
        <p>OS: {product.operating_system}</p>
        <p>Screen: {product.screen_size_label}</p>
        <p>RAM: {product.ram_label}</p>
        <p>
          Storage: {product.storage}GB {product.storage_type}
        </p>
        <p>Processor: {product.processor}</p>
        <p>GPU: {product.gpu}</p>
      </>
    );
  }

  if (category === "keyboards") {
    return (
      <>
        <p>Type: {product.keyboard_type}</p>
        <p>Layout: {product.layout}</p>
        <p>Connection: {product.connection}</p>
        <p>Switch: {product.switch_type}</p>
        <p>RGB: {product.rgb ? "Yes" : "No"}</p>
      </>
    );
  }

  if (category === "mice") {
    return (
      <>
        <p>Type: {product.mouse_type}</p>
        <p>Connection: {product.connection}</p>
        <p>Weight: {product.weight}</p>
        <p>Sensor: {product.sensor}</p>
        <p>RGB: {product.rgb ? "Yes" : "No"}</p>
        <p>Hand size: {product.hand_size?.join(", ")}</p>
        <p>Grip: {product.grip_style?.join(", ")}</p>
      </>
    );
  }

  return null;
}

export default function Question({ questions, category = "laptops" }) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const [products, setProducts] = useState([]);
  const [showCustomTextHelp, setShowCustomTextHelp] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];
  const isPriceRangeQuestion = currentQuestion?.type === "price_range";
  const isCustomTextQuestion = currentQuestion?.type === "custom_text";

  if (questions.length === 0) {
    return <p>No questions loaded yet.</p>;
  }

  const isFirstQuestion = currentQuestionIndex === 0;
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const currentAnswer = answers[currentQuestion.id];
  const priceRange = isPriceRangeQuestion
    ? (currentAnswer ?? getDefaultPriceRange(currentQuestion))
    : null;
  const hasAnsweredCurrent =
    ((isCustomTextQuestion && currentAnswer?.trim().length > 0) ||
      (!isCustomTextQuestion &&
        (currentAnswer !== undefined || isPriceRangeQuestion))) &&
    (!isPriceRangeQuestion ||
      (Number.isFinite(priceRange.min) &&
        Number.isFinite(priceRange.max) &&
        priceRange.min <= priceRange.max));

  const baseButtonClass =
    "font-medium py-2 px-4 rounded-md transition-colors duration-200 border";

  const enabledButtonClass =
    "border-blue-600 text-blue-600 hover:bg-blue-50 cursor-pointer";

  const disabledButtonClass =
    "border-gray-300 text-gray-400 opacity-50 cursor-not-allowed";

  function nextQuestion() {
    if (!hasAnsweredCurrent || done) return;

    if (isPriceRangeQuestion) {
      setAnswers({
        ...answers,
        [currentQuestion.id]: priceRange,
      });
    }

    if (!isLastQuestion) {
      setShowCustomTextHelp(false);
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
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
      setShowCustomTextHelp(false);
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      console.log("Finished all questions");
      setDone(true);
    }
  }

  function lastQuestion() {
    if (isFirstQuestion) return;

    setDone(false);
    setShowCustomTextHelp(false);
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

  function handleTextAnswerChange(value) {
    const maxLength = currentQuestion.max_length ?? 300;

    setAnswers({
      ...answers,
      [currentQuestion.id]: value.slice(0, maxLength),
    });
  }

  function clampPriceValue(value) {
    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
      return currentQuestion.min;
    }

    return Math.min(
      currentQuestion.max,
      Math.max(currentQuestion.min, numericValue),
    );
  }

  function handlePriceChange(field, value) {
    const nextValue = clampPriceValue(value);

    setAnswers((prev) => {
      const currentRange =
        prev[currentQuestion.id] ?? getDefaultPriceRange(currentQuestion);

      if (field === "min") {
        return {
          ...prev,
          [currentQuestion.id]: {
            min: Math.min(nextValue, currentRange.max),
            max: currentRange.max,
          },
        };
      }

      return {
        ...prev,
        [currentQuestion.id]: {
          min: currentRange.min,
          max: Math.max(nextValue, currentRange.min),
        },
      };
    });
  }

  async function findProducts() {
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/recommendations/${category}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ answers }),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.log("Backend error:", errorText);
        throw new Error("Network response failure");
      }

      const data = await response.json();
      console.log("Success:", data);
      console.log("Is array?", Array.isArray(data));

      if (Array.isArray(data)) {
        setProducts(data);
      } else if (Array.isArray(data.recommendations)) {
        setProducts(data.recommendations);
      } else {
        setProducts([]);
      }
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

        {isPriceRangeQuestion ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-medium text-gray-700">
                Minimum price
                <div className="flex items-center gap-2 rounded border-2 border-black px-3 py-2">
                  <span>{currentQuestion.currency ?? "$"}</span>
                  <input
                    type="number"
                    min={currentQuestion.min}
                    max={priceRange.max}
                    step={currentQuestion.step}
                    value={priceRange.min}
                    onChange={(event) =>
                      handlePriceChange("min", event.target.value)
                    }
                    className="w-full bg-transparent text-black outline-none"
                  />
                </div>
              </label>

              <label className="space-y-2 text-sm font-medium text-gray-700">
                Maximum price
                <div className="flex items-center gap-2 rounded border-2 border-black px-3 py-2">
                  <span>{currentQuestion.currency ?? "$"}</span>
                  <input
                    type="number"
                    min={priceRange.min}
                    max={currentQuestion.max}
                    step={currentQuestion.step}
                    value={priceRange.max}
                    onChange={(event) =>
                      handlePriceChange("max", event.target.value)
                    }
                    className="w-full bg-transparent text-black outline-none"
                  />
                </div>
              </label>
            </div>

            <div className="space-y-4">
              <input
                type="range"
                min={currentQuestion.min}
                max={currentQuestion.max}
                step={currentQuestion.step}
                value={priceRange.min}
                onChange={(event) =>
                  handlePriceChange("min", event.target.value)
                }
                className="w-full accent-blue-600"
                aria-label="Minimum price"
              />

              <input
                type="range"
                min={currentQuestion.min}
                max={currentQuestion.max}
                step={currentQuestion.step}
                value={priceRange.max}
                onChange={(event) =>
                  handlePriceChange("max", event.target.value)
                }
                className="w-full accent-blue-600"
                aria-label="Maximum price"
              />
            </div>

            <p className="text-sm font-medium text-gray-700">
              {currentQuestion.currency ?? "$"} {priceRange.min} -{" "}
              {currentQuestion.currency ?? "$"} {priceRange.max}
            </p>
          </div>
        ) : isCustomTextQuestion ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
              <span>{currentQuestion.label ?? "Custom answer question"}</span>
              <button
                type="button"
                onClick={() => setShowCustomTextHelp((isShowing) => !isShowing)}
                aria-expanded={showCustomTextHelp}
                className="inline-flex items-center gap-2 rounded-full border border-gray-400 px-3 py-1 font-medium text-gray-700"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-gray-500 text-xs">
                  i
                </span>
                Explain
              </button>
            </div>

            {showCustomTextHelp && (
              <p className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm leading-relaxed text-blue-900">
                Use this for anything the earlier questions missed, like a
                touchscreen, quiet keyboard, USB-C charging, specific ports,
                software needs, or brands you want to avoid.
              </p>
            )}

            <textarea
              value={currentAnswer ?? ""}
              maxLength={currentQuestion.max_length ?? 300}
              placeholder={
                currentQuestion.placeholder ?? "Type your answer here"
              }
              onChange={(event) => handleTextAnswerChange(event.target.value)}
              className="min-h-36 w-full resize-y rounded-xl border border-gray-300 px-4 py-4 text-black outline-none transition focus:border-blue-600"
            />

            <p className="text-right text-sm text-gray-500">
              {(currentAnswer ?? "").length} /{" "}
              {currentQuestion.max_length ?? 300} characters
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {currentQuestion.options.map((option) => (
              <button
                key={option}
                onClick={() => handleOptionClick(option)}
                className={`rounded border-2 px-4 py-3 text-left text-black transition duration-150 hover:bg-gray-100 active:scale-95 ${
                  currentAnswer === option
                    ? "border-blue-600 bg-blue-50"
                    : "border-black bg-white"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        )}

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
              onClick={findProducts}
              className="rounded-md border px-4 py-2 font-medium"
            >
              Find {categoryLabels[category] ?? "Product"}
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
              <span>
                {typeof answer === "object"
                  ? `${answer.min} - ${answer.max}`
                  : answer}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="w-full max-w-3xl space-y-4">
        {Array.isArray(products) &&
          products.map((product) => (
            <div
              key={`${category}-${product.id}`}
              className="rounded-lg border border-gray-300 bg-white p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-black">
                    #{product.rank} - {product.brand} {product.model}
                  </h2>

                  <p className="text-sm text-gray-600">
                    Match score: {product.match_score}/100
                  </p>
                </div>

                <p className="text-lg font-bold text-black">
                  ${product.price} {product.currency}
                </p>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-gray-700">
                {renderProductDetails(product, category)}
              </div>

              <div className="mt-3">
                <p className="text-sm font-medium text-black">
                  Why this matches:
                </p>
                <p className="text-sm text-gray-700">{product.reason}</p>
              </div>

              <div className="mt-2">
                <p className="text-sm font-medium text-black">Tradeoff:</p>
                <p className="text-sm text-gray-700">{product.tradeoff}</p>
              </div>

              {Array.isArray(product.use_case) &&
                product.use_case.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-medium text-black">Best for:</p>
                    <p className="text-sm text-gray-700">
                      {product.use_case.join(", ")}
                    </p>
                  </div>
                )}
            </div>
          ))}
      </div>
    </div>
  );
}
