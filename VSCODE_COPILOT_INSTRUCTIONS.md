# VSCODE COPILOT - COMPLETE BACKEND BUILD GUIDE

Follow this file step-by-step. Each section has a ready-to-use Copilot prompt. Don't deviate from this order.

---

## SETUP (Before Starting Copilot)

### Step 1: Start XAMPP
1. Open XAMPP Control Panel
2. Click "Start" for Apache
3. Click "Start" for MySQL

### Step 2: Create Database
1. Open phpMyAdmin: http://localhost/phpmyadmin
2. Click "New" database
3. Name: `sabat_db`
4. Charset: `utf8mb4_unicode_ci`
5. Click "Create"

### Step 3: Check Backend .env
Open: `backend/.env`

Make sure these values match:
```
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=sabat_db
DB_USERNAME=root
DB_PASSWORD=
```

If DB_PASSWORD has a value but you didn't set a password in XAMPP, delete the value (leave it blank).

### Step 4: Install Backend Dependencies
Open Terminal in VSCode, navigate to backend folder:
```bash
cd backend
composer install
php artisan key:generate
```

Done? Move to Step 5.

---

## PHASE 1: CREATE DATABASE MIGRATIONS

### Step 5: Create Migration File

1. In VSCode, right-click: `backend/database/migrations/`
2. Create new file: `2024_01_01_000001_create_tour_tables.php`
3. Open this file (it's empty)
4. Copy the prompt below and paste into Copilot

### Copilot Prompt 1: Database Migrations

```
Create a complete Laravel 11 database migration file for a tour management system.

File name: 2024_01_01_000001_create_tour_tables.php
Namespace: Database\Migrations

Create migrations for these 9 tables:

TABLE 1: agencies
- id (primary key, auto-increment)
- name (string, 255)
- email (string, 255, unique)
- phone (string, 20, nullable)
- address (text, nullable)
- city (string, 100, nullable)
- country (string, 100, nullable)
- website (string, 255, nullable)
- contact_person (string, 255, nullable)
- status (enum: active, inactive, default: active)
- created_at, updated_at (timestamps)

TABLE 2: users (UPDATE EXISTING TABLE - add new columns)
- Keep existing columns
- Add: role (enum: sabat_admin, agency_admin, employee, default: employee)
- Add: agency_id (nullable foreign key to agencies.id)
- Add: phone (string, 20, nullable)
- Add: status (enum: active, inactive, away, default: active)
- Add: avatar_url (string, 255, nullable)
- Add: is_verified (boolean, default: false)

TABLE 3: tours
- id (primary key)
- name (string, 255)
- description (text, nullable)
- location (string, 255)
- agency_id (foreign key to agencies.id, cascadeOnDelete)
- created_by (foreign key to users.id, cascadeOnDelete)
- status (enum: draft, pending_approval, approved, active, completed, cancelled, default: draft)
- start_date (date)
- end_date (date)
- total_employees (integer, default: 0)
- budget (decimal: 12,2, nullable)
- progress (integer, 0-100, default: 0)
- created_at, updated_at (timestamps)
- Indexes: (agency_id), (created_by), (status)

TABLE 4: tour_employees
- id (primary key)
- tour_id (foreign key to tours.id, cascadeOnDelete)
- user_id (foreign key to users.id, cascadeOnDelete)
- role (string, 100, nullable) - e.g., manager, coordinator, staff
- status (enum: pending, checked_in, in_transit, at_hotel, at_venue, checked_out, default: pending)
- current_location (string, 255, nullable)
- room_number (string, 50, nullable)
- assigned_date (date)
- created_at, updated_at (timestamps)
- Unique constraint on (tour_id, user_id)
- Indexes: (tour_id), (user_id), (status)

TABLE 5: tour_tasks
- id (primary key)
- tour_id (foreign key to tours.id, cascadeOnDelete)
- title (string, 255)
- description (text, nullable)
- assigned_to (nullable foreign key to users.id, nullifyOnDelete)
- priority (enum: low, medium, high, default: medium)
- status (enum: not_started, in_progress, completed, cancelled, default: not_started)
- progress (integer, 0-100, default: 0)
- due_date (date, nullable)
- category (string, 100, nullable) - e.g., verification, documentation, logistics
- created_at, updated_at (timestamps)
- Indexes: (tour_id), (assigned_to), (status)

TABLE 6: tour_activity_logs
- id (primary key)
- tour_id (foreign key to tours.id, cascadeOnDelete)
- user_id (nullable foreign key to users.id, nullifyOnDelete)
- action (string, 255) - e.g., tour_created, employee_checked_in, task_completed
- description (text, nullable)
- model_type (string, 100, nullable) - e.g., Tour, TourEmployee, TourTask
- model_id (integer, nullable)
- changes (json, nullable) - store before/after values
- created_at (timestamp, no update_at for logs)
- Indexes: (tour_id), (user_id), (created_at)

TABLE 7: user_permissions
- id (primary key)
- user_id (foreign key to users.id, cascadeOnDelete)
- permission_code (string, 255) - e.g., view_tours, create_tours, delete_employees
- granted_at (timestamp)
- granted_by (nullable foreign key to users.id, nullifyOnDelete) - who granted this permission
- created_at (timestamp)
- Unique constraint on (user_id, permission_code)
- Indexes: (user_id), (permission_code)

TABLE 8: tour_requests
- id (primary key)
- agency_id (foreign key to agencies.id, cascadeOnDelete)
- created_by (foreign key to users.id, cascadeOnDelete) - agency admin who requested
- title (string, 255)
- description (text)
- proposed_start_date (date)
- proposed_end_date (date)
- estimated_employees (integer)
- status (enum: pending, approved, rejected, cancelled, default: pending)
- rejection_reason (text, nullable)
- reviewed_by (nullable foreign key to users.id, nullifyOnDelete) - sabat admin
- reviewed_at (timestamp, nullable)
- created_at, updated_at (timestamps)
- Indexes: (agency_id), (status), (reviewed_by)

TABLE 9: transportations
- id (primary key)
- tour_id (foreign key to tours.id, cascadeOnDelete)
- type (enum: plane, train, bus, car, default: plane)
- from_location (string, 255)
- to_location (string, 255)
- departure_date (date)
- departure_time (time, nullable)
- arrival_date (date)
- arrival_time (time, nullable)
- carrier_name (string, 255)
- booking_reference (string, 255, nullable)
- passenger_count (integer, default: 0)
- cost (decimal: 12,2, nullable)
- status (enum: pending, booked, confirmed, in_transit, completed, cancelled, default: pending)
- special_requirements (text, nullable)
- created_at, updated_at (timestamps)
- Indexes: (tour_id), (status)

Requirements:
- Use Laravel 11 migration syntax
- All tables should have timestamps (created_at, updated_at) except tour_activity_logs
- Use cascadeOnDelete() for main relationships, nullifyOnDelete() for secondary
- Add database indexes on foreign keys and frequently queried columns
- Use proper enum types with defaults
- Use transactions for data consistency
- Add comments explaining complex relationships
```

### Step 6: Run the Migration

5. Copy the code from Copilot output
6. Paste it into the empty migration file: `2024_01_01_000001_create_tour_tables.php`
7. Save the file
8. Open Terminal, run:
```bash
php artisan migrate
```

Check: If you see "Migration table created successfully" and "Migrated:" messages, success!

If error: Check the error message, fix any syntax issues, run `php artisan migrate` again.

---

## PHASE 2: CREATE ELOQUENT MODELS

For each model below:
1. Ask Copilot the prompt
2. Create the file in `backend/app/Models/`
3. Paste the code
4. Save and move to next model

### Copilot Prompt 2: Tour Model

```
Create a Laravel 11 Eloquent model for the Tour management system.

Class Name: Tour
Namespace: App\Models
Table: tours

Relationships:
- belongsTo(Agency::class) - the agency this tour belongs to
- belongsTo(User::class, 'created_by') - the user who created it
- hasMany(TourEmployee::class)
- hasMany(TourTask::class)
- hasMany(TourActivityLog::class)
- hasMany(TourRequest::class)
- hasMany(Transportation::class)

Fillable properties:
- name, description, location, agency_id, created_by, status, start_date, end_date, total_employees, budget, progress

Cast types:
- start_date as date
- end_date as date
- budget as decimal:2
- progress as integer
- status should be treated as string

Methods:
- scopeActive() - where status = 'active'
- scopeByAgency($agencyId) - where agency_id = $agencyId
- scopeApproved() - where status = 'approved'
- getProgressPercentage() - return progress value
- isActive() - return true if status is active
- canEdit(User $user) - check if user can edit (created_by or sabat_admin)

Use PHP 8+ type hints throughout.
Include proper documentation comments.
```

### Copilot Prompt 3: TourEmployee Model

```
Create a Laravel 11 Eloquent model for TourEmployee.

Class Name: TourEmployee
Namespace: App\Models
Table: tour_employees

Relationships:
- belongsTo(Tour::class)
- belongsTo(User::class)

Fillable:
- tour_id, user_id, role, status, current_location, room_number, assigned_date

Casts:
- assigned_date as date
- status as string

Methods:
- scopeByTour($tourId)
- scopeByStatus($status)
- checkIn() - set status to checked_in
- checkOut() - set status to checked_out
- updateLocation($location) - update current_location and log activity
- getFullName() - return user name

Use PHP 8+ type hints.
```

### Copilot Prompt 4: TourTask Model

```
Create a Laravel 11 Eloquent model for TourTask.

Class Name: TourTask
Namespace: App\Models
Table: tour_tasks

Relationships:
- belongsTo(Tour::class)
- belongsTo(User::class, 'assigned_to')

Fillable:
- tour_id, title, description, assigned_to, priority, status, progress, due_date, category

Casts:
- due_date as date
- progress as integer

Methods:
- scopeByTour($tourId)
- scopeByStatus($status)
- scopeHighPriority() - where priority = 'high'
- isOverdue() - check if due_date has passed
- getAssigneeName() - return assigned user name or null
- complete() - set status to completed, progress to 100
- markInProgress() - set status to in_progress

Use PHP 8+ type hints.
```

### Copilot Prompt 5: TourActivityLog Model

```
Create a Laravel 11 Eloquent model for TourActivityLog.

Class Name: TourActivityLog
Namespace: App\Models
Table: tour_activity_logs

Relationships:
- belongsTo(Tour::class)
- belongsTo(User::class)

Fillable:
- tour_id, user_id, action, description, model_type, model_id, changes

Casts:
- changes as array (cast JSON)

Methods:
- scopeByTour($tourId)
- scopeRecentFirst() - orderBy created_at descending
- scopeByAction($action)
- getActionLabel() - return human-readable action name
- getModelInfo() - return model type and id as string

This model is append-only (no updates). No timestamps update needed.

Use PHP 8+ type hints.
```

### Copilot Prompt 6: Agency Model

```
Create a Laravel 11 Eloquent model for Agency.

Class Name: Agency
Namespace: App\Models
Table: agencies

Relationships:
- hasMany(User::class) - agency admins and staff
- hasMany(Tour::class)
- hasMany(TourRequest::class)

Fillable:
- name, email, phone, address, city, country, website, contact_person, status

Methods:
- scopeActive() - where status = 'active'
- getTourCount() - return count of tours
- getEmployeeCount() - return count of users with this agency
- isActive() - return true if status is active

Use PHP 8+ type hints.
```

### Copilot Prompt 7: UserPermission Model

```
Create a Laravel 11 Eloquent model for UserPermission.

Class Name: UserPermission
Namespace: App\Models
Table: user_permissions

Relationships:
- belongsTo(User::class)
- belongsTo(User::class, 'granted_by') - the user who granted permission

Fillable:
- user_id, permission_code, granted_by

Casts:
- granted_at as datetime
- created_at as datetime

Methods:
- scopeByUser($userId)
- scopeByPermission($permissionCode)

Use PHP 8+ type hints.
Note: This model is for tracking individual permissions per user.
```

### Copilot Prompt 8: TourRequest Model

```
Create a Laravel 11 Eloquent model for TourRequest.

Class Name: TourRequest
Namespace: App\Models
Table: tour_requests

Relationships:
- belongsTo(Agency::class)
- belongsTo(User::class, 'created_by')
- belongsTo(User::class, 'reviewed_by')

Fillable:
- agency_id, created_by, title, description, proposed_start_date, proposed_end_date, estimated_employees, status, rejection_reason, reviewed_by, reviewed_at

Casts:
- proposed_start_date as date
- proposed_end_date as date
- reviewed_at as datetime

Methods:
- scopePending() - where status = 'pending'
- scopeByAgency($agencyId)
- approve() - set status to approved
- reject($reason) - set status to rejected, store rejection_reason
- isPending() - return true if status is pending

Use PHP 8+ type hints.
```

### Copilot Prompt 9: Transportation Model

```
Create a Laravel 11 Eloquent model for Transportation.

Class Name: Transportation
Namespace: App\Models
Table: transportations

Relationships:
- belongsTo(Tour::class)

Fillable:
- tour_id, type, from_location, to_location, departure_date, departure_time, arrival_date, arrival_time, carrier_name, booking_reference, passenger_count, cost, status, special_requirements

Casts:
- departure_date as date
- arrival_date as date
- passenger_count as integer
- cost as decimal:2

Methods:
- scopeByTour($tourId)
- scopeByStatus($status)
- scopeByType($type)
- getDepartureDateTime() - combine departure_date and departure_time
- getArrivalDateTime() - combine arrival_date and arrival_time
- getStatusLabel() - return human-readable status

Use PHP 8+ type hints.
```

Done creating all models? Move to Phase 3.

---

## PHASE 3: UPDATE USER MODEL

### Copilot Prompt 10: Update User Model

```
Update an existing Laravel 11 User model for a tour management system.

Existing Class: User (already exists in App\Models\User.php)

Add these relationships:
- hasMany(TourEmployee::class)
- hasMany(TourTask::class, 'assigned_to')
- hasMany(TourActivityLog::class)
- hasMany(UserPermission::class)
- belongsTo(Agency::class)
- hasMany(Tour::class, 'created_by')
- hasMany(TourRequest::class, 'created_by')
- hasMany(TourRequest::class, 'reviewed_by')

Add these to fillable:
- role, agency_id, phone, status, avatar_url, is_verified

Add these casts:
- is_verified as boolean
- role as string
- status as string

Add these methods:
- scopeByAgency($agencyId)
- scopeActive()
- scopeByRole($role)
- hasPermission($permissionCode) - check if user has permission in user_permissions table
- grantPermission($permissionCode, $grantedBy = null) - add permission to user_permissions
- revokePermission($permissionCode) - remove permission
- isSabatAdmin() - return true if role is 'sabat_admin'
- isAgencyAdmin() - return true if role is 'agency_admin'
- isEmployee() - return true if role is 'employee'
- getTourCount() - return count of tours they're assigned to
- getPermissions() - return array of all permission codes for this user

Use PHP 8+ type hints.
```

---

## PHASE 4: CREATE API CONTROLLERS

For each controller:
1. Ask Copilot the prompt
2. Create file in `backend/app/Http/Controllers/Api/`
3. Paste code
4. Save

### Copilot Prompt 11: TourController

```
Create a Laravel 11 API Resource Controller for tour management.

Class Name: TourController
Namespace: App\Http\Controllers\Api
Model: Tour

Methods needed:
- index() - List tours based on user role
  * Sabat Admin: see all tours
  * Agency Admin: see only their agency's tours
  * Employee: see only tours they're assigned to
  
- store() - Create new tour
  * Only Sabat Admin can create tours directly
  * Required: name, location, start_date, end_date, agency_id
  * Log activity: tour_created
  
- show($id) - Get single tour with employees, tasks, logs
  
- update($id) - Update tour
  * Only Sabat Admin or creator can update
  * Track changes in activity log
  
- destroy($id) - Delete tour
  * Only Sabat Admin

All methods should:
- Check user permissions (use hasPermission method)
- Return proper error responses (403 Unauthorized, 404 Not Found)
- Include pagination for index (15 per page)
- Include related data (agency, employees count, tasks count)
- Log all changes to tour_activity_logs

Return JSON responses with proper HTTP status codes.
```

### Copilot Prompt 12: TourEmployeeController

```
Create a Laravel 11 API Resource Controller for tour employees.

Class Name: TourEmployeeController
Namespace: App\Http\Controllers\Api
Model: TourEmployee

Methods needed:
- index($tourId) - List employees in a tour
  * Only show to tour participants or admins
  
- store($tourId) - Add employee to tour
  * Required: user_id, role
  * Check if user already in tour
  * Log activity: employee_added_to_tour
  
- show($tourId, $employeeId) - Get single employee details
  
- update($tourId, $employeeId) - Update employee status/role
  * Can update: status, current_location, room_number
  * Log location changes
  
- destroy($tourId, $employeeId) - Remove employee from tour
  * Log: employee_removed_from_tour

Special methods:
- checkIn(Request $request) - POST /tours/{tourId}/employees/{employeeId}/check-in
  * Update status to checked_in
  * Log activity
  
- checkOut($tourId, $employeeId) - POST /tours/{tourId}/employees/{employeeId}/check-out
  * Update status to checked_out
  
- updateStatus(Request $request) - PUT /employees/me/status
  * Employees can update their own status
  * Validate status values

All methods include permission checks and activity logging.
```

### Copilot Prompt 13: TourTaskController

```
Create a Laravel 11 API Resource Controller for tour tasks.

Class Name: TourTaskController
Namespace: App\Http\Controllers\Api
Model: TourTask

Methods needed:
- index($tourId) - List tasks for a tour
  * Filter by status if requested
  * Order by priority, due_date
  
- store($tourId) - Create new task
  * Required: title, priority, due_date
  * Optional: assigned_to, description, category
  * Only agency admin+ can create
  
- show($tourId, $taskId) - Get single task
  
- update($tourId, $taskId) - Update task
  * Can update: title, description, status, progress, assigned_to, priority
  * Log all changes
  
- destroy($tourId, $taskId) - Delete task
  * Only creator or admin

Special methods:
- complete($tourId, $taskId) - POST /tours/{tourId}/tasks/{taskId}/complete
  * Set status to completed, progress to 100
  * Log: task_completed
  
- assign(Request $request) - PUT /tours/{tourId}/tasks/{taskId}/assign
  * Assign task to employee
  * Send notification/activity log

All methods include activity logging.
```

### Copilot Prompt 14: ActivityLogController

```
Create a Laravel 11 API Controller for activity logs.

Class Name: ActivityLogController
Namespace: App\Http\Controllers\Api

Methods needed:
- getByTour($tourId) - Get activity logs for a tour
  * Include: user name, action, description, timestamp
  * Paginate (20 per page)
  * Order by created_at descending (most recent first)
  * Filter by action if requested
  
- getRecent() - Get recent activities across all tours user can access
  * Sabat Admin: all activities
  * Agency Admin: only their agency's tours' activities
  * Employee: only their tour's activities
  
- create(Request $request) - Manually create activity log
  * Input: tour_id, action, description, model_type, model_id
  * Use this for system events
  * Log who created it (system vs user)

No delete or update methods (append-only logs).

Return JSON with proper pagination and status codes.
```

### Copilot Prompt 15: UserPermissionController

```
Create a Laravel 11 API Controller for permission management.

Class Name: UserPermissionController
Namespace: App\Http\Controllers\Api

Methods needed:
- index($userId) - List all permissions for a user
  * Only accessible to Sabat Admin or the user themselves
  
- store(Request $request) - Grant permission to user
  * Required: user_id, permission_code
  * Only Sabat Admin can grant
  * Check permission_code is valid
  * Log: permission_granted
  
- destroy($userId, $permissionCode) - Revoke permission
  * Only Sabat Admin
  * Log: permission_revoked
  
- getValidPermissions() - GET /permissions/valid
  * Return list of all valid permission codes available in system
  
- getUserPermissions(Request $request) - GET /me/permissions
  * Get current user's permissions

Permissions list (19 total):
- view_tours, create_tours, edit_tours, delete_tours
- view_employees, add_employees, remove_employees, edit_employees
- view_tasks, create_tasks, edit_tasks, complete_tasks, delete_tasks
- view_reports, export_reports
- manage_chat, delete_messages
- view_activity_logs, manage_permissions

All methods include audit trails.
```

Done creating all controllers? Move to Phase 5.

---

## PHASE 5: CREATE ROUTES

### Step 7: Update Routes File

1. Open: `backend/routes/api.php`
2. Delete everything in it
3. Ask Copilot this prompt:

### Copilot Prompt 16: API Routes

```
Create Laravel 11 API routes for a tour management system.

File: routes/api.php

Requirements:
- Use Route::middleware(['auth:sanctum']) for all protected routes
- Group by user role (admin, agency, employee) using custom middleware or guards
- Use resource routes where applicable
- Include permission checks in route middleware

Base URL: /api

Routes structure:

PUBLIC ROUTES:
- POST /auth/signup
- POST /auth/verify-code
- POST /auth/signin

PROTECTED ROUTES (all require auth:sanctum):

SABAT ADMIN ROUTES (all operations):
- GET    /admin/tours              - List all tours
- POST   /admin/tours              - Create tour
- GET    /admin/tours/{id}         - View tour
- PUT    /admin/tours/{id}         - Update tour
- DELETE /admin/tours/{id}         - Delete tour

- GET    /admin/tours/{tourId}/employees
- POST   /admin/tours/{tourId}/employees
- GET    /admin/tours/{tourId}/employees/{employeeId}
- PUT    /admin/tours/{tourId}/employees/{employeeId}
- DELETE /admin/tours/{tourId}/employees/{employeeId}
- POST   /admin/tours/{tourId}/employees/{employeeId}/check-in
- POST   /admin/tours/{tourId}/employees/{employeeId}/check-out

- GET    /admin/tours/{tourId}/tasks
- POST   /admin/tours/{tourId}/tasks
- GET    /admin/tours/{tourId}/tasks/{taskId}
- PUT    /admin/tours/{tourId}/tasks/{taskId}
- DELETE /admin/tours/{tourId}/tasks/{taskId}
- POST   /admin/tours/{tourId}/tasks/{taskId}/complete

- GET    /admin/tours/{tourId}/activity-logs
- POST   /admin/tours/{tourId}/activity-logs

- GET    /admin/agencies
- POST   /admin/agencies
- GET    /admin/agencies/{id}
- PUT    /admin/agencies/{id}

- GET    /admin/tour-requests
- GET    /admin/tour-requests/{id}
- PUT    /admin/tour-requests/{id}/approve
- PUT    /admin/tour-requests/{id}/reject

- GET    /admin/users/{userId}/permissions
- POST   /admin/users/{userId}/permissions
- DELETE /admin/users/{userId}/permissions/{permissionCode}

AGENCY ADMIN ROUTES (limited to their agency):
- GET    /agency/tours             - Only their tours
- POST   /agency/tours/request     - Request new tour (creates TourRequest)
- PUT    /agency/tours/{id}        - Edit only their tours

- GET    /agency/tours/{tourId}/employees
- POST   /agency/tours/{tourId}/employees
- PUT    /agency/tours/{tourId}/employees/{employeeId}

- GET    /agency/tours/{tourId}/tasks
- POST   /agency/tours/{tourId}/tasks
- PUT    /agency/tours/{tourId}/tasks/{taskId}
- POST   /agency/tours/{tourId}/tasks/{taskId}/complete

- GET    /agency/tours/{tourId}/activity-logs

EMPLOYEE ROUTES (limited to their tour):
- GET    /employee/tours           - Their assigned tours
- GET    /employee/tours/{tourId}  - View tour details

- GET    /employee/tours/{tourId}/employees - List team members
- GET    /employee/me              - Own profile

- PUT    /employee/me/status       - Update own status
- POST   /employee/me/location     - Update own location

- GET    /employee/tours/{tourId}/tasks
- GET    /employee/tours/{tourId}/tasks/{taskId}
- PUT    /employee/tours/{tourId}/tasks/{taskId}/complete

- GET    /employee/tours/{tourId}/activity-logs

- POST   /employee/check-in        - Check into tour
- POST   /employee/check-out       - Check out of tour

COMMON ROUTES (all authenticated users):
- GET    /me                       - Get current user profile
- GET    /permissions/valid        - List valid permissions
- GET    /me/permissions           - Get my permissions
- GET    /me/activity              - My recent activities
- PUT    /me/profile               - Update my profile

Use descriptive controller actions (index, store, show, update, destroy, etc).
Include route model binding where applicable.
Use group middleware for role-based access.
```

---

## PHASE 6: CREATE MIDDLEWARE

### Step 8: Create Permission Middleware

1. Right-click: `backend/app/Http/Middleware/`
2. Create: `CheckPermission.php`
3. Ask Copilot:

### Copilot Prompt 17: Permission Middleware

```
Create a Laravel 11 middleware for checking user permissions.

Class Name: CheckPermission
Namespace: App\Http\Middleware
File: app/Http/Middleware/CheckPermission.php

Functionality:
- Check if authenticated user has a specific permission
- Permission name passed as middleware parameter
- Example usage: Route::get('/tours', [TourController::class, 'index'])->middleware('permission:view_tours');

Implementation:
1. Get permission code from middleware parameter
2. Check if user has that permission via hasPermission() method on User model
3. If user has permission, proceed to next middleware
4. If not, return JSON error: 403 Forbidden, message: "Unauthorized action"

Also handle cases:
- No authenticated user: return 401 Unauthorized
- Invalid permission code: return 400 Bad Request
- Sabat Admin bypasses all permission checks (always allowed)

Use Laravel 11 middleware pattern.
Return JSON responses, not redirects.
```

### Step 9: Register Middleware

1. Open: `bootstrap/app.php`
2. Find the section with middleware aliases
3. Add this line:
```php
'permission' => \App\Http\Middleware\CheckPermission::class,
```

---

## PHASE 7: UPDATE FRONTEND CONNECTION

### Step 10: Remove Mock API

1. Open: `/vercel/share/v0-project/lib/auth-client.ts`
2. Find and delete this line:
```typescript
const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";
```

3. Find all functions that have this pattern:
```typescript
if (USE_MOCK_API) {
  // ... mock code
}
```
Delete the entire `if (USE_MOCK_API)` block, but keep the real API call code.

### Step 11: Update Environment Variables

1. Open: `/vercel/share/v0-project/.env.local`
2. Update to:
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

---

## PHASE 8: START EVERYTHING

### Step 12: Start All Services

Open 3 separate terminals:

**Terminal 1 - Laravel Backend:**
```bash
cd backend
php artisan serve
```
You should see: `Laravel development server started: http://127.0.0.1:8000`

**Terminal 2 - Next.js Frontend:**
```bash
npm run dev
```
You should see: `ready - started server on 0.0.0.0:3000`

**Terminal 3 - Monitor (optional):**
```bash
# Keep this open to watch for errors
tail -f backend/storage/logs/laravel.log
```

---

## PHASE 9: TEST EVERYTHING

### Step 13: Test Auth Flow

1. Go to: http://localhost:3000
2. Click "Sign Up"
3. Enter: test@example.com, name: "Test User", password: anything
4. You should get OTP sent (check mock or actual email setup)
5. Enter OTP: use any 4-6 digit code (e.g., 1234)
6. Click verify
7. Check browser console (F12) for errors
8. You should be redirected to dashboard

### Step 14: Test API Connection

1. Open browser console (F12)
2. Look for network tab
3. Try clicking buttons in dashboard
4. Check if API calls go to http://localhost:8000/api/...
5. Check responses - should have data or proper error messages

### Step 15: Debug Issues

If something fails:
1. Check Laravel logs: `storage/logs/laravel.log`
2. Check browser console: F12 → Console tab
3. Check network tab: F12 → Network tab
4. Common issues:
   - CORS error: Add CORS middleware to Laravel (can help)
   - 404 routes: Check routes are registered
   - 401 Unauthorized: Check token is being sent
   - 403 Forbidden: Check permissions are granted in database

---

## DATABASE SEEDING (Optional but Recommended)

After testing, seed initial data:

### Copilot Prompt 18: Database Seeder

```
Create Laravel 11 database seeders for tour management.

Create these seeders:

1. AgencySeeder:
   - Create 3 agencies with sample data

2. UserSeeder:
   - Create 1 Sabat Admin user (role: sabat_admin)
   - Create 2 Agency Admin users (role: agency_admin, assigned to agencies)
   - Create 5 Employee users (role: employee, assigned to agencies)
   - Use password: password (hashed with bcrypt)
   - Emails: admin@sabat.local, agency1@example.com, employee1@example.com, etc

3. TourSeeder:
   - Create 3 sample tours
   - Assign to different agencies
   - With different statuses (draft, approved, active)

4. TourEmployeeSeeder:
   - Assign employees to tours
   - Add various statuses

5. UserPermissionSeeder:
   - Grant all permissions to Sabat Admin
   - Grant agency permissions to Agency Admins
   - Grant employee permissions to Employees

All using proper Laravel seeder pattern with factory support where applicable.
```

Run seeders:
```bash
php artisan db:seed
```

---

## SUMMARY

You have now:
- Created 9 database tables
- Created 8 Eloquent models
- Created 5 API controllers
- Created middleware
- Connected frontend to backend
- Everything is running

Next steps after testing:
- Add chat functionality
- Add real-time updates
- Add payment/invoicing
- Deploy to cPanel

Done!
