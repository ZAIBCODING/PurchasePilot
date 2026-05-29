from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from data.database import Laptops, Keyboards, Mice
from data.questions import laptop_questions

app = FastAPI()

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
