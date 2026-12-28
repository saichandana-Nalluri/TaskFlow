# TaskFlow – Emergency Relief Coordination and Scheduling System

## Live Demo

Frontend: https://taskflow-1-razz.onrender.com

Backend Health: https://taskflow-nwyj.onrender.com/api/health
## 1. Project Overview

TaskFlow is an emergency relief coordination and scheduling system designed to help authorities and relief teams organize operations during floods and other emergencies.

During a disaster, multiple activities must be completed in the correct order. These activities may depend on one another, require limited resources, and have different levels of urgency.

TaskFlow uses task dependency management, graph algorithms, critical path analysis, and resource readiness tracking to support efficient emergency response planning.

## 2. Problem Statement

During floods and other emergencies, relief teams must coordinate several activities, such as:

- Identifying affected areas.
- Assessing emergency requirements.
- Arranging food, water, and medical supplies.
- Organizing transportation.
- Preparing emergency shelters.
- Distributing relief materials.
- Verifying successful delivery.

These activities often have dependencies. For example, supplies must be arranged before distribution, and transportation must be organized before supplies can reach affected areas.

TaskFlow helps organize these activities, identify valid execution sequences, estimate completion time, and identify resource shortages.

## 3. Key Features

- **Task Management:** Create, view, update, and delete emergency response tasks.
- **Dependency Management:** Define prerequisites between tasks.
- **Execution Ordering:** Generate a valid sequence of tasks based on dependencies.
- **Cycle Detection:** Detect circular dependencies that make scheduling impossible.
- **Critical Path Analysis:** Identify tasks that determine the minimum project completion time.
- **Priority-Based Scheduling:** Organize tasks according to their priority.
- **Delay Impact Analysis:** Analyze how task delays affect the overall schedule.
- **Resource Management:** Maintain emergency resources such as food, water, and medical supplies.
- **Resource Assignment:** Assign multiple resources to individual tasks.
- **Resource Readiness:** Check resource availability and identify shortages before task execution.

## 4. Algorithms Used

### A. Topological Sorting – Kahn's Algorithm

Used to determine a valid execution order for tasks based on their dependencies.

- Calculates the indegree of each task.
- Processes tasks with zero indegree using a queue.
- Updates dependent tasks as prerequisites are completed.
- Detects cycles if all tasks cannot be processed.

**Time Complexity:** O(V + E)

### B. Critical Path Method (CPM) – Dynamic Programming

Used to determine the minimum time required to complete all dependent tasks and identify the critical tasks.

For each task:

- Earliest Start (ES) = Maximum Earliest Finish of its predecessors.
- Earliest Finish (EF) = Earliest Start + Task Duration.
- Project Duration = Maximum Earliest Finish among all tasks.

Tasks with zero slack belong to the critical path.

### C. Naive vs Optimized Approaches

The project includes naive and optimized implementations for algorithm comparison.

The benchmarking module compares execution performance using generated task dependency graphs and different graph structures.

The comparison considers:

- Execution time.
- Operation/check counts.
- Scheduling results.
- Cycle detection.
- Critical path duration.
- Memory usage measurements.

## 5. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, JavaScript |
| Backend | Node.js, Express.js |
| Database | SQLite |
| Database Library | better-sqlite3 |
| Algorithms | JavaScript |
| Version Control | Git and GitHub |

## 6. Project Structure

```text
TaskFlow/
│
├── algorithms/
│   ├── graphBuilder.js
│   ├── topologicalSort.js
│   ├── criticalPath.js
│   ├── priorityScheduler.js
│   ├── delayAnalysis.js
│   ├── benchmark.js
│   ├── bruteForce.js
│   ├── test.js
│   └── index.js
│
├── backend/
│   ├── database/
│   │   └── db.js
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── app.js
│   │   └── server.js
│   ├── package.json
│   └── .env.example
│
├── frontend/ 
│   └── React application (under development)
│
└── README.md
```

## 7. Backend Setup and Execution

### Prerequisites

- Node.js 18.11 or later.
- npm.

### Step 1: Clone the repository

```bash
git clone https://github.com/saichandana-Nalluri/TaskFlow.git
cd TaskFlow
```

### Step 2: Switch to the backend branch

```bash
git checkout backend
```

### Step 3: Install backend dependencies

```bash
cd backend
npm install
```

### Step 4: Start the backend server

For development:

```bash
npm run dev
```

Or:

```bash
npm start
```

The backend runs at:

```text
http://localhost:5001
```

The SQLite database is created locally inside the backend database directory.

## 8. Backend API Endpoints

Base URL:

```text
http://localhost:5001
```

### Health

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend health |

### Task Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/tasks` | Retrieve all tasks |
| GET | `/api/tasks/:id` | Retrieve a task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

### Scheduling

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/schedule/order` | Generate task execution order |
| POST | `/api/schedule/critical-path` | Calculate critical path |
| POST | `/api/schedule/priority` | Generate priority-based task order |
| POST | `/api/schedule/delay` | Analyze delay impact |
| GET | `/api/schedule/stored/critical-path` | Calculate critical path using stored tasks |

### Resource Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/resources` | Retrieve resources |
| GET | `/api/resources/summary` | Retrieve resource summary |
| GET | `/api/resources/:id` | Retrieve a resource |
| POST | `/api/resources` | Create a resource |
| PUT | `/api/resources/:id` | Update a resource |
| DELETE | `/api/resources/:id` | Delete a resource |

### Task Resource Assignment

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/task-resources` | Assign a resource to a task |
| GET | `/api/task-resources/:taskId` | Retrieve resources assigned to a task |
| DELETE | `/api/task-resources/:taskId/:resourceId` | Remove a resource assignment |

### Resource Readiness

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/resource-readiness/:taskId` | Check resource availability and shortages for a task |

## 9. Running Algorithm Tests

From the project root directory:

```bash
node algorithms/test.js
```

Run naive and optimized algorithm comparisons:

```bash
node algorithms/bruteForce.js
```

Run algorithm benchmarks:

```bash
node algorithms/benchmark.js
```

These scripts evaluate algorithm correctness and compare performance across generated task dependency graphs.

## 10. Database

TaskFlow uses SQLite for local persistent storage.

The database contains three main tables:

- **tasks:** Stores task details, durations, dependencies, priorities, and statuses.
- **resources:** Stores resource names, categories, quantities, units, and locations.
- **task_resources:** Stores resource assignments and required quantities for tasks.

Foreign key constraints maintain relationships between tasks and resources.

The local database file is excluded from Git using `.gitignore`.

## 11. Frontend Status

The React frontend is being developed separately and will be integrated with the backend.

The frontend is intended to provide an interface for:

- Managing emergency response tasks.
- Visualizing task dependencies.
- Viewing scheduling and critical path results.
- Simulating delays.
- Monitoring resource availability and readiness.

Frontend setup and integration instructions will be updated after frontend development and testing are completed.

## 12. Future Enhancements

- Complete frontend and backend integration.
- Display resource readiness and shortages in the user interface.
- Improve real-time coordination between relief teams.
- Add deployment and production configuration.
- Expand benchmarking across larger graph datasets.

## 13. Contributors

Developed as an academic project focused on applying Data Structures and Algorithms to real-world emergency relief coordination.

---

**TaskFlow – Plan Better. Respond Faster.**
