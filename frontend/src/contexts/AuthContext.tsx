import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserRole, DriverProfile } from '../shared/types';

export interface User {
  id: string;
  phone: string;
  role: UserRole;
  fullName: string;
  language: string;
  driverProfile?: DriverProfile;
  passengerProfile?: any;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (phone: string, pass: string) => Promise<{ success: boolean; message?: string }>;
  registerPassenger: (data: any) => Promise<{ success: boolean; message?: string }>;
  registerDriver: (data: any) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  switchDemoRole: (role: 'passenger' | 'approved_driver' | 'pending_driver' | 'admin') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('andijon_taxi_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    const currentToken = localStorage.getItem('andijon_taxi_token');
    if (!currentToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser({
          id: data.user.id,
          phone: data.user.phone,
          role: data.user.role,
          fullName: data.user.full_name || data.user.fullName,
          language: data.user.language,
          driverProfile: data.user.driverProfile,
          passengerProfile: data.user.passengerProfile
        });
      } else {
        localStorage.removeItem('andijon_taxi_token');
        setToken(null);
        setUser(null);
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, [token]);

  const login = async (phone: string, pass: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password: pass })
      });
      const data = await res.json();
      if (data.success && data.token) {
        localStorage.setItem('andijon_taxi_token', data.token);
        setToken(data.token);
        setUser({
          id: data.user.id,
          phone: data.user.phone,
          role: data.user.role,
          fullName: data.user.fullName,
          language: data.user.language,
          driverProfile: data.user.driverInfo
        });
        return { success: true };
      }
      return { success: false, message: data.message || 'Kirishda xatolik yuz berdi' };
    } catch (err: any) {
      return { success: false, message: 'Server bilan aloqa uzildi' };
    }
  };

  const registerPassenger = async (formData: any) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success && data.token) {
        localStorage.setItem('andijon_taxi_token', data.token);
        setToken(data.token);
        setUser({
          id: data.user.id,
          phone: data.user.phone,
          role: 'passenger',
          fullName: data.user.fullName,
          language: data.user.language
        });
        return { success: true };
      }
      return { success: false, message: data.message };
    } catch (err) {
      return { success: false, message: 'Server bilan aloqa uzildi' };
    }
  };

  const registerDriver = async (formData: any) => {
    try {
      const res = await fetch('/api/auth/register-driver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success && data.token) {
        localStorage.setItem('andijon_taxi_token', data.token);
        setToken(data.token);
        setUser({
          id: data.user.id,
          phone: data.user.phone,
          role: 'driver',
          fullName: data.user.fullName,
          language: 'uz'
        });
        return { success: true };
      }
      return { success: false, message: data.message };
    } catch (err) {
      return { success: false, message: 'Server bilan aloqa uzildi' };
    }
  };

  const logout = () => {
    localStorage.removeItem('andijon_taxi_token');
    setToken(null);
    setUser(null);
  };

  const switchDemoRole = async (role: 'passenger' | 'approved_driver' | 'pending_driver' | 'admin') => {
    if (role === 'admin') {
      await login('+998901234567', 'AdminPassword2026!');
    } else if (role === 'approved_driver') {
      await login('+998935551234', 'DriverPass123!');
    } else if (role === 'pending_driver') {
      await login('+998941112233', 'DriverPass123!');
    } else {
      await login('+998909876543', 'PassengerPass123!');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        registerPassenger,
        registerDriver,
        logout,
        refreshUser,
        switchDemoRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
