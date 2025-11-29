import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { apiClient } from '../services/ApiClient';
import type { StaffProfile } from '../types';

interface AuthContextValue {
  staffProfile: StaffProfile | null;
  loadingProfile: boolean;
  loginStaff: (username: string, password: string) => Promise<void>;
  logoutStaff: () => void;
  refreshStaffProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const clearStaffAuth = () => {
    localStorage.removeItem('staffId');
    setStaffProfile(null);
  };

  const fetchStaffProfile = async () => {
    const staffId = localStorage.getItem('staffId');
    if (!staffId) {
      setStaffProfile(null);
      setLoadingProfile(false);
      return;
    }
    try {
      setLoadingProfile(true);
      const data = await apiClient.getStaffProfile(staffId);
      setStaffProfile(data);
    } catch (error) {
      console.error(error);
      setStaffProfile(null);
      localStorage.removeItem('staffId');
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    void fetchStaffProfile();
  }, []);

  const loginStaff = async (username: string, password: string) => {
    const profile = await apiClient.loginStaff(username, password);
    localStorage.setItem('staffId', profile.staffId);
    setStaffProfile(profile);
  };

  const logoutStaff = () => {
    clearStaffAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        staffProfile,
        loadingProfile,
        loginStaff,
        logoutStaff,
        refreshStaffProfile: fetchStaffProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
};
