# Syllabus Compliance Report – CampusConnect

This document audits every source file and dependency in **CampusConnect – Student Management and Authentication System** against the **Backend Development Fundamentals (10 Modules)** syllabus.

---

## 1. File-by-File Compliance Audit

| File Name | Concepts Used | Syllabus Module(s) | Dependencies Used | Compliance Status |
| :--- | :--- | :--- | :--- | :--- |
| `package.json` | NPM project configuration, scripts (`start`, `dev`), CommonJS module setup | Module 1 (Node.js & Express Fundamentals) | `express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`, `nodemon` (dev) | **Compliant** *(see note on `cors` below)* |
| `server.js` | Express app setup, `express.json()` JSON parsing, `cors()` middleware, health check route (`GET /api/health`), modular route mounting, 404 handler, centralized error-handling middleware, MongoDB Atlas connection via Mongoose, `module.exports = app` | Module 1, Module 3, Module 5, Module 8, Module 10 | `dotenv`, `express`, `cors`, `mongoose` | **Compliant** |
| `models/Student.js` | Mongoose Schema design (`name`, `email`, `password`, `studentId`, `department`, `year`, `phone`, `role`), validation rules (`required`, `unique`, `trim`, `lowercase`, `min`, `max`, `enum`, `default`), timestamps, `toJSON` transform to hide `password` | Module 4, Module 8, Module 9 | `mongoose` | **Compliant** |
| `middlewares/authenticateToken.js` | Custom Express middleware, reading `Authorization: Bearer <token>` header, JWT verification, attaching decoded user info to `req.user`, HTTP `401`/`403` responses | Module 4, Module 5, Module 10 | `jsonwebtoken` | **Compliant** |
| `middlewares/authorizeAdmin.js` | Custom Express middleware, Role-Based Access Control (RBAC) checking `req.user.role === "admin"`, protected route enforcement, HTTP `403` response | Module 4, Module 5, Module 10 | None (pure JavaScript) | **Compliant** |
| `controllers/authController.js` | Student registration (single object and bulk array), required field validation, duplicate email/studentId checks, password hashing (`bcryptjs`), login credential verification, JWT generation (`1d` expiry), `async/await` with `try/catch` error handling | Module 1, Module 3, Module 4, Module 6 (`async/await` & error handling), Module 8, Module 10 | `bcryptjs`, `jsonwebtoken`, `models/Student.js` | **Compliant** |
| `controllers/studentController.js` | Student profile read/update (restricted allowed fields), admin student CRUD (`find`, `findById`, `findByIdAndUpdate`, `findByIdAndDelete`), MongoDB `ObjectId` validation, case-insensitive regex filtering (`department`), exact filtering (`year`), optional sorting (`sort`), optional pagination (`page`, `limit`), password re-hashing on admin update, excluding `password` with `.select("-password")` | Module 1, Module 3, Module 4, Module 6 (`async/await` & error handling), Module 8, Module 9, Module 10 | `bcryptjs`, `mongoose`, `models/Student.js` | **Compliant** |
| `routes/authRoutes.js` | Modular Express routing (`express.Router()`), mapping `POST /register` and `POST /login` to controller functions | Module 1, Module 3, Module 4 | `express`, `controllers/authController.js` | **Compliant** |
| `routes/studentRoutes.js` | Modular Express routing, route ordering (`/profile` before `/:id`), chaining authentication and authorization middlewares before protected CRUD controllers | Module 1, Module 3, Module 5, Module 9, Module 10 | `express`, `middlewares/authenticateToken.js`, `middlewares/authorizeAdmin.js`, `controllers/studentController.js` | **Compliant** |

---

## 2. Dependency Review

| Package | Type | Purpose | Status |
| :--- | :--- | :--- | :--- |
| `express` | Runtime | Web framework, REST routing, JSON parsing, middleware | Approved |
| `mongoose` | Runtime | MongoDB Atlas connection, schema validation, CRUD queries | Approved |
| `bcryptjs` | Runtime | Password hashing and verification | Approved |
| `jsonwebtoken` | Runtime | JWT token signing and validation | Approved |
| `dotenv` | Runtime | Loading `PORT`, `MONGODB_URL`, and `JWT_SECRET` from `.env` | Approved |
| `cors` | Runtime | Standard Express CORS middleware specified in the initial CampusConnect project requirements | Approved Project Requirement |
| `nodemon` | Dev | Auto-restart during local Node.js development (Module 1 / NPM) | Approved Dev Tool |

### Restricted Technologies Check
None of the following are used anywhere in the project:
- TypeScript
- React / Next.js backend
- Prisma / Sequelize
- Redis
- GraphQL
- Docker
- Microservices
- Socket.io
- Third-party authentication platforms

---

## 3. Syllabus Module Coverage

| Module | Topic | Status in CampusConnect |
| :--- | :--- | :--- |
| Module 1 | Node.js and Express.js Fundamentals | Covered (`server.js`, `routes/*.js`, `package.json`) |
| Module 2 | SQLite and Relational Database Operations | **Not applicable** — CampusConnect is a MongoDB Atlas project; SQLite was intentionally not added per Section 6 |
| Module 3 | RESTful API Development and Validation | Covered (REST endpoints, HTTP status codes, JSON handling, params/query validation) |
| Module 4 | Authentication and User Management | Covered (`authController.js`, `authenticateToken.js`, `bcryptjs`, `jsonwebtoken`) |
| Module 5 | Middleware, Authorization and Error Handling | Covered (`authenticateToken.js`, `authorizeAdmin.js`, 404 & error handler in `server.js`) |
| Module 6 | File Handling and Asynchronous Operations | **Partially covered naturally** (`async/await`, Promises, asynchronous error handling). Node.js `fs` / Buffers were intentionally not added per Section 6 |
| Module 7 | Streams and Data Processing | **Not applicable** — Streams and piping are not required by the approved CampusConnect scope and were intentionally not added per Section 6 |
| Module 8 | MongoDB and Node.js Integration | Covered (MongoDB Atlas connection, Mongoose schema & model) |
| Module 9 | MongoDB CRUD APIs and Query Operations | Covered (CRUD methods, case-insensitive `department` filter, `year` filter, sorting, pagination, Postman testing) |
| Module 10 | Secure MongoDB APIs and Backend Integration | Covered (password hashing, JWT auth, RBAC, protected MongoDB APIs, error handling) |

---

## 4. Scope Boundary Check

Implemented features match the approved **CampusConnect** scope only:
- Student registration (single and bulk array import for Postman testing)
- Student login with JWT
- Password hashing (`bcryptjs`)
- Student profile view and update (`name`, `department`, `year`, `phone` only)
- Admin and student roles with RBAC middleware
- Admin student CRUD (`GET`, `GET /:id`, `PUT /:id`, `DELETE /:id`)
- Request validation and centralized error handling
- Filtering (`department`, `year`), sorting (`sort`), and pagination (`page`, `limit`)

No unrelated modules (attendance, fees, payments, notifications, chat, library management, or examination management) were added.
