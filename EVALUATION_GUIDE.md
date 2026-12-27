# CampusConnect – Practical Evaluation & Viva Guide

Simple, clear answers for common 2nd-year B.Tech CSE viva and project evaluation questions.

---

### Q1. What is the objective of CampusConnect?
It is a secure backend REST API for student authentication, self-service profile viewing/updating, and role-based administrator student record management using Node.js, Express.js, and MongoDB Atlas.

### Q2. Why is `config/db.js` separated from `server.js`?
Keeping `connectDB()` in `config/db.js` keeps database logic organized and reusable (both `server.js` and `scripts/createAdmin.js` use it). `server.js` awaits `connectDB()` **before** calling `app.listen(PORT)` so the API never accepts requests if MongoDB is down.

### Q3. Why do we export `app` with `module.exports = app` and check `if (require.main === module)`?
So automated test scripts can import the Express `app` directly without accidentally starting a port listener or connecting to a live cluster twice.

### Q4. How is public admin registration prevented?
In `controllers/authController.js`, `register()` never reads `role` from `req.body` and explicitly hardcodes `role: "student"`. Admin accounts can only be created via the private CLI script `scripts/createAdmin.js`.

### Q5. Why do `PUT /api/students/profile` and `PUT /api/students/:id` allow only four fields, and how is the last admin protected on delete?
Both update endpoints use the shared `buildStudentUpdates()` helper in `controllers/studentController.js`, which allows only `name`, `department`, `year`, and `phone` (ignoring `email`, `studentId`, `role`, and `password`). On `DELETE /api/students/:id`, if the target record has `role: "admin"`, the controller checks `Student.countDocuments({ role: "admin" })` and rejects deletion with `400` if it is the last admin.

### Q6. How are passwords secured?
Passwords are never stored in plain text or returned in responses:
- Hashed with `await bcrypt.hash(password, 10)` using `bcryptjs`.
- Checked at login with `await bcrypt.compare(password, user.password)`.
- Stripped using `.select("-password")` and a schema `toJSON` transform.

### Q7. How does JWT authentication work in this project?
1. On login, `jwt.sign({ id, email, role, studentId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" })` generates a token.
2. Protected requests send `Authorization: Bearer <token>`.
3. `authenticateToken.js` verifies the exact `Bearer <token>` format and signature, handles missing (`401`), invalid (`403`), and expired (`403`) tokens, and attaches the decoded user to `req.user`.

### Q8. What is the difference between authentication and authorization?
- **Authentication (`authenticateToken.js`)** verifies *who* the user is (valid JWT).
- **Authorization (`authorizeAdmin.js`)** verifies *what* the user is allowed to do (`req.user.role === "admin"`).

### Q9. Why are `/profile` routes placed before `/:id` in `routes/studentRoutes.js`?
Express matches routes top-to-bottom. If `/:id` came first, Express would treat `"profile"` in `/api/students/profile` as an `:id` parameter and fail ObjectId validation.

### Q10. How do filtering, sorting, and pagination work in `GET /api/students`?
- **Filtering:** `department` uses a trimmed, regex-escaped, case-insensitive `$regex`; `year` matches an integer `1–4`.
- **Sorting:** `?sort=name` (ascending) or `?sort=-year` (descending), restricted to an allow-list of fields.
- **Pagination:** Uses `page` (default `1`) and `limit` (default `10`, max `50`), calls `countDocuments(filter)` for totals, applies `.skip((page - 1) * limit).limit(limit)`, and returns `totalPages`, `totalRecords`, `hasNextPage`, and `hasPreviousPage`.

### Q11. Why do we use centralized error handling (`middlewares/errorHandler.js`)?
Controllers simply call `next(error)` in `catch` blocks. One middleware handles invalid JSON, `CastError`, `ValidationError`, duplicate keys (`11000`), JWT errors, and unexpected `500` errors consistently—logging full errors on the server without exposing stack traces or DB internals to clients.

### Q12. Why are `utils/validators.js` helpers used?
Instead of repeating regex, email, phone, year, password, and ObjectId checks in multiple files, pure JavaScript helper functions are kept in one file and reused across both controllers and `scripts/createAdmin.js`. Notably, `isValidObjectId` checks both `/^[0-9a-fA-F]{24}$/` and `mongoose.Types.ObjectId.isValid`.

### Q13. Why are SQLite, `fs`, and streams not in this project?
The project is a MongoDB Atlas REST API. SQLite (Module 2), `fs`/Buffers (Module 6), and Streams (Module 7) are not needed by CampusConnect's approved scope and were intentionally not forced into the project.
