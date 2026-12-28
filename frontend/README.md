# TaskFlow Frontend (React + Vite)

Emergency Operations Control Room UI built against the team's `INTEGRATION.md`, Express API (`backend/`), and scheduling module (`algorithms/`).

## Navigation Sections

- **Overview** — Total, Pending, In-Progress, Completed, High-Priority, Minimum Duration, progress bar, urgent alerts, and live backend schedule snapshot.
- **Tasks** — Local task CRUD (saved in browser `localStorage`), presets (`INTEGRATION.md` `T1–T5`, Starter `T101–T104`, Flood Relief 8 tasks, Cycle Demo), dependency chips, and search/status/priority filters.
- **Execution Schedule** — Valid topological order from `POST /api/schedule/order` plus Kanban board with **Ready / Blocked** indicators.
- **Critical Path** — Interactive SVG DAG (auto-laid out by topological level), Gantt timeline with slack extensions, and full `ES/EF/LS/LF/Slack` timing table.
- **Priority Queue** — Min-Heap priority execution order from `POST /api/schedule/priority` grouped by High/Medium/Low.
- **Delay Analysis** — Delay impact simulator via `POST /api/schedule/delay`.
- **Resource Readiness** — Wired to Member 2's live SQLite APIs (`/api/resources`, `/api/task-resources`, `/api/resource-readiness/:taskId`).
- **Naive vs Optimal** — Side-by-side comparison of Brute-Force/Naive vs Optimal outputs plus an interactive Diamond DAG stress test.

## API Configuration

Default `.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5001/api
```

*(Accepts either `http://localhost:5001/api` or `http://localhost:5001`.)*

## Run Locally

```powershell
# Terminal 1: Start the backend (from the backend branch)
cd backend
npm install
npm start

# Terminal 2: Start the frontend
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
