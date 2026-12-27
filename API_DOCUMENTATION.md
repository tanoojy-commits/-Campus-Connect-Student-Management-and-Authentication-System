# CampusConnect – API Documentation

Base URL: `http://localhost:3000`

## Standard Response Format

**Success:**
```json
{
  "success": true,
  "message": "Students retrieved successfully",
  "data": []
}
```
Paginated list responses also include `"pagination"`.

**Error:**
```json
{
  "success": false,
  "message": "Student not found"
}
```

## Headers
- `Content-Type: application/json` for `POST` and `PUT` requests (select **Body → raw → JSON** in Postman).
- `Authorization: Bearer <token>` for protected routes (select **Authorization → Bearer Token** in Postman).

---

## 1. Health Check
- **`GET /api/health`** (Public)
- **200 OK:**
  ```json
  {
    "success": true,
    "message": "CampusConnect API is running",
    "data": { "status": "OK" }
  }
  ```

## 2. Register Student
- **`POST /api/auth/register`** (Public)
- **Body:**
  ```json
  {
    "name": "Aarav Sharma",
    "email": "aarav.sharma@campus.edu",
    "password": "Password123!",
    "studentId": "CC2026001",
    "department": "Computer Science",
    "year": 2,
    "phone": "9876543210"
  }
  ```
- **Rules:**
  - Accepts only a single JSON object (arrays are rejected).
  - Always assigns `role: "student"`; any `role` in the request body is ignored.
  - `email` must be valid format and is stored lowercase/trimmed.
  - `password` must be a string with at least 6 characters (hashed with `bcryptjs`).
  - `year` must be an integer between `1` and `4`.
  - `phone` is optional; if provided, must match a valid phone pattern (7–20 characters).
- **201 Created:** Returns created student in `data` (never includes `password`).
- **400 Bad Request:** Missing/invalid fields or duplicate `email`/`studentId`.

## 3. Login
- **`POST /api/auth/login`** (Public)
- **Body:**
  ```json
  {
    "email": "aarav.sharma@campus.edu",
    "password": "Password123!"
  }
  ```
- **200 OK:**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": { "token": "<jwt_token>" }
  }
  ```
- **400 Bad Request:** Missing/invalid email or `"Invalid credentials"`.

## 4. View Own Profile
- **`GET /api/students/profile`** (Student / Admin — Bearer Token)
- **200 OK:** Logged-in user object in `data` (without `password`).
- **401 / 403 / 404:** Missing token (`401`), invalid/expired token (`403`), or user not found (`404`).

## 5. Update Own Profile
- **`PUT /api/students/profile`** (Student / Admin — Bearer Token)
- **Allowed fields:** `name`, `department`, `year`, `phone`.
- **Ignored protected fields:** `role`, `email`, `studentId`, `password`.
- **Body:**
  ```json
  {
    "name": "Aarav K. Sharma",
    "department": "Computer Science",
    "year": 3,
    "phone": "9988776655"
  }
  ```
- **200 OK:** Updated user object in `data` (without `password`).
- **400 Bad Request:** Invalid field values or no allowed fields supplied.

## 6. Dashboard Statistics (Admin)
- **`GET /api/students/stats`** (Admin only — Bearer Token)
- **200 OK:**
  ```json
  {
    "success": true,
    "message": "Dashboard statistics retrieved successfully",
    "data": {
      "totalStudents": 0,
      "totalDepartments": 0,
      "registrationsThisMonth": 0,
      "studentsByYear": { "year1": 0, "year2": 0, "year3": 0, "year4": 0 },
      "departmentCounts": [],
      "recentStudents": []
    }
  }
  ```

Statistics include student records only. Each entry in `departmentCounts` also
includes `studentsByYear` with counts for years 1 through 4. Monthly
registrations use the server's local calendar month.

## 7. Create Student (Admin)
- **`POST /api/students`** (Admin only — Bearer Token)
- **Body:** Same fields as `POST /api/auth/register` (`name`, `email`, `password`, `studentId`, `department`, `year`, optional `phone`).
- **Rules:** Forces `role: "student"`, hashes password with `bcryptjs`, checks duplicates, never returns `password`.
- **201 Created:** Returns created student in `data`.
- **400 / 401 / 403:** Validation/duplicate error (`400`), missing/deleted token (`401`), invalid token or non-admin (`403`).

## 8. List Students (Admin)
- **`GET /api/students`** (Admin only — Bearer Token)
- **Query Parameters:**
  - `search` — Case-insensitive trimmed search across `name`, `email`, and `studentId` (regex escaped).
  - `role` — Optional filter: `student` or `admin`.
  - `department` — Case-insensitive trimmed search (regex special characters escaped).
  - `year` — Integer `1` to `4`.
  - `sort` — Allowed fields: `name`, `email`, `studentId`, `department`, `year`, `createdAt`. Prefix with `-` for descending (e.g. `?sort=-year`). Default: newest first (`createdAt: -1`).
  - `page` — Positive integer (default: `1`).
  - `limit` — Integer `1` to `50` (default: `10`).
- **200 OK:**
  ```json
  {
    "success": true,
    "message": "Students retrieved successfully",
    "data": [],
    "pagination": {
      "currentPage": 1,
      "totalPages": 0,
      "totalRecords": 0,
      "limit": 10,
      "hasNextPage": false,
      "hasPreviousPage": false
    }
  }
  ```
- **400 / 401 / 403:** Invalid query parameter (`400`), missing token (`401`), invalid/expired token or student role (`403`).

## 7. Get Student by ID (Admin)
- **`GET /api/students/:id`** (Admin only — Bearer Token)
- **200 OK:** Matching student in `data`.
- **400 / 404:** Invalid 24-hex ObjectId (`400`) or student not found (`404`).

## 8. Update Student by ID (Admin)
- **`PUT /api/students/:id`** (Admin only — Bearer Token)
- **Allowed fields:** `name`, `department`, `year`, `phone`.
- **Ignored protected fields:** `email`, `studentId`, `role`, `password`.
- **Body:**
  ```json
  {
    "name": "Aarav K. Sharma",
    "department": "Data Science",
    "year": 3,
    "phone": "9988776655"
  }
  ```
- **200 OK:** Updated student in `data` (without `password`).
- **400 / 404:** Invalid ID, invalid fields, no allowed fields provided (`400`), or not found (`404`).

## 9. Delete Student by ID (Admin)
- **`DELETE /api/students/:id`** (Admin only — Bearer Token)
- **Protection:** Blocks deleting administrator accounts (`403`). Previously issued JWT tokens belonging to deleted student accounts are rejected with `401` by `authenticateToken`.
- **200 OK:**
  ```json
  {
    "success": true,
    "message": "Student record deleted successfully",
    "data": { "id": "<mongo_id>" }
  }
  ```
- **400 / 403 / 404:** Invalid ID (`400`), target is an admin account (`403`), or not found (`404`).

---

## Complete Postman Test Matrix

Import [postman/CampusConnect.postman_collection.json](postman/CampusConnect.postman_collection.json) into Postman to run all 31 automated requests (`pm.test` assertions included):

| # | Test Scenario | Method & URL | Auth | Expected Status |
| :- | :--- | :--- | :--- | :--- |
| 1 | Health check | `GET /api/health` | None | `200` |
| 2 | Successful registration | `POST /api/auth/register` | None | `201` (`role: "student"`) |
| 3 | Invalid registration | `POST /api/auth/register` | None | `400` |
| 4 | Duplicate email | `POST /api/auth/register` | None | `400` |
| 5 | Duplicate student ID | `POST /api/auth/register` | None | `400` |
| 6 | Attempt public admin registration | `POST /api/auth/register` (`role: "admin"`) | None | `201` (`role: "student"`) |
| 7 | Successful student login | `POST /api/auth/login` | None | `200` |
| 8 | Successful admin login | `POST /api/auth/login` | None | `200` |
| 9 | Invalid login | `POST /api/auth/login` | None | `400` |
| 10 | Missing JWT | `GET /api/students/profile` | None | `401` |
| 11 | Invalid JWT | `GET /api/students/profile` | Bad Bearer | `403` |
| 12 | Expired JWT | `GET /api/students/profile` | Expired Bearer | `403` |
| 13 | Student accessing admin API | `GET /api/students` | Student Bearer | `403` |
| 14 | Profile viewing | `GET /api/students/profile` | Student Bearer | `200` |
| 15 | Profile updating (ignores `role`/`studentId`) | `PUT /api/students/profile` | Student Bearer | `200` |
| 16 | Invalid profile update | `PUT /api/students/profile` | Student Bearer | `400` |
| 17 | Admin dashboard statistics | `GET /api/students/stats` | Admin Bearer | `200` |
| 18 | Admin create student | `POST /api/students` | Admin Bearer | `201` (`role: "student"`) |
| 19 | Search students | `GET /api/students?role=student&search=diya` | Admin Bearer | `200` |
| 20 | Admin listing all students | `GET /api/students` | Admin Bearer | `200` + `pagination` |
| 21 | Department filtering | `GET /api/students?department=computer` | Admin Bearer | `200` |
| 22 | Year filtering | `GET /api/students?year=2` | Admin Bearer | `200` |
| 23 | Sorting | `GET /api/students?sort=-year` | Admin Bearer | `200` |
| 24 | Pagination | `GET /api/students?page=1&limit=5` | Admin Bearer | `200` + `pagination` |
| 25 | Invalid pagination | `GET /api/students?page=0&limit=100` | Admin Bearer | `400` |
| 26 | Invalid MongoDB ID | `GET /api/students/invalid-id-123` | Admin Bearer | `400` |
| 27 | Get student by ID | `GET /api/students/:id` | Admin Bearer | `200` |
| 28 | Update student by ID | `PUT /api/students/:id` | Admin Bearer | `200` |
| 29 | Update student (forbidden fields only) | `PUT /api/students/:id` | Admin Bearer | `400` |
| 30 | Delete student by ID | `DELETE /api/students/:id` | Admin Bearer | `200` |
| 31 | Get missing student record | `GET /api/students/507f1f77bcf86cd799439099` | Admin Bearer | `404` |

## Attendance and announcements

Attendance dates use `YYYY-MM-DD` in the Asia/Kolkata academic calendar.
Each attendance document references a student and is unique for that student
and date. Only selected statuses are recorded.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/attendance` | Create selected marks with `date` and `records: [{studentId, status}]` |
| GET | `/api/attendance` | List marks; optional `date`, `department`, `year`, `student` filters |
| PUT | `/api/attendance/:id` | Correct `status` to `present` or `absent` |
| GET | `/api/attendance/my-attendance` | Own history, optionally filtered by `month=YYYY-MM` |
| GET | `/api/attendance/my-summary` | Own total, present, absent and percentage |
| GET | `/api/attendance/student/:id` | Student history and summary for administrators |
| GET | `/api/announcements` | List notices newest first |
| GET | `/api/announcements/:id` | Read a notice |
| POST | `/api/announcements` | Create a notice with `title` and `description` |
| PUT | `/api/announcements/:id` | Update a notice |
| DELETE | `/api/announcements/:id` | Delete a notice |

Attendance creation and correction, all-record attendance queries, student
history queries and announcement mutations use the existing administrator
middleware. Attendance summary percentage is null when there are no records.
Duplicate attendance returns HTTP 409. Notice publication date is `createdAt`.
## Leave requests

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/leaves` | Submit `leaveType`, `fromDate`, `toDate`, and `reason` |
| GET | `/api/leaves/my` | List the current student's applications |
| PUT | `/api/leaves/:id/cancel` | Cancel the current student's pending application |
| GET | `/api/leaves` | List applications for administrators; optional department, year and status filters |
| PUT | `/api/leaves/:id/review` | Review a pending application with `status` and optional `adminRemarks` |

Dates use YYYY-MM-DD. Leave types are Medical, Personal, Family and Other.
New applications start pending. A review sets approved or rejected.
Cancelled applications remain in history. Pending and approved date ranges
cannot overlap for the same student. Leave approval does not create attendance.
