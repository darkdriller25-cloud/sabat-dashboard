import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authAPI } from "@/lib/auth-client";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  email_verified_at?: string;
  account_type?: string;
  agency_id?: number;
}

export function useAuth() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = () => {
      const token = authAPI.getToken();
      const user = authAPI.getUser();

      if (token) {
        setIsAuthenticated(true);
        setUser(user);
      } else {
        setIsAuthenticated(false);
        setUser(null);
      }
      setIsLoading(false);
    };

    checkAuth();

    const handleUserUpdated = () => {
      checkAuth();
    };

    window.addEventListener("auth-user-updated", handleUserUpdated);
    // Also check on window focus to refresh auth state
    const handleFocus = () => checkAuth();
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("auth-user-updated", handleUserUpdated);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsAuthenticated(false);
      setUser(null);
      router.push("/auth/signin");
    }
  };

  const refreshUser = () => {
    const user = authAPI.getUser();
    if (user) {
      setUser(user);
    }
  };

  const getRole = () => user?.account_type || null;

  return {
    isAuthenticated,
    user,
    isLoading,
    logout,
    refreshUser,
    role: getRole(),
  };
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth/signin");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-foreground dark:border-white"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
