"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import RecommendationLoading from "@/app/components/RecommendationLoading";
import { API_BASE_URL } from "@/app/lib/api";

function getPriceMinimum(question) {
  return Number.isFinite(question.min) ? question.min : 0;
}

function getPriceMaximum(question) {
  if (Number.isFinite(question.max)) {
    return question.max;
  }

  const defaultMax = Number.isFinite(question.default_max)
    ? question.default_max
    : null;

  return defaultMax ?? Math.max(getPriceMinimum(question) + 300, 1000);
}

function getDefaultPriceRange(question) {
  const min = getPriceMinimum(question);
  const max = getPriceMaximum(question);

  return {
    min: Number.isFinite(question.default_min) ? question.default_min : min,
    max: Number.isFinite(question.default_max) ? question.default_max : max,
  };
}

const categoryLabels = {
  laptops: "Laptop",
  keyboards: "Keyboard",
  mice: "Mouse",
  monitors: "Monitor",
};

const fallbackCustomTextQuestion = {
  id: "specific_requirements",
  question:
    "Do you have any specific requirements or preferences not covered by the previous questions?",
  type: "custom_text",
  label: "Custom answer question",
  placeholder: "Type your answer here",
  max_length: 300,
};

const fallbackPriceQuestion = {
  id: "price_range",
  question: "What price range are you looking for?",
  type: "price_range",
  min: 0,
  max: 3000,
  step: 50,
  default_min: 0,
  default_max: 1500,
  currency: "CAD",
};

function buildQuestionFlow(rawQuestions) {
  const sourceQuestions = Array.isArray(rawQuestions) ? rawQuestions : [];
  const customTextQuestion =
    sourceQuestions.find((question) => question.type === "custom_text") ??
    fallbackCustomTextQuestion;
  const priceQuestion =
    sourceQuestions.find((question) => question.type === "price_range") ??
    fallbackPriceQuestion;
  const regularQuestions = sourceQuestions.filter(
    (question) =>
      question.type !== "custom_text" && question.type !== "price_range",
  );

  return [
    ...regularQuestions,
    {
      ...fallbackCustomTextQuestion,
      ...customTextQuestion,
      question: fallbackCustomTextQuestion.question,
      label: customTextQuestion.label ?? fallbackCustomTextQuestion.label,
      placeholder:
        customTextQuestion.placeholder ?? fallbackCustomTextQuestion.placeholder,
      max_length: customTextQuestion.max_length ?? 300,
    },
    {
      ...fallbackPriceQuestion,
      ...priceQuestion,
      id: priceQuestion.id ?? fallbackPriceQuestion.id,
      type: "price_range",
    },
  ];
}

function getCurrentTimestamp() {
  return Date.now();
}

export default function Question({
  questions,
  category = "laptops",
  searchSession = null,
}) {
  const router = useRouter();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showCustomTextHelp, setShowCustomTextHelp] = useState(false);
  const [submittingResults, setSubmittingResults] = useState(false);
  const questionFlow = buildQuestionFlow(questions);

  if (questionFlow.length === 0) {
    return <p>No questions loaded yet.</p>;
  }

  const currentQuestion = questionFlow[currentQuestionIndex];
  const isPriceRangeQuestion = currentQuestion.type === "price_range";
  const isCustomTextQuestion = currentQuestion.type === "custom_text";
  const isMultiChoiceQuestion = currentQuestion.type === "multi_choice";
  const isFirstQuestion = currentQuestionIndex === 0;
  const isLastQuestion = currentQuestionIndex === questionFlow.length - 1;
  const currentAnswer = answers[currentQuestion.id];
  const priceMinimum = isPriceRangeQuestion
    ? getPriceMinimum(currentQuestion)
    : null;
  const priceMaximum = isPriceRangeQuestion
    ? getPriceMaximum(currentQuestion)
    : null;
  const priceStep =
    isPriceRangeQuestion && Number.isFinite(currentQuestion.step)
      ? currentQuestion.step
      : 25;
  const priceRange = isPriceRangeQuestion
    ? (currentAnswer ?? getDefaultPriceRange(currentQuestion))
    : null;

  const hasAnsweredCurrent =
    ((isCustomTextQuestion && currentAnswer?.trim().length > 0) ||
      (isMultiChoiceQuestion &&
        Array.isArray(currentAnswer) &&
        currentAnswer.length > 0) ||
      (!isCustomTextQuestion &&
        !isMultiChoiceQuestion &&
        (currentAnswer !== undefined || isPriceRangeQuestion))) &&
    (!isPriceRangeQuestion ||
      (Number.isFinite(priceRange.min) &&
        Number.isFinite(priceRange.max) &&
        priceRange.min <= priceRange.max));

  const progressPercentage = Math.round(
    ((currentQuestionIndex + 1) / questionFlow.length) * 100,
  );

  const categoryLabel =
    searchSession?.intent?.category_name ??
    categoryLabels[category] ??
    "Product";

  const primaryButtonClass =
    "inline-flex h-12 items-center justify-center rounded-xl px-6 text-sm font-bold tracking-wide transition-all duration-300";

  const primaryEnabledClass =
    "bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 text-white shadow-lg shadow-blue-300/40 hover:scale-[1.02] hover:shadow-violet-300/50 active:scale-95";

  const primaryDisabledClass =
    "cursor-not-allowed bg-gray-100 text-gray-400 shadow-none";

  const secondaryButtonClass =
    "inline-flex h-12 items-center justify-center rounded-xl border border-blue-200/80 bg-white/70 px-5 text-sm font-bold tracking-wide text-gray-600 shadow-sm backdrop-blur-md transition-all duration-300 hover:border-blue-300 hover:bg-white hover:text-blue-500 hover:shadow-blue-100 active:scale-95 disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-white/50 disabled:text-gray-300 disabled:shadow-none";

  const secondaryDisabledClass =
    "cursor-not-allowed border-gray-200 bg-white/50 text-gray-300 shadow-none hover:border-gray-200 hover:bg-white/50 hover:text-gray-300 hover:shadow-none active:scale-100";

  function answersWithCurrentAnswer() {
    if (!isPriceRangeQuestion) {
      return answers;
    }

    return {
      ...answers,
      [currentQuestion.id]: priceRange,
    };
  }

  async function submitAnswersAndGoToResults(finalAnswers) {
    const isUniversalSearch = Boolean(searchSession?.query);
    const resultCategory =
      searchSession?.intent?.category_slug || category || "products";

    try {
      setSubmittingResults(true);

      const requestUrl = isUniversalSearch
        ? `${API_BASE_URL}/api/universal/recommendations`
        : `${API_BASE_URL}/api/recommendations/${category}`;

      const requestBody = isUniversalSearch
        ? {
            query: searchSession.query,
            intent: searchSession.intent,
            answers: finalAnswers,
          }
        : {
            answers: finalAnswers,
          };

      const response = await fetch(requestUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        let errorMessage = "Network response failure";

        try {
          const errorData = await response.json();

          if (errorData?.detail) {
            errorMessage =
              typeof errorData.detail === "string"
                ? errorData.detail
                : JSON.stringify(errorData.detail);
          }
        } catch {
          const errorText = await response.text();
          console.log("Backend error:", errorText);
        }

        throw new Error(errorMessage);
      }

      const data = await response.json();

      const recommendations = Array.isArray(data)
        ? data
        : Array.isArray(data.recommendations)
          ? data.recommendations
          : [];

      const resultData = {
        category: resultCategory,
        query: isUniversalSearch ? searchSession.query : undefined,
        intent: isUniversalSearch ? searchSession.intent : undefined,
        strategy: isUniversalSearch ? data.strategy : undefined,
        questions: questionFlow,
        answers: finalAnswers,
        products: recommendations,
        universal: isUniversalSearch,
        createdAt: getCurrentTimestamp(),
      };

      sessionStorage.setItem(
        `purchasepilot-results-${resultCategory}`,
        JSON.stringify(resultData),
      );

      if (isUniversalSearch) {
        sessionStorage.setItem(
          "purchasepilot-latest-universal-results",
          JSON.stringify(resultData),
        );
      }

      router.push(`/find/${encodeURIComponent(resultCategory)}/results`);
    } catch (error) {
      console.error("Error sending data:", error);
      setSubmittingResults(false);
    }
  }

  function nextQuestion() {
    if (!hasAnsweredCurrent || submittingResults) return;

    const nextAnswers = answersWithCurrentAnswer();
    setAnswers(nextAnswers);

    if (!isLastQuestion) {
      setShowCustomTextHelp(false);
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      return;
    }

    submitAnswersAndGoToResults(nextAnswers);
  }

  function skipQuestion() {
    if (submittingResults) return;

    const nextAnswers = { ...answers };
    delete nextAnswers[currentQuestion.id];
    setAnswers(nextAnswers);

    if (!isLastQuestion) {
      setShowCustomTextHelp(false);
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      return;
    }

    submitAnswersAndGoToResults(nextAnswers);
  }

  function lastQuestion() {
    if (isFirstQuestion || submittingResults) return;

    setShowCustomTextHelp(false);
    setCurrentQuestionIndex(currentQuestionIndex - 1);
  }

  function handleOptionClick(option) {
    if (isMultiChoiceQuestion) {
      setAnswers((previousAnswers) => {
        const previousSelections = Array.isArray(
          previousAnswers[currentQuestion.id],
        )
          ? previousAnswers[currentQuestion.id]
          : [];

        if (option === "No preference") {
          return {
            ...previousAnswers,
            [currentQuestion.id]: ["No preference"],
          };
        }

        const selectionsWithoutNoPreference = previousSelections.filter(
          (selection) => selection !== "No preference",
        );
        const hasSelectedOption =
          selectionsWithoutNoPreference.includes(option);
        const nextSelections = hasSelectedOption
          ? selectionsWithoutNoPreference.filter(
              (selection) => selection !== option,
            )
          : [...selectionsWithoutNoPreference, option];

        return {
          ...previousAnswers,
          [currentQuestion.id]: nextSelections,
        };
      });

      return;
    }

    setAnswers({
      ...answers,
      [currentQuestion.id]: option,
    });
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
      return priceMinimum;
    }

    return Math.min(priceMaximum, Math.max(priceMinimum, numericValue));
  }

  function handlePriceChange(field, value) {
    const numericValue = Number(value);
    const nextValue =
      field === "max" && Number.isFinite(numericValue)
        ? Math.max(priceMinimum, numericValue)
        : clampPriceValue(value);

    setAnswers((previousAnswers) => {
      const currentRange =
        previousAnswers[currentQuestion.id] ??
        getDefaultPriceRange(currentQuestion);

      if (field === "min") {
        return {
          ...previousAnswers,
          [currentQuestion.id]: {
            min: Math.min(nextValue, currentRange.max),
            max: currentRange.max,
          },
        };
      }

      return {
        ...previousAnswers,
        [currentQuestion.id]: {
          min: currentRange.min,
          max: Math.max(nextValue, currentRange.min),
        },
      };
    });
  }

  if (submittingResults) {
    return <RecommendationLoading category={category} />;
  }

  return (
    <div className="relative mx-auto flex w-full max-w-5xl px-4 pt-2 pb-1 md:pt-3 md:pb-2">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] overflow-hidden">
        <div className="absolute left-1/2 top-10 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-300/18 via-blue-300/18 to-violet-300/18 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.025] bg-[linear-gradient(to_right,#6366f1_1px,transparent_1px),linear-gradient(to_bottom,#6366f1_1px,transparent_1px)] bg-[size:64px_64px]" />
      </div>

      <div className="flex max-h-[calc(100vh-8.5rem)] min-h-[455px] w-full flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-white/75 shadow-2xl shadow-blue-100/60 backdrop-blur-xl">
        <div className="shrink-0 border-b border-blue-100/70 bg-white/55 px-5 py-3 md:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="text-sm font-semibold text-gray-500">
              Question {currentQuestionIndex + 1} of {questionFlow.length}
            </p>

            <div className="rounded-full border border-blue-100 bg-white/70 px-4 py-2 text-sm font-bold text-blue-500 shadow-sm">
              {progressPercentage}% Complete
            </div>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-blue-100/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-8 md:py-5">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-3 inline-flex rounded-full border border-blue-100 bg-white/70 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.25em] text-blue-500 shadow-sm">
                {isMultiChoiceQuestion
                  ? "Multi choice"
                  : isPriceRangeQuestion
                    ? "Price range"
                    : isCustomTextQuestion
                      ? "Written answer"
                      : "Single choice"}
              </div>

              <h2 className="text-2xl font-black tracking-tight text-gray-900 md:text-3xl">
                {currentQuestion.question}
              </h2>
            </div>

            <div className="mx-auto mt-5 max-w-3xl">
              {isPriceRangeQuestion ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="space-y-2 text-sm font-bold text-gray-700">
                      Minimum price
                      <div className="flex items-center gap-2 rounded-2xl border border-blue-100 bg-white/80 px-4 py-3 shadow-sm shadow-blue-100/40 transition-all duration-300 focus-within:border-blue-300 focus-within:shadow-blue-200/60">
                        <span className="font-black text-blue-500">
                          {currentQuestion.currency ?? "$"}
                        </span>

                        <input
                          type="number"
                          min={priceMinimum}
                          max={priceRange.max}
                          step={priceStep}
                          value={priceRange.min}
                          onChange={(event) =>
                            handlePriceChange("min", event.target.value)
                          }
                          className="w-full bg-transparent text-sm font-semibold text-gray-900 outline-none"
                        />
                      </div>
                    </label>

                    <label className="space-y-2 text-sm font-bold text-gray-700">
                      Maximum price
                      <div className="flex items-center gap-2 rounded-2xl border border-blue-100 bg-white/80 px-4 py-3 shadow-sm shadow-blue-100/40 transition-all duration-300 focus-within:border-blue-300 focus-within:shadow-blue-200/60">
                        <span className="font-black text-blue-500">
                          {currentQuestion.currency ?? "$"}
                        </span>

                        <input
                          type="number"
                          min={priceRange.min}
                          step={priceStep}
                          value={priceRange.max}
                          onChange={(event) =>
                            handlePriceChange("max", event.target.value)
                          }
                          className="w-full bg-transparent text-sm font-semibold text-gray-900 outline-none"
                        />
                      </div>
                    </label>
                  </div>

                  <div className="rounded-[1.5rem] border border-blue-100 bg-white/65 p-4 shadow-sm shadow-blue-100/40 backdrop-blur-md">
                    <div className="space-y-4">
                      <input
                        type="range"
                        min={priceMinimum}
                        max={Math.max(priceMaximum, priceRange.max)}
                        step={priceStep}
                        value={priceRange.min}
                        onChange={(event) =>
                          handlePriceChange("min", event.target.value)
                        }
                        className="w-full accent-blue-500"
                        aria-label="Minimum price"
                      />

                      <input
                        type="range"
                        min={priceMinimum}
                        max={Math.max(priceMaximum, priceRange.max)}
                        step={priceStep}
                        value={priceRange.max}
                        onChange={(event) =>
                          handlePriceChange("max", event.target.value)
                        }
                        className="w-full accent-violet-500"
                        aria-label="Maximum price"
                      />
                    </div>

                    <p className="mt-4 text-center text-lg font-black tracking-tight text-gray-900">
                      {currentQuestion.currency ?? "$"} {priceRange.min} -{" "}
                      {currentQuestion.currency ?? "$"} {priceRange.max}
                    </p>
                  </div>
                </div>
              ) : isCustomTextQuestion ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-bold text-gray-500">
                      {currentQuestion.label ?? "Additional preferences"}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        setShowCustomTextHelp((isShowing) => !isShowing)
                      }
                      aria-expanded={showCustomTextHelp}
                      className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/75 px-3 py-1.5 text-xs font-bold text-blue-500 shadow-sm transition-all duration-300 hover:border-blue-200 hover:bg-white"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 text-[11px]">
                        i
                      </span>
                      Explain
                    </button>
                  </div>

                  {showCustomTextHelp && (
                    <p className="rounded-2xl border border-blue-100 bg-blue-50/80 px-4 py-3 text-sm font-medium leading-relaxed text-blue-900 shadow-sm">
                      Use this for anything the earlier questions missed, like a
                      touchscreen, quiet keyboard, USB-C charging, specific
                      ports, software needs, or brands you want to avoid.
                    </p>
                  )}

                  <textarea
                    value={currentAnswer ?? ""}
                    maxLength={currentQuestion.max_length ?? 300}
                    placeholder={
                      currentQuestion.placeholder ?? "Type your answer here"
                    }
                    onChange={(event) =>
                      handleTextAnswerChange(event.target.value)
                    }
                    className="min-h-36 w-full resize-y rounded-[1.5rem] border border-blue-100 bg-white/80 px-5 py-4 text-sm font-medium leading-relaxed text-gray-900 shadow-sm shadow-blue-100/40 outline-none transition-all duration-300 placeholder:text-gray-400 focus:border-blue-300 focus:shadow-blue-200/60"
                  />

                  <p className="text-right text-xs font-semibold text-gray-400">
                    {(currentAnswer ?? "").length} /{" "}
                    {currentQuestion.max_length ?? 300} characters
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {currentQuestion.options.map((option) => {
                    const isSelected =
                      (isMultiChoiceQuestion &&
                        Array.isArray(currentAnswer) &&
                        currentAnswer.includes(option)) ||
                      currentAnswer === option;

                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleOptionClick(option)}
                        className={`group relative overflow-hidden rounded-2xl border px-5 py-3 text-left text-sm font-bold transition-all duration-300 active:scale-[0.98] ${
                          isSelected
                            ? "border-blue-300 bg-gradient-to-r from-cyan-50 via-blue-50 to-violet-50 text-blue-700 shadow-lg shadow-blue-100/70"
                            : "border-blue-100 bg-white/75 text-gray-700 shadow-sm shadow-blue-100/30 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white hover:text-blue-500 hover:shadow-blue-100/70"
                        }`}
                      >
                        <span className="relative z-10 flex items-center justify-between gap-4">
                          <span>{option}</span>

                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs transition-all duration-300 ${
                              isSelected
                                ? "border-blue-400 bg-blue-500 text-white"
                                : "border-blue-100 bg-white text-transparent group-hover:border-blue-300"
                            }`}
                          >
                            ✓
                          </span>
                        </span>

                        {isSelected && (
                          <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-cyan-400 via-blue-500 to-violet-500" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 border-t border-blue-100/70 bg-white/70 px-5 py-3 backdrop-blur-xl md:px-8">
            <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={lastQuestion}
                  disabled={isFirstQuestion || submittingResults}
                  className={`${secondaryButtonClass} ${
                    isFirstQuestion || submittingResults
                      ? secondaryDisabledClass
                      : ""
                  }`}
                >
                  Back
                </button>

                <button
                  type="button"
                  onClick={skipQuestion}
                  disabled={submittingResults}
                  className={`${secondaryButtonClass} ${
                    submittingResults ? secondaryDisabledClass : ""
                  }`}
                >
                  Skip
                </button>
              </div>

              <button
                type="button"
                onClick={nextQuestion}
                disabled={!hasAnsweredCurrent || submittingResults}
                className={`${primaryButtonClass} ${
                  hasAnsweredCurrent && !submittingResults
                    ? primaryEnabledClass
                    : primaryDisabledClass
                }`}
              >
                {submittingResults
                  ? "Finding..."
                  : isLastQuestion
                    ? "Finish"
                    : "Next"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
