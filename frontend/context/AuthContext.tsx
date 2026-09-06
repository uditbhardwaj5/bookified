'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '@/types';
import { authApi, getToken, setToken, removeToken, USER_KEY } from '@/lib/api';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  token: string | null;
  userId: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalMode: 'sign-in' | 'sign-up';
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  openAuthModal: (mode?: 'sign-in' | 'sign-up') => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'sign-in' | 'sign-up'>('sign-in');

  const refreshUser = useCallback(async () => {
    const currentToken = getToken();
    if (!currentToken) {
      setUser(null);
      setTokenState(null);
      setIsLoading(false);
      return;
    }

    try {
      const response = await authApi.getMe();
      if (response.success && response.data.user) {
        setUser(response.data.user);
        setTokenState(currentToken);
        localStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
      } else {
        removeToken();
        setUser(null);
        setTokenState(null);
      }
    } catch {
      removeToken();
      setUser(null);
      setTokenState(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Attempt to load cached user first for instantaneous UI render
    if (typeof window !== 'undefined') {
      const cachedToken = getToken();
      const cachedUser = localStorage.getItem(USER_KEY);
      if (cachedToken && cachedUser) {
        try {
          setUser(JSON.parse(cachedUser));
          setTokenState(cachedToken);
        } catch {
          // Ignore parse errors
        }
      }
    }
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await authApi.login({ email, password });
      if (response.success && response.data) {
        setToken(response.data.token);
        setTokenState(response.data.token);
        setUser(response.data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
        toast.success(`Welcome back, ${response.data.user.name}!`);
        setIsAuthModalOpen(false);
        return true;
      }
      return false;
    } catch (error: any) {
      toast.error(error.message || 'Login failed. Please check your credentials.');
      return false;
    }
  };

  const register = async (name: string, email: string, password: string): Promise<boolean> => {
    try {
      const response = await authApi.register({ name, email, password });
      if (response.success && response.data) {
        setToken(response.data.token);
        setTokenState(response.data.token);
        setUser(response.data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
        toast.success(`Welcome to Bookified, ${response.data.user.name}!`);
        setIsAuthModalOpen(false);
        return true;
      }
      return false;
    } catch (error: any) {
      toast.error(error.message || 'Registration failed. Please try again.');
      return false;
    }
  };

  const logout = () => {
    removeToken();
    setUser(null);
    setTokenState(null);
    toast.info('You have been signed out.');
  };

  const openAuthModal = (mode: 'sign-in' | 'sign-up' = 'sign-in') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        userId: user?.id || null,
        isAuthenticated: !!user && !!token,
        isLoading,
        isAuthModalOpen,
        authModalMode,
        login,
        register,
        logout,
        refreshUser,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
