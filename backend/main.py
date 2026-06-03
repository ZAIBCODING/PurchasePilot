import json
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from dotenv import load_dotenv


from data.database import Laptops, Keyboards, Mice
from data.questions import laptop_questions


load_dotenv()

app = FastAPI()
client = OpenAI()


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
    return Laptops

@app.get("/api/keyboards")
def get_keyboards():
    return Keyboards

@app.get("/api/mice")
def get_mice():
    return Mice

# Questions
@app.get("/api/questions/laptops")
def get_laptop_questions():
    return laptop_questions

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


    matching_laptops = Laptops.copy()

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

    matching_laptops = [
        laptop for laptop in matching_laptops
        if laptop["ram"] >= wanted_ram
    ]
    
    if wanted_os != "No preference":
        matching_laptops = [
            laptop for laptop in matching_laptops
            if laptop["operating_system"] == wanted_os
        ]

    if len(matching_laptops) == 0:
        return {
            "recommendations": [],
            "message": "No laptops matched your filters."
        }
    
    prompt_data = {
        "answers": answers,
        "filtered_laptops": matching_laptops
    }

    response = client.responses.create(
        model="gpt-5.4-nano",
        instructions="""
    You are GearPilot, a tech product recommendation assistant.

    You will receive:
    1. A user's answers to laptop preference questions.
    2. A filtered list of laptops.

    Rules:
    - Only recommend laptops from the provided list.
    - Do not invent new laptops.
    - Rank the laptops from best to worst match.
    - Explain in 2 short paragraphs why each laptop matches.
    - Mention tradeoffs if useful.
    - Return only valid JSON.
    - Do not include markdown.
    - Do not include extra commentary.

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
