import { NextRequest, NextResponse } from 'next/server';

/**
 * Middleware to protect dashboard routes based on user role
 * This runs on every request to /dashboard/*
 */
export function dashboardMiddleware(request: NextRequest) {
  // Get token from cookies or headers
  const token = request.cookies.get('auth_token')?.value || 
                request.headers.get('Authorization')?.replace('Bearer ', '');

  // Get user context from cookies
  const userContextStr = request.cookies.get('user_context')?.value;

  if (!token || !userContextStr) {
    // Redirect to login if no auth
    return NextResponse.redirect(new URL('/auth/signin', request.url));
  }

  try {
    const userContext = JSON.parse(userContextStr);
    const pathname = request.nextUrl.pathname;
    const role = userContext.role || userContext.account_type;

    // Route protection logic
    if (pathname.startsWith('/dashboard/admin')) {
      if (role !== 'sabat_admin') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }

    if (pathname.startsWith('/dashboard/agency')) {
      if (role !== 'agency_admin') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }

    if (pathname.startsWith('/dashboard/employee')) {
      if (role !== 'employee') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }

    // Allow the request
    return NextResponse.next();
  } catch (error) {
    // If parsing fails, redirect to login
    return NextResponse.redirect(new URL('/auth/signin', request.url));
  }
}
