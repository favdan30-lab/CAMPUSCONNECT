Architecture Specification — Member 2
Domain:Announcement Engine, Audience Targeting & Discovery  
Project:CampusConnect (Babcock University — BU-209)  
Owner:Member 2  

---

1. Scope & Core Objectives
Member 2 owns the core information lifecycle of CampusConnect: creating, categorizing,targeting,displaying,searching and archiving university announcements.This vertical ensures students,lecturers and administrators receive accurate,relevant updates without information overload.

Covered Functional Requirements
- FR-03: Only authorized publishers shall create announcements.
- FR-04: Publishers shall edit and withdraw announcements.
- FR-05: Users shall view published announcements.
- FR-06: Users shall search and filter announcements.
- FR-07: Publishers shall select announcement categories and target audiences.
- FR-08: Announcements shall display their source and publication date.
- FR-09: The system shall support expiry and archiving.
- User Stories (Student): Report misleading info; receive notifications about important updates.

---

2. Database Schema (Owned Entities)

Member 2 builds upon Member 1's `users` and `departments` tables to store content and metadata:

`Categories`
Standardized announcement classifications defined in the PRD.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `category_id` | `UUID / INT` | `PRIMARY KEY` | Unique identifier for the category |
| `name` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | `Academic`, `Departmental`, `Administrative`, `Examination`, `Event`, `General` |
| `description` | `TEXT` | `NULLABLE` | Brief explanation of when to use this category |

`Announcements`
Core table storing all campus notices, targeting rules, and lifecycle states.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `announcement_id` | `UUID / INT` | `PRIMARY KEY` | Unique identifier for the announcement |
| `title` | `VARCHAR(200)` | `NOT NULL` | Headline of the announcement |
| `content` | `TEXT` | `NOT NULL` | Full body text of the notice |
| `publisher_id` | `INT / UUID` | `FOREIGN KEY -> users` | Authorized user who created the post |
| `category_id` | `INT / UUID` | `FOREIGN KEY -> categories` | Classification tag |
| `target_scope` | `VARCHAR(30)` | `NOT NULL` | `ALL`, `SCHOOL`, `DEPARTMENT`, or `LEVEL` |
| `target_value` | `VARCHAR(100)` | `NULLABLE` | Specific `school_id`, `department_id`, or level (e.g., `400L`) |
| `status` | `VARCHAR(20)` | `DEFAULT 'PUBLISHED'` | `PUBLISHED`, `WITHDRAWN`, `ARCHIVED`, `FLAGGED` |
| `published_at` | `TIMESTAMP` | `DEFAULT NOW()` | Timestamp when published |
| `expires_at` | `TIMESTAMP` | `NOT NULL` | Automatic expiry date/time |
| `updated_at` | `TIMESTAMP` | `DEFAULT NOW()` | Last edit timestamp |

`Notifications`
Tracks unread/read alert states for users when high-priority announcements match their audience.
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `notification_id` | `UUID / INT` | `PRIMARY KEY` | Unique identifier |
| `user_id` | `INT / UUID` | `FOREIGN KEY -> users` | Recipient user |
| `announcement_id` | `INT / UUID` | `FOREIGN KEY -> announcements` | Referenced announcement |
| `is_read` | `BOOLEAN` | `DEFAULT FALSE` | Read status flag |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Notification timestamp |

---

3. Backend API Specification

All routes below consume Member 1's `requireAuth` middleware. Publishing/editing routes also enforce `requireRole(['DEPT_REP', 'ADMIN'])`.

Discovery & Feed Endpoints
- `GET /api/announcements`
  - Purpose:Fetch active (`status = 'PUBLISHED'` and `expires_at > NOW()`) announcements tailored to the logged-in user's `school_id`, `department_id`, and `academic_level` (plus `ALL` university notices).
  - Query Params:`?search=keyword&category_id=2&scope=DEPARTMENT`
  - Response:List of announcements joined with `publisher.name`, `publisher.role`, and `category.name`.
- `GET /api/announcements/archive`
  - Purpose:Retrieve expired (`expires_at <= NOW()`) or `ARCHIVED` announcements for historical reference (**FR-09**).
- `GET /api/announcements/:id`
  - Purpose:Retrieve full details of a single announcement.

Publisher Management Endpoints (Protected: `DEPT_REP`, `ADMIN`)
- `POST /api/announcements`
  - Purpose:Create and publish a new announcement (FR-03,FR-07).
  - Body:`{ title, content, category_id, target_scope, target_value, expires_at }`
  - Logic:Automatically sets `publisher_id = req.user.user_id` and `published_at = NOW()`.
- `PUT /api/announcements/:id`
  - Purpose:Edit an existing announcement (FR-04).Verifies `req.user.user_id === announcement.publisher_id` or `req.user.role_name === 'ADMIN'`.
- `PATCH /api/announcements/:id/withdraw`
  - Purpose:Immediately pull an inaccurate or outdated notice from the active feed by setting `status = 'WITHDRAWN'` (FR-04).

Community Verification & Notifications
- `POST /api/announcements/:id/report`
  - Purpose:Allows any logged-in user to flag a post as misleading/unverified,surfacing it in Member 1s Admin Moderation Queue.
- `GET /api/notifications` & `PATCH /api/notifications/:id/read`
  - Purpose:Fetch and mark user notifications as read.

---

4. Frontend Components & Views

1. Centralized Announcement Feed (`/feed`)
   - Card-based list designed for fast scanning and low-bandwidth performance.
   - Each card displays: Category Badge,Title,Snippet,Target Audience Pill (e.g. Computer Science 300L), verified Publisher Name & Role and Publication Date (FR-08).
2. Search & Category Filter Bar
   - Real-time keyword search input (`title` and `content`).
   - Horizontal filter chips for the 6 PRD categories (`All`, `Academic`,`Departmental`,`Administrative`,`Examination`, `Event`,`General`).
3. Announcement Detail View & Report Modal (`/announcements/:id`)
   - Displays full formatted announcement text, expiry date, and publisher credentials.
   - Includes a subtle "Report Misleading Info" button for community verification.
4. Publisher Composer & My Posts Manager (`/publisher/new`, `/publisher/manage`)
   - Form with Title, Content editor, Category selector, Audience Targeting selector (`University-Wide`, `Specific School`, `Specific Department`, `Academic Level`), and Expiry Date picker.
   - "My Announcements"** dashboard allowing publishers to Edit or Withdraw their posts.
5. Announcement Archive View (`/archive`)
   - Dedicated view with year/month and category filters so students can look up past exam timetables, memos, and notices.

---

5. Integration Contract with Member 1
- Middleware Consumption: Member 2 wraps all `/api/announcements` routes with Member 1's `requireAuth` and `requireRole` middleware rather than writing separate auth checks.
- Moderation Handshake: When a user triggers `POST /api/announcements/:id/report`, Member 2 updates the flag count/status so Member 1's Admin Moderation UI can display and act on it.
