'use client';

import { useState, useEffect, useCallback } from 'react';
import { PERMISSIONS } from '@/lib/permissions';
import { authAPI } from '@/lib/auth-client';

interface UserContext {
  id: number;
  email: string;
  name: string;
  account_type: string;
  agency_id?: number;
  permissions: string[];
}

export function usePermissions() {
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Get user from localStorage (set during auth)
    try {
      const user = authAPI.getUser();
      if (user) {
        setUserContext({
          id: user.id,
          email: user.email,
          name: user.name,
          account_type: user.account_type || 'employee',
          agency_id: user.agency_id,
          permissions: Object.keys(PERMISSIONS),
        });
      } else {
        // No user logged in
        setUserContext(null);
      }
    } catch (error) {
      console.error('[Permission] Error loading user context:', error);
      setUserContext(null);
    }
    setIsLoading(false);
  }, []);

  const can = useCallback((permission: string): boolean => {
    if (!userContext) return false;
    return userContext.permissions.includes(permission);
  }, [userContext]);

  const isSabatAdmin = useCallback((): boolean => {
    return userContext?.account_type === 'sabat_admin';
  }, [userContext]);

  const isAgencyAdmin = useCallback((): boolean => {
    return userContext?.account_type === 'agency_admin';
  }, [userContext]);

  const isEmployee = useCallback((): boolean => {
    return userContext?.account_type === 'employee';
  }, [userContext]);

  const canAccess = useCallback((allowedTypes: string[]): boolean => {
    if (!userContext) return false;
    
    // Check if user's account_type is in the allowed types
    return allowedTypes.includes(userContext.account_type);
  }, [userContext]);

  return {
    can,
    isSabatAdmin,
    isAgencyAdmin,
    isEmployee,
    canAccess,
    userContext,
    isLoading,
  };
}

