import json
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from dotenv import load_dotenv


from data.database import Keyboards, Mice
from data.questions import laptop_questions, keyboard_questions, mouse_questions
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

def price_range_from_answers(answers):
    price_range = answers.get("price_range", {})

    if not isinstance(price_range, dict):
        return 0, float("inf")

    min_price = price_range.get("min", 0)
    max_price = price_range.get("max", float("inf"))

    return min_price, max_price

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
    score = 0

    if min_price <= laptop["price"] <= max_price:
        score += 30
    else:
        price_distance = min(abs(laptop["price"] - min_price), abs(laptop["price"] - max_price))
        score += max(0, 30 - price_distance / 25)

    if laptop["storage"] >= wanted_storage:
        score += 20

    if laptop["ram"] >= wanted_ram:
        score += 20

    score += screen_score(laptop["screen_size"], wanted_screen)

    if wanted_os == "No preference" or laptop["operating_system"] == wanted_os:
        score += 25

    return score

# Search Laptops
@app.post("/api/recommendations/laptops")
def get_recommended_laptops(data: dict):
    answers = data["answers"]

    storage_map = {
        "256GB is fine": 256,
        "512GB preferred": 512,
        "1TB or more": 1000,
        "Not sure": 0
    }
    wanted_storage = storage_map.get(answers.get("storage_preference"), 0)

    screen_map = {
        "13-14 inch": 13,
        "15-16 inch": 15,
        "17 inch or larger": 17,
        "No preference": 0
    }
    wanted_screen = screen_map.get(answers.get("screen_size"), 0)

    ram_map = {
        "8GB is fine": 8,
        "16GB preferred": 16,
        "32GB or more": 32,
        "Not sure": 0
    }
    wanted_ram = ram_map.get(answers.get("ram_preference"), 0)

    wanted_os = answers.get("operating_system", "No preference")
    min_price, max_price = price_range_from_answers(answers)


    all_laptops = get_laptop_rows()
    matching_laptops = all_laptops.copy()

    matching_laptops = [
        laptop for laptop in matching_laptops
        if min_price <= laptop["price"] <= max_price
    ]

    matching_laptops = [
        laptop for laptop in matching_laptops
        if laptop["storage"] >= wanted_storage
    ]
    matching_laptops = [
        laptop for laptop in matching_laptops
        if laptop["screen_size"] >= wanted_screen
    ]

    matching_laptops = [
        laptop for laptop in matching_laptops
        if laptop["ram"] >= wanted_ram
    ]
    
    if wanted_os != "No preference":
        matching_laptops = [
            laptop for laptop in matching_laptops
            if laptop["operating_system"] == wanted_os
        ]

    filter_note = "These laptops matched the user's filters."

    if len(matching_laptops) == 0:
        filter_note = (
            "No laptops matched every filter exactly. These are the closest available "
            "options, so explain which preferences they match and which tradeoffs they make."
        )
        matching_laptops = sorted(
            all_laptops,
            key=lambda laptop: fallback_laptop_score(
                laptop,
                wanted_storage,
                wanted_screen,
                wanted_ram,
                wanted_os,
                min_price,
                max_price
            ),
            reverse=True
        )[:20]
    
    prompt_data = {
        "answers": answers,
        "filter_note": filter_note,
        "filtered_laptops": matching_laptops
    }

    response = get_openai_client().responses.create(
        model="gpt-5.4-nano",
        instructions="""
    You are GearPilot, a tech product recommendation assistant.

    You will receive:
    1. A user's answers to laptop preference questions.
    2. A filter note explaining whether the laptops are exact matches or closest matches.
    3. A filtered list of laptops.

    Rules:
    - Only recommend laptops from the provided list.
    - Do not invent new laptops.
    - Rank the laptops from best to worst match.
    - If the filter note says these are closest available options, clearly explain the tradeoffs.
    - Explain in 2 short paragraphs why each laptop matches.
    - Mention tradeoffs if useful.
    - Return only valid JSON.
    - Do not include markdown.
    - Do not include extra commentary.
    - Return at most 5 recommendations.

    Return this exact structure:

    {
      "recommendations": [
        {
          "id": 1,
          "rank": 1,
          "match_score": 90,
          "reason": "Short explanation here.",
          "tradeoff": "Short tradeoff here."
        }
      ]
    }
    """,
        input=json.dumps({
            "answers": answers,
            "filter_note": filter_note,
            "filtered_laptops": matching_laptops
        })
    )

    ai_text = response.output_text
    ai_result = json.loads(ai_text)

    ai_recommendations = ai_result["recommendations"]

    laptop_lookup = {
        laptop["id"]: laptop
        for laptop in matching_laptops
    }

    final_laptops = []

    for recommendation in ai_recommendations:
        laptop_id = recommendation["id"]
        laptop = laptop_lookup.get(laptop_id)

        if laptop:
            final_laptop = {
                **laptop,
                "rank": recommendation["rank"],
                "match_score": recommendation["match_score"],
                "reason": recommendation["reason"],
                "tradeoff": recommendation["tradeoff"]
            }

            final_laptops.append(final_laptop)

    return final_laptops
