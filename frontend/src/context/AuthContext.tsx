import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { apiClient } from '../services/ApiClient';
import type { CustomerProfile, StaffProfile, TokenResponse } from '../types';

interface AuthContextValue {
  customerToken: string | null;
  staffToken: string | null;
  staffProfile: StaffProfile | null;
  profile: CustomerProfile | null;
  loadingProfile: boolean;
  loginCustomer: (username: string, password: string) => Promise<void>;
  registerCustomer: (username: string, password: string, address?: string, birthdate?: string) => Promise<void>;
  logoutCustomer: () => void;
  loginStaff: (username: string, password: string) => Promise<void>;
  logoutStaff: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'bookstore_customer_token';
const STAFF_TOKEN_KEY = 'bookstore_staff_token';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [customerToken, setCustomerToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [staffToken, setStaffToken] = useState<string | null>(() => localStorage.getItem(STAFF_TOKEN_KEY));
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const clearCustomerAuth = () => {
    setCustomerToken(null);
    setProfile(null);
    localStorage.removeItem(TOKEN_KEY);
  };

  const clearStaffAuth = () => {
    setStaffToken(null);
    setStaffProfile(null);
    localStorage.removeItem(STAFF_TOKEN_KEY);
  };

  const storeToken = (token: TokenResponse) => {
    setCustomerToken(token.access_token);
    localStorage.setItem(TOKEN_KEY, token.access_token);
  };

  const fetchProfile = async () => {
    if (!customerToken) {
      setProfile(null);
      return;
    }
    try {
      setLoadingProfile(true);
      const data = await apiClient.getProfile(customerToken);
      setProfile(data);
    } catch (error) {
      console.error(error);
      setProfile(null);
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    void fetchProfile();
  }, [customerToken]);
  useEffect(() => {
    const loadStaff = async () => {
      if (!staffToken) {
        setStaffProfile(null);
        return;
      }
      try {
        const data = await apiClient.getStaffProfile(staffToken);
        setStaffProfile(data);
      } catch (error) {
        console.error(error);
        setStaffProfile(null);
      }
    };
    void loadStaff();
  }, [staffToken]);

  const loginCustomer = async (username: string, password: string) => {
    clearStaffAuth();
    const token = await apiClient.loginCustomer(username, password);
    storeToken(token);
    await fetchProfile();
  };

  const registerCustomer = async (username: string, password: string, address?: string, birthdate?: string) => {
    clearStaffAuth();
    const token = await apiClient.registerCustomer(username, password, address, birthdate);
    storeToken(token);
    await fetchProfile();
  };

  const logoutCustomer = () => {
    clearCustomerAuth();
  };

  const loginStaff = async (username: string, password: string) => {
    clearCustomerAuth();
    const token = await apiClient.loginStaff(username, password);
    setStaffToken(token.access_token);
    localStorage.setItem(STAFF_TOKEN_KEY, token.access_token);
  };

  const logoutStaff = () => {
    clearStaffAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        customerToken,
      staffToken,
      staffProfile,
      profile,
        loadingProfile,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        loginStaff,
        logoutStaff,
        refreshProfile: fetchProfile,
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
