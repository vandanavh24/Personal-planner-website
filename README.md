# Planora — Personal Planner (MERN Stack)

A full-stack Personal Planner web application built with **MongoDB, Express.js, React.js, Node.js, Mongoose, Tailwind CSS, Axios, JWT, and bcrypt**.

## Features

- **Authentication & Security**: User registration, login, logout, bcrypt password hashing, JWT authentication, protected frontend/backend routes, forgot/reset password flow, change password, rate limiting, Helmet security headers, and strict per-user data isolation.
- **Interactive Dashboard**: Personalized greeting, current date, quick-add task bar, dynamic KPI stats (total, completed, pending, overdue tasks, active goals, habit completion rate), today's tasks, upcoming events, active goals, today's habits, and weekly/monthly productivity charts (Recharts).
- **Task Management**: Full CRUD, priority (`High`, `Medium`, `Low`), status (`To Do`, `In Progress`, `Completed`), categories, due date & time, search, multi-filter, and sorting.
- **Calendar & Scheduling**: Monthly, weekly, and daily views (`react-big-calendar` + `date-fns`) displaying both calendar events and scheduled tasks, plus event CRUD and an upcoming events sidebar.
- **Habit Tracker**: Daily/weekly habits, 7-day interactive check-in matrix, automatic current & best streak calculation, duplicate completion prevention, weekly/monthly charts, and completion history.
- **Goal Management**: Create/edit/delete goals, target dates, progress slider and quick increments, automatic completion at 100%, and status filters.
- **Notifications & Reminders**: In-app reminder engine (`node-cron` + on-demand sync) for upcoming tasks, upcoming calendar events, and overdue tasks, with unread badge, read/unread management, and user preferences.
- **Profile & Settings**: Profile editing, profile picture upload (`multer`), light/dark/system theme persistence, notification preferences, password updates, sign out, and permanent account deletion.

---

## Project Structure

```text
Personal Planner-website/
├── backend/
│   ├── config/          # Environment & MongoDB connection
│   ├── controllers/     # Request handlers per domain
│   ├── jobs/            # node-cron reminder scheduler
│   ├── middleware/      # JWT auth, Zod validation, Multer uploads, error handler
│   ├── models/          # Mongoose schemas (7 collections)
│   ├── routes/          # Express REST API routers
│   ├── services/        # Analytics, notification sync, token helpers
│   ├── tests/           # API integration test suite (node --test)
│   ├── uploads/         # Uploaded user profile avatars
│   ├── validators/      # Zod request validation schemas
│   ├── app.js           # Express app configuration
│   ├── index.js         # HTTP server & DB bootstrap
│   └── .env.example
├── frontend/
│   ├── public/          # Static assets & Netlify _redirects
│   ├── src/
│   │   ├── api/         # Axios instance & API service modules
│   │   ├── components/  # Reusable UI primitives & AppLayout
│   │   ├── context/     # AuthContext & ThemeContext
│   │   ├── pages/       # Auth, Dashboard, Tasks, Calendar, Habits, Goals, Notifications, Settings
│   │   ├── App.jsx
│   │   └── index.css
│   ├── vercel.json      # Vercel SPA rewrite configuration
│   └── .env.example
├── render.yaml          # Render backend deployment blueprint
└── README.md
```

---

## Database Collections (MongoDB + Mongoose)

1. **`users`**: `name`, `email` (unique), `password` (bcrypt hashed), `avatarUrl`, `themePreference`, `notificationPreferences`, reset token hash/expiry, timestamps.
2. **`tasks`**: `user` (ObjectId), `title`, `description`, `dueDate`, `priority`, `category`, `status`, `completedAt`, timestamps.
3. **`events`**: `user` (ObjectId), `title`, `description`, `startDate`, `endDate`, `allDay`, `category`, `color`, `location`, timestamps.
4. **`habits`**: `user` (ObjectId), `name`, `description`, `frequency`, `targetDaysPerWeek`, `category`, `color`, `archived`, timestamps.
5. **`habitcompletions`**: `user` (ObjectId), `habit` (ObjectId), `dateKey` (`YYYY-MM-DD`), `completedAt`, `notes`, timestamps. Unique compound index on `{ user, habit, dateKey }` prevents duplicate completions.
6. **`goals`**: `user` (ObjectId), `title`, `description`, `category`, `targetDate`, `progress`, `status`, `milestones`, `completedAt`, timestamps.
7. **`notifications`**: `user` (ObjectId), `type`, `title`, `message`, `relatedModel`, `relatedId`, `scheduledFor`, `isRead`, `dedupeKey`, timestamps.

---

## API Endpoints

All routes except `/`, `/api/health`, `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/forgot-password`, and `/api/auth/reset-password` require `Authorization: Bearer <token>`.

- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `PUT /api/auth/change-password`
- **Users**: `GET /api/users/profile`, `PUT /api/users/profile`, `POST /api/users/avatar`, `DELETE /api/users/account`
- **Dashboard**: `GET /api/dashboard`
- **Tasks**: `GET /api/tasks`, `POST /api/tasks`, `GET /api/tasks/:id`, `PUT /api/tasks/:id`, `PATCH /api/tasks/:id/toggle`, `DELETE /api/tasks/:id`
- **Events**: `GET /api/events`, `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`
- **Habits**: `GET /api/habits`, `POST /api/habits`, `PUT /api/habits/:id`, `POST /api/habits/:id/toggle`, `DELETE /api/habits/:id`, `GET /api/habits/history`
- **Goals**: `GET /api/goals`, `POST /api/goals`, `PUT /api/goals/:id`, `PATCH /api/goals/:id/progress`, `DELETE /api/goals/:id`
- **Notifications**: `GET /api/notifications`, `POST /api/notifications/sync`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications/:id`

---

## Setup & Installation

### 1. Environment Variables

Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/personal-planner
JWT_SECRET=replace-with-a-long-random-secret-at-least-32-chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Create `frontend/.env` (optional in local dev since Vite proxies `/api` to `http://localhost:5000`):
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. MongoDB Setup

- **MongoDB Atlas (Recommended for Deployment)**:
  1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
  2. Create a database user and add your IP address (or `0.0.0.0/0` for cloud hosts) in **Network Access**.
  3. Copy the `mongodb+srv://...` connection string into `backend/.env` as `MONGODB_URI`.
- **Local MongoDB**:
  Start the local MongoDB service and set `MONGODB_URI=mongodb://127.0.0.1:27017/personal-planner`.

### 3. Install & Run Locally

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and backend runs on `http://localhost:5000`.

### 4. Testing & Production Build

```bash
# Backend API integration tests (requires running MongoDB instance)
cd backend
npm test

# Frontend lint and production build
cd frontend
npm run lint
npm run build
```

---

## Deployment Instructions

### Backend (Render)
1. Push the repository to GitHub.
2. Create a new **Web Service** on Render pointing to `backend/` (or use the included `render.yaml`).
3. Set Build Command: `npm install`, Start Command: `npm start`.
4. Add Environment Variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, and `CLIENT_URL=<your-vercel-or-netlify-url>`.

### Frontend (Vercel or Netlify)
1. Import the repository and set the root directory to `frontend`.
2. Build Command: `npm run build`, Output Directory: `dist`.
3. Add Environment Variable: `VITE_API_URL=https://<your-render-backend>.onrender.com/api`.
4. SPA rewrites are already configured via `frontend/vercel.json` (Vercel) and `frontend/public/_redirects` (Netlify).

> **Note on Password Reset Emails & Browser Push**: The app implements a full in-app notification & reminder system and forgot/reset password token flow. Automated email delivery requires configuring an SMTP provider (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) in `backend/.env`.
