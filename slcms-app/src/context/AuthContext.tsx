import React, { createContext, useContext, useMemo, useState } from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  userName: string;
  login: (userName: string, password: string) => boolean;
  logout: () => void;
}

const AUTH_STORAGE_KEY = 'slcms-auth-session';
const USER_STORAGE_KEY = 'slcms-auth-user';

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => localStorage.getItem(AUTH_STORAGE_KEY) === '1');
  const [userName, setUserName] = useState<string>(() => localStorage.getItem(USER_STORAGE_KEY) ?? 'Ops Center');

  const login = (name: string, password: string) => {
    if (!name.trim() || !password.trim()) {
      return false;
    }

    setIsAuthenticated(true);
    setUserName(name.trim());
    localStorage.setItem(AUTH_STORAGE_KEY, '1');
    localStorage.setItem(USER_STORAGE_KEY, name.trim());
    return true;
  };

  const logout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  const value = useMemo<AuthContextType>(
    () => ({
      isAuthenticated,
      userName,
      login,
      logout,
    }),
    [isAuthenticated, userName],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
