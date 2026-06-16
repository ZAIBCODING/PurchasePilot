import json
import math
import os
import re
from typing import Any, Dict, List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from pydantic import BaseModel, ConfigDict, Field
from dotenv import load_dotenv


from data.database import Keyboards, Mice, Monitors
from data.questions import laptop_questions, keyboard_questions, mouse_questions, monitor_questions
from product_db import (
    get_laptop_rows,
    get_review_listings,
    import_retailer_listing,
)


load_dotenv()
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-5.4-nano")
USE_MOCK_PRODUCTS = os.getenv("USE_MOCK_PRODUCTS", "true").lower() == "true"

RESTRICTED_TERMS = [
    "gun",
    "guns",
    "firearm",
    "firearms",
    "ammo",
    "ammunition",
    "rifle",
    "pistol",
    "knife",
    "knives",
    "switchblade",
    "taser",
    "pepper spray",
    "mace",
    "brass knuckles",
    "fireworks",
    "explosive",
    "explosives",
    "weed",
    "marijuana",
    "thc",
    "cbd",
    "cocaine",
    "nicotine",
    "vape",
    "vapes",
    "cigarette",
    "cigarettes",
    "alcohol",
    "beer",
    "wine",
    "liquor",
    "casino",
    "gambling",
    "betting",
    "porn",
    "sex toy",
    "adult toy",
]

app = FastAPI(title="PurchasePilot API")

#seed_sample_laptops() s


def get_openai_client():
    return OpenAI()


origins = [
    "http://localhost:3000",  # Default for React/Vue
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,       # Or ["*"] to allow all (not recommended for production)
    allow_credentials=True,
    allow_methods=["*"],         # Allow all methods (GET, POST, etc.)
    allow_headers=["*"],         # Allow all headers
)

def is_restricted_query(query: str) -> bool:
    normalized_query = query.lower()

    return any(term in normalized_query for term in RESTRICTED_TERMS)


def block_if_restricted(query: str) -> None:
    if is_restricted_query(query):
        raise HTTPException(
            status_code=400,
            detail="PurchasePilot cannot help search for this type of product.",
        )


# ------------------------------------------------------------
# Pydantic models
# ------------------------------------------------------------

class Question(BaseModel):
    id: str
    question: str
    type: str = Field(
        description="single_choice, multi_choice, price_range, or custom_text",
    )
    options: Optional[List[str]] = None

    min: Optional[int] = None
    max: Optional[int] = None
    step: Optional[int] = None
    default_min: Optional[int] = None
    default_max: Optional[int] = None
    currency: Optional[str] = None

    label: Optional[str] = None
    placeholder: Optional[str] = None
    max_length: Optional[int] = None


class SearchHints(BaseModel):
    amazon_queries: List[str] = []
    must_have_keywords: List[str] = []
    nice_to_have_keywords: List[str] = []
    avoid_keywords: List[str] = []
    price_min: Optional[float] = None
    price_max: Optional[float] = None


class UnderstandRequest(BaseModel):
    query: str


class UnderstandResponse(BaseModel):
    normalized_search: str
    category_slug: str
    category_name: str
    description: str
    questions: List[Question]
    search_hints: SearchHints


class UniversalRecommendRequest(BaseModel):
    query: str
    intent: UnderstandResponse
    answers: Dict[str, Any]


class ProductCandidate(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    title: str
    brand: Optional[str] = None
    model: Optional[str] = None
    price: Optional[float] = None
    currency: str = "CAD"
    rating: Optional[float] = None
    review_count: Optional[int] = None
    image: Optional[str] = None
    url: Optional[str] = None
    affiliate_url: Optional[str] = None


class ProductDetailsRequest(BaseModel):
    category: str
    answers: Dict[str, Any]
    product: Dict[str, Any]


# ------------------------------------------------------------
# OpenAI helper functions
# ------------------------------------------------------------

def extract_json(text: str) -> Dict[str, Any]:
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    match = re.search(r"\{.*\}", text, re.DOTALL)

    if not match:
        raise ValueError("No JSON object found in OpenAI response.")

    return json.loads(match.group(0))


def call_openai_json(instructions: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    response = get_openai_client().responses.create(
        model=OPENAI_MODEL,
        instructions=instructions,
        input=json.dumps(payload),
    )

    return extract_json(response.output_text)


# ------------------------------------------------------------
# Step 1: Understand user search and generate questions
# ------------------------------------------------------------

UNDERSTAND_SEARCH_INSTRUCTIONS = """
You are PurchasePilot, a shopping search assistant.

You receive a user's product search query.

Your job:
1. Understand what product the user is probably looking for.
2. Normalize the search into a clear shopping search phrase.
3. Create a product category slug.
4. Create helpful questions the user should answer before recommendations.
5. Suggest Amazon search hints.

Rules:
- Only create questions for normal consumer shopping products.
- Do not help with restricted, dangerous, adult, illegal, medical, gambling, weapon, drug, alcohol, or nicotine products.
- Questions should be useful for ranking products.
- Use 4 to 8 questions.
- Always include a price_range question when it makes sense.
- Use these question types only:
  - single_choice
  - multi_choice
  - price_range
  - custom_text
- For single_choice and multi_choice questions, include options.
- Keep options short and clear.
- Use snake_case ids.
- Return only valid JSON.
- Do not include markdown or commentary.

Return this exact structure:
{
  "normalized_search": "clear shopping search phrase",
  "category_slug": "short_slug",
  "category_name": "Human readable category name",
  "description": "One short sentence describing what the user is looking for.",
  "questions": [
    {
      "id": "main_use",
      "question": "What will you mostly use it for?",
      "type": "multi_choice",
      "options": ["Option 1", "Option 2", "No preference"]
    }
  ],
  "search_hints": {
    "amazon_queries": ["query 1", "query 2"],
    "must_have_keywords": [],
    "nice_to_have_keywords": [],
    "avoid_keywords": [],
    "price_min": null,
    "price_max": null
  }
}
"""


@app.post("/api/universal/understand", response_model=UnderstandResponse)
def understand_search(request: UnderstandRequest):
    query = request.query.strip()

    if not query:
        raise HTTPException(status_code=400, detail="Search query is required.")

    block_if_restricted(query)

    ai_result = call_openai_json(
        UNDERSTAND_SEARCH_INSTRUCTIONS,
        {
            "query": query,
        },
    )

    return ai_result


# ------------------------------------------------------------
# Step 2: Convert answers into Amazon search strategy
# ------------------------------------------------------------

SEARCH_STRATEGY_INSTRUCTIONS = """
You are PurchasePilot, a shopping search strategist.

You receive:
1. The original user search.
2. The interpreted search intent.
3. The user's answers.

Your job:
Create practical Amazon search queries and ranking filters.

Rules:
- Do not invent final product recommendations.
- Do not name specific products unless the user clearly asked for a specific product.
- Focus on search phrases, keywords, price range, and ranking preferences.
- Return only valid JSON.
- Do not include markdown or extra commentary.

Return this exact structure:
{
  "amazon_queries": ["query 1", "query 2", "query 3"],
  "must_have_keywords": [],
  "nice_to_have_keywords": [],
  "avoid_keywords": [],
  "price_min": null,
  "price_max": null,
  "ranking_notes": "Short explanation of what matters most."
}
"""


def build_search_strategy(
    query: str,
    intent: Dict[str, Any],
    answers: Dict[str, Any],
) -> Dict[str, Any]:
    result = call_openai_json(
        SEARCH_STRATEGY_INSTRUCTIONS,
        {
            "query": query,
            "intent": intent,
            "answers": answers,
        },
    )

    return {
        "amazon_queries": result.get("amazon_queries", []),
        "must_have_keywords": result.get("must_have_keywords", []),
        "nice_to_have_keywords": result.get("nice_to_have_keywords", []),
        "avoid_keywords": result.get("avoid_keywords", []),
        "price_min": result.get("price_min"),
        "price_max": result.get("price_max"),
        "ranking_notes": result.get("ranking_notes", ""),
    }


# ------------------------------------------------------------
# Amazon product search placeholder
# ------------------------------------------------------------

def mock_amazon_products(query: str) -> List[Dict[str, Any]]:
    clean_query = query.title()

    return [
        {
            "id": f"mock-{i}",
            "title": f"{clean_query} Option {i}",
            "brand": "SampleBrand",
            "model": f"Model {i}",
            "price": 49.99 + i * 15,
            "currency": "CAD",
            "rating": round(4.1 + (i % 5) * 0.15, 1),
            "review_count": 250 * i,
            "image": "/placeholder-product.png",
            "url": "#",
            "affiliate_url": "#",
            "description": f"A sample product result for {query}.",
            "features": [
                "Popular choice",
                "Good value",
                "Well reviewed",
            ],
        }
        for i in range(1, 41)
    ]


def search_amazon_products(
    query: str,
    price_min: Optional[float] = None,
    price_max: Optional[float] = None,
) -> List[Dict[str, Any]]:
    """
    Replace this function later with your real Amazon data source.

    Expected returned product shape:
    {
      "id": "amazon item id",
      "title": "Product title",
      "brand": "Brand",
      "model": "Model",
      "price": 99.99,
      "currency": "CAD",
      "rating": 4.6,
      "review_count": 12000,
      "image": "https://...",
      "url": "https://...",
      "affiliate_url": "https://...",
      "description": "Short product description",
      "features": ["Feature 1", "Feature 2"]
    }
    """

    if USE_MOCK_PRODUCTS:
        return mock_amazon_products(query)

    return []


def search_products_from_strategy(strategy: Dict[str, Any]) -> List[Dict[str, Any]]:
    products_by_id = {}

    amazon_queries = strategy.get("amazon_queries") or []

    for query in amazon_queries[:4]:
        results = search_amazon_products(
            query=query,
            price_min=strategy.get("price_min"),
            price_max=strategy.get("price_max"),
        )

        for product in results:
            product_id = str(
                product.get("id")
                or product.get("url")
                or product.get("title")
            )

            if product_id not in products_by_id:
                products_by_id[product_id] = product

    return list(products_by_id.values())


# ------------------------------------------------------------
# Local product scoring before OpenAI ranking
# ------------------------------------------------------------

def normalize_text(value: Any) -> str:
    if value is None:
        return ""

    if isinstance(value, list):
        return " ".join(str(item) for item in value).lower()

    if isinstance(value, dict):
        return json.dumps(value).lower()

    return str(value).lower()


def keyword_score(product: Dict[str, Any], keywords: List[str]) -> float:
    if not keywords:
        return 0

    product_text = " ".join(
        [
            normalize_text(product.get("title")),
            normalize_text(product.get("brand")),
            normalize_text(product.get("model")),
            normalize_text(product.get("description")),
            normalize_text(product.get("features")),
        ]
    )

    matches = 0

    for keyword in keywords:
        if keyword.lower() in product_text:
            matches += 1

    return min(matches / max(len(keywords), 1), 1)


def has_avoid_keyword(product: Dict[str, Any], avoid_keywords: List[str]) -> bool:
    if not avoid_keywords:
        return False

    product_text = " ".join(
        [
            normalize_text(product.get("title")),
            normalize_text(product.get("description")),
            normalize_text(product.get("features")),
        ]
    )

    return any(keyword.lower() in product_text for keyword in avoid_keywords)


def product_search_price_score(
    product: Dict[str, Any],
    price_min: Optional[float],
    price_max: Optional[float],
) -> float:
    price = product.get("price")

    if price is None:
        return 0.4

    try:
        price = float(price)
    except ValueError:
        return 0.4

    if price_min is not None and price < float(price_min):
        return 0.7

    if price_max is not None and price > float(price_max):
        return 0.2

    return 1.0


def review_score(product: Dict[str, Any]) -> float:
    review_count = product.get("review_count") or 0

    try:
        review_count = int(review_count)
    except ValueError:
        review_count = 0

    return min(math.log10(review_count + 1) / 5, 1)


def rating_score(product: Dict[str, Any]) -> float:
    rating = product.get("rating")

    if rating is None:
        return 0.5

    try:
        rating = float(rating)
    except ValueError:
        return 0.5

    return min(max(rating / 5, 0), 1)


def local_score_product(
    product: Dict[str, Any],
    strategy: Dict[str, Any],
) -> float:
    must_have_keywords = strategy.get("must_have_keywords", [])
    nice_to_have_keywords = strategy.get("nice_to_have_keywords", [])
    avoid_keywords = strategy.get("avoid_keywords", [])

    if has_avoid_keyword(product, avoid_keywords):
        return -100

    score = 0
    score += rating_score(product) * 30
    score += review_score(product) * 25
    score += product_search_price_score(
        product,
        strategy.get("price_min"),
        strategy.get("price_max"),
    ) * 20
    score += keyword_score(product, must_have_keywords) * 15
    score += keyword_score(product, nice_to_have_keywords) * 10

    return round(score, 2)


def get_best_local_candidates(
    products: List[Dict[str, Any]],
    strategy: Dict[str, Any],
    limit: int = 30,
) -> List[Dict[str, Any]]:
    scored_products = []

    for product in products:
        score = local_score_product(product, strategy)

        if score < 0:
            continue

        scored_products.append(
            {
                **product,
                "local_score": score,
            }
        )

    scored_products.sort(
        key=lambda item: item.get("local_score", 0),
        reverse=True,
    )

    return scored_products[:limit]


# ------------------------------------------------------------
# Step 3: Ask OpenAI to pick top 5 from real products
# ------------------------------------------------------------

RANK_PRODUCTS_INSTRUCTIONS = """
You are PurchasePilot, a product recommendation assistant.

You receive:
1. The user's original search.
2. The interpreted product intent.
3. The user's answers.
4. A list of real product candidates from a shopping source.

Your job:
Pick the best 5 products from the provided candidates.

Rules:
- Only choose from the provided products.
- Do not invent products.
- Consider the user's answers, product title, specs, price, rating, review count, and local_score.
- Prefer products with strong fit, good ratings, enough reviews, and reasonable price.
- Return exactly 5 recommendations if 5 good products are available.
- Keep reasons concise.
- Return only valid JSON.
- Do not include markdown or extra commentary.

Return this exact structure:
{
  "recommendations": [
    {
      "product_id": "candidate product id",
      "rank": 1,
      "match_score": 95,
      "reason": "Why this product fits the user.",
      "tradeoff": "A realistic limitation or thing to double-check."
    }
  ]
}
"""


def rank_products_with_openai(
    query: str,
    intent: Dict[str, Any],
    answers: Dict[str, Any],
    candidates: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    simplified_candidates = []

    for product in candidates:
        simplified_candidates.append(
            {
                "id": product.get("id"),
                "title": product.get("title"),
                "brand": product.get("brand"),
                "model": product.get("model"),
                "price": product.get("price"),
                "currency": product.get("currency"),
                "rating": product.get("rating"),
                "review_count": product.get("review_count"),
                "description": product.get("description"),
                "features": product.get("features"),
                "local_score": product.get("local_score"),
            }
        )

    ai_result = call_openai_json(
        RANK_PRODUCTS_INSTRUCTIONS,
        {
            "query": query,
            "intent": intent,
            "answers": answers,
            "candidates": simplified_candidates,
        },
    )

    recommendations = ai_result.get("recommendations", [])
    candidate_map = {str(product.get("id")): product for product in candidates}

    final_recommendations = []

    for recommendation in recommendations:
        product_id = str(recommendation.get("product_id"))
        product = candidate_map.get(product_id)

        if not product:
            continue

        final_recommendations.append(
            {
                **product,
                "rank": recommendation.get("rank"),
                "match_score": recommendation.get("match_score"),
                "reason": recommendation.get("reason"),
                "tradeoff": recommendation.get("tradeoff"),
            }
        )

    final_recommendations.sort(key=lambda item: item.get("rank", 999))

    return final_recommendations[:5]


AI_PRODUCT_RECOMMENDATIONS_INSTRUCTIONS = """
You are PurchasePilot, a pure AI product recommendation assistant.

You will receive:
1. The user's original product search query.
2. The interpreted search intent.
3. The user's answers to preference questions.

Your job:
Recommend exactly 5 real, normal consumer products that fit the user's search and answers.

Rules:
- Do not use retailer listings, Amazon data, APIs, mock products, or candidate products.
- Use your general product knowledge.
- Recommend specific real products when possible.
- If exact current pricing is uncertain, provide a realistic estimated price range in CAD.
- Do not include purchase links.
- Do not invent unsupported certainty. Use confidence: "High", "Medium", or "Low".
- Match scores must be integers from 0 to 100.
- Return only valid JSON.
- Do not include markdown.
- Do not include extra commentary.

Return this exact structure:
{
  "recommendations": [
    {
      "rank": 1,
      "brand": "Brand",
      "model": "Model",
      "product_name": "Full product name",
      "category": "Category",
      "estimated_price_range": "$50-$90 CAD",
      "match_score": 92,
      "confidence": "High",
      "key_features": ["Feature 1", "Feature 2", "Feature 3"],
      "best_for": ["Use case 1", "Use case 2"],
      "reason": "Why this fits the user.",
      "tradeoff": "What to double-check.",
      "search_query": "Product search phrase"
    }
  ]
}
"""


def get_ai_universal_recommendations(
    query: str,
    intent: Dict[str, Any],
    answers: Dict[str, Any],
) -> List[Dict[str, Any]]:
    ai_result = call_openai_json(
        AI_PRODUCT_RECOMMENDATIONS_INSTRUCTIONS,
        {
            "query": query,
            "intent": intent,
            "answers": answers,
        },
    )

    recommendations = ai_result.get("recommendations", [])

    if not isinstance(recommendations, list):
        return []

    cleaned_recommendations = []

    for index, recommendation in enumerate(recommendations[:5], start=1):
        if not isinstance(recommendation, dict):
            continue

        cleaned_recommendations.append(
            {
                "rank": recommendation.get("rank") or index,
                "brand": recommendation.get("brand") or "",
                "model": recommendation.get("model") or "",
                "product_name": recommendation.get("product_name")
                or "Recommended product",
                "category": recommendation.get("category")
                or intent.get("category_name")
                or "Product",
                "estimated_price_range": recommendation.get(
                    "estimated_price_range",
                )
                or "Price varies",
                "match_score": recommendation.get("match_score") or 0,
                "confidence": recommendation.get("confidence") or "Medium",
                "key_features": recommendation.get("key_features") or [],
                "best_for": recommendation.get("best_for") or [],
                "reason": recommendation.get("reason") or "",
                "tradeoff": recommendation.get("tradeoff") or "",
                "search_query": recommendation.get("search_query")
                or recommendation.get("product_name")
                or query,
            }
        )

    return cleaned_recommendations


@app.post("/api/universal/recommendations")
def universal_recommendations(request: UniversalRecommendRequest):
    query = request.query.strip()

    if not query:
        raise HTTPException(status_code=400, detail="Search query is required.")

    block_if_restricted(query)

    intent = request.intent.model_dump()
    answers = request.answers

    recommendations = get_ai_universal_recommendations(
        query=query,
        intent=intent,
        answers=answers,
    )

    return {
        "query": query,
        "intent": intent,
        "answers": answers,
        "recommendations": recommendations,
    }


# ------------------------------------------------------------
# More AI details for one selected product
# ------------------------------------------------------------

PRODUCT_DETAILS_INSTRUCTIONS = """
You are PurchasePilot, a product recommendation assistant.

You will receive:
1. A product category.
2. A user's answers to preference questions.
3. One recommended product.

Write a thorough but concise explanation of why this specific product was recommended.

Rules:
- Only discuss the provided product.
- Use the user's answers and the product specs.
- Explain strengths, fit, and important tradeoffs.
- Return exactly 2 or 3 paragraphs.
- Each paragraph should be 3 to 5 sentences.
- Paragraph 1 should explain the main reason this product matches the user.
- Paragraph 2 should explain important specs, strengths, and use cases.
- Paragraph 3 should explain tradeoffs, missing requirements, or things the user should double-check.
- Keep the total response between 1200 and 2000 characters.
- Return only valid JSON.
- Do not include markdown.
- Do not include extra commentary.

Return this exact structure:
{
  "details": [
    "First paragraph here.",
    "Second paragraph here.",
    "Third paragraph here."
  ]
}
"""


@app.post("/api/universal/details")
def universal_product_details(request: ProductDetailsRequest):
    category = request.category.strip()

    if not category:
        raise HTTPException(status_code=400, detail="Category is required.")

    ai_result = call_openai_json(
        PRODUCT_DETAILS_INSTRUCTIONS,
        {
            "category": category,
            "answers": request.answers,
            "product": request.product,
        },
    )

    details = ai_result.get("details", [])

    if isinstance(details, str):
        details = [details]

    return {
        "details": details,
    }


@app.post("/api/recommendations/{category}/details")
def product_details_compatibility(category: str, payload: Dict[str, Any]):
    ai_result = call_openai_json(
        PRODUCT_DETAILS_INSTRUCTIONS,
        {
            "category": category,
            "answers": payload.get("answers", {}),
            "product": payload.get("product", {}),
        },
    )

    details = ai_result.get("details", [])

    if isinstance(details, str):
        details = [details]

    return {
        "details": details,
    }


@app.get("/")
def root():
    return {
        "message": "PurchasePilot backend is running properly!.",
    }

# Testing
@app.get("/")
def read_root():
    return {"message": "Hello World!"}

# Device Data
@app.get("/api/laptops")
def get_laptops():
    return get_laptop_rows()

@app.get("/api/keyboards")
def get_keyboards():
    return Keyboards

@app.get("/api/mice")
def get_mice():
    return Mice

@app.get("/api/monitors")
def get_monitors():
    return Monitors

@app.post("/api/listings/import")
def import_listing(data: dict):
    return import_retailer_listing(data)

@app.get("/api/listings/review")
def review_listings():
    return get_review_listings()

# Questions
@app.get("/api/questions/laptops")
def get_laptop_questions():
    return laptop_questions

@app.get("/api/questions/keyboards")
def get_keyboard_questions():
    return keyboard_questions

@app.get("/api/questions/mice")
def get_mouse_questions():
    return mouse_questions

@app.get("/api/questions/monitors")
def get_monitor_questions():
    return monitor_questions

SUPPORTED_CATEGORIES = {"laptops", "keyboards", "mice", "monitors"}
MAX_RECOMMENDATIONS = 5


def price_range_from_answers(answers):
    price_range = answers.get("price_range", {})

    if not isinstance(price_range, dict):
        return 0, float("inf")

    min_price = price_range.get("min", 0)
    max_price = price_range.get("max", float("inf"))

    return min_price, max_price


def normalized(value):
    return str(value or "").strip().lower()


def answer_values(value):
    if isinstance(value, list):
        return [
            item for item in value
            if normalized(item) not in {"", "no preference", "not sure", "either is fine"}
        ]
    if is_no_preference(value):
        return []
    return [value]


def is_no_preference(value):
    if isinstance(value, list):
        return not [
            item for item in value
            if normalized(item) not in {"", "no preference", "not sure", "either is fine"}
        ]

    return normalized(value) in {
        "",
        "no preference",
        "not sure",
        "either is fine",
    }


def answer_includes(value, option):
    return normalized(option) in {normalized(item) for item in answer_values(value)}


def price_matches(product, min_price, max_price):
    price = product.get("price")
    return price is not None and min_price <= price <= max_price


def price_score(product, min_price, max_price):
    price = product.get("price")
    if price is None:
        return 0

    if min_price <= price <= max_price:
        return 30

    price_distance = min(abs(price - min_price), abs(price - max_price))
    return max(0, 30 - price_distance / 25)


def brand_matches(product, brand_preference):
    wanted_brands = answer_values(brand_preference)
    if not wanted_brands:
        return True

    product_brand = normalized(product.get("brand"))
    return any(
        normalized(brand) == product_brand
        or normalized(brand) in product_brand
        or product_brand in normalized(brand)
        for brand in wanted_brands
    )


def use_case_score(product, selected_uses):
    uses = {normalized(use_case) for use_case in product.get("use_case", [])}
    score = 0

    for selected_use in answer_values(selected_uses):
        wanted_use = normalized(selected_use)
        if wanted_use in uses:
            score += 8
        elif wanted_use == "business/office work" and "office" in " ".join(uses):
            score += 8
        elif wanted_use == "general everyday use" and "general use" in uses:
            score += 8
        elif wanted_use == "typing/writing" and "typing" in uses:
            score += 8
        elif wanted_use == "design/productivity" and "productivity" in uses:
            score += 8

    return min(score, 16)

def screen_score(laptop_screen, wanted_screen):
    if wanted_screen == 0:
        return 20
    if wanted_screen == 13 and 13 <= laptop_screen <= 14:
        return 20
    if wanted_screen == 15 and 15 <= laptop_screen <= 16:
        return 20
    if wanted_screen == 17 and laptop_screen >= 17:
        return 20

    return max(0, 20 - abs(laptop_screen - wanted_screen) * 5)

def fallback_laptop_score(laptop, wanted_storage, wanted_screen, wanted_ram, wanted_os, min_price, max_price):
    score = price_score(laptop, min_price, max_price)

    if laptop["storage"] >= wanted_storage:
        score += 20

    if laptop["ram"] >= wanted_ram:
        score += 20

    score += screen_score(laptop["screen_size"], wanted_screen)

    if wanted_os == "No preference" or laptop["operating_system"] == wanted_os:
        score += 25

    return score


def get_category_products(category):
    if category == "laptops":
        return get_laptop_rows()
    if category == "keyboards":
        return Keyboards
    if category == "mice":
        return Mice
    if category == "monitors":
        return Monitors

    raise HTTPException(status_code=404, detail="Unsupported recommendation category")


def laptop_filter_context(answers):
    storage_map = {
        "256GB is fine": 256,
        "512GB preferred": 512,
        "1TB or more": 1000,
        "Not sure": 0,
    }
    screen_map = {
        "13-14 inch": 13,
        "15-16 inch": 15,
        "17 inch or larger": 17,
        "No preference": 0,
    }
    ram_map = {
        "8GB is fine": 8,
        "16GB preferred": 16,
        "32GB or more": 32,
        "Not sure": 0,
    }

    return {
        "wanted_storage": storage_map.get(answers.get("storage_preference"), 0),
        "wanted_screen": screen_map.get(answers.get("screen_size"), 0),
        "wanted_ram": ram_map.get(answers.get("ram_preference"), 0),
        "wanted_os": answers.get("operating_system", "No preference"),
    }


def matches_laptop_filters(product, answers, min_price, max_price):
    context = laptop_filter_context(answers)

    if not price_matches(product, min_price, max_price):
        return False
    if not brand_matches(product, answers.get("brand_preference")):
        return False
    if product.get("storage", 0) < context["wanted_storage"]:
        return False
    if product.get("screen_size", 0) < context["wanted_screen"]:
        return False
    if product.get("ram", 0) < context["wanted_ram"]:
        return False

    wanted_os = context["wanted_os"]
    return wanted_os == "No preference" or product.get("operating_system") == wanted_os


def score_laptop(product, answers, min_price, max_price):
    context = laptop_filter_context(answers)
    score = fallback_laptop_score(
        product,
        context["wanted_storage"],
        context["wanted_screen"],
        context["wanted_ram"],
        context["wanted_os"],
        min_price,
        max_price,
    )
    score += use_case_score(product, answers.get("main_use"))

    if brand_matches(product, answers.get("brand_preference")):
        score += 8

    return score


def matches_keyboard_filters(product, answers, min_price, max_price):
    if not price_matches(product, min_price, max_price):
        return False
    if not brand_matches(product, answers.get("brand_preference")):
        return False

    keyboard_type = answers.get("keyboard_type")
    if not is_no_preference(keyboard_type) and product.get("keyboard_type") != normalized(keyboard_type):
        return False

    layout = answers.get("layout")
    if not is_no_preference(layout) and product.get("layout") != layout.lower():
        return False

    connection = answers.get("connection")
    if not is_no_preference(connection) and product.get("connection") != normalized(connection):
        return False

    rgb = answers.get("rgb")
    if rgb == "Yes" and product.get("rgb") is not True:
        return False
    if rgb == "No" and product.get("rgb") is not False:
        return False

    return True


def score_keyboard(product, answers, min_price, max_price):
    score = price_score(product, min_price, max_price)
    score += use_case_score(product, answers.get("main_use"))

    if matches_keyboard_filters(product, answers, min_price, max_price):
        score += 50

    switch_preference = answers.get("switch_preference")
    switch_type = product.get("switch_type", "")
    keyboard_type = product.get("keyboard_type", "")
    if switch_preference == "Quiet and smooth" and switch_type in {"red", "scissor", "membrane"}:
        score += 15
    if switch_preference == "Clicky and tactile" and switch_type in {"brown", "green"}:
        score += 15
    if switch_preference == "Soft and simple" and keyboard_type in {"membrane", "low-profile"}:
        score += 15

    if answers.get("portability") == "Very important" and product.get("layout") in {"75%", "60%", "tenkeyless"}:
        score += 10

    if answer_includes(answers.get("keyboard_features"), "RGB lighting") and product.get("rgb") is True:
        score += 8
    if answer_includes(answers.get("keyboard_features"), "Number pad") and product.get("layout") == "full-size":
        score += 8
    if answer_includes(answers.get("keyboard_features"), "Backlit keys") and product.get("rgb") is True:
        score += 6

    return score


def matches_mouse_filters(product, answers, min_price, max_price):
    if not price_matches(product, min_price, max_price):
        return False
    if not brand_matches(product, answers.get("brand_preference")):
        return False

    mouse_type = answers.get("mouse_type")
    if not is_no_preference(mouse_type):
        wanted_type = normalized(mouse_type).replace(" mouse", "")
        if product.get("mouse_type") != wanted_type:
            return False

    connection = answers.get("connection")
    if not is_no_preference(connection) and product.get("connection") != normalized(connection):
        return False

    hand_size = answers.get("hand_size")
    if not is_no_preference(hand_size) and normalized(hand_size) not in product.get("hand_size", []):
        return False

    grip_style = answers.get("grip_style")
    if not is_no_preference(grip_style):
        wanted_grip = normalized(grip_style).replace(" grip", "")
        if wanted_grip not in product.get("grip_style", []):
            return False

    rgb = answers.get("rgb")
    if rgb == "Yes" and product.get("rgb") is not True:
        return False
    if rgb == "No" and product.get("rgb") is not False:
        return False

    return True


def score_mouse(product, answers, min_price, max_price):
    score = price_score(product, min_price, max_price)
    score += use_case_score(product, answers.get("main_use"))

    if matches_mouse_filters(product, answers, min_price, max_price):
        score += 50

    weight_preference = answers.get("weight_preference")
    weight_text = product.get("weight", "")
    weight_match = "".join(character for character in weight_text if character.isdigit())
    weight = int(weight_match) if weight_match else None
    if weight is not None:
        if weight_preference == "Lightweight" and weight <= 75:
            score += 15
        if weight_preference == "Medium weight" and 76 <= weight <= 110:
            score += 15
        if weight_preference == "Heavy/solid feel" and weight > 110:
            score += 15

    if answers.get("gaming") in {"Moderate gaming", "Competitive gaming"} and "gaming" in product.get("use_case", []):
        score += 10

    if answer_includes(answers.get("mouse_features"), "Adjustable DPI") and product.get("sensor"):
        score += 6
    if answer_includes(answers.get("mouse_features"), "Extra side buttons") and product.get("mouse_type") in {"gaming", "productivity"}:
        score += 6

    return score


def monitor_filter_context(answers):
    screen_map = {
        "24 inch": 24,
        "27 inch": 27,
        "32 inch": 32,
        "34 inch ultrawide": 34,
        "No preference": 0,
    }
    resolution_map = {
        "1080p is fine": "1080p",
        "1440p preferred": "1440p",
        "4K preferred": "4k",
        "Ultrawide resolution preferred": "ultrawide",
        "No preference": "",
    }
    refresh_map = {
        "60Hz is fine": 60,
        "100Hz or higher preferred": 100,
        "144Hz or higher for gaming": 144,
        "240Hz or higher for competitive gaming": 240,
        "No preference": 0,
    }

    return {
        "screen_size": screen_map.get(answers.get("screen_size"), 0),
        "resolution": resolution_map.get(answers.get("resolution_preference"), ""),
        "refresh_rate": refresh_map.get(answers.get("refresh_rate_preference"), 0),
    }


def monitor_resolution_matches(product, wanted_resolution):
    if not wanted_resolution:
        return True

    resolution_tier = normalized(product.get("resolution_tier"))
    resolution = normalized(product.get("resolution"))

    if wanted_resolution == "1080p":
        return True
    if wanted_resolution == "1440p":
        return resolution_tier in {"1440p", "4k", "ultrawide"} or resolution in {"2560x1440", "3840x2160", "3440x1440"}
    if wanted_resolution == "4k":
        return resolution_tier == "4k" or resolution == "3840x2160"
    if wanted_resolution == "ultrawide":
        return product.get("ultrawide") is True

    return True


def monitor_has_connection(product, wanted_connection):
    if is_no_preference(wanted_connection):
        return True

    connections = [normalized(connection) for connection in product.get("connectivity", [])]
    wanted_connections = answer_values(wanted_connection)

    for connection in wanted_connections:
        if connection == "HDMI is enough" and "hdmi" not in connections:
            return False
        if connection == "DisplayPort preferred" and "displayport" not in connections:
            return False
        if connection == "USB-C preferred" and product.get("usb_c") is not True:
            return False
        if connection == "USB-C with laptop charging preferred" and product.get("usb_c_charging") is not True:
            return False

    return True


def monitor_adjustability_matches(product, wanted_adjustability):
    if is_no_preference(wanted_adjustability) or wanted_adjustability != "Very important":
        return True

    adjustability = normalized(product.get("adjustability"))
    return "height" in adjustability or "adjustable" in adjustability


def monitor_curve_matches(product, wanted_curve):
    if is_no_preference(wanted_curve):
        return True
    if wanted_curve == "Yes":
        return product.get("curved") is True
    if wanted_curve == "No":
        return product.get("curved") is False
    if wanted_curve == "Only if it is ultrawide":
        return product.get("curved") is False or product.get("ultrawide") is True

    return True


def matches_monitor_filters(product, answers, min_price, max_price):
    if not price_matches(product, min_price, max_price):
        return False

    context = monitor_filter_context(answers)

    if not brand_matches(product, answers.get("brand_preference")):
        return False

    if context["screen_size"] and product.get("screen_size") != context["screen_size"]:
        return False

    if not monitor_resolution_matches(product, context["resolution"]):
        return False

    if product.get("refresh_rate", 0) < context["refresh_rate"]:
        return False

    panel_type = answers.get("panel_type_preference")
    if not is_no_preference(panel_type):
        wanted_panel = normalized(panel_type).replace(" preferred", "")
        if normalized(product.get("panel_type")) != wanted_panel:
            return False

    if not monitor_curve_matches(product, answers.get("curved_screen")):
        return False

    if not monitor_has_connection(product, answers.get("connectivity")):
        return False

    return monitor_adjustability_matches(product, answers.get("adjustability"))


def score_monitor(product, answers, min_price, max_price):
    score = price_score(product, min_price, max_price)
    context = monitor_filter_context(answers)

    if matches_monitor_filters(product, answers, min_price, max_price):
        score += 45
    score += use_case_score(product, answers.get("main_use"))

    if context["screen_size"]:
        score += max(0, 15 - abs(product.get("screen_size", 0) - context["screen_size"]) * 5)

    if monitor_resolution_matches(product, context["resolution"]):
        score += 15

    if context["refresh_rate"] and product.get("refresh_rate", 0) >= context["refresh_rate"]:
        score += 15

    panel_type = answers.get("panel_type_preference")
    if not is_no_preference(panel_type):
        wanted_panel = normalized(panel_type).replace(" preferred", "")
        if normalized(product.get("panel_type")) == wanted_panel:
            score += 10

    display_priority = answers.get("display_priority")
    if display_priority == "Smooth motion for gaming" and product.get("refresh_rate", 0) >= 144:
        score += 12
    if display_priority == "Accurate colors for creative work" and product.get("panel_type") in {"IPS", "OLED"}:
        score += 12
    if display_priority == "Sharp text and productivity" and normalized(product.get("resolution_tier")) in {"1440p", "4k", "ultrawide"}:
        score += 12
    if display_priority == "Basic screen is fine" and product.get("price", 0) <= 250:
        score += 10

    if monitor_has_connection(product, answers.get("connectivity")):
        score += 8
    if monitor_curve_matches(product, answers.get("curved_screen")):
        score += 6
    if monitor_adjustability_matches(product, answers.get("adjustability")):
        score += 6

    return score


def product_matches_filters(category, product, answers, min_price, max_price):
    if category == "laptops":
        return matches_laptop_filters(product, answers, min_price, max_price)
    if category == "keyboards":
        return matches_keyboard_filters(product, answers, min_price, max_price)
    if category == "mice":
        return matches_mouse_filters(product, answers, min_price, max_price)
    if category == "monitors":
        return matches_monitor_filters(product, answers, min_price, max_price)

    return False


def product_match_score(category, product, answers, min_price, max_price):
    if category == "laptops":
        return score_laptop(product, answers, min_price, max_price)
    if category == "keyboards":
        return score_keyboard(product, answers, min_price, max_price)
    if category == "mice":
        return score_mouse(product, answers, min_price, max_price)
    if category == "monitors":
        return score_monitor(product, answers, min_price, max_price)

    return 0


def get_candidate_products(category, answers):
    min_price, max_price = price_range_from_answers(answers)
    products = get_category_products(category)

    matching_products = [
        product for product in products
        if product_matches_filters(category, product, answers, min_price, max_price)
    ]
    filter_note = f"These {category} matched the user's filters."

    if not matching_products:
        filter_note = (
            f"No {category} matched every filter exactly. These are the closest available "
            "options, so explain which preferences they match and which tradeoffs they make."
        )
        matching_products = products

    return sorted(
        matching_products,
        key=lambda product: product_match_score(category, product, answers, min_price, max_price),
        reverse=True,
    )[:MAX_RECOMMENDATIONS], filter_note


def get_ai_recommendations(category, answers, candidate_products, filter_note):
    response = get_openai_client().responses.create(
        model="gpt-5.4-nano",
        instructions=f"""
    You are GearPilot, a tech product recommendation assistant.

    You will receive:
    1. A user's answers to {category} preference questions.
    2. A filter note explaining whether the products are exact matches or closest matches.
    3. A filtered list of {category}.

    Rules:
    - Only recommend {category} from the provided list.
    - Do not invent new products.
    - Rank the products from best to worst match.
    - If the filter note says these are closest available options, clearly explain the tradeoffs.
    - Explain in 2 short paragraphs why each product matches.
    - Mention tradeoffs if useful.
    - Return only valid JSON.
    - Do not include markdown.
    - Do not include extra commentary.
    - Return at most 5 recommendations.

    Return this exact structure:

    {{
      "recommendations": [
        {{
          "id": 1,
          "rank": 1,
          "match_score": 90,
          "reason": "Short explanation here.",
          "tradeoff": "Short tradeoff here."
        }}
      ]
    }}
    """,
        input=json.dumps({
            "answers": answers,
            "filter_note": filter_note,
            "products": candidate_products
        })
    )

    ai_text = response.output_text
    ai_result = json.loads(ai_text)

    return ai_result["recommendations"][:MAX_RECOMMENDATIONS]


def get_ai_product_details(category, answers, product):
    response = get_openai_client().responses.create(
        model="gpt-5.4-nano",
        instructions=f"""
    You are GearPilot, a tech product recommendation assistant.

    You will receive:
    1. A product category.
    2. A user's answers to preference questions.
    3. One recommended product.

    Write a thorough but concise explanation of why this specific product was recommended.

    Rules:
    - Only discuss the provided product.
    - Use the user's answers and the product specs.
    - Explain strengths, fit, and important tradeoffs.
    - Return exactly 2 or 3 paragraphs.
    - Each paragraph should be 3 to 5 sentences.
    - Paragraph 1 should explain the main reason this product matches the user.
    - Paragraph 2 should explain important specs, strengths, and use cases.
    - Paragraph 3 should explain tradeoffs, missing requirements, or things the user should double-check.
    - Keep the total response between 1200 and 2000 characters.
    - Return only valid JSON.
    - Do not include markdown.
    - Do not include extra commentary.

    Return this exact structure:

    {{
      "details": [
        "First paragraph here.",
        "Second paragraph here.",
        "Third paragraph here."
      ]
    }}
    """,
        input=json.dumps({
            "category": category,
            "answers": answers,
            "product": product
        })
    )

    ai_result = json.loads(response.output_text)
    return ai_result["details"]


# Search Recommendations
@app.post("/api/recommendations/{category}")
def get_recommendations(category: str, data: dict):
    if category not in SUPPORTED_CATEGORIES:
        raise HTTPException(status_code=404, detail="Unsupported recommendation category")

    answers = data["answers"]
    candidate_products, filter_note = get_candidate_products(category, answers)

    ai_recommendations = get_ai_recommendations(
        category,
        answers,
        candidate_products,
        filter_note,
    )

    product_lookup = {
        str(product["id"]): product
        for product in candidate_products
    }

    final_products = []

    for recommendation in ai_recommendations:
        product_id = str(recommendation["id"])
        product = product_lookup.get(product_id)

        if product:
            final_product = {
                **product,
                "rank": recommendation["rank"],
                "match_score": recommendation["match_score"],
                "reason": recommendation["reason"],
                "tradeoff": recommendation["tradeoff"]
            }

            final_products.append(final_product)

    return final_products[:MAX_RECOMMENDATIONS]


@app.post("/api/recommendations/{category}/details")
def get_recommendation_details(category: str, data: dict):
    if category not in SUPPORTED_CATEGORIES:
        raise HTTPException(status_code=404, detail="Unsupported recommendation category")

    product = data.get("product")
    if not isinstance(product, dict):
        raise HTTPException(status_code=400, detail="Product data is required")

    answers = data.get("answers", {})
    details = get_ai_product_details(category, answers, product)

    return {"details": details}
