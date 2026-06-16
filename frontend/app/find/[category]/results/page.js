"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronDown, Info, Sparkles } from "lucide-react";
import HeaderBar from "@/app/components/HeaderBar";
import RecommendationLoading from "@/app/components/RecommendationLoading";

const API_BASE_URL = "http://127.0.0.1:8000";

function getDefaultPriceRange(question) {
  return {
    min: question.default_min ?? question.min ?? 0,
    max: question.default_max ?? question.max ?? 0,
  };
}

function getQuestionTypeLabel(question) {
  if (question.type === "multi_choice") {
    return "Multi choice";
  }

  if (question.type === "price_range") {
    return "Price range";
  }

  if (question.type === "custom_text") {
    return "Written answer";
  }

  return "Single choice";
}

function formatAnswer(answer, question) {
  if (Array.isArray(answer)) {
    return answer.length > 0 ? answer.join(", ") : "Skipped";
  }

  if (answer && typeof answer === "object") {
    const currency = question?.currency ?? "$";
    return `${currency}${answer.min} - ${currency}${answer.max}`;
  }

  return answer || "Skipped";
}

function formatSpecValue(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : null;
  }

  return value;
}

function getImportantProductSpecs(product, category) {
  const specs = [];

  function addSpec(label, value) {
    const formattedValue = formatSpecValue(value);

    if (!formattedValue) {
      return;
    }

    specs.push({ label, value: formattedValue });
  }

  if (category === "laptops") {
    addSpec("Chip", product.processor);
    addSpec("Display", product.screen_size_label);
    addSpec("RAM", product.ram_label);
    addSpec(
      "Storage",
      product.storage && product.storage_type
        ? `${product.storage}GB ${product.storage_type}`
        : null,
    );
    addSpec("Battery", product.battery_life);
  }

  if (category === "keyboards") {
    addSpec("Type", product.keyboard_type);
    addSpec("Layout", product.layout);
    addSpec("Connection", product.connection);
    addSpec("Switch", product.switch_type);
    addSpec("Features", product.features);
  }

  if (category === "mice") {
    addSpec("Type", product.mouse_type);
    addSpec("Connection", product.connection);
    addSpec("Weight", product.weight);
    addSpec("Sensor", product.sensor);
    addSpec("Grip", product.grip_style);
  }

  if (category === "monitors") {
    addSpec("Display", product.screen_size_label);
    addSpec("Resolution", product.resolution_tier ?? product.resolution);
    addSpec(
      "Refresh",
      product.refresh_rate ? `${product.refresh_rate}Hz` : null,
    );
    addSpec("Panel", product.panel_type);
    addSpec("Connection", product.connectivity);
  }

  return specs.slice(0, 5);
}

function getProductTitle(product) {
  return (
    product.product_name ||
    [product.brand, product.model].filter(Boolean).join(" ") ||
    product.title ||
    "Recommended product"
  );
}

function getProductPriceDisplay(product) {
  if (product.estimated_price_range) {
    return product.estimated_price_range;
  }

  if (product.price) {
    return `$${product.price}`;
  }

  return "Price varies";
}

function getProductDescription(product) {
  return (
    product.short_description ||
    product.description ||
    product.reason ||
    "This product was selected because it matches your preferences and offers strong overall value."
  );
}

function getProductKeyFeatures(product, category) {
  if (Array.isArray(product.key_features) && product.key_features.length > 0) {
    return product.key_features.slice(0, 4);
  }

  if (Array.isArray(product.features) && product.features.length > 0) {
    return product.features.slice(0, 4);
  }

  const specs = getImportantProductSpecs(product, category);

  return specs.map((spec) => `${spec.label}: ${spec.value}`).slice(0, 4);
}

function getProductHighlights(product) {
  const highlights = [];

  function addHighlight(value) {
    const formattedValue = formatSpecValue(value);

    if (!formattedValue) {
      return;
    }

    highlights.push(formattedValue);
  }

  addHighlight(product.use_case);
  addHighlight(product.best_for);
  addHighlight(product.display_priority);
  addHighlight(product.performance_tier);
  addHighlight(product.battery_life);
  addHighlight(product.portability);
  addHighlight(product.features);
  addHighlight(product.strengths);

  return highlights.slice(0, 4);
}

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const category = params.category;

  const [resultData, setResultData] = useState(null);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [updatingResults, setUpdatingResults] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [expandedProductIds, setExpandedProductIds] = useState({});
  const [productDetails, setProductDetails] = useState({});
  const [loadingProductDetails, setLoadingProductDetails] = useState({});
  const [productDetailErrors, setProductDetailErrors] = useState({});
  const [visibleAiDetailIds, setVisibleAiDetailIds] = useState({});

  useEffect(() => {
    const saved = sessionStorage.getItem(`purchasepilot-results-${category}`);

    if (!saved) {
      return;
    }

    const timer = setTimeout(() => {
      try {
        setResultData(JSON.parse(saved));
      } catch (error) {
        console.error("Error loading saved results:", error);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [category]);

  if (updatingResults) {
    return <RecommendationLoading category={category} />;
  }

  if (!resultData) {
    return (
      <main className="min-h-screen bg-[#f6f8fb]">
        <HeaderBar />

        <section className="mx-auto max-w-3xl px-6 py-20 text-center">
          <h1 className="text-3xl font-black tracking-tight text-gray-900">
            No results found.
          </h1>

          <p className="mt-4 text-gray-500">
            Start the product finder again to generate recommendations.
          </p>

          <button
            type="button"
            onClick={() => router.push(`/find/${category}`)}
            className="mt-8 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-300/40"
          >
            Start Finder
          </button>
        </section>
      </main>
    );
  }

  const { questions, answers, products } = resultData;
  const isUniversalSearch = Boolean(resultData.query && resultData.intent);
  const resultCategoryName = resultData.intent?.category_name ?? category;

  function saveResultData(nextData) {
    setResultData(nextData);

    sessionStorage.setItem(
      `purchasepilot-results-${category}`,
      JSON.stringify(nextData),
    );
  }

  function saveEditedAnswer(question, nextAnswer) {
    const nextData = {
      ...resultData,
      answers: {
        ...resultData.answers,
        [question.id]: nextAnswer,
      },
    };

    saveResultData(nextData);
    setHasUnsavedChanges(true);
  }

  function handleOptionEdit(question, option) {
    const currentAnswer = resultData.answers[question.id];

    if (question.type === "multi_choice") {
      const currentSelections = Array.isArray(currentAnswer)
        ? currentAnswer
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

  function handleTextEdit(question, value) {
    saveEditedAnswer(question, value.slice(0, question.max_length ?? 300));
  }

  function clampPriceValue(question, value) {
    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
      return question.min;
    }

    return Math.min(question.max, Math.max(question.min, numericValue));
  }

  function handlePriceEdit(question, field, value) {
    const currentRange =
      resultData.answers[question.id] ?? getDefaultPriceRange(question);

    const nextValue = clampPriceValue(question, value);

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

  async function updateResults() {
    try {
      setUpdateError("");
      setUpdatingResults(true);

      const response = await fetch(
        isUniversalSearch
          ? `${API_BASE_URL}/api/universal/recommendations`
          : `${API_BASE_URL}/api/recommendations/${category}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            isUniversalSearch
              ? {
                  query: resultData.query,
                  intent: resultData.intent,
                  answers: resultData.answers,
                }
              : { answers: resultData.answers },
          ),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.log("Backend error:", errorText);
        throw new Error("Network response failure");
      }

      const data = await response.json();

      const recommendations = Array.isArray(data)
        ? data
        : Array.isArray(data.recommendations)
          ? data.recommendations
          : [];

      const nextData = {
        ...resultData,
        products: recommendations,
        createdAt: Date.now(),
      };

      saveResultData(nextData);
      setHasUnsavedChanges(false);
      setEditingQuestionId(null);
      setExpandedProductIds({});
      setProductDetails({});
      setLoadingProductDetails({});
      setProductDetailErrors({});
    } catch (error) {
      console.error("Error updating results:", error);
      setUpdateError("Results could not be updated right now.");
    } finally {
      setUpdatingResults(false);
    }
  }

  function renderAnswerEditor(question) {
    const answer = resultData.answers[question.id];

    if (question.type === "price_range") {
      const priceRange = answer ?? getDefaultPriceRange(question);

      return (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold uppercase tracking-wide text-gray-400">
            Min
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-blue-100 bg-white/80 px-3 py-2">
              <span className="font-bold text-blue-500">
                {question.currency ?? "$"}
              </span>

              <input
                type="number"
                min={question.min}
                max={priceRange.max}
                step={question.step}
                value={priceRange.min}
                onChange={(event) =>
                  handlePriceEdit(question, "min", event.target.value)
                }
                className="w-full bg-transparent text-sm font-semibold text-gray-900 outline-none"
              />
            </div>
          </label>

          <label className="text-xs font-bold uppercase tracking-wide text-gray-400">
            Max
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-blue-100 bg-white/80 px-3 py-2">
              <span className="font-bold text-blue-500">
                {question.currency ?? "$"}
              </span>

              <input
                type="number"
                min={priceRange.min}
                max={question.max}
                step={question.step}
                value={priceRange.max}
                onChange={(event) =>
                  handlePriceEdit(question, "max", event.target.value)
                }
                className="w-full bg-transparent text-sm font-semibold text-gray-900 outline-none"
              />
            </div>
          </label>
        </div>
      );
    }

    if (question.type === "custom_text") {
      return (
        <div className="mt-3">
          <textarea
            value={answer ?? ""}
            maxLength={question.max_length ?? 300}
            placeholder={question.placeholder ?? "Type your answer here"}
            onChange={(event) => handleTextEdit(question, event.target.value)}
            className="min-h-24 w-full resize-y rounded-xl border border-blue-100 bg-white/80 px-4 py-3 text-sm font-medium text-gray-900 outline-none transition-all duration-300 placeholder:text-gray-400 focus:border-blue-300"
          />

          <p className="mt-1 text-right text-xs font-semibold text-gray-400">
            {(answer ?? "").length} / {question.max_length ?? 300}
          </p>
        </div>
      );
    }

    return (
      <div className="mt-3 flex flex-wrap gap-2">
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
              onClick={() => handleOptionEdit(question, option)}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all duration-300 ${
                isSelected
                  ? "border-blue-300 bg-blue-50 text-blue-600 shadow-sm"
                  : "border-blue-100 bg-white/75 text-gray-500 hover:border-blue-300 hover:text-blue-500"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    );
  }

  function getProductKey(product) {
    return `${category}-${
      product.id ?? product.product_name ?? product.model ?? product.rank
    }`;
  }

  function toggleBasicProductDetails(product) {
    const productKey = getProductKey(product);

    setExpandedProductIds((previous) => ({
      ...previous,
      [productKey]: !previous[productKey],
    }));
  }

  async function toggleAiProductDetails(product) {
    const productKey = getProductKey(product);
    const isVisible = visibleAiDetailIds[productKey];

    if (isVisible) {
      setVisibleAiDetailIds((previous) => ({
        ...previous,
        [productKey]: false,
      }));

      return;
    }

    setVisibleAiDetailIds((previous) => ({
      ...previous,
      [productKey]: true,
    }));

    if (productDetails[productKey]) {
      return;
    }

    try {
      setLoadingProductDetails((previous) => ({
        ...previous,
        [productKey]: true,
      }));

      setProductDetailErrors((previous) => ({
        ...previous,
        [productKey]: "",
      }));

      const response = await fetch(
        isUniversalSearch
          ? `${API_BASE_URL}/api/universal/details`
          : `${API_BASE_URL}/api/recommendations/${category}/details`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            isUniversalSearch
              ? {
                  category: resultCategoryName,
                  answers: resultData.answers,
                  product,
                }
              : {
                  answers: resultData.answers,
                  product,
                },
          ),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.log("Product details backend error:", errorText);
        throw new Error("Product details request failed");
      }

      const data = await response.json();

      const details = Array.isArray(data.details)
        ? data.details
        : typeof data.details === "string"
          ? [data.details]
          : [];

      setProductDetails((previous) => ({
        ...previous,
        [productKey]: details,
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

  return (
    <main className="min-h-screen bg-[#f6f8fb] text-gray-900">
      <HeaderBar />

      <section className="relative mx-auto max-w-6xl px-4 py-4">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] overflow-hidden">
          <div className="absolute left-1/2 top-0 h-[320px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-300/18 via-blue-300/18 to-violet-300/18 blur-3xl" />
        </div>

        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-blue-500">
            PurchasePilot Results
          </p>

          <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-900 md:text-4xl">
            Your best {resultCategoryName} matches
          </h1>

          <p className="mx-auto mt-2 max-w-2xl text-sm font-medium leading-relaxed text-gray-500">
            Review your answers, edit them, and update your matches.
          </p>
        </div>

        <div className="mt-5 overflow-hidden rounded-[1.25rem] border border-white/70 bg-white/75 shadow-lg shadow-blue-100/40 backdrop-blur-xl">
          <div className="flex flex-col gap-3 border-b border-blue-100/70 bg-white/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-blue-500">
                Your Answers
              </p>

              <h2 className="mt-1 text-lg font-black tracking-tight text-gray-900">
                Product profile
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasUnsavedChanges && (
                <p className="rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-600">
                  Changes not applied
                </p>
              )}

              <button
                type="button"
                onClick={updateResults}
                disabled={!hasUnsavedChanges}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition-all duration-300 ${
                  hasUnsavedChanges
                    ? "bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 text-white shadow-md shadow-blue-300/40 hover:scale-[1.02]"
                    : "cursor-not-allowed bg-gray-100 text-gray-400"
                }`}
              >
                Update Results
              </button>
            </div>
          </div>

          {updateError && (
            <p className="border-b border-red-100 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600">
              {updateError}
            </p>
          )}

          <div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
            {questions.map((question) => {
              const isEditing = editingQuestionId === question.id;
              const answer = answers[question.id];

              return (
                <div
                  key={question.id}
                  className="rounded-xl border border-blue-100 bg-white/70 p-2.5 shadow-sm shadow-blue-100/20"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-blue-500">
                          {getQuestionTypeLabel(question)}
                        </span>
                      </div>

                      <p className="line-clamp-1 text-xs font-bold leading-snug text-gray-900">
                        {question.question}
                      </p>

                      <p className="mt-1 line-clamp-1 text-xs font-medium leading-snug text-gray-500">
                        {formatAnswer(answer, question)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setEditingQuestionId(isEditing ? null : question.id)
                      }
                      className="shrink-0 rounded-lg border border-blue-100 bg-white/80 px-2.5 py-1.5 text-[11px] font-bold text-blue-500 transition-all duration-300 hover:border-blue-300 hover:bg-blue-50"
                    >
                      {isEditing ? "Done" : "Edit"}
                    </button>
                  </div>

                  {isEditing && (
                    <div className="mt-2 border-t border-blue-100/70 pt-2">
                      {renderAnswerEditor(question)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-8 space-y-4">
          {products.map((product, index) => {
            const productNumber = index + 1;
            const productKey = getProductKey(product);
            const productTitle = getProductTitle(product);
            const productPrice = getProductPriceDisplay(product);
            const productDescription = getProductDescription(product);
            const keyFeatures = getProductKeyFeatures(product, category);
            const bestFor = Array.isArray(product.best_for)
              ? product.best_for
              : [];

            const isExpanded = expandedProductIds[productKey];
            const showAiDetails = visibleAiDetailIds[productKey];
            const isLoadingDetails = loadingProductDetails[productKey];
            const details = productDetails[productKey];
            const detailError = productDetailErrors[productKey];

            return (
              <div
                key={productKey}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
              >
                <div>
                  <div className="p-6">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wide text-gray-400">
                          Recommendation #{productNumber}
                        </p>

                        <h2 className="mt-1 text-2xl font-bold tracking-tight text-gray-950">
                          {productTitle}
                        </h2>

                        {product.category && (
                          <p className="mt-1 text-sm font-semibold text-gray-400">
                            {product.category}
                          </p>
                        )}

                        <p className="mt-3 max-w-4xl text-base leading-7 text-gray-500">
                          {productDescription}
                        </p>

                        <div className="mt-5 flex flex-wrap items-center gap-2">
                          {product.rank === 1 && (
                            <span className="rounded-full bg-gray-950 px-3 py-1.5 text-sm font-bold text-white">
                              ✧ Top pick
                            </span>
                          )}

                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700">
                            {product.match_score}% match
                          </span>

                          {product.confidence && (
                            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-bold text-blue-700">
                              {product.confidence} confidence
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-left lg:text-right">
                        <p className="text-3xl font-black tracking-tight text-gray-950">
                          {productPrice}
                        </p>

                        <p className="mt-1 text-xs font-bold uppercase tracking-wide text-gray-400">
                          Estimated price
                        </p>
                      </div>
                    </div>

                    <div className="mt-7 flex flex-col overflow-hidden rounded-xl border border-gray-200 sm:flex-row">
                      <div
                        className="flex flex-1 flex-col justify-center bg-white px-5 py-3 text-sm text-gray-500"
                      >
                        <span className="text-xs font-bold uppercase tracking-wide text-gray-400">
                          Search phrase
                        </span>
                        <span className="mt-1 font-semibold text-gray-950">
                          {product.search_query || productTitle}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleBasicProductDetails(product)}
                        className="flex flex-1 items-center justify-center gap-2 border-t border-gray-200 bg-gray-50 px-5 py-3 text-sm font-bold text-gray-950 transition hover:bg-gray-100 sm:border-l sm:border-t-0"
                      >
                        {isExpanded ? "Hide details" : "View more details"}
                        <span className="text-gray-400">
                          {isExpanded ? "⌃" : "⌄"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-200 bg-white px-6 py-7">
                    <div className="mx-auto max-w-5xl">
                      <p className="text-sm leading-6 text-gray-600">
                        {product.reason}
                      </p>

                      {keyFeatures.length > 0 && (
                        <div className="mt-5">
                          <h3 className="text-base font-bold text-gray-950">
                            Key Features
                          </h3>

                          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-gray-600">
                            {keyFeatures.map((feature, index) => (
                              <li key={`${productKey}-feature-${index}`}>
                                {feature}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {bestFor.length > 0 && (
                        <div className="mt-5">
                          <h3 className="text-base font-bold text-gray-950">
                            Best For
                          </h3>

                          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-gray-600">
                            {bestFor.map((useCase, index) => (
                              <li key={`${productKey}-best-for-${index}`}>
                                {useCase}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {product.tradeoff && (
                        <div className="mt-5">
                          <h3 className="text-base font-bold text-gray-950">
                            Tradeoff
                          </h3>

                          <p className="mt-2 text-sm leading-6 text-gray-600">
                            {product.tradeoff}
                          </p>
                        </div>
                      )}

                      <p className="mt-6 text-sm leading-6 text-gray-500">
                        Get a deeper explanation of why this product was
                        recommended, what to double-check, and how well it fits
                        your answers.
                      </p>

                      <button
                        type="button"
                        onClick={() => toggleAiProductDetails(product)}
                        disabled={isLoadingDetails}
                        className="mt-3 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-950 transition hover:bg-gray-50 disabled:cursor-wait disabled:opacity-70"
                      >
                        {isLoadingDetails
                          ? "Loading..."
                          : showAiDetails
                            ? "Hide More Info"
                            : "More Info"}
                      </button>

                      {showAiDetails && (
                        <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-5">
                          {isLoadingDetails && (
                            <div className="flex items-center gap-3 text-sm font-semibold text-gray-600">
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
                              Loading AI explanation...
                            </div>
                          )}

                          {detailError && (
                            <p className="text-sm font-semibold text-red-500">
                              {detailError}
                            </p>
                          )}

                          {!isLoadingDetails && !detailError && details && (
                            <div className="space-y-4">
                              {details.map((paragraph, index) => (
                                <p
                                  key={`${productKey}-detail-${index}`}
                                  className="text-sm leading-6 text-gray-700"
                                >
                                  {paragraph}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
