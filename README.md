# AwaazSaathi – Voice-First Bookkeeping for Small Businesses

AwaazSaathi is a voice-first bookkeeping assistant designed to help Indian small shopkeepers, street vendors, and small business owners record and track everyday business transactions using simple spoken commands.

Instead of navigating complicated forms, users can speak naturally, confirm the transaction, and let AwaazSaathi maintain their digital records.

## The Problem

Many small business owners still maintain business records manually. Traditional bookkeeping applications can be difficult to use for people who:
- Prefer speaking over typing.
- Are more comfortable communicating in their local language.
- Have limited experience with digital accounting tools.
- Need a quick way to record daily sales and purchases.

## The Solution

AwaazSaathi provides a simple voice-first interface for recording transactions and viewing business summaries.

**Example commands:**
- "Aaj 2000 rupaye ki sale hui."
- "Aaj 500 ka maal kharida."
- "Aaj ki sale batao."

The application converts speech into text, identifies the transaction type and amount, asks the user to confirm, and saves the transaction.

## Features

- Voice-based transaction entry.
- Hindi and English speech input options.
- Transaction confirmation before saving.
- Manual transaction entry as a fallback.
- Sales and purchase tracking.
- Daily business report.
- Overall business summary.
- Recent transaction history.
- Persistent SQLite database.
- Docker Compose deployment.

## Application Workflow

1. User speaks a transaction.
2. Browser speech recognition converts speech into text.
3. The application parses the transaction type and amount.
4. User reviews and confirms the transaction.
5. Go backend saves the transaction in SQLite.
6. Dashboard refreshes the reports.
7. Browser speech synthesis provides a spoken response.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite |
| Backend | Go, Gin |
| Database | SQLite |
| Speech recognition | Browser Web Speech API |
| Voice response | Browser SpeechSynthesis API |
| Containerization | Docker, Docker Compose |
| Web server / proxy | Nginx |

## Architecture

- React frontend provides the dashboard and voice interface.
- Browser APIs handle speech recognition and spoken responses.
- Go/Gin exposes REST APIs for transactions and reports.
- SQLite stores transaction records.
- Nginx serves the frontend and forwards API requests to the backend.
- Docker Compose runs the frontend and backend together with persistent database storage.

## Run with Docker Compose

### Prerequisites

- Docker Desktop with the Docker Compose plugin.

### Start the application

Clone the repository:

```bash
git clone https://github.com/amjadali2705/AwaazSaathi.git
cd AwaazSaathi
```

Build and start the application:

```bash
docker compose up --build -d
```

Open the application:

**http://localhost:3000**

Check the containers:

```bash
docker compose ps
```

Stop the application:

```bash
docker compose down
```

The SQLite database is stored in a named Docker volume, so transaction records persist across container recreation.

## Run Locally Without Docker

### Backend

```bash
cd backend
go mod download
go run ./cmd/server
```

The backend runs on:

`http://localhost:8080`

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on:

`http://localhost:5173`

Vite proxies API requests to the local Go backend during development.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Backend health check |
| POST | `/api/transactions` | Create a transaction |
| GET | `/api/transactions` | List transactions |
| GET | `/api/reports/daily` | Get daily report |
| GET | `/api/reports/overall` | Get overall report |

## Speech and Browser Compatibility

Speech recognition depends on browser support and microphone permission. Recognition may also depend on the browser's speech service and an internet connection.

If speech recognition is unavailable, users can still enter transactions manually.

## Current Prototype Scope

AwaazSaathi is a working prototype focused on the core bookkeeping workflow: recording sales and purchases, confirming entries, and viewing reports.

Potential future improvements include:
- More regional Indian languages.
- Improved natural-language understanding.
- Multi-user accounts and business profiles.
- Exportable reports.
- Inventory tracking.
- Offline speech and transaction support.

## Demo

- Application: `http://localhost:3000` (when running locally with Docker)
- Demo video: Add your YouTube link here.

## Author

Developed as a prototype for the Round 2 challenge, under the Livelihoods and Small Business theme.

GitHub: https://github.com/amjadali2705
