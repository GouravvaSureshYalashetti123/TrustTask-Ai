# TRUSTTASK AI (2026–27)

An intelligent local task marketplace connecting **Senders** who post tasks with **Receivers** who complete them—featuring AI task scoping & fair pricing, interactive map discovery, and a mock milestone escrow workflow.

## Tech Stack
- **Frontend:** HTML, CSS (design tokens + responsive layout), React 18, Vite 5, Leaflet (OpenStreetMap)
- **Backend:** Node.js, Express, JWT Auth, `bcryptjs`
- **Database:** SQLite (`sql.js` zero-native-compile WASM SQLite persisted to `server/data/trusttask.db`)
- **AI Engine:** Built-in `trusttask-local-ai` task scoper, price estimator & bid ranker (with optional `GEMINI_API_KEY` enhancement)

## Quick Start

```bash
npm install
npm run dev
```

- **Web App:** `http://localhost:5173`
- **API Server:** `http://localhost:4000`

The SQLite database auto-initializes and seeds realistic demo accounts, local tasks, bids, and escrow ledger entries on first server boot.

## Demo Accounts
- **Sender:** `maya@trusttask.ai` / `demo1234`
- **Receiver:** `alex@trusttask.ai` / `demo1234`
- **Receiver:** `samira@trusttask.ai` / `demo1234`

You can also switch between Sender and Receiver modes directly from the top navigation bar.
