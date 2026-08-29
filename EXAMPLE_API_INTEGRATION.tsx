// 📋 EXAMPLE: How to Convert Any Dashboard Section to Use Real API Data
// Copy this pattern and adapt it to your needs!

'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api-client';
import { Loader, AlertCircle } from 'lucide-react';

// ============================================================================
// EXAMPLE 1: Simple Data Fetching
// ============================================================================

export function ToursListExample() {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch on component mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Make API call
      const response = await apiClient.get('/tours');
      
      // Update state with response data
      setTours(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Render UI with states
  if (loading) return <div className="p-4"><Loader className="animate-spin" /></div>;
  if (error) return <div className="p-4 text-red-500">{error}</div>;
  if (tours.length === 0) return <div className="p-4 text-gray-500">No tours found</div>;

  return (
    <div>
      {tours.map((tour: any) => (
        <div key={tour.id} className="p-4 border rounded mb-2">
          <h3>{tour.name}</h3>
          <p>{tour.location}</p>
          <p>${tour.budget}</p>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// EXAMPLE 2: Create/Update Form
// ============================================================================

export function CreateTourFormExample() {
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    start_date: '',
    end_date: '',
    budget: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      setError(null);
      
      // Make API call
      const response = await apiClient.post('/tours', {
        ...formData,
        budget: parseFloat(formData.budget),
      });
      
      // Success!
      setSuccess(true);
      setFormData({
        name: '',
        location: '',
        start_date: '',
        end_date: '',
        budget: '',
      });
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create tour');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4">
      <input
        type="text"
        name="name"
        placeholder="Tour Name"
        value={formData.name}
        onChange={handleChange}
        required
        className="w-full p-2 border rounded"
      />
      
      <input
        type="text"
        name="location"
        placeholder="Location"
        value={formData.location}
        onChange={handleChange}
        required
        className="w-full p-2 border rounded"
      />
      
      <input
        type="date"
        name="start_date"
        value={formData.start_date}
        onChange={handleChange}
        required
        className="w-full p-2 border rounded"
      />
      
      <input
        type="date"
        name="end_date"
        value={formData.end_date}
        onChange={handleChange}
        required
        className="w-full p-2 border rounded"
      />
      
      <input
        type="number"
        name="budget"
        placeholder="Budget"
        value={formData.budget}
        onChange={handleChange}
        required
        className="w-full p-2 border rounded"
      />

      {error && <div className="text-red-500 text-sm">{error}</div>}
      {success && <div className="text-green-500 text-sm">✓ Created successfully!</div>}

      <button 
        type="submit"
        disabled={loading}
        className="w-full p-2 bg-blue-500 text-white rounded disabled:opacity-50"
      >
        {loading ? 'Creating...' : 'Create Tour'}
      </button>
    </form>
  );
}

// ============================================================================
// EXAMPLE 3: Delete Action
// ============================================================================

export function DeleteTourExample() {
  const handleDelete = async (tourId: number) => {
    // Ask for confirmation
    if (!window.confirm('Delete this tour? This cannot be undone.')) {
      return;
    }

    try {
      // Make delete request
      await apiClient.delete(`/tours/${tourId}`);
      
      alert('Tour deleted successfully!');
      // You might want to refresh the list here
    } catch (err: any) {
      alert('Error: ' + err.response?.data?.message);
    }
  };

  return (
    <button 
      onClick={() => handleDelete(1)}
      className="p-2 bg-red-500 text-white rounded"
    >
      Delete Tour
    </button>
  );
}

// ============================================================================
// EXAMPLE 4: Get Nested Data (Tour with Employees & Tasks)
// ============================================================================

export function TourDetailsExample() {
  const [tour, setTour] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchTourDetails = async (tourId: number) => {
    try {
      setLoading(true);
      
      // This endpoint returns tour + employees + tasks
      const response = await apiClient.get(`/tours/${tourId}`);
      
      console.log('Tour:', response.data.data);
      console.log('Employees:', response.data.data.employees);
      console.log('Tasks:', response.data.data.tasks);
      
      setTour(response.data.data);
    } catch (error) {
      console.error('Failed to fetch tour details');
    } finally {
      setLoading(false);
    }
  };

  if (!tour) {
    return (
      <button onClick={() => fetchTourDetails(1)} className="p-2 bg-blue-500 text-white rounded">
        Load Tour Details
      </button>
    );
  }

  return (
    <div className="p-4">
      <h2>{tour.name}</h2>
      
      <h3 className="mt-4 font-bold">Employees:</h3>
      {tour.employees?.map((emp: any) => (
        <div key={emp.id}>{emp.user?.name}</div>
      ))}
      
      <h3 className="mt-4 font-bold">Tasks:</h3>
      {tour.tasks?.map((task: any) => (
        <div key={task.id}>{task.title}</div>
      ))}
    </div>
  );
}

// ============================================================================
// EXAMPLE 5: Update Status
// ============================================================================

export function UpdateTourStatusExample() {
  const handleUpdateStatus = async (tourId: number, newStatus: string) => {
    try {
      const response = await apiClient.put(`/tours/${tourId}`, {
        status: newStatus, // 'draft', 'pending_approval', 'approved', 'active', 'completed', 'cancelled'
      });
      
      console.log('Updated:', response.data.data);
      alert(`Tour status updated to: ${newStatus}`);
    } catch (err: any) {
      alert('Error: ' + err.response?.data?.message);
    }
  };

  return (
    <div className="flex gap-2">
      <button 
        onClick={() => handleUpdateStatus(1, 'approved')}
        className="p-2 bg-green-500 text-white rounded"
      >
        Approve
      </button>
      
      <button 
        onClick={() => handleUpdateStatus(1, 'active')}
        className="p-2 bg-blue-500 text-white rounded"
      >
        Activate
      </button>
      
      <button 
        onClick={() => handleUpdateStatus(1, 'cancelled')}
        className="p-2 bg-red-500 text-white rounded"
      >
        Cancel
      </button>
    </div>
  );
}

// ============================================================================
// EXAMPLE 6: Add Employee to Tour
// ============================================================================

export function AddEmployeeToTourExample() {
  const handleAddEmployee = async (tourId: number, userId: number) => {
    try {
      const response = await apiClient.post(`/tours/${tourId}/employees`, {
        user_id: userId,
        status: 'assigned',
      });
      
      console.log('Employee added:', response.data.data);
      alert('Employee added to tour!');
    } catch (err: any) {
      alert('Error: ' + err.response?.data?.message);
    }
  };

  return (
    <button 
      onClick={() => handleAddEmployee(1, 1)}
      className="p-2 bg-purple-500 text-white rounded"
    >
      Add Employee
    </button>
  );
}

// ============================================================================
// EXAMPLE 7: Create Task
// ============================================================================

export function CreateTaskExample() {
  const handleCreateTask = async (tourId: number) => {
    try {
      const response = await apiClient.post(`/tours/${tourId}/tasks`, {
        title: 'New Task',
        description: 'Task description',
        deadline: '2024-06-30',
        priority: 'high',
        status: 'pending',
      });
      
      console.log('Task created:', response.data.data);
      alert('Task created!');
    } catch (err: any) {
      alert('Error: ' + err.response?.data?.message);
    }
  };

  return (
    <button 
      onClick={() => handleCreateTask(1)}
      className="p-2 bg-orange-500 text-white rounded"
    >
      Create Task
    </button>
  );
}

// ============================================================================
// EXAMPLE 8: Send Chat Message
// ============================================================================

export function SendMessageExample() {
  const [message, setMessage] = useState('');

  const handleSendMessage = async (tourId: number) => {
    if (!message.trim()) return;

    try {
      const response = await apiClient.post(`/tours/${tourId}/messages`, {
        message: message,
      });
      
      console.log('Message sent:', response.data.data);
      setMessage('');
    } catch (err: any) {
      alert('Error: ' + err.response?.data?.message);
    }
  };

  return (
    <div className="flex gap-2">
      <input
        type="text"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type message..."
        className="flex-1 p-2 border rounded"
      />
      <button 
        onClick={() => handleSendMessage(1)}
        className="p-2 bg-blue-500 text-white rounded"
      >
        Send
      </button>
    </div>
  );
}
