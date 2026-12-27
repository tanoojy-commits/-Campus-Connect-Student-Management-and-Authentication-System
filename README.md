# CampusConnect – Full-Stack Student Management & Authentication System

## Departments, assessments and activity logs

Student forms use AIDE, AIML, AIDS, AIQE, AIAGA and CSE CORE, with years 1–4.
Existing records are not migrated. The admin dashboard reports records with
unrecognized departments so they can be reviewed individually.

Assessments use the four subjects in `shared/subjects.json`. Admins can create
drafts, edit marks, publish and delete results. Students see their own published
results and subject totals. The admin Activity Logs page is read-only.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | /api/assessments | Create an assessment |
| GET | /api/assessments | List assessments, optionally filter by department, year, subject or student ID |
| GET | /api/assessments/my | List the current student's published results |
| PUT | /api/assessments/:id | Update fields or publish with `{"published":true}` |
| DELETE | /api/assessments/:id | Delete an assessment |
| GET | /api/activity-logs | List logs with optional date, action, module, student and page filters |

Example assessment body, using an existing student ID in place of the placeholder

```json
{
  "studentId": "REPLACE_WITH_STUDENT_ID",
  "department": "AIDE",
  "year": 1,
  "subject": "Backend Development Fundamentals",
  "assessmentName": "Assignment 1",
  "assessmentDate": "2026-12-27",
  "maximumMarks": 20,
  "obtainedMarks": 16,
  "published": false
}
```

Activity entries are written after successful mutations. Bulk attendance records
are logged individually. A log write failure is reported in the response as a
warning and in the server log. The original change may already have been saved.
These writes are not transactional. Direct Atlas edits bypass application logs.

### Build and test

Run `npm ci`, then `npm run build` and `npm run test:production` to check the
compiled UI with synthetic, in-memory API responses. Run
`npm run test:population` and `node --test test/assessmentData.test.js` for
the data validation tests. These tests do not connect to Atlas.

For Render, use the repository root, build with `npm ci && npm run build` and
start with `npm start`. Configure the existing environment variables
`MONGODB_URL`, `JWT_SECRET`, `FRONTEND_URL` and any existing admin setup
variables in the service environment. Render supplies `PORT`. The frontend
production API base is `/api`.

For manual integration checks use a separate test database. Create an assessment,
publish it, refresh the page and check the student's results. Check the log list
after each successful change. Use the included Postman collection with your
own test environment values.

### Fictional student profiles

`database-import/students.profiles.json` contains 240 fictional profiles,
10 per department and year. It is a profile template and lacks the required
password field, so it is **not import-ready**. Do not import it directly.
Run `node scripts/checkStudentImport.js` to check the file for duplicates and
group counts. The optional `--database` flag performs a read-only collision
count against the configured database. Neither command imports records.

A complete full-stack web application built with **React + Vite + Tailwind CSS** on the frontend and a syllabus-compliant **Node.js + Express.js + MongoDB Atlas (Mongoose)** backend.

## Objectives

- Provide secure student registration and login using `bcryptjs` and JWT.
- Protect APIs and UI routes with role-based access control (`student` vs `admin`).
- Offer a self-service Student Dashboard & Profile editor and a full Admin Dashboard & Student Management directory.
- Perform every CRUD operation, search, filter, sort, pagination, and dashboard stat directly against MongoDB Atlas (no hardcoded or dummy records).

## Technology Stack

### Backend (Syllabus-Compliant)
- **Runtime & Framework:** Node.js (CommonJS), Express.js
- **Database:** MongoDB Atlas with Mongoose (`campusconnect_db`)
- **Security & Auth:** `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`
- **Dev & Testing:** `npm`, `nodemon`, Postman

### Frontend (UI)
- React.js, Vite, React Router DOM, Tailwind CSS, Axios, Lucide React

## Folder Structure

```text
├── server.js                              # Express API, CORS config, static serving for frontend/dist
├── package.json                           # Backend scripts (start, dev, create-admin, build)
├── .env                                   # Local backend secrets (ignored by git)
├── .env.example                           # Backend env template
├── config/db.js                           # MongoDB Atlas connection helper
├── models/Student.js                      # Mongoose Student schema & model
├── utils/validators.js                    # Pure JS validation helpers
├── middlewares/
│   ├── authenticateToken.js               # JWT verification + deleted-account DB check
│   ├── authorizeAdmin.js                  # Admin RBAC check
│   └── errorHandler.js                    # Centralized error handler
├── controllers/
│   ├── authController.js                  # Public registration & login
│   └── studentController.js               # Profile, stats & admin CRUD
├── routes/
│   ├── authRoutes.js                      # /api/auth endpoints
│   └── studentRoutes.js                   # /api/students endpoints
├── scripts/createAdmin.js                 # Secure one-time admin setup script
├── postman/CampusConnect.postman_collection.json
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── .env.example / .env.development / .env.production
│   └── src/
│       ├── api/axios.js                   # Axios client + Bearer interceptor
│       ├── context/AuthContext.jsx        # Session auth context (sessionStorage JWT)
│       ├── components/                    # Navbar, Sidebar, ProtectedRoute, Loading, ConfirmDialog
│       ├── pages/
│       │   ├── Home.jsx, Login.jsx, Register.jsx
│       │   ├── student/                   # Dashboard.jsx, Profile.jsx
│       │   └── admin/                     # Dashboard.jsx, Students.jsx, AddStudent.jsx, EditStudent.jsx, StudentDetails.jsx
│       ├── App.jsx
│       ├── main.jsx
│       └── index.css
├── API_DOCUMENTATION.md
├── DATABASE_DOCUMENTATION.md
├── EVALUATION_GUIDE.md
└── SYLLABUS_COMPLIANCE.md
```

## Local Setup & Execution

### 1. Backend Setup
```powershell
npm install
Copy-Item .env.example .env
```
Fill in `.env`:
```env
PORT=3000
MONGODB_URL=mongodb+srv://<username>:<password>@cluster.mongodb.net/campusconnect_db
JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=1d
FRONTEND_URL=http://localhost:5173
```

Create the first admin account (once):
```powershell
$env:ADMIN_NAME="Admin User"
$env:ADMIN_EMAIL="admin@campus.edu"
$env:ADMIN_PASSWORD="StrongPassword123!"
$env:ADMIN_STUDENT_ID="ADMIN001"
npm run create-admin
```

Start the backend on the port configured by `PORT` in the root `.env`.
The default is 3000. This workspace uses 3001 because 3000 was occupied:
```powershell
npm run dev
```

### 2. Frontend Setup
Open a second terminal:
```powershell
npm --prefix frontend install
npm --prefix frontend run dev
```
Open **`http://localhost:5173`** in your browser.

The development frontend proxies `/api` to the root `.env` port. Production
also uses `/api`. Restart Vite after changing the port.

### Interface navigation

The public page is available at `/`. Student entry points are
`/login` and `/register`, and the administrator entry point is
`/admin/login`.

Student workspace pages use `/student/dashboard`, `/student/profile` and
`/student/attendance` and `/student/announcements`. Edit your profile from
the profile page. Administrator workspace pages use `/admin/dashboard`,
`/admin/students`, `/admin/attendance`, `/admin/announcements` and
`/admin/profile`.

### Attendance and announcements

Choose a date, department and year in Attendance, then load the roster.
Only explicitly selected statuses are saved. Existing marks can be corrected
on the same screen. Select a student's History link to see their records.
Academic dates use Asia/Kolkata. An unmarked student is not counted as absent.

Announcements can be created, edited and deleted in the administrator portal.
Students see the latest published notices in their portal.

Attendance references the existing student record. Deleting a student with
attendance history is blocked with HTTP 409 so the history remains linked.
No existing records are migrated or deleted by this upgrade.

Public registration remains student registration. Administrator registration
with a key was not added in this upgrade. Existing administrator provisioning
remains available through the project’s existing setup process.

### Verification

The frontend production build and JavaScript syntax checks were run.
Live Atlas CRUD and Postman requests were not executed during this upgrade.
The Postman collection includes attendance and announcement request templates.
Set its local variables before running requests against a disposable test environment.

### Upgrade file summary

- Added `models/Attendance.js`, `models/Announcement.js` and `utils/academicDate.js`.
- Added `controllers/attendanceController.js`, `controllers/announcementController.js`,
  `routes/attendanceRoutes.js` and `routes/announcementRoutes.js`.
- Updated `server.js` and `controllers/studentController.js` for the new routes,
  dashboard counts and attendance-history deletion protection.
- Updated `frontend/src/App.jsx`, `components/Sidebar.jsx`,
  `components/PublicLayout.jsx`, `pages/Home.jsx`, both portal dashboards,
  `pages/admin/StudentDetails.jsx` and `pages/student/Profile.jsx` under
  `frontend/src`.
- Added `frontend/src/components/AttendanceHistory.jsx`,
  `AttendanceSummary.jsx`, `Announcements.jsx` and
  `frontend/src/pages/admin/Attendance.jsx`.
- Removed `frontend/src/pages/About.jsx` and
  `frontend/src/pages/admin/Departments.jsx`. The separate statistics route
  was removed.
- Updated `README.md`, `API_DOCUMENTATION.md`, `DATABASE_DOCUMENTATION.md`,
  `SYLLABUS_COMPLIANCE.md` and `postman/CampusConnect.postman_collection.json`.

## API Overview

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/register` | Public | Register a student (forces `role: "student"`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/students/profile` | Student / Admin | Retrieve own profile |
| `PUT` | `/api/students/profile` | Student / Admin | Update own `name`, `department`, `year`, `phone` |
| `GET` | `/api/students/stats` | Admin only | Live dashboard statistics from MongoDB |
| `POST` | `/api/students` | Admin only | Create a new student account (forces `role: "student"`) |
| `GET` | `/api/students` | Admin only | Search, filter, sort, and paginate records |
| `GET` | `/api/students/:id` | Admin only | Retrieve single student by MongoDB `_id` |
| `PUT` | `/api/students/:id` | Admin only | Update student `name`, `department`, `year`, `phone` |
| `DELETE` | `/api/students/:id` | Admin only | Delete a student record (blocks deleting admins) |

## Deploying on Render (Single Web Service)

1. Push your repository to GitHub (never commit `.env` or `frontend/.env`).
2. Create a new **Web Service** on Render connected to your repo.
3. Configure:
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. Add Render **Environment Variables**:
   - `MONGODB_URL` → your MongoDB Atlas URI ending in `/campusconnect_db`
   - `JWT_SECRET` → strong random secret string
   - `JWT_EXPIRES_IN` → `1d`
   - `NODE_ENV` → `production`
   *(Render supplies `PORT` automatically; `server.js` falls back to `3000` locally.)*
5. Express automatically serves the React build from `frontend/dist`, routes non-`/api` refreshes to `index.html`, and keeps all `/api/*` endpoints separate.

## Documentation

- [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
- [DATABASE_DOCUMENTATION.md](DATABASE_DOCUMENTATION.md)
- [EVALUATION_GUIDE.md](EVALUATION_GUIDE.md)
- [SYLLABUS_COMPLIANCE.md](SYLLABUS_COMPLIANCE.md)
- [postman/CampusConnect.postman_collection.json](postman/CampusConnect.postman_collection.json)
### Department planning

The shared list and aliases are in `shared/departments.json`. New student
department values are normalized to the approved names. Existing documents
are left unchanged, and department filters include recognized aliases.

Run the read-only count and population plan with

```powershell
npm run plan:students
```

Run the count-planning unit tests with

```powershell
npm run test:population
```

It uses the existing `MONGODB_URL` configuration and reports counts only.
The plan targets 10 students per department **and year**, preserving groups
already above the target. It also reports administrator counts and unmapped
groups. No records are written.

The latest read-only snapshot contained 15 students and 3 administrators.
The mapped student counts were

| Department | Year 1 | Year 2 | Year 3 | Year 4 |
| --- | ---: | ---: | ---: | ---: |
| Computer Science Engineering | 1 | 3 | 1 | 1 |
| AI & Data Engineering | 0 | 0 | 0 | 0 |
| Electronics and Communication Engineering | 1 | 1 | 0 | 1 |
| Civil Engineering | 1 | 0 | 1 | 0 |
| Data Science | 0 | 1 | 1 | 0 |
| Mechanical Engineering | 0 | 1 | 0 | 1 |

The shortfall is 225 students, for an expected total of 240. No accounts
were inserted. A student seed or password-change workflow is not included.
### Leave requests

Students can apply, view their history and cancel pending requests at
`/student/leaves`. Administrators can filter and review applications at
`/admin/leaves`. Decisions and remarks are stored in the `leaverequests`
collection. Approved leave does not alter attendance. Students can edit their
name and phone on the profile page. Department and year remain administrator
fields.

The manual import guide is in `database-import/IMPORT_GUIDE.md`. Only the
five standalone demonstration announcements were prepared. Student,
attendance and leave import files were not generated. No records were
inserted into Atlas.
