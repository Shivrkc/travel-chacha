# Travel Chacha — Backend

Standalone Express + TypeScript API for the Travel Chacha app. Talks to
MongoDB for persistence and Gemini for the AI trip planner / "Ask Chacha" chat.

## Structure

```
src/
  index.ts            entry point (connects DB, starts server)
  app.ts               express app setup, CORS, mounted routers
  config/db.ts          mongoose connection
  middleware/
    auth.ts              JWT verification (requireAuth / optionalAuth)
    errorHandler.ts       central error handler
  models/                one file per Mongoose schema
  controllers/           route handler logic, one file per feature
  routes/                route definitions, one file per feature
  utils/
    jwt.ts                sign/verify JWT
    geminiClient.ts        Gemini client
    asyncHandler.ts         wraps async handlers so errors reach errorHandler
    seed.ts                 seeds destinations + buddies into the DB
```

Each feature (auth, destinations, trips, expenses, posts/community, buddies,
chat, AI) has its own model/controller/route file, mirroring the frontend's
pages.

## Setup

1. Copy `.env.example` to `.env` and fill in:
   - `MONGODB_URI` — a MongoDB connection string. [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)
     has a free tier that works fine for this.
   - `JWT_SECRET` — any long random string.
   - `GEMINI_API_KEY` — your Gemini API key. If omitted, the AI trip
     generator and "Ask Chacha" chat fall back to a simulated response
     instead of failing.
   - `CORS_ORIGIN` — comma-separated list of frontend origins allowed to
     call this API (e.g. `http://localhost:5173,https://your-frontend.com`).

2. Install and seed the starter data (destinations + travel buddies):

   ```bash
   npm install
   npm run seed
   ```

3. Run it:

   ```bash
   npm run dev      # dev server with auto-reload, http://localhost:4000
   npm run build && npm start   # production build
   ```

## Auth model

Real auth: passwords are hashed with bcrypt, login/signup return a JWT.
The frontend sends it as `Authorization: Bearer <token>`. Routes that touch
personal data (trips, expenses, profile, posting, liking, buddy messages)
require this header; destinations, the community feed (read), buddies, and
the AI endpoints are public.

## Deploying on Render (as its own Web Service, separate from the frontend)

- Build command: `npm install && npm run build`
- Start command: `npm start`
- Add the same env vars as `.env` in Render's dashboard.
- Once deployed, set `CORS_ORIGIN` to your frontend's URL, and set the
  frontend's `VITE_API_URL` to this service's URL.
