# CampusConnect – Database Documentation

## Database Overview
- **Database Engine:** MongoDB Atlas (NoSQL document database)
- **Database Name:** `campus_connect_db` (specified in `MONGODB_URL` inside `.env`)
- **ODM Library:** Mongoose
- **Collection Name:** `students` (automatically pluralized from the `Student` model)

## Mongoose Connection (`config/db.js`)
The database connection logic is isolated in `config/db.js`:
1. Reads `process.env.MONGODB_URL` from `.env` via `dotenv`.
2. Throws a clear error if `MONGODB_URL` is missing or empty.
3. Calls `await mongoose.connect(mongoUrl)`.
4. `server.js` calls `await connectDB()` **before** starting `app.listen(PORT)`. If MongoDB cannot connect, the process logs the error and exits with code `1` without serving requests.

## Student Schema (`models/Student.js`)

| Field | Type | Validation / Rules | Unique | Default |
| :--- | :--- | :--- | :--- | :--- |
| `name` | `String` | Required, trimmed | No | — |
| `email` | `String` | Required, lowercase, trimmed, validated format | **Yes** | — |
| `password` | `String` | Required (stored as `bcryptjs` hash, never plain text) | No | — |
| `studentId` | `String` | Required, trimmed | **Yes** | — |
| `department` | `String` | Required, trimmed | No | — |
| `year` | `Number` | Required, `min: 1`, `max: 4` (integer enforced by validator) | No | — |
| `phone` | `String` | Optional, validated format (7–20 phone characters) | No | `""` |
| `role` | `String` | Enum: `["student", "admin"]` | No | `"student"` |
| `createdAt` | `Date` | Added automatically by `{ timestamps: true }` | No | Auto |
| `updatedAt` | `Date` | Updated automatically by `{ timestamps: true }` | No | Auto |

## Data Security & Password Storage
- **Hashing:** `await bcrypt.hash(password, 10)` generates a salted one-way hash using 10 salt rounds before saving on registration, admin setup (`scripts/createAdmin.js`), and admin password resets.
- **Verification:** `await bcrypt.compare(plainPassword, user.password)` verifies passwords during login.
- **Never Exposed:**
  - Read/update queries explicitly call `.select("-password")`.
  - `studentSchema.set("toJSON", ...)` deletes `ret.password` as a second layer of protection.
  - Registration removes `password` before returning `studentResponse`.

## Unique Constraints & Duplicate Handling
- `email` and `studentId` both have `unique: true`.
- Controllers perform explicit `Student.findOne(...)` duplicate checks before insert/update.
- If a race-condition duplicate key error (`error.code === 11000`) occurs in MongoDB, `middlewares/errorHandler.js` converts it into a clean `400` response without exposing raw database messages.

## Mongoose CRUD Operations Used

| Operation | Method Used | Where |
| :--- | :--- | :--- |
| Create | `Student.create()` | `authController.register`, `scripts/createAdmin.js` |
| Check duplicate | `Student.findOne({ $or: [...] })` | `authController.register`, `studentController.updateStudentById`, `scripts/createAdmin.js` |
| Login lookup | `Student.findOne({ email })` | `authController.login` |
| Read single | `Student.findById().select("-password")` | `studentController.getProfile`, `studentController.getStudentById` |
| Read list with query | `Student.find(filter).select("-password").sort().skip().limit()` | `studentController.getAllStudents` |
| Count records | `Student.countDocuments()` | Pagination total count & last-admin protection |
| Update | `Student.findByIdAndUpdate(id, updates, { new: true, runValidators: true })` | `studentController.updateProfile`, `studentController.updateStudentById` |
| Delete | `Student.findByIdAndDelete(id)` | `studentController.deleteStudentById` |
