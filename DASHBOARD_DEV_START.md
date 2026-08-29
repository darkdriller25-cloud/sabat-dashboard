# 🎯 Dashboard Development Quick Start

## ✅ Your Project is Now FULLY RUNNING!

```
✓ Backend API: http://localhost:8000 (XAMPP PHP serving)
✓ Frontend UI: http://localhost:3000 (Next.js)
✓ Database: Connected to sabat_db (XAMPP MySQL)
✓ Auth API: Working (signup/signin/verify endpoints)
```

---

## 🔐 How Authentication Works (READ THIS FIRST!)

### Flow Diagram:
```
User Sign Up                  Backend API                    Database
    ↓                             ↓                             ↓
1. Enter email/password → POST /api/v1/auth/signup → Create user + verification code
                         ← Returns: user_id, verification_code ←
2. Enter verification code → POST /api/v1/auth/verify-code → Mark user verified
                         ← Returns: access_token (JWT) ←
3. Token stored in localStorage → All future requests include Bearer token
```

### Key Points About Auth:
- **Sign Up**: Requires name, email, password with uppercase + number + special char
- **Verification**: After signup, users must verify with 6-digit code (expires in 10 min)
- **Token**: After verification, you get JWT token stored in localStorage
- **API Requests**: All protected endpoints need `Authorization: Bearer {token}` header

### Testing Auth Manually:
```powershell
# 1. Sign up
$body = @{
  name = "John Doe"
  email = "john@example.com"
  password = "SecurePass123!"
  password_confirmation = "SecurePass123!"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:8000/api/v1/auth/signup" `
  -Method POST `
  -Headers @{'Content-Type' = 'application/json'} `
  -Body $body `
  -UseBasicParsing

$data = $response.Content | ConvertFrom-Json
$data  # Shows: user_id, verification_code, expires_at

# 2. Verify code
$verify_body = @{
  user_id = $data.data.user_id
  verification_code = $data.data.verification_code
} | ConvertTo-Json

$verify_response = Invoke-WebRequest -Uri "http://localhost:8000/api/v1/auth/verify-code" `
  -Method POST `
  -Headers @{'Content-Type' = 'application/json'} `
  -Body $verify_body `
  -UseBasicParsing

$verify_data = $verify_response.Content | ConvertFrom-Json
$token = $verify_data.data.access_token  # <-- This is your JWT token!
```

---

## 🏗️ Project Structure Explained

### Frontend (Next.js TypeScript)
```
app/
├── page.tsx                 ← Landing page (http://localhost:3000)
├── auth/
│   ├── signin/page.tsx      ← Sign in page (http://localhost:3000/auth/signin)
│   ├── signup/page.tsx      ← Sign up page (http://localhost:3000/auth/signup)
│   └── reset-password/      ← Password reset pages
└── dashboard/               ← MAIN DASHBOARD (http://localhost:3000/dashboard)
    ├── page.tsx             ← Dashboard home
    ├── layout.tsx           ← Dashboard wrapper
    ├── admin/               ← Admin dashboard section
    ├── agency/              ← Agency dashboard section
    ├── employee/            ← Employee dashboard section
    └── ... (other sections)

components/
├── ui/                      ← Reusable UI components (buttons, forms, etc)
│   ├── button.tsx
│   ├── input.tsx
│   ├── card.tsx
│   └── ...
├── landing/                 ← Landing page components
│   ├── authentication-card.tsx  ← Sign up/Sign in form
│   └── ...
└── theme-provider.tsx       ← Dark/Light mode setup

lib/
├── auth-client.ts           ← API client for auth endpoints
├── api-client.ts            ← General API client for all endpoints
├── permissions.ts           ← Role-based permission logic
└── ...

hooks/
├── use-auth.ts              ← Auth state management hook
├── use-permissions.ts       ← Check user permissions
└── ...
```

### Backend (Laravel 11)
```
backend/
├── app/Http/Controllers/Api/
│   ├── AuthController.php   ← Auth endpoints (signup, signin, verify, etc)
│   ├── TourController.php   ← Tour management API
│   ├── AgencyController.php ← Agency management API
│   └── ... (other controllers)
├── routes/api.php           ← API route definitions
├── database/
│   ├── migrations/          ← Database table schemas
│   └── factories/           ← Fake data generators
└── app/Models/
    ├── User.php
    ├── Tour.php
    ├── Agency.php
    └── ... (other models)
```

### Database (XAMPP MySQL)
```
sabat_db/
├── users              ← User accounts + verification codes
├── agencies           ← Tour agency management
├── tours              ← Tour listings
├── tour_employees     ← Employees assigned to tours
├── tour_tasks         ← Tasks within tours
├── user_permissions   ← Role-based permissions
└── ... (other tables)
```

---

## 📱 Start Developing Your Dashboard

### Option 1: Modify Existing Dashboard
The v0 generated a complete dashboard structure. To modify it:

1. **Open the dashboard**: http://localhost:3000/dashboard
2. **Edit** [app/dashboard/page.tsx](../app/dashboard/page.tsx)
3. **Add components** from [components/ui/](../components/ui/)
4. **Connect to API** using [lib/api-client.ts](../lib/api-client.ts)

### Option 2: Create a New Dashboard Section
Example: Add an "Analytics" page for admins

```typescript
// app/dashboard/analytics/page.tsx
"use client";

import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";

export default function AnalyticsPage() {
  const { user, token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      // Make authenticated API call
      apiClient.get("/tours")
        .then(res => setData(res.data))
        .finally(() => setLoading(false));
    }
  }, [token]);

  if (!user) return <div>Please login first</div>;
  if (loading) return <div>Loading...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
}
```

### Option 3: Add a New API Endpoint
To get data from backend:

1. **Create Laravel controller method**:
   ```php
   // backend/app/Http/Controllers/Api/AnalyticsController.php
   public function getTourStats() {
       $stats = Tour::selectRaw('status, count(*) as count')
           ->groupBy('status')
           ->get();
       return response()->json(['success' => true, 'data' => $stats]);
   }
   ```

2. **Add route**:
   ```php
   // backend/routes/api.php
   Route::middleware('auth:sanctum')->group(function () {
       Route::get('/analytics/tour-stats', [AnalyticsController::class, 'getTourStats']);
   });
   ```

3. **Call from frontend**:
   ```typescript
   const response = await apiClient.get('/analytics/tour-stats');
   ```

---

## 🔧 Using the API Client

### In Your Components:
```typescript
// lib/api-client.ts handles auth tokens automatically
import { apiClient } from "@/lib/api-client";

// Make API calls (token added automatically)
const getTours = async () => {
  try {
    const response = await apiClient.get('/tours');
    return response.data;
  } catch (error) {
    console.error('Error:', error.response?.data);
  }
};

// POST request with data
const createTour = async (tourData) => {
  const response = await apiClient.post('/tours', tourData);
  return response.data;
};

// PUT/PATCH request
const updateTour = async (id, updates) => {
  const response = await apiClient.put(`/tours/${id}`, updates);
  return response.data;
};

// DELETE request
const deleteTour = async (id) => {
  const response = await apiClient.delete(`/tours/${id}`);
  return response.data;
};
```

---

## 📋 Common Dashboard Tasks

### Task 1: Display User List in Dashboard
```typescript
"use client";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api-client";

export default function UserList() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    apiClient.get('/users')
      .then(res => setUsers(res.data.data))
      .catch(err => console.error(err));
  }, []);

  return (
    <div>
      {users.map(user => (
        <div key={user.id}>{user.name} ({user.email})</div>
      ))}
    </div>
  );
}
```

### Task 2: Create a Form in Dashboard
```typescript
"use client";
import { useState } from "react";
import { apiClient } from "@/lib/api-client";

export default function CreateTourForm() {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await apiClient.post('/tours', {
        name,
        location,
        start_date: new Date().toISOString().split('T')[0],
        status: 'draft'
      });
      alert('Tour created: ' + response.data.data.id);
      setName("");
      setLocation("");
    } catch (error) {
      alert('Error: ' + error.response?.data?.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Tour Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <input
        type="text"
        placeholder="Location"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create Tour'}
      </button>
    </form>
  );
}
```

---

## 🔍 Database Access

### Via phpMyAdmin:
1. Open: http://localhost/phpmyadmin
2. Username: `root`
3. Password: (leave blank)
4. Database: `sabat_db`

### View Tables:
- `users` - All user accounts
- `tours` - All tours
- `agencies` - Tour agencies
- `tour_employees` - Employee assignments
- `user_permissions` - Role-based access

---

## 🚀 Quick Commands Reference

### Terminal 1: Start Backend
```powershell
cd "C:\Users\Asus\Desktop\backend-setup-for-dashboard (1)\backend"
& "C:\xampp\php\php.exe" artisan serve
```

### Terminal 2: Start Frontend
```powershell
cd "C:\Users\Asus\Desktop\backend-setup-for-dashboard (1)"
npm run dev
```

### Terminal 3: Laravel Tinker (Debug Console)
```powershell
cd "C:\Users\Asus\Desktop\backend-setup-for-dashboard (1)\backend"
& "C:\xampp\php\php.exe" artisan tinker
# Then type commands like:
User::all()
Tour::where('status', 'active')->get()
```

---

## ✨ Next Steps

1. **Sign up a user**: http://localhost:3000/auth/signup
2. **Access dashboard**: http://localhost:3000/dashboard
3. **Edit dashboard page**: [app/dashboard/page.tsx](../app/dashboard/page.tsx)
4. **Add new sections**: Create folders in [app/dashboard/](../app/dashboard/)
5. **Connect to APIs**: Use examples above to fetch data
6. **Test endpoints**: Use PowerShell commands to test API before frontend integration

---

## 🆘 If Something Breaks

### Backend 500 error?
```powershell
cd backend
& "C:\xampp\php\php.exe" artisan tinker
# Check if database is connected
DB::connection()->getPdo()
# Check migrations
php artisan migrate:status
```

### Frontend won't load?
```powershell
cd "C:\Users\Asus\Desktop\backend-setup-for-dashboard (1)"
npm run dev
# Check if http://localhost:3000 works
```

### XAMPP MySQL not running?
1. Open XAMPP Control Panel
2. Click "Start" next to MySQL
3. Verify in phpMyAdmin: http://localhost/phpmyadmin

---

## 📚 Files to Study

| File | Purpose |
|------|---------|
| [components/landing/authentication-card.tsx](../components/landing/authentication-card.tsx) | Sign up/Sign in form component |
| [lib/auth-client.ts](../lib/auth-client.ts) | How API auth calls are made |
| [hooks/use-auth.ts](../hooks/use-auth.ts) | How auth state is managed |
| [app/dashboard/page.tsx](../app/dashboard/page.tsx) | Main dashboard page to edit |
| [backend/routes/api.php](../backend/routes/api.php) | All available API endpoints |
| [backend/app/Http/Controllers/Api/AuthController.php](../backend/app/Http/Controllers/Api/AuthController.php) | Auth logic (signup/signin) |

---

## 🎯 Your First Development Task

Try this to get familiar with the stack:

1. **Sign up** a user at: http://localhost:3000/auth/signup
2. **Log in** with that user
3. **Edit** [app/dashboard/page.tsx](../app/dashboard/page.tsx)
4. **Add** a greeting that shows the logged-in user's name
5. **Display** a list of all tours from the API

Done? You're ready to build your dashboard! 🚀
