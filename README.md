# TaskFlow — Project & Task Management

A full-stack web application for managing projects, assigning tasks, and tracking progress with role-based access control.

## 🚀 Live Demo

> **Live URL:** `<your-railway-url>` (update after deployment)
> **GitHub:** `<your-github-url>`

---

##  Features

### Authentication
- JWT-based signup & login
- Role selection: **Admin** or **Member**
- Protected routes + auto-redirect

### Project Management
- Create, view, update, archive, delete projects
- Project deadlines and status tracking
- Progress bar based on task completion

### Team Management
- Add/remove members by email
- Per-project roles: admin or member
- Global admin can manage all projects and users

### Task Management
- Create tasks with title, description, status, priority, assignee, due date
- Statuses: `todo` → `in_progress` → `review` → `done`
- Priorities: low / medium / high / urgent
- Click checkbox to toggle done/todo instantly
- Filter tasks by status

### Dashboard
- Task stats: total, in progress, review, done, **overdue**
- Recent activity feed
- Overdue task alerts

### Admin Panel
- View all registered users
- Change user roles (admin ↔ member)
- Delete users

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6, TanStack Query, Recharts |
| Backend | Node.js, Express.js |
| Database | PostgreSQL via Sequelize ORM |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Validation | express-validator |
| Deployment | Railway |

---

## 📡 REST API Reference

### Auth
```
POST /api/auth/signup    — Register (name, email, password, role)
POST /api/auth/login     — Login (email, password) → { token, user }
GET  /api/auth/me        — Get current user (requires auth)
```

### Projects
```
GET    /api/projects              — List all accessible projects
POST   /api/projects              — Create project
GET    /api/projects/:id          — Get project + tasks + members
PUT    /api/projects/:id          — Update project
DELETE /api/projects/:id          — Delete project (owner/admin only)
GET    /api/projects/:id/members  — List project members
POST   /api/projects/:id/members  — Add member { userId, role }
DELETE /api/projects/:id/members/:userId — Remove member
```

### Tasks
```
GET    /api/projects/:projectId/tasks           — List tasks (filterable by status, priority, assigneeId)
POST   /api/projects/:projectId/tasks           — Create task
GET    /api/projects/:projectId/tasks/:taskId   — Get task
PUT    /api/projects/:projectId/tasks/:taskId   — Update task
DELETE /api/projects/:projectId/tasks/:taskId   — Delete task
```

### Users (Admin only)
```
GET    /api/users            — List all users
PUT    /api/users/:id        — Update user
DELETE /api/users/:id        — Delete user
GET    /api/users/dashboard  — Dashboard stats for current user
```

---

## Role-Based Access Control

| Action | Admin | Project Admin | Member |
|--------|-------|--------------|--------|
| Create project | ✅ | ✅ | ✅ |
| Delete project | ✅ | ✅ (own) |  |
| Add/remove members | ✅ | ✅ | |
| Create task | ✅ | ✅ | ✅ |
| Edit any task | ✅ | ✅ | Own only |
| Delete task | ✅ | ✅ | Own only |
| Manage all users | ✅ |  |  |
| See all projects | ✅ | | Own only |

---

## 🗃 Database Schema

```
User
  id (UUID PK), name, email (unique), password (hashed), role (admin|member)

Project
  id (UUID PK), name, description, status (active|completed|archived),
  deadline, ownerId (FK → User)

ProjectMember
  id, projectId (FK), userId (FK), role (admin|member)

Task
  id (UUID PK), title, description,
  status (todo|in_progress|review|done),
  priority (low|medium|high|urgent),
  dueDate, projectId (FK), assigneeId (FK → User), creatorId (FK → User)
```

---

## ⚙️ Local Development

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### Setup

```bash
# Clone the repo
git clone <your-repo-url>
cd taskflow

# Install dependencies
npm run install:all

# Configure backend
cp backend/.env.example backend/.env
# Edit backend/.env with your DB credentials

# Configure frontend (dev)
cp frontend/.env.example frontend/.env

# Run both (two terminals)
npm run dev:backend    # http://localhost:5000
npm run dev:frontend   # http://localhost:3000
```

Backend `.env`:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/taskflow
JWT_SECRET=your-super-secret-key
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

---

## 🚂 Deploy to Railway

### Step 1 — Provision PostgreSQL
1. Go to [railway.app](https://railway.app) → New Project → Add PostgreSQL
2. Copy the `DATABASE_URL` from the Variables tab

### Step 2 — Deploy the app
1. New Service → Deploy from GitHub → select this repo
2. Set environment variables:
   ```
   DATABASE_URL=<from step 1>
   JWT_SECRET=<generate a random 64-char string>
   NODE_ENV=production
   PORT=5000
   CLIENT_URL=<your-railway-domain>
   ```
3. Railway auto-detects `nixpacks.toml` and builds frontend + starts backend
4. App will be live at your Railway domain

### Step 3 — Verify
```
GET <your-url>/api/health  →  { "status": "ok" }
```

---

## 📁 Project Structure

```
taskflow/
├── backend/
│   └── src/
│       ├── config/database.js
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── projectController.js
│       │   ├── taskController.js
│       │   └── userController.js
│       ├── middleware/auth.js
│       ├── models/
│       │   ├── User.js, Project.js, Task.js, ProjectMember.js, index.js
│       ├── routes/
│       │   ├── auth.js, projects.js, tasks.js, users.js
│       └── index.js
├── frontend/
│   └── src/
│       ├── components/ui/Layout.js
│       ├── context/AuthContext.js
│       ├── pages/
│       │   ├── LoginPage.js, SignupPage.js
│       │   ├── DashboardPage.js, ProjectsPage.js
│       │   ├── ProjectDetailPage.js, UsersPage.js
│       ├── utils/api.js
│       ├── App.js, index.css
├── railway.json
├── nixpacks.toml
└── README.md
```