# Zippy

A full-stack Kanban project and task management web app inspired by Jira. Teams can create projects, manage members, assign tasks, drag cards across status columns, and see board updates live across open browsers.

**Live App:** [zippy.reik1.me](https://zippy.reik1.me) — use the **Try Demo** button on the login screen to explore with preloaded projects and tasks without creating an account.

---

## Features

- **Authentication & Demo Mode:** Register, log in, log out, change password, reset a forgotten password via email, or launch a one-click demo workspace that resets to clean sample data.
- **Projects & Roles:** Create, edit, color-code, and delete projects. Each project tracks `owner` and `member` roles — owners manage project details and team members, while any project member can create and update tasks.
- **Kanban Board:** View and move tasks across **Todo**, **In Progress**, and **Done** columns with drag-and-drop (`@dnd-kit/react`), priorities (`low`, `medium`, `high`), due dates, and assignees.
- **Real-Time Board Sync:** Task creates, edits, moves, and deletes broadcast to other connected members viewing the same project via Socket.IO project rooms.
- **Assigned Tasks Dashboard & Filters:** Home dashboard showing all tasks assigned to the logged-in user across projects, plus search, priority, and assignee filtering.
- **Responsive UX:** Column loading skeletons, retry controls on failed requests, toast notifications, and a brief undo window before deleting a task.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, `@dnd-kit/react`, Socket.IO Client, `react-hot-toast`
- **Backend:** Node.js, Express, MongoDB (Mongoose), Socket.IO, JWT (`jsonwebtoken`), `bcryptjs`, `express-rate-limit`, Resend
- **Hosting:** Vercel (frontend), Render (backend), MongoDB Atlas (database)

---

## Project Structure

```text
.
├── backend/
│   ├── controllers/   # Request handlers for auth, projects, tasks, and users
│   ├── middleware/    # JWT auth verification and project role checks
│   ├── models/        # Mongoose schemas (User, Project, Task)
│   ├── routes/        # Express API route definitions
│   ├── utils/         # Membership helpers, email sender, demo data reset
│   └── server.js      # Express app, Socket.IO server, and MongoDB connection
└── frontend/
    └── src/
        ├── components/ # Kanban board, layout (sidebar/topbar), and modals
        ├── context/    # AuthContext for session state
        ├── hooks/      # useProjectSocket for live project updates
        ├── pages/      # Login, Register, Password Reset, Dashboard, Project
        └── services/   # Fetch wrapper and API service helpers
```

---

## Data Models

- **User:** `name`, `email`, hashed `password`, `tokenVersion` (for invalidating old tokens on logout or password change), password reset token fields, and `isDemo` flag.
- **Project:** `name`, `description`, sidebar `color`, and `members` array storing `{ user, role }` (`owner` or `member`).
- **Task:** `title`, `description`, `status` (`todo`, `in-progress`, `done`), `priority` (`low`, `medium`, `high`), `project`, `assignee`, and `dueDate`.

---

## API Overview

Protected routes expect an `Authorization: Bearer <token>` header.

### Auth (`/api/auth`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user and return a JWT |
| `POST` | `/api/auth/login` | Public | Log in with email and password and return a JWT |
| `POST` | `/api/auth/demo` | Public | Reset sample data and log into the shared demo account |
| `POST` | `/api/auth/logout` | Protected | Invalidate the user's active tokens |
| `POST` | `/api/auth/change-password` | Protected | Update the logged-in user's password |
| `POST` | `/api/auth/forgot-password` | Public | Send a time-limited password reset email |
| `POST` | `/api/auth/reset-password/:token` | Public | Set a new password using a valid reset token |

### Projects (`/api/projects`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/projects` | Protected | List projects the logged-in user belongs to |
| `POST` | `/api/projects` | Protected | Create a project with the creator as `owner` |
| `PUT` | `/api/projects/:id` | Owner | Update project name, description, or color |
| `DELETE` | `/api/projects/:id` | Owner | Delete a project and its tasks |
| `POST` | `/api/projects/:id/members` | Owner | Add an existing user to the project by email |
| `PATCH` | `/api/projects/:id/members/:userId` | Owner | Update a member's role (`owner` / `member`) |
| `DELETE` | `/api/projects/:id/members/:userId` | Owner | Remove a member and unassign their tasks on that project |

### Tasks (`/api/tasks`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tasks/assigned/me` | Protected | List tasks assigned to the logged-in user across all projects |
| `GET` | `/api/tasks/:projectId` | Member | List tasks for a project (supports optional `status`, `priority`, and `assignee` query params) |
| `POST` | `/api/tasks` | Member | Create a task on a project |
| `PUT` | `/api/tasks/:id` | Member | Update task details, assignee, or status |
| `DELETE` | `/api/tasks/:id` | Member | Delete a task |

### Users (`/api/users`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | Protected | List registered users (`name` and `email`) for member assignment |

---

## Running Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/hkofficial8/Zippy.git
   cd Zippy
   ```

2. **Configure environment variables**
   - Copy `backend/.env.example` to `backend/.env` and set your local MongoDB connection string, JWT secret, `CLIENT_URL`, and optional Resend settings for password reset emails.
   - Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` (defaults to `http://localhost:5000`).

3. **Install dependencies**
   ```bash
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   ```

4. **Start both servers**
   ```bash
   npm run dev
   ```
   The frontend runs on `http://localhost:5173` and the backend API runs on `http://localhost:5000`.
