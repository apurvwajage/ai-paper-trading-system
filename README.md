# TradeMentor - AI Paper Trading System

This repository has been newly restructured into a separate **frontend** and **backend** applications. 

## Project Structure Overview
- `/frontend`: Vite + React + TailwindCSS application for the client interface.
- `/backend`: Express.js + MongoDB backend that interacts with the Upstox API.
- `/xai_service`: Explainable AI (XAI) engine powered by Python for analyzing trades.
- `/sentiment_service`: Python-based Sentiment analysis service for processing market news.
- `/docs`: Project technical documentation, roadmaps and integration summaries.
- `/legacy`: Deprecated EJS templates and legacy static assets.

## Recent Changes: React Authentication Migration
The EJS-based authentication flow (Landing Page, Login, and Register) has been successfully migrated to React.
- Both `frontend/src/pages/Login.jsx` and `frontend/src/pages/Register.jsx` were created mimicking the exact visual designs from legacy EJS files.
- `styles.css` was ported identically.
- Backend controllers (`backend/src/controllers/authController.js`) were updated to correctly respond with JSON payloads using `res.status().json()` instead of rendering views or redirecting via `res.redirect()`.
- CORS was integrated into `backend/src/app.js` to accept cross-origin requests from `localhost:5173`. 
- Added root-level orchestration. Running `npm run dev` at the root folder will spin up both the Frontend and the Backend concurrently.

## Getting Started

### Prerequisites
Make sure you have Node > 18.x installed.

### Installation
1. Install all dependencies across the monorepo:
   ```bash
   npm run install:all
   ```

2. Start the development servers (React will be on Port 5173, Express on Port 3000):
   ```bash
   npm run dev
   ```

*Alternatively, use `docker-compose up --build` if you prefer running it isolated.*
