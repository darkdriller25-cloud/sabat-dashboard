# 🔌 Connect Dashboards to Real API - Complete Guide

## Overview

Your backend has **fully implemented API endpoints**. The dashboards just need to:
1. Fetch real data instead of using hardcoded demo data
2. Connect button clicks to API calls
3. Handle loading/error states

---

## ✅ Available API Endpoints

### Tours API
```
GET    /api/v1/tours              - Get all tours (paginated)
POST   /api/v1/tours              - Create new tour
GET    /api/v1/tours/{id}         - Get single tour with employees & tasks
PUT    /api/v1/tours/{id}         - Update tour
DELETE /api/v1/tours/{id}         - Delete tour
```

### Tour Employees API
```
GET    /api/v1/tours/{tourId}/employees           - Get tour employees
POST   /api/v1/tours/{tourId}/employees           - Add employee to tour
PUT    /api/v1/tours/{tourId}/employees/{empId}   - Update employee status
```

### Tour Tasks API
```
GET    /api/v1/tours/{tourId}/tasks               - Get tour tasks
POST   /api/v1/tours/{tourId}/tasks               - Create task
PUT    /api/v1/tours/{tourId}/tasks/{taskId}      - Update task
DELETE /api/v1/tours/{tourId}/tasks/{taskId}      - Delete task
```

### Chat Messages API
```
GET    /api/v1/tours/{tourId}/messages            - Get tour chat
POST   /api/v1/tours/{tourId}/messages            - Send message
```

### Agencies API (Admin only)
```
GET    /api/v1/admin/agencies     - Get all agencies
POST   /api/v1/admin/agencies     - Create agency
PUT    /api/v1/admin/agencies/{id} - Update agency
```

### User API
```
GET    /api/v1/user/profile       - Get logged-in user profile
PUT    /api/v1/user/profile       - Update profile
```

---

## 🔧 Example 1: Fetch and Display Tours

### Before (Hardcoded Demo Data):
```typescript
// ❌ BAD - hardcoded data
const tours = [
  { id: 1, name: 'Tech Summit 2024', location: 'San Francisco', ... },
  { id: 2, name: 'Q2 Retreat', location: 'Aspen', ... },
];
```

### After (Real API Data):
```typescript
'use client';
import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api-client';

export default function ToursSection() {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTours = async () => {
      try {
        const response = await apiClient.get('/tours');
        setTours(response.data.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load tours');
      } finally {
        setLoading(false);
      }
    };

    fetchTours();
  }, []);

  if (loading) return <div>Loading tours...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <div>
      {tours.map(tour => (
        <div key={tour.id}>
          <h3>{tour.name}</h3>
          <p>{tour.location}</p>
        </div>
      ))}
    </div>
  );
}
```

---

## 🔧 Example 2: Form Submission (Create/Update)

```typescript
'use client';
import { useState } from 'react';
import { apiClient } from '@/lib/api-client';

export default function CreateTourForm() {
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    start_date: '',
    end_date: '',
    budget: '',
    agency_id: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.post('/tours', {
        ...formData,
        budget: parseFloat(formData.budget),
      });

      setSuccess(true);
      setFormData({
        name: '',
        location: '',
        start_date: '',
        end_date: '',
        budget: '',
        agency_id: '',
      });

      // Show success message
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create tour');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Tour Name"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
      />
      
      <input
        type="text"
        placeholder="Location"
        value={formData.location}
        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
        required
      />

      <input
        type="number"
        placeholder="Budget"
        value={formData.budget}
        onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
        required
      />

      {error && <div className="text-red-500">{error}</div>}
      {success && <div className="text-green-500">Tour created successfully!</div>}

      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create Tour'}
      </button>
    </form>
  );
}
```

---

## 🔧 Example 3: Delete Operations

```typescript
const handleDeleteTour = async (tourId: number) => {
  if (!window.confirm('Delete this tour?')) return;

  try {
    await apiClient.delete(`/tours/${tourId}`);
    
    // Refresh tours list
    const response = await apiClient.get('/tours');
    setTours(response.data.data);
  } catch (err: any) {
    alert('Error deleting tour: ' + err.response?.data?.message);
  }
};
```

---

## 🔧 Example 4: Get Tour Details with Employees & Tasks

```typescript
const fetchTourDetails = async (tourId: number) => {
  try {
    const response = await apiClient.get(`/tours/${tourId}`);
    
    const tour = response.data.data;
    console.log('Tour:', tour.name);
    console.log('Employees:', tour.employees);
    console.log('Tasks:', tour.tasks);
    
    setTourDetails(tour);
  } catch (error) {
    console.error('Failed to fetch tour details');
  }
};
```

---

## 🔧 Example 5: Manage Tour Employees

```typescript
// Add employee to tour
const addEmployeeToTour = async (tourId: number, userId: number) => {
  try {
    const response = await apiClient.post(`/tours/${tourId}/employees`, {
      user_id: userId,
      status: 'assigned',
    });
    console.log('Employee added:', response.data.data);
  } catch (error) {
    console.error('Failed to add employee');
  }
};

// Update employee status in tour
const updateEmployeeStatus = async (tourId: number, employeeId: number, status: string) => {
  try {
    const response = await apiClient.put(
      `/tours/${tourId}/employees/${employeeId}`,
      { status } // e.g., 'assigned', 'at-venue', 'completed'
    );
    console.log('Employee status updated:', response.data.data);
  } catch (error) {
    console.error('Failed to update employee');
  }
};
```

---

## 🔧 Example 6: Manage Tour Tasks

```typescript
// Create task
const createTask = async (tourId: number, taskData: any) => {
  try {
    const response = await apiClient.post(`/tours/${tourId}/tasks`, {
      title: taskData.title,
      description: taskData.description,
      deadline: taskData.deadline,
      assigned_to: taskData.assigned_to, // user_id
      priority: taskData.priority, // 'low', 'medium', 'high'
      status: 'pending',
    });
    return response.data.data;
  } catch (error) {
    console.error('Failed to create task');
  }
};

// Update task
const updateTask = async (tourId: number, taskId: number, updates: any) => {
  try {
    const response = await apiClient.put(
      `/tours/${tourId}/tasks/${taskId}`,
      updates
    );
    return response.data.data;
  } catch (error) {
    console.error('Failed to update task');
  }
};

// Delete task
const deleteTask = async (tourId: number, taskId: number) => {
  try {
    await apiClient.delete(`/tours/${tourId}/tasks/${taskId}`);
    console.log('Task deleted');
  } catch (error) {
    console.error('Failed to delete task');
  }
};
```

---

## 🔧 Example 7: Chat Messages

```typescript
// Get chat messages
const fetchMessages = async (tourId: number) => {
  try {
    const response = await apiClient.get(`/tours/${tourId}/messages`);
    setMessages(response.data.data);
  } catch (error) {
    console.error('Failed to load messages');
  }
};

// Send message
const sendMessage = async (tourId: number, message: string) => {
  try {
    const response = await apiClient.post(`/tours/${tourId}/messages`, {
      message,
    });
    
    // Refresh messages
    await fetchMessages(tourId);
    return response.data.data;
  } catch (error) {
    console.error('Failed to send message');
  }
};
```

---

## 🔧 Example 8: Admin - Get All Agencies

```typescript
const fetchAgencies = async () => {
  try {
    const response = await apiClient.get('/admin/agencies');
    setAgencies(response.data.data);
  } catch (error) {
    console.error('Failed to load agencies');
  }
};

const createAgency = async (agencyData: any) => {
  try {
    const response = await apiClient.post('/admin/agencies', {
      name: agencyData.name,
      email: agencyData.email,
      phone: agencyData.phone,
      address: agencyData.address,
      city: agencyData.city,
      country: agencyData.country,
      website: agencyData.website,
      status: 'active',
    });
    return response.data.data;
  } catch (error) {
    console.error('Failed to create agency');
  }
};
```

---

## 🎯 Quick Integration Steps

### Step 1: Replace Hardcoded Data
Find all tour/employee/task data that's hardcoded and replace with API calls.

### Step 2: Add Loading States
```typescript
const [loading, setLoading] = useState(false);
if (loading) return <LoadingSpinner />;
```

### Step 3: Add Error Handling
```typescript
const [error, setError] = useState<string | null>(null);
if (error) return <ErrorMessage>{error}</ErrorMessage>;
```

### Step 4: Connect Button Handlers
```typescript
const handleDeleteClick = () => handleDeleteTour(tour.id);
const handleAddClick = () => addEmployeeToTour(tourId, userId);
```

### Step 5: Test Each Feature
- Create tour ✓
- Update tour ✓
- Delete tour ✓
- Add employees ✓
- Create tasks ✓
- Send messages ✓

---

## 🚀 Start With These 3 Steps:

### 1. Update Admin Dashboard - Show Real Tours
Replace hardcoded `pendingRequests` with API call to `/tours?status=pending_approval`

### 2. Update Agency Dashboard - Show Agency Tours  
Replace hardcoded `myTours` with API call to `/tours` (will auto-filter by agency)

### 3. Update Employee Dashboard - Show Assigned Tours
Replace hardcoded `currentTour` with API call to `/tours/{tourId}`

---

## ⚠️ Common Issues & Solutions

### Issue: 403 Unauthorized
**Solution**: Check user role. Some endpoints require `sabat_admin` role.

### Issue: Empty Data
**Solution**: Make sure you've:
1. Created tours in the database
2. Assigned employees to tours
3. User has permission to view the data

### Issue: CORS Errors
**Solution**: Backend CORS is already configured to accept `localhost:3000`

### Issue: Token Expired
**Solution**: The `apiClient` automatically handles token refresh. If it fails, user needs to login again.

---

## 📱 Testing Workflow

1. **Login as Admin**: admin@sabat.com / AdminPass123!
2. **Navigate**: http://localhost:3000/dashboard/admin
3. **Open DevTools**: F12 → Network tab
4. **Click a button**: Watch the API call in Network tab
5. **Check Backend**: See the response in Network tab

---

## 🎓 Key Concepts

### Using apiClient
```typescript
import { apiClient } from '@/lib/api-client';

// GET request
const response = await apiClient.get('/tours');

// POST request
const response = await apiClient.post('/tours', { name: '...' });

// PUT/PATCH request
const response = await apiClient.put('/tours/1', { status: 'active' });

// DELETE request
const response = await apiClient.delete('/tours/1');

// All requests automatically include Authorization header!
```

### Response Format
```typescript
// Success response
{
  success: true,
  data: { ...actual data... },
  message: "Success message"
}

// Error response
{
  success: false,
  message: "Error message",
  errors: { ...validation errors... }
}
```

---

## 📚 Files to Update

| File | What to Change |
|------|----------------|
| [app/dashboard/admin/page.tsx](../../app/dashboard/admin/page.tsx) | Replace hardcoded `pendingRequests` & `recentAgencies` |
| [app/dashboard/agency/page.tsx](../../app/dashboard/agency/page.tsx) | Replace hardcoded `myTours` |
| [app/dashboard/employee/page.tsx](../../app/dashboard/employee/page.tsx) | Replace hardcoded `currentTour` & `teamMembers` |
| [app/dashboard/page.tsx](../../app/dashboard/page.tsx) | Replace hardcoded `tours` data |

---

## ✅ What to Do Next

1. **Pick one dashboard** (start with Admin)
2. **Pick one feature** (e.g., "fetch tours")
3. **Follow Example 1** above to fetch real data
4. **Test it** - open browser DevTools and check Network tab
5. **Move to next feature**

**Would you like me to update any specific dashboard section to use real API calls?** Just tell me which one!
