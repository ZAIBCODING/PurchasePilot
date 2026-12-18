# PurchasePilot

PurchasePilot is a full-stack AI-powered product discovery application that helps users find products based on their budget, preferences, and individual requirements through personalized questionnaires and ranked recommendations.

**Live Website:** [purchasepilot.ca](https://www.purchasepilot.ca/)

## Preview

<!-- Insert website screenshot here -->

![PurchasePilot Homepage](screenshots/homepage.png)

## Features

- Natural language product search powered by AI.
- Dynamically generated questionnaires based on user searches.
- Personalized recommendations with match scores and rankings.
- Product explanations highlighting strengths and trade-offs.
- Adjustable preferences to regenerate recommendations.
- Category-specific questionnaires for laptops, keyboards, mice, and monitors.
- Responsive user interface.

## Tech Stack

| Category | Technologies |
| --- | --- |
| Frontend | Next.js, React, JavaScript, Tailwind CSS |
| Backend | Python, FastAPI, Pydantic |
| Database | SQLite |
| AI Integration | OpenAI API |

## Technical Implementation

- REST API connecting the Next.js frontend to the FastAPI backend.
- OpenAI integration for search interpretation, questionnaire generation, and personalized recommendations.
- Custom filtering and scoring algorithms for category-specific product recommendations.
- SQLite database for storing laptop specifications and retailer listings.
- Server-side request validation using Pydantic.
- Browser session storage for maintaining user preferences and recommendation results.

## Running Locally

### Prerequisites

- Node.js 20.9+
- Python 3.11+
- OpenAI API key

### Backend

Create a `.env` file inside the `backend` directory and configure your OpenAI API key.

```env
OPENAI_API_KEY=your_api_key_here
```

From the project root, install dependencies and initialize the sample laptop database.

```bash
cd backend
python -m pip install -r requirements.txt
python -c "from product_db import seed_sample_laptops; seed_sample_laptops()"
python -m uvicorn app:app --reload
```

### Frontend

Create a `.env.local` file inside the `frontend` directory.

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

In a separate terminal, from the project root:

```bash
cd frontend
npm ci
npm run dev
```

- Frontend: http://localhost:3000
- Backend API documentation: http://127.0.0.1:8000/docs
