import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api, { apiError } from '../services/api';
import { useAuth } from './AuthContext';
import { formatCurrency } from '../utils/format';

const CartContext = createContext(null);

const emptyState = { items: [], totals: null, itemCount: 0, coupon: null, minOrder: 0 };

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState(emptyState);
  const [loading, setLoading] = useState(false);

  const applyPayload = useCallback((data) => {
    setCart((prev) => ({
      items: data.items || [],
      totals: data.totals || null,
      itemCount: data.itemCount || 0,
      coupon: data.coupon || null,
      // Older mutation responses may omit minOrder; keep the last known value.
      minOrder: data.minOrder ?? prev.minOrder ?? 0,
    }));
  }, []);

  const refresh = useCallback(async () => {
    if (!user) {
      setCart(emptyState);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/cart');
      applyPayload(data.data);
    } catch (error) {
      if (error?.response?.status !== 401) console.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, [user, applyPayload]);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  const addItem = useCallback(
    async (productId, quantity = 1) => {
      if (!user) {
        const error = new Error('Please log in to add items to your cart');
        error.code = 'AUTH_REQUIRED';
        throw error;
      }
      const { data } = await api.post('/cart', { productId, quantity });
      applyPayload(data.data);
      toast.success('Added to cart');
      return data.data;
    },
    [user, applyPayload]
  );

  const updateQuantity = useCallback(
    async (productId, quantity) => {
      const { data } = await api.put(`/cart/${productId}`, { quantity });
      applyPayload(data.data);
    },
    [applyPayload]
  );

  const removeItem = useCallback(
    async (productId) => {
      const { data } = await api.delete(`/cart/${productId}`);
      applyPayload(data.data);
      toast.success('Item removed');
    },
    [applyPayload]
  );

  const clearCart = useCallback(async () => {
    await api.delete('/cart');
    setCart(emptyState);
  }, []);

  const applyCoupon = useCallback(
    async (code) => {
      const { data } = await api.post('/cart/coupon', { code });
      applyPayload(data.data);
      toast.success(data.message);
      return data.data;
    },
    [applyPayload]
  );

  const removeCoupon = useCallback(async () => {
    const { data } = await api.delete('/cart/coupon');
    applyPayload(data.data);
    toast.success('Coupon removed');
  }, [applyPayload]);

  const value = useMemo(
    () => ({
      ...cart,
      loading,
      refresh,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      applyCoupon,
      removeCoupon,
      itemCount: cart.itemCount,
      subtotalLabel: cart.totals ? formatCurrency(cart.totals.subtotal) : formatCurrency(0),
      totalLabel: cart.totals ? formatCurrency(cart.totals.total) : formatCurrency(0),
    }),
    [
      cart,
      loading,
      refresh,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      applyCoupon,
      removeCoupon,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
