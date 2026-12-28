# TaskFlow Frontend (React + Vite)

Emergency relief coordination UI built to work directly with Member 2's Express API (`backend/`) and Member 3's scheduling module (`algorithms/`).

## Features

- **Project & Task Forms** — create/edit/delete relief tasks with priority, duration, team, dates, status, and chip-based dependency picker.
- **Presets** — one-click loading for Starter (`T101`–`T104`), Flood Relief (`8 tasks`), and a Cycle Detection demo (`C101 → C102 → C103 → C101`).
- **Live Dashboard** — total tasks, completion progress bar, minimum duration, critical task count, ready-to-start count, and backend health badge.
- **Kanban Board** — `Pending`, `In Progress`, and `Completed` columns with automatic **Ready / Blocked** indicators and critical-task highlighting.
- **Interactive Dependency Graph (SVG)** — auto-laid out by topological `level` with critical path edges highlighted and clickable node timing details.
- **Schedule Timeline (Gantt & CPM Table)** — execution orders (Critical Path, Priority Queue, Topological Sort), visual Gantt bars with slack extensions, and full `ES/EF/LS/LF/Slack` table.
- **Delay Impact Simulator** — simulates delaying any task by N days and visualizes slack absorption, shifted tasks, and critical path changes.
- **Naive vs Optimal Comparison** — displays separate **Brute-Force / Naive** and **Optimal** outputs side-by-side (execution orders, cycle detection, critical paths, timings, and match checks) plus an interactive Diamond DAG stress test ($2^k$ paths vs linear DP).

## Connected Backend Endpoints

Defaults to `http://localhost:5001` (override with `VITE_API_BASE_URL` in `.env`):

- `GET /api/health`
- `POST /api/schedule/order`
- `POST /api/schedule/critical-path`
- `POST /api/schedule/priority`
- `POST /api/schedule/delay`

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
