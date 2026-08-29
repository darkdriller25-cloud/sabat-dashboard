// Permission system for role-based access control
// This file provides utilities for checking permissions throughout the frontend

export type UserRole = 'sabat_admin' | 'agency_admin' | 'employee';

export const PERMISSIONS = {
  // Tour Permissions
  VIEW_TOURS: 'view_tours',
  CREATE_TOUR: 'create_tour',
  EDIT_TOUR: 'edit_tour',
  DELETE_TOUR: 'delete_tour',
  APPROVE_TOUR_REQUEST: 'approve_tour_request',

  // Employee Permissions
  VIEW_EMPLOYEES: 'view_employees',
  ADD_EMPLOYEE: 'add_employee',
  UPDATE_EMPLOYEE_STATUS: 'update_employee_status',
  REMOVE_EMPLOYEE: 'remove_employee',

  // Task Permissions
  ASSIGN_TASK: 'assign_task',
  VIEW_TASKS: 'view_tasks',
  COMPLETE_TASK: 'complete_task',

  // Report Permissions
  VIEW_REPORTS: 'view_reports',
  VIEW_INVOICES: 'view_invoices',
  EXPORT_REPORTS: 'export_reports',

  // Chat Permissions
  CHAT: 'chat',
  SEND_MESSAGE: 'send_message',

  // Event Log Permissions
  VIEW_EVENT_LOG: 'view_event_log',
  VIEW_OTHER_STATUS: 'view_other_status',
} as const;

// Default permissions for each role
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  sabat_admin: [
    // All permissions
    PERMISSIONS.VIEW_TOURS,
    PERMISSIONS.CREATE_TOUR,
    PERMISSIONS.EDIT_TOUR,
    PERMISSIONS.DELETE_TOUR,
    PERMISSIONS.APPROVE_TOUR_REQUEST,
    PERMISSIONS.VIEW_EMPLOYEES,
    PERMISSIONS.ADD_EMPLOYEE,
    PERMISSIONS.UPDATE_EMPLOYEE_STATUS,
    PERMISSIONS.REMOVE_EMPLOYEE,
    PERMISSIONS.ASSIGN_TASK,
    PERMISSIONS.VIEW_TASKS,
    PERMISSIONS.COMPLETE_TASK,
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.VIEW_INVOICES,
    PERMISSIONS.EXPORT_REPORTS,
    PERMISSIONS.CHAT,
    PERMISSIONS.SEND_MESSAGE,
    PERMISSIONS.VIEW_EVENT_LOG,
    PERMISSIONS.VIEW_OTHER_STATUS,
  ],
  agency_admin: [
    PERMISSIONS.VIEW_TOURS,
    PERMISSIONS.CREATE_TOUR, // Creates draft, needs approval
    PERMISSIONS.EDIT_TOUR, // Own tours only
    PERMISSIONS.VIEW_EMPLOYEES, // Own tour employees
    PERMISSIONS.ADD_EMPLOYEE,
    PERMISSIONS.UPDATE_EMPLOYEE_STATUS,
    PERMISSIONS.ASSIGN_TASK, // Own tours
    PERMISSIONS.VIEW_TASKS, // Own tours
    PERMISSIONS.VIEW_INVOICES, // Own tours
    PERMISSIONS.CHAT,
    PERMISSIONS.SEND_MESSAGE,
    PERMISSIONS.VIEW_EVENT_LOG, // Own tours
  ],
  employee: [
    PERMISSIONS.VIEW_TOURS,
    PERMISSIONS.VIEW_EMPLOYEES,
    PERMISSIONS.UPDATE_EMPLOYEE_STATUS, // Own status only
    PERMISSIONS.VIEW_TASKS,
    PERMISSIONS.COMPLETE_TASK, // Own tasks only
    PERMISSIONS.CHAT,
    PERMISSIONS.SEND_MESSAGE,
    PERMISSIONS.VIEW_EVENT_LOG,
    PERMISSIONS.VIEW_OTHER_STATUS,
  ],
};

export interface UserContext {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  agencyId?: string;
  permissions: string[];
}

/**
 * Check if user has specific permission
 */
export function hasPermission(userContext: UserContext, permission: string): boolean {
  if (!userContext) return false;
  return userContext.permissions.includes(permission);
}

/**
 * Check if user has any of multiple permissions
 */
export function hasAnyPermission(userContext: UserContext, permissions: string[]): boolean {
  if (!userContext) return false;
  return permissions.some((p) => userContext.permissions.includes(p));
}

/**
 * Check if user has all of multiple permissions
 */
export function hasAllPermissions(userContext: UserContext, permissions: string[]): boolean {
  if (!userContext) return false;
  return permissions.every((p) => userContext.permissions.includes(p));
}

/**
 * Get which dashboard to show based on role
 */
export function getDashboardRoute(role: UserRole): string {
  switch (role) {
    case 'sabat_admin':
      return '/dashboard/admin';
    case 'agency_admin':
      return '/dashboard/agency';
    case 'employee':
      return '/dashboard/employee';
    default:
      return '/dashboard';
  }
}

/**
 * Check if user is Sabat admin
 */
export function isSabatAdmin(userContext: UserContext): boolean {
  return userContext?.role === 'sabat_admin';
}

/**
 * Check if user is Agency admin
 */
export function isAgencyAdmin(userContext: UserContext): boolean {
  return userContext?.role === 'agency_admin';
}

/**
 * Check if user is Employee
 */
export function isEmployee(userContext: UserContext): boolean {
  return userContext?.role === 'employee';
}

/**
 * Filter tours based on user permissions
 * Sabat admin sees all, Agency admin sees only their agency's, Employee sees only assigned
 */
export function filterToursByUserRole(
  tours: any[],
  userContext: UserContext,
  userAgencyId?: string
): any[] {
  if (isSabatAdmin(userContext)) {
    return tours;
  }

  if (isAgencyAdmin(userContext)) {
    return tours.filter((tour) => tour.agency_id === (userAgencyId || userContext.agencyId));
  }

  // Employee sees only assigned tours
  return tours.filter((tour) => tour.employees?.some((emp: any) => emp.user_id === userContext.id));
}

/**
 * Get visible tabs based on user role
 */
export function getVisibleTabs(role: UserRole): string[] {
  switch (role) {
    case 'sabat_admin':
      return ['overview', 'tours', 'employees', 'transportation', 'hotels', 'tasks', 'chat', 'agencies', 'reports'];
    case 'agency_admin':
      return ['overview', 'tours', 'employees', 'transportation', 'hotels', 'tasks', 'chat', 'invoices'];
    case 'employee':
      return ['overview', 'employees', 'tasks', 'chat', 'events'];
    default:
      return [];
  }
}

/**
 * Get dashboard title based on role
 */
export function getDashboardTitle(role: UserRole): string {
  switch (role) {
    case 'sabat_admin':
      return 'Sabat Admin Dashboard';
    case 'agency_admin':
      return 'Agency Dashboard';
    case 'employee':
      return 'Tour Dashboard';
    default:
      return 'Dashboard';
  }
}
