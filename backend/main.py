import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from dotenv import load_dotenv


from data.database import Keyboards, Mice, Monitors
from data.questions import laptop_questions, keyboard_questions, mouse_questions, monitor_questions
from product_db import (
    get_laptop_rows,
    get_review_listings,
    import_retailer_listing,
    seed_sample_laptops,
)


load_dotenv()

app = FastAPI()

seed_sample_laptops()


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
