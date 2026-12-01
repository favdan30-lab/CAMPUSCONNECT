Architecture Specification — Member 1
Domain:Identity, Access Control & Institutional Governance  
Project:CampusConnect (Babcock University — BU-209)  
Owner:Member 1  

---

1. Scope & Core Objectives
Member 1 owns the security boundary, user directory, organizational hierarchy, and administrative governance workflows of CampusConnect. This vertical ensures that only verified members of the Babcock University community can access the system and that publishing privileges are strictly enforced.

Covered Functional Requirements
- FR-01: Users shall be able to log in securely.
- FR-02: The system shall assign roles and permissions.
- FR-10: Administrators shall manage authorized publisher accounts.
- User Story (Admin Verification): Review and verify information / manage reported misleading announcements.

---

2. Database Schema (Owned Entities)

Member 1 is responsible for creating and maintaining the foundational identity and organizational tables:

`departments`
Represents academic departments and administrative units within Babcock University.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `department_id` | `UUID / INT` | `PRIMARY KEY` | Unique identifier for the department |
| `name` | `VARCHAR(150)` | `NOT NULL, UNIQUE` | Official department name (e.g., Computer Science) |
| `school_id` | `VARCHAR(100)` | `NOT NULL` | Parent school/faculty (e.g., School of Computing) |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Record creation timestamp |

`roles`
Defines system roles and their associated permission flags.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `role_id` | `UUID / INT` | `PRIMARY KEY` | Unique identifier for the role |
| `role_name` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | `STUDENT`, `LECTURER`, `DEPT_REP`, `ADMIN` |
| `permissions` | `JSONB / TEXT` | `NOT NULL` | Array of permission keys (e.g., `["announcement:read", "announcement:create"]`) |

`users`
Stores registered university members and links them to roles and departments.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `user_id` | `UUID / INT` | `PRIMARY KEY` | Unique identifier for the user |
| `name` | `VARCHAR(150)` | `NOT NULL` | Full name of the student, lecturer, or staff |
| `email` | `VARCHAR(150)` | `NOT NULL, UNIQUE` | Institutional email address (`@student.babcock.edu.ng` / `@babcock.edu.ng`) |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Bcrypt/Argon2 hashed password |
| `role_id` | `INT / UUID` | `FOREIGN KEY -> roles` | Assigned system role |
| `department_id` | `INT / UUID` | `FOREIGN KEY -> departments` | User's home department |
| `academic_level` | `VARCHAR(20)` | `NULLABLE` | e.g., `100L`, `200L`, `300L`, `400L`, `500L` (null for staff) |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Account status flag |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Registration timestamp |

---

3. Backend API Specification

Authentication Endpoints
- `POST /api/auth/register`
  - Purpose:Register a new user account with institutional email validation.
  - Body:`{ name, email, password, department_id, academic_level }`
  - Default Role:Assigns `STUDENT` or `LECTURER` based on email domain.
- `POST /api/auth/login`
  - Purpose:Authenticate credentials and issue a signed JWT / session cookie.
  - Body:`{ email, password }`
  - Response:`{ token, user: { user_id, name, role, department_id, academic_level } }`
- `POST /api/auth/logout`
  - Purpose:Invalidate active session/token.
- `GET /api/auth/me`
  - Purpose:Return the currently authenticated user's profile, role, and permissions.

Admin & Governance Endpoints (Protected: `ADMIN` role required)
- `GET /api/admin/users`
  - Purpose:List/search users by name, email, role, or department.
- `PATCH /api/admin/users/:userId/role`
  - Purpose:Promote or revoke a user's publishing privileges (e.g., upgrading a `LECTURER` or `STUDENT` to `DEPT_REP`, or revoking back to standard access).
  - Body:`{ role_id }`
- `GET /api/departments`
  - Purpose:Public/authenticated lookup list of Babcock University departments and schools (used in registration and audience-targeting dropdowns).

Shared Security Middleware (Exported to Member 2)
Member 1 provides two reusable middleware functions for Member 2's routes:
1. `requireAuth`: Verifies the JWT/session and attaches `req.user` (`user_id`, `role_name`, `department_id`, `academic_level`) to the request context.
2. `requireRole(allowedRoles)`: Blocks requests with `403 Forbidden` if `req.user.role_name` is not in `allowedRoles` (e.g., `['DEPT_REP', 'ADMIN']`).

---

4. Frontend Components & Views

1. Login & Registration Page (`/login`, `/register`)
   - Clean, responsive form optimized for low-bandwidth mobile access.
   - Department dropdown populated from `GET /api/departments`.
   - Clear error messaging for invalid credentials or unauthorized domains.
2. Navigation Header & User Profile Badge
   - Displays logged-in user's name, department, and role badge (`Student`, `Authorized Publisher`, `University Admin`).
   - Conditionally renders links to "Create Announcement" (for `DEPT_REP` / `ADMIN`) and "Admin Portal" (for `ADMIN` only).
3. Admin Publisher Management Dashboard (`/admin/publishers`)
   - Searchable user table showing current roles and departments.
   - One-click "Grant Publisher Access"/"Revoke Access" toggle with confirmation modal.
   - Audit log summary showing recent role changes.
4. Moderation & Flagged Content Queue (`/admin/moderation`)
   - Lists announcements flagged by students as misleading/fake news (coordinating with Member 2's `status` field).
   - Actions: Dismiss Flag or Withdraw Announcement.

---

5. Integration Contract with Member 2
- User Context Object:** Member 1 guarantees `req.user` will always expose `{ user_id, name, role_name, department_id, school_id, academic_level }` so Member 2 can filter announcements by audience and stamp `publisher_id` on new posts.
- Seed Data: Member 1 will provide database seed scripts for default `roles`, Babcock University `departments`, and at least one test account per role.
