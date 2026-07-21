# Travel Chacha — Frontend

React + Vite SPA. This is now a pure static frontend — it no longer bundles
an Express server. It talks to the standalone backend (see `/backend` in the
project you got this alongside) over HTTP.

## Setup

1. Copy `.env.example` to `.env` and set `VITE_API_URL` to wherever the
   backend is running:

   ```
   VITE_API_URL="http://localhost:4000"
   ```

2. Install and run:

   ```bash
   npm install
   npm run dev        # http://localhost:5173
   npm run build       # outputs static files to dist/
   npm run preview      # preview the production build locally
   ```

## Deploying

Since this is now a static site, deploy `dist/` to any static host (Render
Static Site, Netlify, Vercel, GitHub Pages, etc). Set `VITE_API_URL` as a
build-time env var pointing at your deployed backend's URL, and set the
backend's `CORS_ORIGIN` to this site's URL.

## What changed from the AI Studio export

- Removed `server.ts` and the Express/Gemini dependencies — those now live
  in the separate `/backend` project.
- Added `src/lib/api.ts`, a small `fetch` wrapper (`apiFetch`) that prefixes
  requests with `VITE_API_URL` and attaches the JWT from login/signup.
- `AuthContext` now stores a real JWT (via `apiFetch`) instead of a mock
  token, and `login`/`signup` take a real `password`.
- `LoginPage`/`SignupPage` now send that password to the backend.
- `TripPlannerPage`'s save flow creates a new trip (`POST /api/trips`) owned
  by the logged-in user, instead of overwriting a hardcoded mock trip id.
