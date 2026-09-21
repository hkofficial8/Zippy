# Mini Jira

A full-stack task management application inspired by Jira, designed to help teams organize projects and track tasks efficiently using a Kanban-style board.

## 🚀 Tech Stack

### Frontend
- **Framework:** React 19 with Vite
- **Styling:** Tailwind CSS
- **State Management:** React Context API (`AuthContext`)
- **Icons:** `react-icons`
- **Architecture:** Component-based architecture featuring layouts, Kanban board columns, modals (Project/Task creation), and dedicated pages (Dashboard, Login, Register).

### Backend (API)
- **Runtime:** Node.js
- **Framework:** Express.js
- **Architecture:** RESTful API with modular routes, controllers, and middleware.

### Database
- **Database:** MongoDB
- **ODM:** Mongoose
- **Models:** 
  - `User`: Stores user details and securely hashed passwords.
  - `Project`: Manages project information and ownership.
  - `Task`: Tracks task status (todo, in-progress, done), priority (low, medium, high), assignment, and due dates.

## 🔐 Authentication & Security
- **JWT (JSON Web Tokens):** Used for secure, stateless authentication and session management.
- **Password Hashing:** `bcryptjs` is used to encrypt user passwords before saving them to the database.
- **Protected Routes:** Custom `protect` middleware ensures only authenticated users can access projects and tasks.

## 🛣️ API Routes

### Auth Routes (`/api/auth`)
- `POST /register`: Register a new user.
- `POST /login`: Authenticate a user and return a JWT.

### Project Routes (`/api/projects`)
- `POST /`: Create a new project (Protected).
- `GET /`: Retrieve all projects for the logged-in user (Protected).

### Task Routes (`/api/tasks`)
- `POST /`: Create a new task within a project (Protected).
- `GET /:projectId`: Retrieve all tasks for a specific project (Protected).
- `PUT /:id`: Update task details, such as status or priority (Protected).
- `DELETE /:id`: Delete a task (Protected).

## 💡 Key Features
- **User Authentication:** Secure signup, login, and logout functionality.
- **Project Management:** Create and view projects.
- **Kanban Board:** Organize tasks visually by status (Todo, In-progress, Done).
- **Task Management:** Create, update, and manage task priorities and assignees.
- **Responsive UI:** Modern, clean, and responsive design built with Tailwind CSS.

## Run on another PC
`node_modules` is not in git. After clone, install packages locally and add your own env file.

1. `git clone https://github.com/hkofficial8/Jira.git`
2. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI` (and `JWT_SECRET`).
3. Install from the repo root, then each app:
   - `npm install`
   - `npm install --prefix backend`
   - `npm install --prefix frontend`
4. From the repo root: `npm run dev`

* **[2026-09-19 17:20] Added/Fixed:** Tickets can be dragged between Kanban columns to update status, with a drag overlay and no persisted card order yet.

* **[2026-09-19 23:58] Added/Fixed:** Board data loads behind a column skeleton with retry on failure, create actions show pending toasts, and ticket delete uses a 4-second undo window before the API call.

* **[2026-09-20 01:46] Added/Fixed:** Creating a ticket now appears on the current board immediately, and switching or creating a project no longer shows tickets from the previous project.

* **[2026-09-20] Added/Fixed:** Small frontend UI fixes for the sidebar project header, active-project state, Inter type, and search bar.
