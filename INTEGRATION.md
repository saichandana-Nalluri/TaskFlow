TaskFlow – Frontend Integration Guide
1. Project overview
TaskFlow is an Emergency Relief Coordination and Scheduling System for floods and other emergencies. It helps an operations team organize relief activities such as identifying affected areas, assessing needs, arranging supplies, preparing shelters, organizing transportation, and distributing relief materials.
The frontend is an operations dashboard. It should let a user manage relief tasks, request schedules from the backend, understand dependencies and critical tasks, and review the impact of delays.
This document describes the frontend handoff and the backend integration currently available. If an endpoint's exact response shape differs from the examples or assumptions in this document, inspect the running API response and adapt the frontend to the actual response. Do not change the algorithms just to fit a UI assumption.
2. Repository and existing implementation
Repository: https://github.com/saichandana-Nalluri/TaskFlow
Relevant project structure:
TaskFlow/
├── algorithms/          # Existing JavaScript scheduling algorithms
├── backend/             # Existing Node.js + Express API
├── frontend/            # Frontend implementation (to be developed)
└── README.md
The backend is a Node.js/Express application. It imports and uses the existing JavaScript modules in algorithms/.
Important: The algorithm implementation and backend are already separate project work. The frontend developer should work primarily inside frontend/ and must not rewrite or delete existing algorithm or backend files.
3. Frontend goals
Build a responsive, professional Emergency Operations Dashboard with these sections:
A. Overview dashboard
Show a high-level view of the relief operation:
Total tasks
Pending, in-progress, and completed tasks
High-priority tasks
Delayed tasks, if delay data is available
Overall progress indicator
A list of urgent tasks or operational alerts
Counts and task details should come from the application's task data. Do not invent live statistics or imply that the backend already stores data persistently.
B. Task management
Provide an interface to:
View the task list in a table or cards
Add a task
Edit a task
Delete a task from the frontend's task state
Set task ID, task name, description, duration, dependencies, priority, and status
Filter or search tasks by name, status, and priority
Use the task data structure in Section 5. Validate required fields before submitting data to scheduling APIs. The current documented backend routes are scheduling routes; a persistent task CRUD API has not been confirmed. Until one exists, task creation/editing may be maintained in frontend state or local storage. Clearly distinguish this from server-side persistence.
C. Execution order and dependency scheduling
Provide a page or panel that:
Sends the current task list to the execution-order API
Displays the returned valid execution order
Shows task dependencies clearly
Makes it easy to identify tasks that are blocked by unfinished prerequisites
Displays validation errors or cycle information returned by the API
Do not calculate a separate execution order in the frontend. The backend algorithm is the source of truth.
D. Critical path analysis
Provide a page or panel that:
Requests critical path analysis from the backend
Displays the minimum project completion duration
Highlights the critical path tasks
Displays the schedule information returned by the backend, such as earliest start/finish values when present
Uses a dependency graph or timeline/Gantt-style visualization if practical
The critical path and timing calculations must come from the backend response, not from hardcoded sample values.
E. Priority scheduling
Provide a page or panel that:
Displays High, Medium, and Low priority tasks distinctly
Requests priority-based scheduling from the backend
Displays the returned execution order
Explains that priority is applied among tasks that are ready to execute; dependencies must still be respected
Priority values accepted by the algorithm are High, Medium, Low, or numeric 1, 2, 3 (1 = High, 2 = Medium, 3 = Low). If omitted, priority defaults to Medium.
F. Delay impact analysis
Provide a form where a user can:
Select a task ID
Enter a non-negative delay in days
Submit the task list, selected taskId, and delayDays to the delay API
Display the backend's analysis of affected tasks and revised project timing, based on the fields actually returned
Show useful validation messages if the task ID is missing or the delay is invalid.
G. Resource readiness (future/limited integration)
The project vision includes tracking food, water, medical supplies, shelters, and transportation. However, the currently confirmed backend API list does not include resource CRUD or resource-readiness endpoints.
If this section is included in the first frontend version, label it as sample/demo or frontend-only data. Do not present sample resource quantities as live backend data. A later backend change will be needed for real resource persistence and synchronization.
4. Backend connection
For local development, the backend base URL is:
http://localhost:5001/api
Use an environment variable such as VITE_API_BASE_URL if the frontend uses Vite. Suggested local value:
VITE_API_BASE_URL=http://localhost:5001/api
Do not hardcode the backend URL in multiple components. Create one shared API service/helper for HTTP requests, JSON handling, and error handling.
Confirmed endpoints
Feature
Method
Endpoint
Request body
Health check
GET
/health
None
Execution order
POST
/schedule/order
{ "tasks": [...] }
Critical path
POST
/schedule/critical-path
{ "tasks": [...] }
Priority scheduling
POST
/schedule/priority
{ "tasks": [...] }
Delay analysis
POST
/schedule/delay
{ "tasks": [...], "taskId": "T3", "delayDays": 2 }
Full local URLs:
GET  http://localhost:5001/api/health
POST http://localhost:5001/api/schedule/order
POST http://localhost:5001/api/schedule/critical-path
POST http://localhost:5001/api/schedule/priority
POST http://localhost:5001/api/schedule/delay
Send JSON requests with the Content-Type: application/json header.
API behavior and errors
The current schedule controller expects req.body.tasks to be an array.
Successful valid scheduling result: HTTP 200
Invalid task input: HTTP 400
Dependency cycle: HTTP 409 when the service returns hasCycle: true
Unknown route: HTTP 404
Display useful messages from the response (especially its errors field, if present). Handle network failures, server errors, loading states, and empty results. Do not assume every response has the same fields; inspect each endpoint's real JSON response and render the fields it actually returns.
5. Task data structure
The graph builder accepts task objects with this structure:
{
  "id": "T1",
  "taskName": "Identify affected areas",
  "description": "Identify and record the affected locations",
  "duration": 2,
  "dependencies": [],
  "priority": "High",
  "status": "Pending"
}
Field rules:
Field
Requirement
Notes
id
Required string
Must be unique and non-empty
taskName
Optional string
Defaults to the task ID if omitted
description
Optional string
Defaults to an empty string
duration
Required number
Must be finite and greater than or equal to zero; measured in days for this project UI
dependencies
Optional array of strings
Each entry is the ID of a prerequisite task; defaults to []
priority
Optional
High, Medium, Low, or 1, 2, 3; defaults to Medium
status
Optional
Pending, In Progress, or Completed; defaults to Pending
Dependency direction: if task T2 depends on T1, then T1 must finish before T2 can start.
Example: "dependencies": ["T1"] means the task cannot start until T1 is complete.
Example emergency task dataset
Use this only as sample/demo input. It is not automatically stored by the backend.
{
  "tasks": [
    {
      "id": "T1",
      "taskName": "Identify affected areas",
      "duration": 2,
      "dependencies": [],
      "priority": "High",
      "status": "Pending"
    },
    {
      "id": "T2",
      "taskName": "Assess relief requirements",
      "duration": 1,
      "dependencies": ["T1"],
      "priority": "High",
      "status": "Pending"
    },
    {
      "id": "T3",
      "taskName": "Arrange food supplies",
      "duration": 3,
      "dependencies": ["T2"],
      "priority": "Medium",
      "status": "Pending"
    },
    {
      "id": "T4",
      "taskName": "Prepare temporary shelters",
      "duration": 2,
      "dependencies": ["T2"],
      "priority": "High",
      "status": "Pending"
    },
    {
      "id": "T5",
      "taskName": "Distribute relief supplies",
      "duration": 1,
      "dependencies": ["T3", "T4"],
      "priority": "High",
      "status": "Pending"
    }
  ]
}
6. Suggested UI layout and visual direction
Create a polished, responsive dashboard suitable for an emergency operations control room.
Suggested direction:
Dark navy/charcoal background
Cyan or blue accent color for primary actions and data visualization
Clear status colors for pending, in-progress, completed, and delayed states
Persistent sidebar navigation on desktop; collapsible navigation on smaller screens
Summary cards, readable tables, charts, and dependency/timeline visualizations
Accessible contrast, readable labels, clear form validation, and responsive layouts
Suggested navigation:
Overview
Tasks
Execution Schedule
Critical Path
Priority Queue
Delay Analysis
Resource Readiness (demo/future until backend support is added)
The UI should be professional and information-dense without becoming cluttered. Do not copy another project's branding or assume this is an e-commerce or medical-radiology application; TaskFlow is for emergency relief coordination.
7. Frontend technical expectations
Use the frontend framework and build setup agreed by the team (React + Vite is a suitable option).
Keep API calls in a shared service/module rather than scattering fetch calls across components.
Keep reusable components for navigation, cards, tables, forms, status labels, and charts.
Maintain a clear separation between UI state and backend-computed scheduling results.
Show loading indicators while requests are running.
Show success, validation, cycle, and network-error states.
Validate task IDs, durations, dependencies, and delay values before requests.
Avoid duplicate task IDs and references to nonexistent dependency IDs.
Do not silently swallow API errors.
Include a short README section explaining how to install and run the frontend and configure its backend URL.
8. Out of scope for the current frontend handoff
Unless the team separately agrees to extend the backend, do not assume these are implemented:
User login, signup, authentication, or role management
Persistent task CRUD endpoints
Resource inventory CRUD or live resource readiness
Live maps, GPS tracking, or real-time vehicle tracking
Real-time notifications or live collaboration
The project ground rules explicitly exclude authentication. Keep the application focused on the relief-coordination workflow.
9. Acceptance checklist
The frontend handoff is complete when:
[ ]
The app starts using documented commands.
[ ]
The dashboard layout is responsive.
[ ]
Users can enter and manage a task list in the frontend.
[ ]
The health endpoint can be checked from the frontend or documented as a connectivity check.
[ ]
Execution order is requested from /schedule/order and displayed.
[ ]
Critical path analysis is requested from /schedule/critical-path and displayed.
[ ]
Priority scheduling is requested from /schedule/priority and displayed.
[ ]
Delay analysis is requested from /schedule/delay and displayed.
[ ]
Invalid input and dependency cycles are communicated clearly.
[ ]
Loading, empty, and network-error states are handled.
[ ]
Resource readiness is clearly marked as demo/frontend-only until a backend API exists.
[ ]
No existing algorithm or backend files have been rewritten or deleted.
[ ]
The frontend README documents setup and API configuration.
10. Developer handoff note
Please develop the frontend against the existing backend and algorithms. Start by checking the actual API responses from the running backend, then build the UI around those responses. Keep frontend changes in the frontend area, avoid modifying the algorithm/backend implementation without coordinating with the backend developer, and report any missing API capability rather than simulating it as a completed backend feature.TaskFlow – Frontend Integration Guide
1. Project overview
TaskFlow is an Emergency Relief Coordination and Scheduling System for floods and other emergencies. It helps an operations team organize relief activities such as identifying affected areas, assessing needs, arranging supplies, preparing shelters, organizing transportation, and distributing relief materials.
The frontend is an operations dashboard. It should let a user manage relief tasks, request schedules from the backend, understand dependencies and critical tasks, and review the impact of delays.
This document describes the frontend handoff and the backend integration currently available. If an endpoint's exact response shape differs from the examples or assumptions in this document, inspect the running API response and adapt the frontend to the actual response. Do not change the algorithms just to fit a UI assumption.
2. Repository and existing implementation
Repository: https://github.com/saichandana-Nalluri/TaskFlow
Relevant project structure:
TaskFlow/
├── algorithms/          # Existing JavaScript scheduling algorithms
├── backend/             # Existing Node.js + Express API
├── frontend/            # Frontend implementation (to be developed)
└── README.md
The backend is a Node.js/Express application. It imports and uses the existing JavaScript modules in algorithms/.
Important: The algorithm implementation and backend are already separate project work. The frontend developer should work primarily inside frontend/ and must not rewrite or delete existing algorithm or backend files.
3. Frontend goals
Build a responsive, professional Emergency Operations Dashboard with these sections:
A. Overview dashboard
Show a high-level view of the relief operation:
Total tasks
Pending, in-progress, and completed tasks
High-priority tasks
Delayed tasks, if delay data is available
Overall progress indicator
A list of urgent tasks or operational alerts
Counts and task details should come from the application's task data. Do not invent live statistics or imply that the backend already stores data persistently.
B. Task management
Provide an interface to:
View the task list in a table or cards
Add a task
Edit a task
Delete a task from the frontend's task state
Set task ID, task name, description, duration, dependencies, priority, and status
Filter or search tasks by name, status, and priority
Use the task data structure in Section 5. Validate required fields before submitting data to scheduling APIs. The current documented backend routes are scheduling routes; a persistent task CRUD API has not been confirmed. Until one exists, task creation/editing may be maintained in frontend state or local storage. Clearly distinguish this from server-side persistence.
C. Execution order and dependency scheduling
Provide a page or panel that:
Sends the current task list to the execution-order API
Displays the returned valid execution order
Shows task dependencies clearly
Makes it easy to identify tasks that are blocked by unfinished prerequisites
Displays validation errors or cycle information returned by the API
Do not calculate a separate execution order in the frontend. The backend algorithm is the source of truth.
D. Critical path analysis
Provide a page or panel that:
Requests critical path analysis from the backend
Displays the minimum project completion duration
Highlights the critical path tasks
Displays the schedule information returned by the backend, such as earliest start/finish values when present
Uses a dependency graph or timeline/Gantt-style visualization if practical
The critical path and timing calculations must come from the backend response, not from hardcoded sample values.
E. Priority scheduling
Provide a page or panel that:
Displays High, Medium, and Low priority tasks distinctly
Requests priority-based scheduling from the backend
Displays the returned execution order
Explains that priority is applied among tasks that are ready to execute; dependencies must still be respected
Priority values accepted by the algorithm are High, Medium, Low, or numeric 1, 2, 3 (1 = High, 2 = Medium, 3 = Low). If omitted, priority defaults to Medium.
F. Delay impact analysis
Provide a form where a user can:
Select a task ID
Enter a non-negative delay in days
Submit the task list, selected taskId, and delayDays to the delay API
Display the backend's analysis of affected tasks and revised project timing, based on the fields actually returned
Show useful validation messages if the task ID is missing or the delay is invalid.
G. Resource readiness (future/limited integration)
The project vision includes tracking food, water, medical supplies, shelters, and transportation. However, the currently confirmed backend API list does not include resource CRUD or resource-readiness endpoints.
If this section is included in the first frontend version, label it as sample/demo or frontend-only data. Do not present sample resource quantities as live backend data. A later backend change will be needed for real resource persistence and synchronization.
4. Backend connection
For local development, the backend base URL is:
http://localhost:5001/api
Use an environment variable such as VITE_API_BASE_URL if the frontend uses Vite. Suggested local value:
VITE_API_BASE_URL=http://localhost:5001/api
Do not hardcode the backend URL in multiple components. Create one shared API service/helper for HTTP requests, JSON handling, and error handling.
Confirmed endpoints
Feature
Method
Endpoint
Request body
Health check
GET
/health
None
Execution order
POST
/schedule/order
{ "tasks": [...] }
Critical path
POST
/schedule/critical-path
{ "tasks": [...] }
Priority scheduling
POST
/schedule/priority
{ "tasks": [...] }
Delay analysis
POST
/schedule/delay
{ "tasks": [...], "taskId": "T3", "delayDays": 2 }
Full local URLs:
GET  http://localhost:5001/api/health
POST http://localhost:5001/api/schedule/order
POST http://localhost:5001/api/schedule/critical-path
POST http://localhost:5001/api/schedule/priority
POST http://localhost:5001/api/schedule/delay
Send JSON requests with the Content-Type: application/json header.
API behavior and errors
The current schedule controller expects req.body.tasks to be an array.
Successful valid scheduling result: HTTP 200
Invalid task input: HTTP 400
Dependency cycle: HTTP 409 when the service returns hasCycle: true
Unknown route: HTTP 404
Display useful messages from the response (especially its errors field, if present). Handle network failures, server errors, loading states, and empty results. Do not assume every response has the same fields; inspect each endpoint's real JSON response and render the fields it actually returns.
5. Task data structure
The graph builder accepts task objects with this structure:
{
  "id": "T1",
  "taskName": "Identify affected areas",
  "description": "Identify and record the affected locations",
  "duration": 2,
  "dependencies": [],
  "priority": "High",
  "status": "Pending"
}
Field rules:
Field
Requirement
Notes
id
Required string
Must be unique and non-empty
taskName
Optional string
Defaults to the task ID if omitted
description
Optional string
Defaults to an empty string
duration
Required number
Must be finite and greater than or equal to zero; measured in days for this project UI
dependencies
Optional array of strings
Each entry is the ID of a prerequisite task; defaults to []
priority
Optional
High, Medium, Low, or 1, 2, 3; defaults to Medium
status
Optional
Pending, In Progress, or Completed; defaults to Pending
Dependency direction: if task T2 depends on T1, then T1 must finish before T2 can start.
Example: "dependencies": ["T1"] means the task cannot start until T1 is complete.
Example emergency task dataset
Use this only as sample/demo input. It is not automatically stored by the backend.
{
  "tasks": [
    {
      "id": "T1",
      "taskName": "Identify affected areas",
      "duration": 2,
      "dependencies": [],
      "priority": "High",
      "status": "Pending"
    },
    {
      "id": "T2",
      "taskName": "Assess relief requirements",
      "duration": 1,
      "dependencies": ["T1"],
      "priority": "High",
      "status": "Pending"
    },
    {
      "id": "T3",
      "taskName": "Arrange food supplies",
      "duration": 3,
      "dependencies": ["T2"],
      "priority": "Medium",
      "status": "Pending"
    },
    {
      "id": "T4",
      "taskName": "Prepare temporary shelters",
      "duration": 2,
      "dependencies": ["T2"],
      "priority": "High",
      "status": "Pending"
    },
    {
      "id": "T5",
      "taskName": "Distribute relief supplies",
      "duration": 1,
      "dependencies": ["T3", "T4"],
      "priority": "High",
      "status": "Pending"
    }
  ]
}
6. Suggested UI layout and visual direction
Create a polished, responsive dashboard suitable for an emergency operations control room.
Suggested direction:
Dark navy/charcoal background
Cyan or blue accent color for primary actions and data visualization
Clear status colors for pending, in-progress, completed, and delayed states
Persistent sidebar navigation on desktop; collapsible navigation on smaller screens
Summary cards, readable tables, charts, and dependency/timeline visualizations
Accessible contrast, readable labels, clear form validation, and responsive layouts
Suggested navigation:
Overview
Tasks
Execution Schedule
Critical Path
Priority Queue
Delay Analysis
Resource Readiness (demo/future until backend support is added)
The UI should be professional and information-dense without becoming cluttered. Do not copy another project's branding or assume this is an e-commerce or medical-radiology application; TaskFlow is for emergency relief coordination.
7. Frontend technical expectations
Use the frontend framework and build setup agreed by the team (React + Vite is a suitable option).
Keep API calls in a shared service/module rather than scattering fetch calls across components.
Keep reusable components for navigation, cards, tables, forms, status labels, and charts.
Maintain a clear separation between UI state and backend-computed scheduling results.
Show loading indicators while requests are running.
Show success, validation, cycle, and network-error states.
Validate task IDs, durations, dependencies, and delay values before requests.
Avoid duplicate task IDs and references to nonexistent dependency IDs.
Do not silently swallow API errors.
Include a short README section explaining how to install and run the frontend and configure its backend URL.
8. Out of scope for the current frontend handoff
Unless the team separately agrees to extend the backend, do not assume these are implemented:
User login, signup, authentication, or role management
Persistent task CRUD endpoints
Resource inventory CRUD or live resource readiness
Live maps, GPS tracking, or real-time vehicle tracking
Real-time notifications or live collaboration
The project ground rules explicitly exclude authentication. Keep the application focused on the relief-coordination workflow.
9. Acceptance checklist
The frontend handoff is complete when:
[ ]
The app starts using documented commands.
[ ]
The dashboard layout is responsive.
[ ]
Users can enter and manage a task list in the frontend.
[ ]
The health endpoint can be checked from the frontend or documented as a connectivity check.
[ ]
Execution order is requested from /schedule/order and displayed.
[ ]
Critical path analysis is requested from /schedule/critical-path and displayed.
[ ]
Priority scheduling is requested from /schedule/priority and displayed.
[ ]
Delay analysis is requested from /schedule/delay and displayed.
[ ]
Invalid input and dependency cycles are communicated clearly.
[ ]
Loading, empty, and network-error states are handled.
[ ]
Resource readiness is clearly marked as demo/frontend-only until a backend API exists.
[ ]
No existing algorithm or backend files have been rewritten or deleted.
[ ]
The frontend README documents setup and API configuration.
10. Developer handoff note
Please develop the frontend against the existing backend and algorithms. Start by checking the actual API responses from the running backend, then build the UI around those responses. Keep frontend changes in the frontend area, avoid modifying the algorithm/backend implementation without coordinating with the backend developer, and report any missing API capability rather than simulating it as a completed backend feature.