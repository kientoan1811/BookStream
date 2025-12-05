import { createContext, useContext, useState } from 'react';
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

// Helper to get stored profile from localStorage
const getStoredProfile = (): StaffProfile | null => {
  try {
    const stored = localStorage.getItem('staffProfile');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // Initialize directly from localStorage - no loading needed
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(getStoredProfile());
  const [loadingProfile, setLoadingProfile] = useState(false);

  const clearStaffAuth = () => {
    localStorage.removeItem('staffProfile');
    localStorage.removeItem('staffId');
    setStaffProfile(null);
  };

  const fetchStaffProfile = async () => {
    const stored = getStoredProfile();
    if (!stored) {
      setStaffProfile(null);
      return;
    }
    try {
      setLoadingProfile(true);
      const data = await apiClient.getStaffProfile(stored.staffId);
      localStorage.setItem('staffProfile', JSON.stringify(data));
      setStaffProfile(data);
    } catch (error) {
      console.error(error);
      clearStaffAuth();
    } finally {
      setLoadingProfile(false);
    }
  };

  const loginStaff = async (username: string, password: string) => {
    const profile = await apiClient.loginStaff(username, password);
    localStorage.setItem('staffId', profile.staffId);
    localStorage.setItem('staffProfile', JSON.stringify(profile));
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
