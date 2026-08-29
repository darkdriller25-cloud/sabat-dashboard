import { authAPI } from '@/lib/auth-client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export interface AuthResponse {
  message: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
  token: string;
}

export interface ErrorResponse {
  message: string;
}

class APIError extends Error {
  status: number;
  data: any;

  constructor(status: number, data: any) {
    super(data?.message || `Request failed with status ${status}`);
    this.name = 'APIError';
    this.status = status;
    this.data = data;
  }
}

class APIClient {
  private token: string | null = null;

  constructor() {
    this.syncTokenFromStorage();
  }

  private syncTokenFromStorage() {
    if (typeof window === 'undefined') return;

    const stored = localStorage.getItem('auth_token')
      || localStorage.getItem('token')
      || localStorage.getItem('access_token');

    this.token = stored ?? null;
  }

  private getStoredToken() {
    const authToken = authAPI.getToken();
    if (authToken) {
      this.token = authToken;
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth_token', authToken);
        localStorage.setItem('token', authToken);
        localStorage.setItem('access_token', authToken);
      }
      return this.token;
    }

    if (this.token) return this.token;
    this.syncTokenFromStorage();
    return this.token;
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
      localStorage.setItem('token', token);
      localStorage.setItem('access_token', token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      localStorage.removeItem('access_token');
    }
  }

  private getHeaders(includeAuth = true) {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    };

    if (includeAuth) {
      const token = this.getStoredToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  async register(name: string, email: string, password: string) {
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: this.getHeaders(false),
      body: JSON.stringify({
        name,
        email,
        password,
        password_confirmation: password,
      }),
    });

    if (!response.ok) {
      const error: ErrorResponse = await response.json();
      throw new Error(error.message || 'Registration failed');
    }

    const data: AuthResponse = await response.json();
    this.setToken(data.token);
    return data;
  }

  async login(email: string, password: string) {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: this.getHeaders(false),
      body: JSON.stringify({
        email,
        password,
      }),
    });

    if (!response.ok) {
      const error: ErrorResponse = await response.json();
      throw new Error(error.message || 'Login failed');
    }

    const data: AuthResponse = await response.json();
    this.setToken(data.token);
    return data;
  }

  async logout() {
    const response = await fetch(`${API_URL}/logout`, {
      method: 'POST',
      headers: this.getHeaders(true),
    });

    if (!response.ok) {
      const error: ErrorResponse = await response.json();
      throw new Error(error.message || 'Logout failed');
    }

    this.clearToken();
    return await response.json();
  }

  async getUser() {
    const response = await fetch(`${API_URL}/user`, {
      method: 'GET',
      headers: this.getHeaders(true),
    });

    if (!response.ok) {
      if (response.status === 401) {
        this.clearToken();
      }
      throw new Error('Failed to get user');
    }

    return await response.json();
  }

  isAuthenticated() {
    return !!this.token;
  }

  // Generic HTTP methods
  private async parseErrorResponse(response: Response) {
    const text = await response.text();
    if (!text) {
      return { message: response.statusText || 'Unknown error' };
    }

    try {
      return JSON.parse(text);
    } catch {
      return { message: text, raw: text };
    }
  }

  private getBaseUrl() {
    return API_URL.replace(/\/(?:api\/v1)?$/, '/api/v1').replace(/\/+$/, '');
  }

  private normalizeEndpoint(endpoint: string) {
    return endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  }

  async get<T = any>(endpoint: string): Promise<{ data: T }> {
    const url = `${this.getBaseUrl()}${this.normalizeEndpoint(endpoint)}`;
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(true),
      });

      if (!response.ok) {
        const errorPayload = await this.parseErrorResponse(response).catch(() => ({ message: response.statusText }));
        const info = { url, endpoint, status: response.status, statusText: response.statusText, error: errorPayload };
        console.error(`API request failed: ${response.status} ${response.statusText} ${url}`, JSON.stringify(info));
        throw new APIError(response.status, errorPayload);
      }

      return await response.json();
    } catch (err: any) {
      // Network or unexpected error
      console.error('API request error', JSON.stringify({ url, endpoint, message: String(err), stack: err?.stack }));
      throw err;
    }
  }

  async post<T = any>(endpoint: string, data: any, init?: RequestInit): Promise<{ data: T }> {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    const defaultHeaders = this.getHeaders(true);
    const customHeaders = (init?.headers as Record<string, string>) || {};
    const headers = {
      ...defaultHeaders,
      ...customHeaders,
    };

    if (isFormData) {
      delete headers['Content-Type'];
    }

    const response = await fetch(`${this.getBaseUrl()}${this.normalizeEndpoint(endpoint)}`, {
      ...init,
      method: 'POST',
      headers,
      body: isFormData ? data : JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await this.parseErrorResponse(response);
      throw new APIError(response.status, error);
    }

    return await response.json();
  }

  async put<T = any>(endpoint: string, data: any, init?: RequestInit): Promise<{ data: T }> {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    const defaultHeaders = this.getHeaders(true);
    const customHeaders = (init?.headers as Record<string, string>) || {};
    const headers = {
      ...defaultHeaders,
      ...customHeaders,
    };

    if (isFormData) {
      delete headers['Content-Type'];
    }

    const response = await fetch(`${this.getBaseUrl()}${this.normalizeEndpoint(endpoint)}`, {
      ...init,
      method: 'PUT',
      headers,
      body: isFormData ? data : JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await this.parseErrorResponse(response);
      throw new APIError(response.status, error);
    }

    return await response.json();
  }

  async delete<T = any>(endpoint: string): Promise<{ data: T }> {
    const response = await fetch(`${this.getBaseUrl()}${this.normalizeEndpoint(endpoint)}`, {
      method: 'DELETE',
      headers: this.getHeaders(true),
    });

    if (!response.ok) {
      const error = await this.parseErrorResponse(response);
      throw new APIError(response.status, error);
    }

    return await response.json();
  }
}

export const apiClient = new APIClient();
