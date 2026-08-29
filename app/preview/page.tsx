"use client";

import { TrendingUp, Users, MapPin, CheckCircle, AlertCircle, Briefcase, MessageSquare, ClipboardList, MoreVertical, Bell, ChevronRight } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

export default function PreviewPage() {
  const [activeTab, setActiveTab] = useState("overview");

  // Tour Stats
  const tourStats = [
    {
      icon: MapPin,
      label: "Active Tours",
      value: "5",
      subtext: "250 employees total",
      color: "from-cyan-500 to-blue-500",
    },
    {
      icon: Users,
      label: "Agents Online",
      value: "12",
      subtext: "2 away from tours",
      color: "from-emerald-500 to-teal-500",
    },
    {
      icon: CheckCircle,
      label: "Tasks Completed",
      value: "89%",
      subtext: "245 of 275 tasks",
      color: "from-green-500 to-emerald-500",
    },
    {
      icon: AlertCircle,
      label: "Pending Approvals",
      value: "8",
      subtext: "Review needed",
      color: "from-orange-500 to-red-500",
    },
  ];

  // Active Tours
  const activeTours = [
    {
      id: 1,
      name: "Tech Summit 2024",
      location: "San Francisco, CA",
      agency: "GlobalTech Inc.",
      employees: 150,
      progress: 65,
      status: "In Progress",
      image: "🏢",
    },
    {
      id: 2,
      name: "Corporate Retreat Q2",
      location: "Aspen, CO",
      agency: "Innovate Corp",
      employees: 75,
      progress: 42,
      status: "In Progress",
      image: "🏔️",
    },
    {
      id: 3,
      name: "Annual Team Building",
      location: "Miami, FL",
      agency: "NextGen Solutions",
      employees: 250,
      progress: 88,
      status: "Concluding",
      image: "🌴",
    },
  ];

  // Objectives
  const objectives = [
    {
      id: 1,
      title: "Complete all mandatory check-ins",
      tour: "Tech Summit 2024",
      progress: 87,
      deadline: "Today",
      priority: "high",
    },
    {
      id: 2,
      title: "Finalize accommodation arrangements",
      tour: "Corporate Retreat Q2",
      progress: 100,
      deadline: "Tomorrow",
      priority: "medium",
    },
    {
      id: 3,
      title: "Collect feedback from all participants",
      tour: "Annual Team Building",
      progress: 55,
      deadline: "In 3 days",
      priority: "low",
    },
  ];

  // Recent Activity
  const recentActivity = [
    {
      id: 1,
      type: "status",
      user: "Sarah Chen",
      action: "Updated tour status",
      tour: "Tech Summit 2024",
      time: "2 minutes ago",
      icon: CheckCircle,
    },
    {
      id: 2,
      type: "assignment",
      user: "Mike Johnson",
      action: "Assigned new task",
      tour: "Corporate Retreat Q2",
      time: "15 minutes ago",
      icon: ClipboardList,
    },
    {
      id: 3,
      type: "chat",
      user: "System",
      action: "New message in group chat",
      tour: "Annual Team Building",
      time: "32 minutes ago",
      icon: MessageSquare,
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "In Progress":
        return "bg-blue-500/20 text-blue-400";
      case "Concluding":
        return "bg-green-500/20 text-green-400";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-500/20 text-red-400";
      case "medium":
        return "bg-yellow-500/20 text-yellow-400";
      case "low":
        return "bg-gray-500/20 text-gray-400";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-foreground/10 bg-background/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="px-8 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Tour Operations</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage agents, employees, and tour progress
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="p-2 hover:bg-foreground/5 rounded-lg transition-colors relative">
              <Bell className="w-5 h-5 text-foreground/70" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center text-white font-bold text-sm">
              AC
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-foreground/10 bg-background/50 backdrop-blur-sm sticky top-20 z-30 px-8">
        <div className="flex gap-8">
          {["overview", "tours", "tasks", "chat"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-4 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab
                  ? "border-cyan-500 text-cyan-400"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="p-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {tourStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="relative overflow-hidden p-6 rounded-xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent hover:border-foreground/20 transition-all group cursor-pointer"
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity bg-gradient-to-br from-cyan-500 to-blue-500" />
                <div className="relative">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 rounded-lg bg-gradient-to-br ${stat.color} bg-opacity-20`}>
                      <Icon className="w-5 h-5 text-foreground" />
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-2">{stat.subtext}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Tours and Tasks */}
          <div className="lg:col-span-2 space-y-6">
            {/* Active Tours */}
            <div className="rounded-xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent overflow-hidden">
              <div className="p-6 border-b border-foreground/10 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-foreground">Active Tours</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Monitor all ongoing tour operations
                  </p>
                </div>
                <button className="p-2 hover:bg-foreground/10 rounded-lg transition-colors">
                  <MoreVertical className="w-5 h-5 text-foreground/50" />
                </button>
              </div>

              <div className="divide-y divide-foreground/10">
                {activeTours.map((tour) => (
                  <div key={tour.id} className="p-6 hover:bg-foreground/5 transition-colors cursor-pointer group">
                    <div className="flex items-start gap-4">
                      <div className="text-3xl">{tour.image}</div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="font-semibold text-foreground group-hover:text-cyan-400 transition-colors">
                              {tour.name}
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                              <MapPin className="w-4 h-4" /> {tour.location}
                            </p>
                          </div>
                          <span className={`text-xs px-3 py-1 rounded-full font-medium ${getStatusColor(tour.status)}`}>
                            {tour.status}
                          </span>
                        </div>
                        <div className="mt-4 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">{tour.agency}</span>
                            <span className="text-muted-foreground">{tour.employees} employees</span>
                          </div>
                          <div className="w-full bg-foreground/10 rounded-full h-2 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all"
                              style={{ width: `${tour.progress}%` }}
                            />
                          </div>
                          <div className="text-xs text-muted-foreground">{tour.progress}% complete</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Objectives */}
            <div className="rounded-xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent overflow-hidden">
              <div className="p-6 border-b border-foreground/10 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-foreground">Objectives & Tasks</h2>
                  <p className="text-sm text-muted-foreground mt-1">Track tour milestones and objectives</p>
                </div>
                <button className="p-2 hover:bg-foreground/10 rounded-lg transition-colors">
                  <MoreVertical className="w-5 h-5 text-foreground/50" />
                </button>
              </div>

              <div className="divide-y divide-foreground/10">
                {objectives.map((obj) => (
                  <div key={obj.id} className="p-4 hover:bg-foreground/5 transition-colors">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-medium text-foreground">{obj.title}</h3>
                        <p className="text-xs text-muted-foreground mt-1">{obj.tour}</p>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded font-medium ${getPriorityColor(obj.priority)}`}>
                        {obj.priority}
                      </span>
                    </div>
                    <div className="mt-3 space-y-2">
                      <div className="w-full bg-foreground/10 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
                          style={{ width: `${obj.progress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{obj.progress}% done</span>
                        <span className="text-muted-foreground">{obj.deadline}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Activity & Quick Actions */}
          <div className="space-y-6">
            {/* Recent Activity */}
            <div className="rounded-xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent overflow-hidden">
              <div className="p-6 border-b border-foreground/10">
                <h2 className="text-lg font-bold text-foreground">Activity Feed</h2>
                <p className="text-xs text-muted-foreground mt-1">Latest updates</p>
              </div>

              <div className="divide-y divide-foreground/10">
                {recentActivity.map((activity) => {
                  const Icon = activity.icon;
                  return (
                    <div key={activity.id} className="p-4 hover:bg-foreground/5 transition-colors">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400 flex-shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{activity.user}</p>
                          <p className="text-xs text-muted-foreground mt-1">{activity.action}</p>
                          <p className="text-xs text-muted-foreground/60 mt-1">{activity.tour}</p>
                          <p className="text-xs text-muted-foreground/50 mt-2">{activity.time}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="rounded-xl border border-foreground/10 bg-gradient-to-br from-foreground/5 to-transparent overflow-hidden">
              <div className="p-6 border-b border-foreground/10">
                <h2 className="text-lg font-bold text-foreground">Quick Actions</h2>
              </div>

              <div className="p-4 space-y-3">
                <button className="w-full p-3 rounded-lg bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 text-cyan-400 text-sm font-medium hover:border-cyan-500/50 transition-all flex items-center justify-between group">
                  <span>Create New Tour</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
                <button className="w-full p-3 rounded-lg bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 text-emerald-400 text-sm font-medium hover:border-emerald-500/50 transition-all flex items-center justify-between group">
                  <span>Assign Task</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
                <button className="w-full p-3 rounded-lg bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/30 text-orange-400 text-sm font-medium hover:border-orange-500/50 transition-all flex items-center justify-between group">
                  <span>Manage Agents</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
                <button className="w-full p-3 rounded-lg bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-purple-400 text-sm font-medium hover:border-purple-500/50 transition-all flex items-center justify-between group">
                  <span>View Reports</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
