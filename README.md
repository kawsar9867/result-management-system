# EduFlow SMS — Full-Stack Student Management System (MERN / Next.js)

EduFlow SMS is a full-stack Student Management System combining the existing **Next.js + Tailwind CSS + HeroUI** frontend with a dedicated **Express.js + MongoDB + Mongoose + JWT + bcrypt** backend server.

---

## Architecture Overview

```text
result-management-system/
├── backend/                  # Dedicated Express.js REST API server
│   ├── config/db.js          # Reusable Mongoose connection (fail-fast on error)
│   ├── controllers/          # Auth, Students, Teachers, Courses, Classes, Attendance,
│   │                         # Examinations, Results, Payments, Notices, Dashboard,
│   │                         # Reports, Settings, Upload
│   ├── middleware/           # JWT auth, RBAC role guards, validation, rate-limit, errors
│   ├── models/               # Mongoose schemas with validation, indexes & timestamps
│   ├── routes/               # Express REST route modules
│   ├── utils/                # JWT cookie helpers, grades/GPA calculator, response helpers
│   ├── .env                  # Backend environment variables (gitignored)
│   ├── .env.example          # Backend env template
│   ├── seed.js               # Optional one-time MongoDB seeder (npm run seed)
│   ├── server.js             # Express entry point
│   └── package.json
├── src/                      # Existing Next.js frontend (HeroUI + Tailwind CSS)
│   ├── lib/api.js            # Reusable API client using NEXT_PUBLIC_API_URL
│   ├── context/AuthContext.jsx
│   ├── hooks/useFetch.js
│   ├── proxy.js              # Route guard for /dashboard, /login, /register
│   └── ...
├── .env.local                # Frontend public API URL (NEXT_PUBLIC_API_URL only)
├── .env.example              # Frontend env template
└── package.json
```

---

## Prerequisites

- **Node.js** 18+ (tested with Node 24)
- **MongoDB** (either a local MongoDB Community Server or a MongoDB Atlas cluster URI)

> The Express backend intentionally **refuses to start** if MongoDB is unreachable or `MONGODB_URI` is missing.

---

## 1. Installation

Install frontend dependencies (from the repo root):

```bash
npm install
```

Install backend dependencies:

```bash
cd backend
npm install
```

---

## 2. Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and configure your values:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/eduflow_sms
JWT_SECRET=replace-with-a-long-random-secret-key
JWT_EXPIRES_IN=7d
PORT=5000
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

- For **MongoDB Atlas**, set `MONGODB_URI` to your `mongodb+srv://...` connection string.
- Never expose `MONGODB_URI` or `JWT_SECRET` in frontend code or `NEXT_PUBLIC_*` variables.
- In production, `CLIENT_URL` accepts a single URL or comma-separated allowed origins.

### Frontend (`.env.local`)

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## 3. Running the Application

### Start MongoDB

- **Local MongoDB:** Start your `mongod` service so it listens on `127.0.0.1:27017`.
- **MongoDB Atlas:** Ensure your IP is allowlisted and `MONGODB_URI` is updated in `backend/.env`.

### Optional: Seed Initial Accounts & Sample Data

To populate starter accounts (`Super Admin`, `Admin`, `Teacher`, `Student`) and initial academic records in an empty database:

```bash
cd backend
npm run seed
```

Default password for seeded accounts: `password123`
- Super Admin: `superadmin@eduflow.edu`
- Admin: `admin@eduflow.edu`
- Teacher: `teacher@eduflow.edu`
- Student: `student@eduflow.edu`

### Start the Express.js Backend

```bash
cd backend
npm run dev       # Development with nodemon
# or
npm start         # Production
```

Backend runs at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### Start the Next.js Frontend

In a second terminal from the repository root:

```bash
npm run dev       # Development
# or
npm run build
npm start         # Production
```

Frontend runs at `http://localhost:3000`.

---

## 4. Authentication & Security

- **Password Hashing:** `bcrypt` with 10 salt rounds. `passwordHash` has `select: false` and is stripped from all JSON responses.
- **JWT Sessions:** Signed HS256 JWT stored in an **HTTP-only cookie** (`eduflow_token`). `sameSite: "lax"` in development; `secure: true` in production/HTTPS.
- **Bearer Support:** Protected routes also accept `Authorization: Bearer <token>` for API testing tools (curl/Postman).
- **Authoritative RBAC:** `authMiddleware.js` loads the user directly from MongoDB on every request. Frontend role claims are never trusted.
- **Privacy Enforcement:**
  - **Super Admin / Admin:** Full system access, CRUD on students/teachers/courses/classes/payments, dashboard analytics, settings, and user role management.
  - **Teacher:** View students/teachers/courses/classes, manage attendance, examinations, results, notices, and view reports.
  - **Student:** Restricted to their own profile, own attendance records, own published results, and own payment invoices.
- **Hardening:** Helmet security headers, strict `CLIENT_URL` CORS allowlist with `credentials: true`, auth endpoint rate limiting (`express-rate-limit`), input validation (`express-validator`), and centralized error handling.

---

## 5. REST API Endpoints

All responses follow a consistent JSON envelope:

```json
{
  "success": true,
  "message": "Student created successfully",
  "data": {}
}
```

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new account (hashes password, sets HTTP-only JWT cookie)
- `POST /api/auth/login` — Authenticate with email/password (sets HTTP-only JWT cookie)
- `POST /api/auth/logout` — Clear authentication cookie
- `GET /api/auth/me` — Get current authenticated user profile
- `PATCH /api/auth/update-profile` — Update logged-in user's profile/preferences
- `PATCH /api/auth/change-password` — Change password (`POST` alias also supported)
- `POST /api/auth/forgot-password` — Reset password flow
- `GET /api/auth/users` — *(Admin)* List all users
- `PATCH /api/auth/users/:id/role` — *(Admin)* Update a user's role or status

### Students (`/api/students`)
- `GET /api/students` — Search, filter (`className`, `department`, `section`, `status`), paginate (`page`, `limit`). Students see only their own record.
- `GET /api/students/profile` — Get the logged-in student's linked profile
- `GET /api/students/:id` — Get single student (privacy-checked for Students)
- `POST /api/students` — *(Admin)* Create student
- `PATCH /api/students/:id` (`PUT` alias) — *(Admin)* Update student
- `DELETE /api/students/:id` — *(Admin)* Delete student

### Teachers (`/api/teachers`)
- `GET /api/teachers` — *(Admin/Teacher)* List & search teachers
- `GET /api/teachers/:id` — *(Admin/Teacher)* Get teacher details
- `POST /api/teachers` — *(Admin)* Create teacher
- `PATCH /api/teachers/:id` (`PUT` alias) — *(Admin)* Update teacher & assignments
- `DELETE /api/teachers/:id` — *(Admin)* Delete teacher

### Courses (`/api/courses`)
- `GET /api/courses` — List/filter courses (`search`, `className`, `department`, `assignedOnly`)
- `GET /api/courses/:id` — Get single course
- `POST /api/courses` — *(Admin)* Create course
- `PATCH /api/courses/:id` (`PUT` alias) — *(Admin)* Update course / assign teacher
- `DELETE /api/courses/:id` — *(Admin)* Delete course

### Classes (`/api/classes`)
- `GET /api/classes` — List classes with live MongoDB student counts
- `GET /api/classes/:id` — Get class details
- `POST /api/classes` — *(Admin)* Create class
- `PATCH /api/classes/:id` (`PUT` alias) — *(Admin)* Update class
- `DELETE /api/classes/:id` — *(Admin)* Delete class

### Attendance (`/api/attendance`)
- `GET /api/attendance` — Filter by `date`, `className`, `section`, `studentId`; returns attendance percentage summary (privacy-scoped for Students)
- `GET /api/attendance/:id` — Get single attendance sheet
- `POST /api/attendance` — *(Admin/Teacher)* Mark or update daily attendance sheet
- `PATCH /api/attendance/:id` (`PUT` alias) — *(Admin/Teacher)* Update attendance sheet
- `DELETE /api/attendance/:id` — *(Admin)* Delete attendance sheet

### Examinations (`/api/examinations`)
- `GET /api/examinations` — List examinations
- `GET /api/examinations/:id` — Get single examination
- `POST /api/examinations` — *(Admin/Teacher)* Create examination
- `PATCH /api/examinations/:id` (`PUT` alias) — *(Admin/Teacher)* Update examination
- `DELETE /api/examinations/:id` — *(Admin/Teacher)* Delete examination

### Results (`/api/results`)
- `GET /api/results` — Filter by `examId`, `className`, `studentId`, `search` (Students see only their own published results)
- `GET /api/results/:id` — Get single result
- `POST /api/results` — *(Admin/Teacher)* Save marks and auto-calculate grades, percentage, GPA, and Pass/Fail
- `PATCH /api/results/:id` (`PUT` alias) — *(Admin/Teacher)* Update marks or publish status
- `DELETE /api/results/:id` — *(Admin/Teacher)* Delete result

### Fees & Payments (`/api/payments`)
- `GET /api/payments` — Filter by `status`, `feeType`, `studentId`, `search`; calculates `totalRevenue`, `pendingAmount`, and `outstandingBalance` (privacy-scoped for Students)
- `GET /api/payments/:id` — Get single invoice
- `POST /api/payments` — *(Admin)* Create fee invoice
- `PATCH /api/payments/:id` (`PUT` alias) — *(Admin)* Record payment and auto-update status
- `DELETE /api/payments/:id` — *(Admin)* Delete invoice

### Notices, Dashboard, Reports, Settings & Uploads
- `GET / POST /api/notices` & `GET / PATCH / PUT / DELETE /api/notices/:id`
- `GET /api/dashboard/stats` (`GET /api/dashboard` alias) — Real MongoDB statistics & charts
- `GET /api/reports` — *(Admin/Teacher)* Real MongoDB analytical reports
- `GET / PUT / PATCH /api/settings` — Profile, preferences, and *(Admin)* institution settings
- `POST /api/upload` — Authenticated image upload (PNG/JPG/WEBP/GIF, max 2MB)

---

## 6. Testing Authentication with `curl`

```bash
# 1. Register a user (saves HTTP-only JWT cookie to cookies.txt)
curl -i -c cookies.txt -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Test Admin","email":"testadmin@eduflow.edu","password":"password123","role":"Admin"}'

# 2. Fetch current profile using the HTTP-only cookie
curl -b cookies.txt http://localhost:5000/api/auth/me

# 3. Create a student (Admin only)
curl -b cookies.txt -X POST http://localhost:5000/api/students \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Jane Doe","email":"jane.doe@eduflow.edu","phone":"555-0199","className":"Grade 10","section":"A"}'

# 4. Logout (clears cookie)
curl -b cookies.txt -c cookies.txt -X POST http://localhost:5000/api/auth/logout

# 5. Verify protected route returns 401 after logout
curl -i -b cookies.txt http://localhost:5000/api/auth/me
```
