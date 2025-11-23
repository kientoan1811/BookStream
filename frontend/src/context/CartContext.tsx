import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { CartSummary, VoucherSummary } from '../types';
import { apiClient } from '../services/ApiClient';
import { useAuth } from './AuthContext';

type CartContextValue = {
  cart: CartSummary | null;
  loading: boolean;
  vouchers: VoucherSummary[];
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  updateQuantity: (productId: number, quantity: number) => Promise<void>;
  removeItem: (productId: number) => Promise<void>;
  refresh: () => Promise<void>;
  refreshVouchers: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { customerToken } = useAuth();
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [vouchers, setVouchers] = useState<VoucherSummary[]>([]);

  const refresh = useCallback(async () => {
    if (!customerToken) {
      setCart(null);
      setVouchers([]);
      return;
    }
    try {
      setLoading(true);
      const data = await apiClient.getCart(customerToken);
      setCart(data);
    } finally {
      setLoading(false);
    }
  }, [customerToken]);

  const refreshVouchers = useCallback(async () => {
    if (!customerToken) {
      setVouchers([]);
      return;
    }
    const data = await apiClient.getCustomerVouchers(customerToken);
    setVouchers(data);
  }, [customerToken]);

  useEffect(() => {
    void refresh();
    void refreshVouchers();
  }, [customerToken, refresh, refreshVouchers]);

  const guardToken = () => {
    if (!customerToken) {
      throw new Error('Please log in to continue');
    }
    return customerToken;
  };

  const addToCart = async (productId: number, quantity = 1) => {
    const token = guardToken();
    setLoading(true);
    const data = await apiClient.addCartItem(productId, quantity, token);
    setCart(data);
    setLoading(false);
  };

  const updateQuantity = async (productId: number, quantity: number) => {
    const token = guardToken();
    setLoading(true);
    const data = await apiClient.updateCartItem(productId, quantity, token);
    setCart(data);
    setLoading(false);
  };

  const removeItem = async (productId: number) => {
    const token = guardToken();
    setLoading(true);
    const data = await apiClient.removeCartItem(productId, token);
    setCart(data);
    setLoading(false);
  };

  return (
    <CartContext.Provider value={{ cart, vouchers, loading, addToCart, updateQuantity, removeItem, refresh, refreshVouchers }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
};
