# 🚀 Working Plan - Make Every Dashboard Feature Work

## ✅ What I've Already Done

1. ✅ Updated **Admin Dashboard** to fetch real tours from API
2. ✅ Added approve/reject buttons that work with the API
3. ✅ Created API_INTEGRATION_GUIDE.md with complete examples
4. ✅ Created EXAMPLE_API_INTEGRATION.tsx with reusable code patterns

---

## 📋 Next: Update Remaining Dashboards

You have **3 more dashboards** to update:

### Dashboard 1: Agency Dashboard
**File**: [app/dashboard/agency/page.tsx](app/dashboard/agency/page.tsx)

**What to Replace**:
- `myTours` hardcoded array → Fetch from `/api/v1/tours`
- `myInvoices` hardcoded array → Create invoice endpoints
- Add/edit buttons → Connect to API

**Pattern to Follow**:
```typescript
const [tours, setTours] = useState([]);
const [loading, setLoading] = useState(false);

useEffect(() => {
  fetchAgencyTours();
}, []);

const fetchAgencyTours = async () => {
  const response = await apiClient.get('/tours');
  setTours(response.data.data);
};
```

---

### Dashboard 2: Employee Dashboard  
**File**: [app/dashboard/employee/page.tsx](app/dashboard/employee/page.tsx)

**What to Replace**:
- `currentTour` hardcoded object → Fetch assigned tour from `/api/v1/tours`
- `teamMembers` hardcoded array → Get from tour.employees
- `myTasks` hardcoded array → Fetch from `/api/v1/tours/{tourId}/tasks`
- Send status updates → POST to `/api/v1/tours/{tourId}/employees/{empId}`

**Pattern**: Fetch tour details with nested data
```typescript
const fetchTourDetails = async (tourId: number) => {
  const response = await apiClient.get(`/tours/${tourId}`);
  const tour = response.data.data;
  // tour.employees, tour.tasks, etc are included
};
```

---

### Dashboard 3: Main Dashboard
**File**: [app/dashboard/page.tsx](app/dashboard/page.tsx)

**What to Replace**:
- `stats` numbers → Calculate from real tours
- `tours` hardcoded array → Fetch real tours
- `tourEmployees` hardcoded array → Get from tour.employees
- Chat messages → Fetch from `/api/v1/tours/{tourId}/messages`

---

## 🔧 How to Update Each Section (Step-by-Step)

### Step 1: Add Imports
```typescript
import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api-client';
import { Loader, AlertCircle } from 'lucide-react';
```

### Step 2: Add State Management
```typescript
const [tours, setTours] = useState([]);
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string | null>(null);
```

### Step 3: Add Fetch Function
```typescript
useEffect(() => {
  fetchTours();
}, []);

const fetchTours = async () => {
  try {
    setLoading(true);
    const response = await apiClient.get('/tours');
    setTours(response.data.data);
  } catch (err: any) {
    setError(err.response?.data?.message);
  } finally {
    setLoading(false);
  }
};
```

### Step 4: Update UI to Handle States
```typescript
if (loading) return <Loader className="animate-spin" />;
if (error) return <div className="text-red-500">{error}</div>;
if (tours.length === 0) return <div>No data</div>;
```

### Step 5: Connect Buttons
Replace dummy buttons with real handlers:
```typescript
// Before: onClick={() => {}}
// After:
const handleDelete = async (tourId: number) => {
  await apiClient.delete(`/tours/${tourId}`);
  fetchTours();
};
```

---

## 📊 Priority Order (Easiest First)

### Priority 1: Admin Dashboard ✅ (Already Done!)
- Shows all tours
- Approve/reject functionality
- No role-specific filtering needed

### Priority 2: Main Dashboard (Moderate)
- Shows personal stats
- Simpler data fetching
- Good practice before role-specific dashboards

### Priority 3: Agency Dashboard (Moderate)
- Role-specific filtering (auto-done by backend)
- Tour management features
- Invoice management (may need new endpoints)

### Priority 4: Employee Dashboard (Complex)
- Real-time status updates
- Task management
- Chat functionality
- Location tracking (if implemented)

---

## 🎯 Quick Wins: Start Here!

### Quick Win #1: Main Dashboard Stats
Replace this:
```typescript
const stats = [
  { label: 'Active Tours', value: '5', ... },
  { label: 'Total Spend', value: '$2.4M', ... },
];
```

With this:
```typescript
const activeTours = tours.filter(t => t.status === 'active').length;
const totalSpend = tours.reduce((sum, t) => sum + (t.budget || 0), 0);

const stats = [
  { label: 'Active Tours', value: activeTours.toString(), ... },
  { label: 'Total Spend', value: `$${(totalSpend / 1000000).toFixed(1)}M`, ... },
];
```

### Quick Win #2: Main Dashboard Tours List
Replace this:
```typescript
const tours = [
  { id: 1, name: 'Tech Summit', ... },
  { id: 2, name: 'Q2 Retreat', ... },
];
```

With the fetch function from Step 3 above.

### Quick Win #3: Add Message Feature
Replace hardcoded messages with:
```typescript
const [messages, setMessages] = useState([]);

const fetchMessages = async (tourId: number) => {
  const response = await apiClient.get(`/tours/${tourId}/messages`);
  setMessages(response.data.data);
};

const sendMessage = async (tourId: number, text: string) => {
  await apiClient.post(`/tours/${tourId}/messages`, { message: text });
  await fetchMessages(tourId);
};
```

---

## 🧪 Testing Each Feature

### Test Step 1: Open Browser DevTools
Press `F12` and go to **Network** tab

### Test Step 2: Perform Action
Click a button (approve, delete, send, etc)

### Test Step 3: Check Network Request
- See the API call in Network tab
- Check the response (should be `success: true`)
- Verify data changed in UI

### Example Network Request:
```
PUT /api/v1/tours/1
{
  "status": "approved"
}

Response:
{
  "success": true,
  "data": { ...tour object... },
  "message": "Tour updated successfully"
}
```

---

## 🔗 API Reference Quick Sheet

| Action | Endpoint | Method | Data |
|--------|----------|--------|------|
| Get tours | `/tours` | GET | - |
| Create tour | `/tours` | POST | {name, location, start_date, end_date, budget} |
| Get tour details | `/tours/{id}` | GET | - |
| Update tour | `/tours/{id}` | PUT | {status, ...} |
| Delete tour | `/tours/{id}` | DELETE | - |
| Get tour employees | `/tours/{id}/employees` | GET | - |
| Add employee | `/tours/{id}/employees` | POST | {user_id, status} |
| Update employee | `/tours/{id}/employees/{empId}` | PUT | {status} |
| Get tasks | `/tours/{id}/tasks` | GET | - |
| Create task | `/tours/{id}/tasks` | POST | {title, deadline, priority, status} |
| Update task | `/tours/{id}/tasks/{taskId}` | PUT | {status, ...} |
| Delete task | `/tours/{id}/tasks/{taskId}` | DELETE | - |
| Get messages | `/tours/{id}/messages` | GET | - |
| Send message | `/tours/{id}/messages` | POST | {message} |

---

## ⚠️ Common Mistakes to Avoid

### ❌ Don't:
- Hardcode demo data after fetching from API
- Forget to handle loading state
- Forget to handle error state
- Not add try-catch around API calls
- Forget to set `setLoading(false)` in finally block

### ✅ Do:
- Always fetch fresh data in useEffect
- Always show loading spinner while fetching
- Always show error message if fetch fails
- Always wrap API calls in try-catch-finally
- Test in browser DevTools Network tab

---

## 📱 Test All Three Accounts

Log in as each role and test their dashboard:

1. **Admin**: admin@sabat.com / AdminPass123!
   - Should see all tours
   - Should see pending requests
   - Should be able to approve/reject

2. **Agency Admin**: agency@test.com / AgencyPass123!
   - Should see only agency's tours
   - Should manage own employees
   - Should see invoices

3. **Employee**: employee@test.com / EmployeePass123!
   - Should see assigned tour
   - Should see team members
   - Should see tasks
   - Should chat with team

---

## 🎓 Learning Resources

- **API_INTEGRATION_GUIDE.md** - Complete examples for every feature
- **EXAMPLE_API_INTEGRATION.tsx** - Copy-paste code patterns
- **app/dashboard/admin/page.tsx** - Working implementation (already done)
- **Backend Controllers** - Look at backend/app/Http/Controllers/Api/

---

## ✅ Completion Checklist

### Admin Dashboard
- [ ] Fetches tours from API
- [ ] Shows real pending requests
- [ ] Approve button works (calls PUT /tours/{id})
- [ ] Reject button works (calls PUT /tours/{id})
- [ ] Shows loading spinner while fetching
- [ ] Shows error message if fetch fails

### Agency Dashboard  
- [ ] Fetches agency's tours from API
- [ ] Displays real tour data
- [ ] Shows real employees
- [ ] Create tour button works
- [ ] Edit tour button works
- [ ] Delete tour button works

### Employee Dashboard
- [ ] Fetches assigned tour from API
- [ ] Shows real team members
- [ ] Shows real tasks
- [ ] Can send messages
- [ ] Can update status
- [ ] Fetches messages from API

### Main Dashboard
- [ ] Statistics calculated from real data
- [ ] Tours list shows real data
- [ ] Employee list shows real data
- [ ] All buttons have actual functionality

---

## 🚀 Next Steps

1. **Pick one dashboard** (suggest: Main Dashboard first - easiest)
2. **Follow Steps 1-5** from "How to Update Each Section" above
3. **Test in browser** - Open DevTools Network tab
4. **Move to next dashboard**
5. **Come back when you get stuck** - I can help!

---

## 💡 Pro Tips

- Start with **read operations** (GET requests) first
- Then add **write operations** (POST/PUT/DELETE)
- Test each feature immediately - don't batch updates
- Keep console open (`F12`) to see any errors
- Use `console.log()` to debug API responses

**Ready to start?** Pick a dashboard and let me know which one you're updating first! 🎯
