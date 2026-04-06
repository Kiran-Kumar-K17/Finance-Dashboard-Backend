# Finance Dashboard Backend

A RESTful backend for a multi-role finance dashboard. Built with **Node.js**, **Express**, and **MongoDB (Mongoose)**. Supports JWT authentication, role-based access control, financial record management, Zod input validation, and aggregated dashboard analytics.

---

## Tech Stack

| Layer       | Choice                        |
| ----------- | ----------------------------- |
| Runtime     | Node.js (ESM)                 |
| Framework   | Express                       |
| Database    | MongoDB via Mongoose          |
| Auth        | JWT (jsonwebtoken) + bcryptjs |
| Validation  | Zod                           |
| Security    | helmet, express-rate-limit    |
| Environment | dotenv                        |

---

## Project Structure

```
├── src/
│   ├── config/
│   │   └── db.js                   # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js       # Register, login
│   │   ├── userController.js       # User management (admin only)
│   │   ├── recordController.js     # Financial records CRUD
│   │   └── dashboardController.js  # Aggregated analytics
│   ├── middleware/
│   │   ├── authMiddleware.js       # JWT verification
│   │   ├── roleMiddleware.js       # Role-based access guard
│   │   └── errorMiddleware.js      # Global error handler
│   ├── models/
│   │   ├── User.js
│   │   └── Record.js
│   └── routes/
│       ├── authRoutes.js
│       ├── userRoutes.js
│       ├── recordRoutes.js
│       └── dashboardRoutes.js
│
├── server.js
├── .env
└── package.json
```

---

## Setup

### Prerequisites

- Node.js 18+
- MongoDB Atlas URI or local MongoDB

### Installation

```bash
git clone <repo-url>
cd finance-dashboard-backend
npm install
```

### Environment Variables

Create a `.env` file in the root:

```env
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/financedb
JWT_SECRET=your_super_secret_key
PORT=8000
```

### Run

```bash
# Development
npm run dev

# Production
npm start
```

---

## Role Model

| Role      | Permissions                                                |
| --------- | ---------------------------------------------------------- |
| `viewer`  | Dashboard summary + recent transactions only               |
| `analyst` | All dashboard data + read records                          |
| `admin`   | Full access — records CRUD, all dashboard, user management |

Roles are assigned at registration and can be changed by an admin via `PATCH /api/users/:id/role`.

---

## API Reference

All protected routes require:

```
Authorization: Bearer <token>
```

---

### Auth

| Method | Endpoint             | Access | Description           |
| ------ | -------------------- | ------ | --------------------- |
| POST   | `/api/auth/register` | Public | Register a new user   |
| POST   | `/api/auth/login`    | Public | Login and receive JWT |

#### POST `/api/auth/register`

**Request body:**

```json
{
  "name": "Kiran Kumar",
  "email": "kiran@example.com",
  "password": "secret123",
  "role": "analyst"
}
```

**Validation rules:**

- `name` — required, min 2 characters
- `email` — required, valid email format
- `password` — required, min 6 characters
- `role` — optional, must be `viewer`, `analyst`, or `admin` (defaults to `viewer`)

**Response `201`:**

```json
{
  "message": "User registered successfully",
  "userResponse": {
    "_id": "...",
    "name": "Kiran Kumar",
    "email": "kiran@example.com",
    "role": "analyst",
    "status": "active"
  }
}
```

---

#### POST `/api/auth/login`

**Request body:**

```json
{
  "email": "kiran@example.com",
  "password": "secret123"
}
```

**Response `200`:**

```json
{
  "message": "Login successful",
  "token": "<jwt>",
  "userResponse": { ... }
}
```

**Error cases:**

- `400` — user not found / wrong password / validation failed
- `403` — account is deactivated

---

### Records

| Method | Endpoint           | Access         | Description                        |
| ------ | ------------------ | -------------- | ---------------------------------- |
| POST   | `/api/records`     | admin          | Create a record                    |
| GET    | `/api/records`     | admin, analyst | List records (filtered, paginated) |
| PUT    | `/api/records/:id` | admin          | Update a record                    |
| DELETE | `/api/records/:id` | admin          | Delete a record                    |

#### POST `/api/records`

**Request body:**

```json
{
  "amount": 50000,
  "type": "income",
  "category": "Salary",
  "date": "2025-04-01",
  "notes": "April salary"
}
```

**Validation rules:**

- `amount` — required, must be a positive number
- `type` — required, must be `income` or `expense`
- `category` — required, non-empty string
- `date` — required, valid date string
- `notes` — optional string

---

#### GET `/api/records`

**Query parameters:**

| Param       | Type     | Description                                                                  |
| ----------- | -------- | ---------------------------------------------------------------------------- |
| `type`      | string   | Filter by `income` or `expense`                                              |
| `category`  | string   | Filter by category name                                                      |
| `startDate` | ISO date | Start of date range                                                          |
| `endDate`   | ISO date | End of date range                                                            |
| `page`      | number   | Page number — default `1`, min `1`. Non-numeric falls back to `1`.           |
| `limit`     | number   | Per page — default `10`, max `50`. Non-numeric or absent falls back to `10`. |

> Both params are optional. Response always includes `totalRecords`, `currentPage`, and `totalPages`.

**Response `200`:**

```json
{
  "totalRecords": 12,
  "currentPage": 1,
  "totalPages": 2,
  "records": [ ... ]
}
```

---

#### PUT `/api/records/:id`

Partial updates supported — only send fields you want to change. Existing fields are never overwritten with `undefined`.

**Request body (all fields optional):**

```json
{
  "amount": 55000,
  "notes": "Updated note"
}
```

---

### Dashboard

| Method | Endpoint                             | Access         | Description                           |
| ------ | ------------------------------------ | -------------- | ------------------------------------- |
| GET    | `/api/dashboard/summary`             | all roles      | Total income, expense, net balance    |
| GET    | `/api/dashboard/category-summary`    | admin, analyst | Expense totals by category            |
| GET    | `/api/dashboard/monthly-trends`      | admin, analyst | Income/expense totals per month       |
| GET    | `/api/dashboard/recent-transactions` | all roles      | Last 5 records for the logged-in user |

#### GET `/api/dashboard/summary`

```json
{
  "totalIncome": 275000,
  "totalExpense": 55000,
  "netBalance": 220000
}
```

#### GET `/api/dashboard/category-summary`

```json
[
  { "category": "Rent", "total": 33000 },
  { "category": "Food", "total": 7000 },
  { "category": "Utilities", "total": 8000 }
]
```

#### GET `/api/dashboard/monthly-trends`

```json
[
  { "_id": { "month": 1, "type": "income" }, "total": 145000 },
  { "_id": { "month": 1, "type": "expense" }, "total": 21000 }
]
```

---

### Users (Admin only)

| Method | Endpoint                | Description                            |
| ------ | ----------------------- | -------------------------------------- |
| GET    | `/api/users`            | List all users (paginated, filterable) |
| GET    | `/api/users/:id`        | Get a specific user                    |
| PATCH  | `/api/users/:id/role`   | Update a user's role                   |
| PATCH  | `/api/users/:id/status` | Activate or deactivate a user          |
| DELETE | `/api/users/:id`        | Delete a user                          |

#### GET `/api/users`

**Query parameters:**

| Param    | Type   | Description                                                                  |
| -------- | ------ | ---------------------------------------------------------------------------- |
| `role`   | string | Filter by `viewer`, `analyst`, or `admin`                                    |
| `status` | string | Filter by `active` or `inactive`                                             |
| `page`   | number | Page number — default `1`, min `1`. Non-numeric falls back to `1`.           |
| `limit`  | number | Per page — default `10`, max `50`. Non-numeric or absent falls back to `10`. |

> Response includes `totalUsers`, `currentPage`, and `totalPages`.

#### PATCH `/api/users/:id/role`

```json
{ "role": "analyst" }
```

#### PATCH `/api/users/:id/status`

```json
{ "status": "inactive" }
```

**Guard rules:**

- Admin cannot change their own status
- Admin cannot delete their own account

---

## Data Models

### User

| Field      | Type   | Rules                                                |
| ---------- | ------ | ---------------------------------------------------- |
| `name`     | String | Required                                             |
| `email`    | String | Required, unique                                     |
| `password` | String | Required, bcrypt hashed on save                      |
| `role`     | String | `viewer` \| `analyst` \| `admin` — default: `viewer` |
| `status`   | String | `active` \| `inactive` — default: `active`           |

### Record

| Field       | Type     | Rules                            |
| ----------- | -------- | -------------------------------- |
| `amount`    | Number   | Required, positive               |
| `type`      | String   | `income` \| `expense` — required |
| `category`  | String   | Required                         |
| `date`      | Date     | Required                         |
| `notes`     | String   | Optional                         |
| `createdBy` | ObjectId | Ref: User                        |

---

## Access Control Design

Two middleware layers are composed per route:

1. **`authMiddleware`** — verifies the JWT and attaches `req.user` (id + role)
2. **`authorizeRoles(...roles)`** — checks `req.user.role` against the allowed list

```js
// Example: admin-only route
router.post("/", authMiddleware, authorizeRoles("admin"), createRecord);

// Example: router-level — all user routes admin-only
router.use(authMiddleware, authorizeRoles("admin"));
```

A `viewer` hitting a restricted route receives `403 Access denied` without reaching the controller.

---

## Error Response Format

All errors return a consistent shape:

```json
{ "message": "Descriptive error message" }
```

Validation failures include an `errors` array:

```json
{
  "message": "Validation failed",
  "errors": ["Email is required", "Password must be at least 6 characters"]
}
```

### HTTP Status Codes Used

| Code | Meaning                                    |
| ---- | ------------------------------------------ |
| 200  | Success                                    |
| 201  | Created                                    |
| 400  | Bad request / validation failed            |
| 401  | No token / invalid token                   |
| 403  | Forbidden — wrong role or inactive account |
| 404  | Resource not found                         |
| 409  | Conflict — duplicate email                 |
| 500  | Internal server error                      |

---

## Security Features

- **JWT** — tokens expire in 1 day
- **bcrypt** — passwords hashed with salt rounds of 10
- **helmet** — sets secure HTTP response headers
- **express-rate-limit** — 100 requests per 15 minutes per IP
- **Inactive account block** — deactivated users cannot log in
- **Password never returned** — stripped from all responses

---

## Assumptions

- Dashboard aggregate endpoints (`summary`, `category-summary`, `monthly-trends`) aggregate across **all records** system-wide — this is intentional for admin/analyst dashboard views. `recent-transactions` is scoped to the logged-in user.
- Any user can self-register. In a production system, admin would provision accounts for analysts and admins.
- No soft delete — records and users are hard deleted. The scope of this assessment does not require a `deletedAt` audit trail.
- `createdBy` on records is set from the JWT (`req.user.id`) — not from the request body, so it cannot be spoofed.

---

## Optional Enhancements Implemented

| Enhancement            | Details                                                    |
| ---------------------- | ---------------------------------------------------------- |
| JWT Authentication     | 1-day expiry, password stripped from all responses         |
| Zod Validation         | Full schema validation on auth and record endpoints        |
| Pagination             | Records and users — default 10, max 50 per page            |
| Filtering              | Records by type, category, date range                      |
| Rate Limiting          | 100 req / 15 min via express-rate-limit                    |
| Security Headers       | helmet middleware                                          |
| Global Error Handler   | Handles Mongoose errors, JWT errors, CastError, duplicates |
| Inactive User Guard    | Deactivated accounts blocked at login (403)                |
| Self-protection Guards | Admin cannot delete or deactivate their own account        |
| 404 Handler            | Unknown routes return structured JSON                      |
