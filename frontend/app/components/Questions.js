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
  monitors: "Monitor",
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

  if (category === "monitors") {
    return (
      <>
        <p>Screen: {product.screen_size_label}</p>
        <p>Resolution: {product.resolution_tier ?? product.resolution}</p>
        <p>Refresh rate: {product.refresh_rate}Hz</p>
        <p>Panel: {product.panel_type}</p>
        <p>Curved: {product.curved ? "Yes" : "No"}</p>
        <p>Connections: {product.connectivity?.join(", ")}</p>
        <p>Adjustability: {product.adjustability}</p>
      </>
    );
  }

  return null;
}

function getConfidenceLabel(matchScore) {
  if (matchScore >= 85) {
    return "High confidence: strong match with complete specs";
  }

  if (matchScore >= 70) {
    return "Medium confidence: good match, some missing data";
  }

  return "Low confidence: close match, but missing key requirements";
}

function renderDetailsParagraphs(details) {
  if (Array.isArray(details)) {
    return details.map((paragraph, index) => (
      <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>
    ));
  }

  if (typeof details === "string") {
    return details
      .split(/\n\s*\n/)
      .filter(Boolean)
      .map((paragraph, index) => (
        <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>
      ));
  }

  return null;
}

export default function Question({ questions, category = "laptops" }) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const [products, setProducts] = useState([]);
  const [editingAnswerId, setEditingAnswerId] = useState(null);
  const [showCustomTextHelp, setShowCustomTextHelp] = useState(false);
  const [expandedProductIds, setExpandedProductIds] = useState({});
  const [productDetails, setProductDetails] = useState({});
  const [loadingProductDetails, setLoadingProductDetails] = useState({});
  const [productDetailErrors, setProductDetailErrors] = useState({});

  const currentQuestion = questions[currentQuestionIndex];
  const isPriceRangeQuestion = currentQuestion?.type === "price_range";
  const isCustomTextQuestion = currentQuestion?.type === "custom_text";
  const isMultiChoiceQuestion = currentQuestion?.type === "multi_choice";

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

  const baseButtonClass =
    "font-medium py-2 px-4 rounded-md transition-colors duration-200 border";

  const enabledButtonClass =
    "border-blue-600 text-blue-600 hover:bg-blue-50 cursor-pointer";

  const disabledButtonClass =
    "border-gray-300 text-gray-400 opacity-50 cursor-not-allowed";

  function formatAnswer(answer) {
    if (Array.isArray(answer)) {
      return answer.length > 0 ? answer.join(", ") : "Skipped";
    }

    if (answer && typeof answer === "object") {
      return `${answer.min} - ${answer.max}`;
    }

    return answer || "Skipped";
  }

  function clearProductDetailState() {
    setExpandedProductIds({});
    setProductDetails({});
    setLoadingProductDetails({});
    setProductDetailErrors({});
  }

  function saveEditedAnswer(question, nextAnswer) {
    setAnswers((previousAnswers) => ({
      ...previousAnswers,
      [question.id]: nextAnswer,
    }));
    clearProductDetailState();
  }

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

      clearProductDetailState();
    } catch (error) {
      console.error("Error sending data:", error);
    }
  }

  async function fetchProductDetails(product, productKey) {
    setLoadingProductDetails((previous) => ({
      ...previous,
      [productKey]: true,
    }));
    setProductDetailErrors((previous) => ({
      ...previous,
      [productKey]: "",
    }));

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/recommendations/${category}/details`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            answers,
            product,
          }),
        },
      );

      if (!response.ok) {
        throw new Error("Details request failed");
      }

      const data = await response.json();

      setProductDetails((previous) => ({
        ...previous,
        [productKey]: data.details ?? "",
      }));
    } catch (error) {
      console.error("Error fetching product details:", error);
      setProductDetailErrors((previous) => ({
        ...previous,
        [productKey]: "More details could not be loaded right now.",
      }));
    } finally {
      setLoadingProductDetails((previous) => ({
        ...previous,
        [productKey]: false,
      }));
    }
  }

  function toggleProductDetails(product) {
    const productKey = `${category}-${product.id}`;
    const shouldExpand = !expandedProductIds[productKey];

    setExpandedProductIds((previous) => ({
      ...previous,
      [productKey]: shouldExpand,
    }));

    if (shouldExpand && !productDetails[productKey]) {
      fetchProductDetails(product, productKey);
    }
  }

  function handleSummaryOptionClick(question, option) {
    const currentSummaryAnswer = answers[question.id];

    if (question.type === "multi_choice") {
      const currentSelections = Array.isArray(currentSummaryAnswer)
        ? currentSummaryAnswer
        : [];

      if (option === "No preference") {
        saveEditedAnswer(question, ["No preference"]);
        return;
      }

      const selectionsWithoutNoPreference = currentSelections.filter(
        (selection) => selection !== "No preference",
      );
      const nextSelections = selectionsWithoutNoPreference.includes(option)
        ? selectionsWithoutNoPreference.filter(
            (selection) => selection !== option,
          )
        : [...selectionsWithoutNoPreference, option];

      saveEditedAnswer(question, nextSelections);
      return;
    }

    saveEditedAnswer(question, option);
  }

  function handleSummaryTextChange(question, value) {
    saveEditedAnswer(question, value.slice(0, question.max_length ?? 300));
  }

  function clampSummaryPriceValue(question, value) {
    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
      return question.min;
    }

    return Math.min(question.max, Math.max(question.min, numericValue));
  }

  function handleSummaryPriceChange(question, field, value) {
    const nextValue = clampSummaryPriceValue(question, value);
    const currentRange = answers[question.id] ?? getDefaultPriceRange(question);

    if (field === "min") {
      saveEditedAnswer(question, {
        min: Math.min(nextValue, currentRange.max),
        max: currentRange.max,
      });
      return;
    }

    saveEditedAnswer(question, {
      min: currentRange.min,
      max: Math.max(nextValue, currentRange.min),
    });
  }

  function renderAnswerEditor(question) {
    const answer = answers[question.id];

    if (question.type === "price_range") {
      const summaryPriceRange = answer ?? getDefaultPriceRange(question);

      return (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Minimum
              <input
                type="number"
                min={question.min}
                max={summaryPriceRange.max}
                step={question.step}
                value={summaryPriceRange.min}
                onChange={(event) =>
                  handleSummaryPriceChange(question, "min", event.target.value)
                }
                className="w-full rounded border border-gray-300 px-3 py-2 text-black"
              />
            </label>

            <label className="space-y-1 text-sm font-medium text-gray-700">
              Maximum
              <input
                type="number"
                min={summaryPriceRange.min}
                max={question.max}
                step={question.step}
                value={summaryPriceRange.max}
                onChange={(event) =>
                  handleSummaryPriceChange(question, "max", event.target.value)
                }
                className="w-full rounded border border-gray-300 px-3 py-2 text-black"
              />
            </label>
          </div>
        </div>
      );
    }

    if (question.type === "custom_text") {
      return (
        <div className="mt-3 space-y-2">
          <textarea
            value={answer ?? ""}
            maxLength={question.max_length ?? 300}
            placeholder={question.placeholder ?? "Type your answer here"}
            onChange={(event) =>
              handleSummaryTextChange(question, event.target.value)
            }
            className="min-h-28 w-full resize-y rounded border border-gray-300 px-3 py-2 text-black"
          />
          <p className="text-right text-xs text-gray-500">
            {(answer ?? "").length} / {question.max_length ?? 300} characters
          </p>
        </div>
      );
    }

    return (
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {question.options.map((option) => {
          const isSelected =
            (question.type === "multi_choice" &&
              Array.isArray(answer) &&
              answer.includes(option)) ||
            answer === option;

          return (
            <button
              key={option}
              type="button"
              onClick={() => handleSummaryOptionClick(question, option)}
              className={`rounded border px-3 py-2 text-left text-sm transition ${
                isSelected
                  ? "border-blue-600 bg-blue-50 text-black"
                  : "border-gray-300 bg-white text-black hover:bg-gray-50"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    );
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
                  (isMultiChoiceQuestion &&
                    Array.isArray(currentAnswer) &&
                    currentAnswer.includes(option)) ||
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
              {products.length > 0
                ? "Update Results"
                : `Find ${categoryLabels[category] ?? "Product"}`}
            </button>
          )}
        </div>
      </div>

      {Object.keys(answers).length > 0 && (
        <div className="mt-6 space-y-2 rounded-xl border p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-medium">Your answers:</p>
            {products.length > 0 && (
              <button
                type="button"
                onClick={findProducts}
                className="rounded-md border border-blue-600 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
              >
                Update Results
              </button>
            )}
          </div>

          <div className="space-y-3">
            {questions.map((question) => {
              const answer = answers[question.id];
              const isEditing = editingAnswerId === question.id;

              return (
                <div
                  key={question.id}
                  className="rounded-md border border-gray-200 p-3"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-sm font-medium text-black">
                        {question.question}
                      </p>
                      <p className="mt-1 text-sm text-gray-700">
                        {formatAnswer(answer)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setEditingAnswerId(isEditing ? null : question.id)
                      }
                      className="rounded-md border border-gray-300 px-3 py-1 text-sm font-medium text-black"
                    >
                      {isEditing ? "Done" : "Edit"}
                    </button>
                  </div>

                  {isEditing && renderAnswerEditor(question)}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="w-full max-w-3xl space-y-4">
        {Array.isArray(products) &&
          products.map((product) => {
            const productKey = `${category}-${product.id}`;
            const isExpanded = expandedProductIds[productKey];
            const isLoadingDetails = loadingProductDetails[productKey];
            const detailError = productDetailErrors[productKey];

            return (
              <div
                key={productKey}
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

                    <button
                      type="button"
                      className="mt-2 rounded-md border border-gray-300 px-3 py-1 text-left text-xs font-medium text-gray-700"
                    >
                      {getConfidenceLabel(product.match_score)}
                    </button>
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
                      <p className="text-sm font-medium text-black">
                        Best for:
                      </p>
                      <p className="text-sm text-gray-700">
                        {product.use_case.join(", ")}
                      </p>
                    </div>
                  )}

                <button
                  type="button"
                  onClick={() => toggleProductDetails(product)}
                  className="mt-4 flex w-full items-center justify-between rounded-md border border-gray-300 px-3 py-2 text-left text-sm font-medium text-black"
                  aria-expanded={isExpanded}
                >
                  <span>More details</span>
                  <span>{isExpanded ? "v" : ">"}</span>
                </button>

                {isExpanded && (
                  <div className="mt-3 space-y-4 rounded-md border border-gray-200 bg-gray-50 p-4 text-sm leading-relaxed text-gray-700">
                    {isLoadingDetails && <p>Loading more details...</p>}

                    {!isLoadingDetails && detailError && (
                      <p className="text-red-600">{detailError}</p>
                    )}

                    {!isLoadingDetails &&
                      !detailError &&
                      productDetails[productKey] && (
                        <>
                          {renderDetailsParagraphs(productDetails[productKey])}
                        </>
                      )}
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
