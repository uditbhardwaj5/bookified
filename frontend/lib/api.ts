import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
export const TOKEN_KEY = 'bookified_token';
export const USER_KEY = 'bookified_user';

export const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY) || Cookies.get(TOKEN_KEY) || null;
};

export const setToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, token);
    Cookies.set(TOKEN_KEY, token, { expires: 7, path: '/' });
  }
};

export const removeToken = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    Cookies.remove(TOKEN_KEY);
  }
};

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { params, headers, ...customConfig } = options;
  const token = getToken();

  let url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }

  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const isFormData = customConfig.body instanceof FormData;
  if (isFormData) {
    delete defaultHeaders['Content-Type']; // Let browser set multipart boundary
  }

  const config: RequestInit = {
    ...customConfig,
    headers: {
      ...defaultHeaders,
      ...headers,
    },
  };

  const response = await fetch(url, config);

  let data: any;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errorMessage =
      data?.error || data?.message || `Request failed with status ${response.status}`;
    const error: any = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    error.isBillingError = !!data?.isBillingError;
    throw error;
  }

  return data as T;
}

// ============================================
// AUTH API
// ============================================
export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    apiClient<{ success: boolean; data: { user: any; token: string }; message?: string }>(
      '/auth/register',
      { method: 'POST', body: JSON.stringify(data) }
    ),

  login: (data: { email: string; password: string }) =>
    apiClient<{ success: boolean; data: { user: any; token: string }; message?: string }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify(data) }
    ),

  getMe: () =>
    apiClient<{ success: boolean; data: { user: any; subscription: any } }>('/auth/me', {
      method: 'GET',
    }),

  updateProfile: (data: { name?: string; avatar?: string; currentPassword?: string; newPassword?: string }) =>
    apiClient<{ success: boolean; data: { user: any }; message?: string }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

// ============================================
// SUBSCRIPTION & RAZORPAY API
// ============================================
export const subscriptionApi = {
  getPlans: () =>
    apiClient<{ success: boolean; data: { plans: any[]; currency?: string; razorpayKeyId?: string } }>('/subscriptions/plans', {
      method: 'GET',
    }),

  getCurrentSubscription: () =>
    apiClient<{ success: boolean; data: any }>('/subscriptions/current', {
      method: 'GET',
    }),

  createRazorpayOrder: (plan: string) =>
    apiClient<{
      success: boolean;
      data: {
        orderId: string;
        amount: number;
        currency: string;
        keyId: string;
        plan: string;
        planDetail: any;
        userName: string;
        userEmail: string;
      };
    }>('/subscriptions/create-order', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    }),

  verifyRazorpayPayment: (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    plan: string;
  }) =>
    apiClient<{ success: boolean; message: string; data: any }>('/subscriptions/verify-payment', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getPaymentHistory: () =>
    apiClient<{ success: boolean; data: { payments: any[] } }>('/subscriptions/payments', {
      method: 'GET',
    }),

  updatePlan: (plan: string) =>
    apiClient<{ success: boolean; data: any; message?: string }>('/subscriptions/update-plan', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    }),

  cancelSubscription: () =>
    apiClient<{ success: boolean; data: any; message?: string }>('/subscriptions/cancel', {
      method: 'POST',
    }),
};

// ============================================
// BOOKS API
// ============================================
export const bookApi = {
  getAllBooks: (search?: string) =>
    apiClient<{ success: boolean; data: any[] }>('/books', {
      method: 'GET',
      params: { search },
    }),

  getMyBooks: () =>
    apiClient<{ success: boolean; data: any[] }>('/books/my-books', {
      method: 'GET',
    }),

  checkBookExists: (title: string) =>
    apiClient<{ success: boolean; exists: boolean; book: any | null }>('/books/check-exists', {
      method: 'GET',
      params: { title },
    }),

  getBookBySlug: (slug: string) =>
    apiClient<{ success: boolean; data: any }>(`/books/${slug}`, {
      method: 'GET',
    }),

  createBook: (bookData: any) =>
    apiClient<{ success: boolean; data: any; alreadyExists?: boolean; error?: string }>(
      '/books',
      {
        method: 'POST',
        body: JSON.stringify(bookData),
      }
    ),

  saveBookSegments: (bookId: string, segments: any[]) =>
    apiClient<{ success: boolean; data: any; message?: string }>(`/books/${bookId}/segments`, {
      method: 'POST',
      body: JSON.stringify({ segments }),
    }),

  searchSegments: (bookId: string, query: string, limit: number = 5) =>
    apiClient<{ success: boolean; data: any[] }>(`/books/${bookId}/search`, {
      method: 'GET',
      params: { q: query, limit },
    }),

  deleteBook: (bookId: string) =>
    apiClient<{ success: boolean; message: string }>(`/books/${bookId}`, {
      method: 'DELETE',
    }),
};

// ============================================
// VOICE SESSIONS API
// ============================================
export const sessionApi = {
  startVoiceSession: (bookId: string) =>
    apiClient<{
      success: boolean;
      data?: { sessionId: string; maxDurationMinutes: number; hasSessionHistory: boolean };
      error?: string;
      isBillingError?: boolean;
    }>('/sessions/start', {
      method: 'POST',
      body: JSON.stringify({ bookId }),
    }),

  updateSessionMessages: (sessionId: string, durationSeconds: number, messages: any[]) =>
    apiClient<{ success: boolean; data: any }>(`/sessions/${sessionId}/messages`, {
      method: 'PUT',
      body: JSON.stringify({ durationSeconds, messages }),
    }),

  endVoiceSession: (sessionId: string, durationSeconds: number, messages?: any[]) =>
    apiClient<{ success: boolean; message: string; data: any }>(`/sessions/${sessionId}/end`, {
      method: 'POST',
      body: JSON.stringify({ durationSeconds, messages }),
    }),

  getBookConversations: (bookId: string) =>
    apiClient<{ success: boolean; data: { messages: any[]; totalDurationSeconds: number; hasSessionHistory: boolean } }>(
      `/sessions/book/${bookId}`,
      {
        method: 'GET',
      }
    ),
};

// ============================================
// VAPI API
// ============================================
export const vapiApi = {
  getConfig: () =>
    apiClient<{ success: boolean; data: { apiKey: string; assistantId: string; voiceOptions: any; defaultVoice: string; voiceSettings: any } }>(
      '/vapi/config',
      { method: 'GET' }
    ),
};

// ============================================
// UPLOAD API
// ============================================
export const uploadApi = {
  uploadFile: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    return apiClient<{ success: boolean; data: { filename: string; originalName: string; size: number; url: string; key: string } }>(
      '/upload',
      {
        method: 'POST',
        body: formData,
      }
    );
  },
};

// ============================================
// ADMIN API
// ============================================
export const adminApi = {
  getUsers: () =>
    apiClient<{
      success: boolean;
      data: {
        users: any[];
        totalUsers: number;
        totalAdmins: number;
        totalBooks: number;
      };
    }>('/admin/users', {
      method: 'GET',
    }),

  createAdmin: (data: { name: string; email: string; password: string; role?: string; plan?: string }) =>
    apiClient<{ success: boolean; message: string; data: { user: any } }>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateUserRole: (userId: string, role: 'admin' | 'user') =>
    apiClient<{ success: boolean; message: string; data: { user: any } }>(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  deleteUser: (userId: string) =>
    apiClient<{ success: boolean; message: string; data?: any }>(`/admin/users/${userId}`, {
      method: 'DELETE',
    }),
};

