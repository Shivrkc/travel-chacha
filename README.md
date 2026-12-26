# Travel Chacha

> A travel planning platform designed to make trip discovery, itinerary planning, and travel management simple and accessible.

Travel Chacha brings trip planning and travel discovery into one place. Explore destinations, build itineraries, keep track of trip expenses, compare booking options, and connect with other travellers.

## Features

- **Destination discovery** – Explore travel destinations and destination-related information.
- **Trip planning** – Generate and manage itineraries using the project's travel dataset and planning workflows.
- **AI travel assistance** – Get conversational help through the Travel Chacha chat experience.
- **Expense tracking** – Keep trip costs organised while planning and travelling.
- **Booking comparison** – Compare available booking options as part of trip planning.
- **Travel community** – Connect with other travellers, view profiles, follow users, and participate in community features.
- **Traveller check-ins** – Share traveller status through the check-in features.
- **Authentication** – Account registration and sign-in flows, including email/OTP-based verification.
- **Admin tools** – Administrative functionality for managing parts of the platform.

> Feature availability depends on the current application configuration and required third-party services.

## Tech Stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 6 |
| Styling | Tailwind CSS 4 |
| Backend | Node.js, Express 4, TypeScript |
| Database | MongoDB, Mongoose |
| Routing | React Router |
| Other integrations | JWT authentication, email delivery, AI service integrations, Cloudinary |

## Repository Structure

```text
travel-chacha/
├── frontend/              # React + TypeScript application
│   ├── src/
│   ├── public/
│   └── package.json
├── backend/
│   └── backend/            # Express + TypeScript API
│       ├── src/
│       ├── package.json
│       └── .env.example
├── dataset/                # Travel and destination datasets
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (use a current LTS release)
- npm
- A MongoDB database (local MongoDB or MongoDB Atlas)
- API credentials for the external services enabled in your environment

### 1. Clone the repository

```bash
git clone https://github.com/Shivrkc/travel-chacha.git
cd travel-chacha
```

### 2. Configure the backend

```bash
cd backend/backend
npm install
```

Create a local `.env` file using the example:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

Set the values for your environment in `.env`:

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `GEMINI_API_KEY` | API key for the configured Gemini integration |
| `PORT` | Backend port (defaults to `4000`) |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins |

Do not commit your real `.env` file, API keys, database credentials, or JWT secrets.

Start the backend in development mode:

```bash
npm run dev
```

The API starts on `http://localhost:4000` by default.

### 3. Configure the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm install
```

Create the frontend environment file:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

Set `VITE_API_URL` to the backend URL. For local development, the default is:

```env
VITE_API_URL=http://localhost:4000
```

Start the frontend:

```bash
npm run dev
```

Vite will print the local development URL in the terminal (normally `http://localhost:5173`).

## Useful Commands

### Frontend

Run these from `frontend/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the frontend for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run the TypeScript type-check |

### Backend

Run these from `backend/backend/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API in watch mode |
| `npm run build` | Compile the TypeScript backend |
| `npm start` | Start the compiled backend |
| `npm run lint` | Run the TypeScript type-check |
| `npm run seed` | Run the database seed script |
| `npm run seed:knowledge` | Seed destination knowledge data |
| `npm run verify:knowledge` | Verify destination knowledge data |

## Environment & Security

- Keep secrets in local environment files and never commit them.
- Use strong, unique values for `JWT_SECRET`.
- Restrict `CORS_ORIGIN` to the frontend origins you actually use.
- Use a database account with only the permissions the application needs.
- Rotate any credential that may have been exposed in a commit, and remember that changing a file does not remove an old secret from Git history.

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a focused branch for your change.
3. Make the change and run the relevant frontend or backend checks.
4. Open a pull request with a clear explanation of the problem and solution.

For larger changes, open an issue first so the approach can be discussed before implementation.

## Project Status

Travel Chacha is under active development. Features, APIs, and setup requirements may change as the project evolves.

---

Built to make every journey easier to plan and explore.
