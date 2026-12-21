# CampusConnect – Student Management and Authentication System

A Node.js, Express.js, and MongoDB Atlas backend API for student authentication, self-service profile management, and admin student record management.

## Tech Stack

- **Runtime:** Node.js (CommonJS)
- **Framework:** Express.js
- **Database:** MongoDB Atlas with Mongoose (`campus_connect_db`)
- **Authentication & Security:** `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`

## Project Structure

```text
├── server.js
├── package.json
├── .env
├── .env.example
├── README.md
├── models/
│   └── Student.js
├── middlewares/
│   ├── authenticateToken.js
│   └── authorizeAdmin.js
├── controllers/
│   ├── authController.js
│   └── studentController.js
└── routes/
    ├── authRoutes.js
    └── studentRoutes.js
```

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` (already initialized in this workspace) and replace `<username>:<password>` in `MONGODB_URL` with your MongoDB Atlas credentials.

   | Variable     | Description                              | Example / Default                                                                 |
   | ------------ | ---------------------------------------- | --------------------------------------------------------------------------------- |
   | `PORT`       | HTTP server port                         | `3000`                                                                            |
   | `MONGODB_URL`| MongoDB Atlas connection URI             | `mongodb+srv://<username>:<password>@cluster.mongodb.net/campus_connect_db`       |
   | `JWT_SECRET` | Secret key used to sign/verify JWTs      | `campusconnect_super_secret_jwt_key_2026`                                         |

3. **Start the server:**
   - Development (with auto-reload):
     ```bash
     npm run dev
     ```
   - Production:
     ```bash
     npm start
     ```

## API Endpoints

### 1. Health Check
- **GET** `/api/health` (Public)
  - **200 OK:**
    ```json
    {
      "status": "OK",
      "message": "CampusConnect API is running"
    }
    ```

### 2. Register Student
- **POST** `/api/auth/register` (Public)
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
  - **201 Created:** Returns created student object without `password`.
  - **400 Bad Request:** Missing required fields or duplicate `email`/`studentId`.

### 3. Login
- **POST** `/api/auth/login` (Public)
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
      "token": "<jwt_token>"
    }
    ```
  - **400 Bad Request:** `{ "message": "Invalid credentials" }`

### 4. Get Own Profile
- **GET** `/api/students/profile` (Protected — `Authorization: Bearer <token>`)
  - **200 OK:** Returns the logged-in student's profile (without `password`).
  - **401 / 403:** Missing or invalid token.
  - **404 Not Found:** Student record not found.

### 5. Update Own Profile
- **PUT** `/api/students/profile` (Protected — `Authorization: Bearer <token>`)
  - Updates only `name`, `department`, `year`, and `phone` (`role`, `email`, `studentId`, and `password` are ignored).
  - **Body:**
    ```json
    {
      "name": "Aarav K. Sharma",
      "department": "Computer Science",
      "year": 3,
      "phone": "9988776655"
    }
    ```
  - **200 OK:** Returns updated profile (without `password`).

### 6. Get All Students (Admin)
- **GET** `/api/students` (Protected — Admin only)
  - Optional query filters: `?department=Computer%20Science` (case-insensitive) and `?year=2`.
  - **200 OK:** Returns array of student objects (without `password`).

### 7. Get Student by ID (Admin)
- **GET** `/api/students/:id` (Protected — Admin only)
  - **200 OK:** Returns matching student object.
  - **400 Bad Request:** Invalid MongoDB ObjectId.
  - **404 Not Found:** Student not found.

### 8. Update Student by ID (Admin)
- **PUT** `/api/students/:id` (Protected — Admin only)
  - Allows updating `name`, `email`, `studentId`, `department`, `year`, `phone`, `role`, and `password` (re-hashed if provided).
  - **Body:**
    ```json
    {
      "name": "Aarav Sharma",
      "email": "aarav.sharma@campus.edu",
      "studentId": "CC2026001",
      "department": "Data Science",
      "year": 3,
      "phone": "9876543210",
      "role": "student"
    }
    ```
  - **200 OK:** Returns updated student object (without `password`).
  - **400 / 404:** Invalid ID, duplicate email/studentId, or student not found.

### 9. Delete Student by ID (Admin)
- **DELETE** `/api/students/:id` (Protected — Admin only)
  - **200 OK:**
    ```json
    {
      "message": "Student record deleted successfully"
    }
    ```
  - **400 / 404:** Invalid ID or student not found.
