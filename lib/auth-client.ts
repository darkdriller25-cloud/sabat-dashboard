// lib/auth-client.ts
import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const authClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

const getStoredToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("auth_token") || localStorage.getItem("token") || localStorage.getItem("access_token");
};

const setCookie = (name: string, value: string, maxAgeSeconds?: number) => {
  if (typeof window === "undefined") return;
  const encodedValue = encodeURIComponent(value);
  const maxAge = typeof maxAgeSeconds === "number" ? `; max-age=${maxAgeSeconds}` : "";
  document.cookie = `${name}=${encodedValue}; path=/; SameSite=Lax${maxAge}`;
};

const clearCookie = (name: string) => {
  if (typeof window === "undefined") return;
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
};

const persistAuthState = (token: string, user?: any) => {
  if (typeof window === "undefined") return;
  localStorage.setItem("auth_token", token);
  localStorage.setItem("token", token);
  localStorage.setItem("access_token", token);
  if (user) {
    localStorage.setItem("user", JSON.stringify(user));
    const userContext = {
      role: user.account_type || user.role || null,
      account_type: user.account_type || user.role || null,
      agency_id: user.agency_id ?? null,
    };
    setCookie("user_context", JSON.stringify(userContext), 60 * 60 * 24 * 7);
  }
  setCookie("auth_token", token, 60 * 60 * 24 * 7);
};

const syncStoredUser = (user: any) => {
  if (typeof window === "undefined") return null;

  const currentUser = authAPI.getUser() || {};
  const mergedUser = {
    ...currentUser,
    ...user,
    id: user?.id ?? currentUser?.id ?? null,
    name: user?.name ?? currentUser?.name,
    email: user?.email ?? currentUser?.email,
    phone: user?.phone ?? currentUser?.phone ?? null,
    position: user?.position ?? currentUser?.position ?? null,
    about: user?.about ?? currentUser?.about ?? null,
    photo_url: user?.photo_url ?? user?.photo ?? currentUser?.photo_url ?? currentUser?.photo ?? null,
    photo_path: user?.photo_path ?? currentUser?.photo_path ?? null,
    account_type: user?.account_type ?? currentUser?.account_type ?? null,
    agency_id: user?.agency_id ?? currentUser?.agency_id ?? null,
  };

  localStorage.setItem("user", JSON.stringify(mergedUser));

  const userContext = {
    role: mergedUser.account_type || mergedUser.role || null,
    account_type: mergedUser.account_type || mergedUser.role || null,
    agency_id: mergedUser.agency_id ?? null,
  };

  setCookie("user_context", JSON.stringify(userContext), 60 * 60 * 24 * 7);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("auth-user-updated", { detail: mergedUser }));
  }
  return mergedUser;
};

const clearAuthState = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem("auth_token");
  localStorage.removeItem("token");
  localStorage.removeItem("access_token");
  localStorage.removeItem("user");
  clearCookie("auth_token");
  clearCookie("user_context");
};

// Add token to requests
authClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface SignupPayload {
  name: string;
  username: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface SignupResponse {
  success: boolean;
  message: string;
  data: {
    user_id: number;
    email: string;
    verification_code: string;
    expires_at: string;
    expires_in_seconds: number;
  };
}

export interface VerifyCodePayload {
  user_id: number;
  verification_code: string;
}

export interface VerifyCodeResponse {
  success: boolean;
  message: string;
  data: {
    access_token: string;
    token_type: string;
    expires_in: number;
    user: {
      id: number;
      name: string;
      email: string;
      email_verified_at: string;
      account_type: string;
      agency_id?: number;
    };
  };
}

export interface SigninPayload {
  identifier: string;
  password: string;
}

export interface SigninResponse {
  success: boolean;
  message: string;
  data: {
    access_token?: string;
    token_type?: string;
    expires_in?: number;
    user?: {
      id: number;
      name: string;
      email: string;
      email_verified_at: string;
      account_type: string;
      agency_id?: number;
    };
    user_id?: number;
    email?: string;
    verification_code?: string;
    expires_in_seconds?: number;
    verification_required?: boolean;
  };
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export interface CurrentUserResponse {
  success: boolean;
  data: {
    id: number;
    name: string;
    email: string;
    email_verified_at: string;
  };
}

export const authAPI = {
  // Sign up new user
  signup: async (payload: SignupPayload): Promise<SignupResponse> => {
    const response = await authClient.post<SignupResponse>("/auth/signup", payload);
    return response.data;
  },

  // Verify OTP code
  verifyCode: async (payload: VerifyCodePayload): Promise<VerifyCodeResponse> => {
    const response = await authClient.post<VerifyCodeResponse>("/auth/verify-code", payload);
    if (response.data.success && response.data.data.access_token) {
      persistAuthState(response.data.data.access_token, response.data.data.user);
    }
    return response.data;
  },

  // Sign in existing user
  signin: async (payload: SigninPayload): Promise<SigninResponse> => {
    const response = await authClient.post<SigninResponse>("/auth/signin", payload);
    
    // If verification required, just return (user needs to verify OTP)
    if (response.data.data.verification_required) {
      return response.data;
    }

    // If login successful with token, store it
    if (response.data.success && response.data.data.access_token) {
      persistAuthState(response.data.data.access_token, response.data.data.user);
    }
    return response.data;
  },

  // Log out
  logout: async (): Promise<LogoutResponse> => {
    const token = getStoredToken();
    if (!token) {
      clearAuthState();
      return { success: true, message: 'Already logged out' };
    }

    try {
      const response = await authClient.post<LogoutResponse>("/auth/logout");
      clearAuthState();
      return response.data;
    } catch (error) {
      // Even if request fails, clear local storage and continue
      clearAuthState();
      return { success: true, message: 'Logged out locally' };
    }
  },

  // Get current user
  getCurrentUser: async (): Promise<CurrentUserResponse> => {
    const response = await authClient.get<CurrentUserResponse>("/auth/me");
    return response.data;
  },

  // Check if user is authenticated
  isAuthenticated: (): boolean => {
    return !!getStoredToken();
  },

  // Get stored token
  getToken: (): string | null => {
    return getStoredToken();
  },

  // Get stored user
  getUser: () => {
    if (typeof window === "undefined") return null;
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user) : null;
  },

  // Save updated profile data back into the auth store so other dashboard pages see it immediately
  syncUser: (user: any) => syncStoredUser(user),

  // direct setter for profile updates when backend response is partial or missing
  setUser: (user: any) => syncStoredUser(user),
};
