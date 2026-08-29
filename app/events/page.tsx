 'use client';

import EventsPlanner from '@/components/calendar/events-planner';

export default function EventsPage() {
  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <EventsPlanner />
      </div>
    </div>
  );
}
