# FRESH START SETUP - Sabat Tour Management System

**For: Complete fresh database setup on desktop with VSCode Copilot**

---

## PART 1: XAMPP SETUP (Do This First - 5 mins)

1. Start XAMPP (Apache + MySQL)
2. Go to phpMyAdmin: http://localhost/phpmyadmin
3. Create new database:
   ```sql
   CREATE DATABASE sabat_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

---

## PART 2: BACKEND SETUP (30 mins)

### Step 1: Install Dependencies
```bash
cd backend
composer install
php artisan key:generate
```

### Step 2: Configure .env
Open `backend/.env` and ensure:
```
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=sabat_db
DB_USERNAME=root
DB_PASSWORD=
```

### Step 3: Create Migrations

Open VSCode in the backend folder. Ask Copilot this prompt:

```
I'm building a Laravel 11 tour management system with role-based dashboards.

Create ALL database migrations for this complete system:

**Users Table (Update existing migration):**
- id (primary key)
- name, email, password (existing)
- agency_id (foreign key, nullable - NULL for Sabat admins)
- account_type enum('sabat_admin', 'agency_admin', 'employee')
- status enum('active', 'inactive', 'suspended')
- created_at, updated_at

**Agencies Table:**
- id, name, email, phone, address, city, country, contact_person
- subscription_status, subscription_start, subscription_end
- created_at, updated_at

**Tours Table:**
- id, agency_id (foreign key), created_by (user_id, foreign key)
- name, description, location, destination_country
- start_date, end_date
- budget, total_spent
- employee_count, status enum('draft', 'pending_approval', 'approved', 'active', 'completed', 'cancelled')
- created_at, updated_at

**Tour Employees Table:**
- id, tour_id (foreign key), user_id (foreign key)
- status enum('registered', 'in_transit', 'at_hotel', 'at_venue', 'completed')
- current_location, room_number, hotel_id
- tasks_assigned, tasks_completed
- emergency_contact_name, emergency_contact_phone
- created_at, updated_at

**Tour Tasks Table:**
- id, tour_id (foreign key), assigned_by_id (user_id), assigned_to_id (user_id, nullable)
- title, description, category enum('verification', 'documentation', 'logistics', 'health_safety', 'other')
- priority enum('low', 'medium', 'high')
- status enum('not_started', 'in_progress', 'completed', 'cancelled')
- due_date, progress_percentage
- created_at, updated_at

**Tour Activity Logs Table:**
- id, tour_id (foreign key), user_id (foreign key)
- action, description, model_type, model_id
- created_at

**User Permissions Table:**
- id, user_id (foreign key), permission_name
- granted_at, granted_by_id (user_id, nullable)
- created_at, updated_at
- unique constraint on (user_id, permission_name)

**Tour Requests Table (for agency to request tours):**
- id, agency_id (foreign key), requested_by_id (user_id, foreign key)
- title, description, budget, expected_date
- status enum('pending', 'approved', 'rejected')
- rejection_reason, created_at, updated_at

**Chat Messages Table:**
- id, tour_id (foreign key), sender_id (user_id, foreign key)
- message, attachment_url
- created_at

Generate complete migration files with:
- Proper foreign keys
- All necessary indexes
- Timestamps on all tables
- Enum columns properly typed
```

After Copilot generates:
1. Create files in `backend/database/migrations/`
2. Paste each migration code
3. Run migrations:
```bash
php artisan migrate
```

### Step 4: Create Models

Ask Copilot this prompt for EACH model:

```
Create a Laravel 11 Eloquent Model for [MODEL_NAME].

**Model: Tour**
Table: tours
Relationships:
- belongsTo(User, 'created_by') - creator
- belongsTo(Agency) - agency
- hasMany(TourEmployee)
- hasMany(TourTask)
- hasMany(TourActivityLog)
- hasMany(ChatMessage)

Methods needed:
- scopeActive() - where status = 'active'
- scopeByAgency($id) - where agency_id = $id
- scopeByEmployee($id) - has employee with user_id = $id
- getProgressPercentage()
- canUserAccess($userId) - check if user has access to tour

Add these casts:
- start_date, end_date -> date
- status -> string
- budget, total_spent -> decimal:10,2
```

**Create models for (in order):**
1. Agency (relationships to User, Tour, TourRequest)
2. Tour (see above)
3. TourEmployee
4. TourTask
5. TourActivityLog
6. UserPermission
7. TourRequest
8. ChatMessage

Save each to `backend/app/Models/[ModelName].php`

### Step 5: Create Controllers

Ask Copilot this prompt for EACH controller:

```
Create a Laravel 11 API Resource Controller for tour management.

**Controller: TourController**
Model: Tour
Namespace: App\Http\Controllers\Api

Methods:
- index() - List tours based on user role
  - Sabat admin: all tours
  - Agency admin: only their agency tours
  - Employee: only tours they're assigned to
- store() - Create tour (Sabat admin only)
- show($id) - Get tour details
- update($id) - Update tour (Sabat admin or agency admin)
- destroy($id) - Delete tour
- requestTour() - Agency admin requests tour (creates TourRequest)
- approveTourRequest($requestId) - Sabat admin approves request

Add permission checks:
- if (!auth()->user()->hasPermission('view_tours')) abort(403);

Include validation for all inputs.
```

**Create controllers for:**
1. TourController
2. TourEmployeeController
3. TourTaskController
4. TourActivityLogController
5. UserPermissionController
6. AgencyController
7. ChatMessageController

Save to `backend/app/Http/Controllers/Api/[ControllerName].php`

### Step 6: Create Routes

Open `backend/routes/api.php` and ask Copilot:

```
Create API routes for a Laravel 11 tour management system.

Auth middleware: auth:sanctum
Base prefix: /api

Routes needed:

**Public (no auth):**
- POST /auth/signup
- POST /auth/verify-code
- POST /auth/signin

**All Authenticated Users:**
- GET /profile
- PUT /profile
- GET /tours/{id} (own or assigned tours only)
- POST /chat/messages (in tour)
- GET /activity-log/{tourId} (in tour)

**Sabat Admin Only:**
- GET /admin/tours (all)
- POST /admin/tours
- PUT /admin/tours/{id}
- DELETE /admin/tours/{id}
- GET /admin/tour-requests
- POST /admin/tour-requests/{id}/approve
- POST /admin/tour-requests/{id}/reject
- GET /admin/employees
- GET /admin/permissions
- POST /admin/permissions/{userId}

**Agency Admin (owns agency):**
- GET /agency/tours (their tours)
- POST /agency/tour-requests (request new tour)
- GET /agency/tour-requests (their requests)
- POST /agency/tours/{tourId}/employees (add employee)
- POST /agency/tours/{tourId}/tasks
- PUT /agency/tours/{tourId}/tasks/{taskId}

**Employee (assigned to tour):**
- GET /employee/tours (assigned tours)
- PUT /employee/tours/{tourId}/status (update own status)
- GET /employee/tours/{tourId}/team (team members)
- GET /employee/tours/{tourId}/tasks (assigned tasks)
- PUT /employee/tasks/{taskId}/status (mark complete)
- POST /employee/chat/{tourId} (send message)

Use resource routes where applicable.
Use permission middleware for sensitive endpoints.
```

Paste the generated routes into `api.php`

### Step 7: Create Permission Middleware

Ask Copilot:

```
Create a Laravel 11 middleware that checks user permissions.

Name: CheckPermission
Namespace: App\Http\Middleware

Usage in routes:
Route::get('/tours', [TourController::class, 'index'])->middleware('permission:view_tours');

Functionality:
1. Get permission name from middleware parameter
2. Check if auth user has permission in user_permissions table
3. Return 403 JSON if not authorized
4. Call next() if authorized

Make it efficient - check cache first.
```

Save to `backend/app/Http/Middleware/CheckPermission.php`

Then register in `bootstrap/app.php`:
```php
->withMiddleware(function (Middleware $middleware) {
    $middleware->alias([
        'permission' => \App\Http\Middleware\CheckPermission::class,
    ]);
})
```

### Step 8: Create Seeders

Ask Copilot:

```
Create a Laravel 11 seeder that sets up initial permissions for the tour management system.

Create class: PermissionSeeder
Seed these 19 permissions:

**Tour Permissions:**
- view_all_tours (Sabat admin only)
- create_tour (Sabat admin)
- edit_tour (creator + Sabat admin)
- delete_tour (Sabat admin)
- view_tour_requests (Sabat admin)
- approve_tour_request (Sabat admin)
- request_tour (Agency admin)

**Employee Permissions:**
- view_all_employees (Sabat admin)
- add_employee_to_tour (Agency admin)
- manage_employee_status (Agency admin)
- view_employee_profile (team members on same tour)

**Task Permissions:**
- create_task (Agency admin + Sabat admin)
- assign_task (creator)
- view_task (tour team members)
- complete_task (assigned employee)

**Chat Permissions:**
- send_message (all authenticated users)
- view_chat (tour team members)

**Report Permissions:**
- view_reports (Sabat admin + Agency admin)
- export_data (Sabat admin)

For each permission, insert into user_permissions table.
```

Run seeder:
```bash
php artisan db:seed --class=PermissionSeeder
```

---

## PART 3: FRONTEND SETUP (5 mins)

### Update .env.local
Open `/frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_USE_MOCK_API=false
```

### Remove Mock API
In `/frontend/lib/auth-client.ts`:
- Find and DELETE: `const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";`
- In every function, DELETE the `if (USE_MOCK_API) { ... }` blocks

---

## PART 4: START SERVERS (10 mins)

### Terminal 1: Laravel Backend
```bash
cd backend
php artisan serve
```
Runs on: http://localhost:8000

### Terminal 2: Next.js Frontend
```bash
npm run dev
```
Runs on: http://localhost:3000

---

## PART 5: TEST

1. Go to http://localhost:3000
2. Sign up: test@example.com / password123
3. Verify OTP: 1234
4. Should redirect to dashboard
5. Open browser console (F12) - check for errors
6. Try clicking buttons

---

## TROUBLESHOOTING

**"No migrations to run"**
- Run: `php artisan migrate --seed`

**"Class not found"**
- Run: `composer dumpautoload`

**"API 404 errors"**
- Check `php artisan route:list` to verify routes exist

**"CORS errors in console"**
- Add to `bootstrap/app.php`:
```php
->withMiddleware(function (Middleware $middleware) {
    $middleware->append(\Illuminate\Http\Middleware\HandleCors::class);
})
```

**"Cannot access /dashboard/admin"**
- Dashboards are preview only until you add actual auth checks in backend

---

## WHAT YOU HAVE NOW

✓ Fresh database with 9 tables
✓ 8 Models with relationships
✓ 7 API Controllers
✓ Complete REST API
✓ 19 Permissions system
✓ Permission middleware
✓ Frontend connected to backend
✓ Role-based dashboards

You're ready to deploy on your own domain with cPanel!
i