# CampusConnect – Student Management and Authentication System

An advanced, syllabus-aligned Node.js, Express.js, and MongoDB Atlas backend for student authentication, self-service profile management, and role-based administrator record management.

## Objectives

- Secure student registration and login using `bcryptjs` and JWT.
- Protect routes using reusable authentication and role-based authorization middleware.
- Provide complete MongoDB CRUD operations with validation, filtering, sorting, and pagination.
- Maintain consistent JSON response formatting and centralized error handling.
- Keep the entire codebase strictly within the Backend Development Fundamentals syllabus.

## Technology Stack

- **Runtime:** Node.js (CommonJS)
- **Framework:** Express.js
- **Database:** MongoDB Atlas with Mongoose
- **Security & Auth:** `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`
- **Development & Testing:** `npm`, `nodemon`, Postman

## Folder Structure

```text
├── server.js                              # Express app setup, route mounting, connect-before-listen startup
├── package.json                           # Dependencies and npm scripts
├── .env                                   # Local secrets (ignored by git — never commit)
├── .env.example                           # Environment variable template
├── .gitignore
├── config/
│   └── db.js                              # MongoDB Atlas connection helper
├── models/
│   └── Student.js                         # Mongoose Student schema & model
├── utils/
│   └── validators.js                      # Shared pure-JavaScript validation helpers
├── middlewares/
│   ├── authenticateToken.js               # Strict Bearer JWT verification
│   ├── authorizeAdmin.js                  # Admin RBAC check
│   └── errorHandler.js                    # Centralized error handler
├── controllers/
│   ├── authController.js                  # Public registration & login
│   └── studentController.js               # Profile & admin CRUD with pagination/filtering/sorting
├── routes/
│   ├── authRoutes.js                      # /api/auth endpoints
│   └── studentRoutes.js                   # /api/students endpoints
├── scripts/
│   └── createAdmin.js                     # One-time secure admin creation script
├── postman/
│   └── CampusConnect.postman_collection.json
├── README.md
├── API_DOCUMENTATION.md
├── DATABASE_DOCUMENTATION.md
├── EVALUATION_GUIDE.md
└── SYLLABUS_COMPLIANCE.md
```

## Installation & Environment Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env` from `.env.example`:**
   ```powershell
   Copy-Item .env.example .env
   ```

3. **Configure `.env`:**
   ```env
   PORT=3000
   MONGODB_URL=mongodb+srv://<username>:<password>@cluster.mongodb.net/campus_connect_db
   JWT_SECRET=replace_with_a_secure_random_secret
   JWT_EXPIRES_IN=1d
   ```
   - Use a **single slash** before the database name (`campus_connect_db`).
   - **Never commit `.env`.** It is excluded by `.gitignore`.

## Creating the First Admin Account

Public registration (`POST /api/auth/register`) always assigns `role = "student"`. Create an admin account securely using:

**PowerShell:**
```powershell
$env:ADMIN_NAME="Admin User"
$env:ADMIN_EMAIL="admin@campus.edu"
$env:ADMIN_PASSWORD="StrongPassword123!"
$env:ADMIN_STUDENT_ID="ADMIN001"
npm run create-admin
```

The script validates all fields, checks for duplicates, hashes the password with `bcryptjs`, saves the admin with `role: "admin"`, and disconnects cleanly.

## Server Startup

The server connects to MongoDB Atlas **before** calling `app.listen(PORT)`. If connection fails or `MONGODB_URL` is missing, it logs the error and exits without starting HTTP listeners.

- Development: `npm run dev`
- Production: `npm start`

*(Press `Ctrl+C` and restart after editing `.env` because `nodemon` does not watch `.env`.)*

## API Overview

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/register` | Public | Register a single student (forces `role: "student"`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return signed JWT |
| `GET` | `/api/students/profile` | Student / Admin | Retrieve own profile |
| `PUT` | `/api/students/profile` | Student / Admin | Update own `name`, `department`, `year`, `phone` only |
| `GET` | `/api/students` | Admin only | List students with filtering, sorting & pagination |
| `GET` | `/api/students/:id` | Admin only | Retrieve student by MongoDB `_id` |
| `PUT` | `/api/students/:id` | Admin only | Update student record (protects last admin from demotion) |
| `DELETE` | `/api/students/:id` | Admin only | Delete student record (protects last admin from deletion) |

## Documentation & Testing Files

- **Full API reference & 26-case test table:** [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
- **Database schema & CRUD details:** [DATABASE_DOCUMENTATION.md](DATABASE_DOCUMENTATION.md)
- **Viva & practical evaluation Q&A:** [EVALUATION_GUIDE.md](EVALUATION_GUIDE.md)
- **Syllabus audit:** [SYLLABUS_COMPLIANCE.md](SYLLABUS_COMPLIANCE.md)
- **Importable Postman collection:** [postman/CampusConnect.postman_collection.json](postman/CampusConnect.postman_collection.json)
