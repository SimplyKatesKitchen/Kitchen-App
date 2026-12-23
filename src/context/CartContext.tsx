import {track} from '../lib/traffic'
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { MenuItem, OrderLineItem, OrderType } from '../types';

const CART_STORAGE_KEY = 'sk_cart_v1';

interface StoredCartState {
  items: OrderLineItem[];
  orderType: OrderType;
  eventId: string;
  eventTitle: string;
}

interface CartContextValue {
  items: OrderLineItem[];
  orderType: OrderType;
  eventId: string;
  eventTitle: string;
  itemCount: number;
  subtotalCents: number;
  hasUnpricedItems: boolean;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: MenuItem, quantity?: number) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  clearCart: () => void;
  setOrderType: (type: OrderType) => void;
  setPreorderEvent: (eventId: string, eventTitle: string) => void;
  startEventPreorder: (eventId: string, eventTitle: string) => void;
  reorderItems: (items: OrderLineItem[], orderType?: OrderType) => void;
}

const DEFAULT_STATE: StoredCartState = {
  items: [],
  orderType: 'menu_pickup',
  eventId: '',
  eventTitle: '',
};

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): StoredCartState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredCartState>;
    const items = Array.isArray(parsed.items)
      ? parsed.items.filter(
          (i): i is OrderLineItem =>
            Boolean(i) &&
            typeof i.menuItemId === 'string' &&
            typeof i.name === 'string' &&
            typeof i.quantity === 'number' &&
            i.quantity > 0
        )
      : [];
    const orderType: OrderType =
      parsed.orderType === 'popup_preorder' ||
      parsed.orderType === 'meal_prep'
        ? parsed.orderType
        : 'menu_pickup';
    return {
      items: items.slice(0, 30),
      orderType,
      eventId: typeof parsed.eventId === 'string' ? parsed.eventId : '',
      eventTitle:
        typeof parsed.eventTitle === 'string' ? parsed.eventTitle : '',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<StoredCartState>(() => loadInitialCart());
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((item: MenuItem, quantity = 1) => {
    track('cart',item.id); const qtyToAdd = Math.max(1, Math.min(20, Math.round(quantity)));
    setState((prev) => {
      const idx = prev.items.findIndex((i) => i.menuItemId === item.id);
      if (idx >= 0) {
        const next = [...prev.items];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(50, next[idx].quantity + qtyToAdd),
        };
        return { ...prev, items: next };
      }
      if (prev.items.length >= 30) return prev;
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            menuItemId: item.id,
            name: item.name,
            quantity: qtyToAdd,
            unitPriceCents:
              typeof item.priceCents === 'number' &&
              Number.isFinite(item.priceCents)
                ? Math.round(item.priceCents)
                : null,
            priceLabel: item.priceLabel ?? null,
          },
        ],
      };
    });
  }, []);

  const removeItem = useCallback((menuItemId: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.menuItemId !== menuItemId),
    }));
  }, []);

  const updateQuantity = useCallback((menuItemId: string, quantity: number) => {
    const safeQty = Math.round(quantity);
    setState((prev) => {
      if (safeQty <= 0) {
        return {
          ...prev,
          items: prev.items.filter((i) => i.menuItemId !== menuItemId),
        };
      }
      return {
        ...prev,
        items: prev.items.map((i) =>
          i.menuItemId === menuItemId
            ? { ...i, quantity: Math.min(50, safeQty) }
            : i
        ),
      };
    });
  }, []);

  const clearCart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      items: [],
    }));
  }, []);

  const setOrderType = useCallback((orderType: OrderType) => {
    setState((prev) => ({
      ...prev,
      orderType,
    }));
  }, []);

  const setPreorderEvent = useCallback(
    (eventId: string, eventTitle: string) => {
      setState((prev) => ({
        ...prev,
        eventId,
        eventTitle,
      }));
    },
    []
  );

  const startEventPreorder = useCallback(
    (eventId: string, eventTitle: string) => {
      setState((prev) => ({
        ...prev,
        orderType: 'popup_preorder',
        eventId,
        eventTitle,
      }));
      setIsOpen(true);
    },
    []
  );

  const reorderItems = useCallback(
    (incomingItems: OrderLineItem[], nextOrderType?: OrderType) => {
      if (!incomingItems || incomingItems.length === 0) return;
      setState((prev) => {
        const merged = [...prev.items];
        incomingItems.forEach((item) => {
          const idx = merged.findIndex((i) => i.menuItemId === item.menuItemId);
          if (idx >= 0) {
            merged[idx] = {
              ...merged[idx],
              quantity: Math.min(50, merged[idx].quantity + item.quantity),
            };
          } else if (merged.length < 30) {
            merged.push({
              menuItemId: item.menuItemId,
              name: item.name,
              quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
              unitPriceCents:
                typeof item.unitPriceCents === 'number'
                  ? Math.round(item.unitPriceCents)
                  : null,
              priceLabel: item.priceLabel ?? null,
            });
          }
        });
        return {
          ...prev,
          items: merged,
          orderType:
            nextOrderType && nextOrderType !== 'popup_preorder'
              ? nextOrderType
              : prev.orderType,
        };
      });
      setIsOpen(true);
    },
    []
  );

  const itemCount = useMemo(
    () => state.items.reduce((sum, i) => sum + i.quantity, 0),
    [state.items]
  );

  const subtotalCents = useMemo(
    () =>
      state.items.reduce(
        (sum, i) =>
          typeof i.unitPriceCents === 'number'
            ? sum + i.unitPriceCents * i.quantity
            : sum,
        0
      ),
    [state.items]
  );

  const hasUnpricedItems = useMemo(
    () => state.items.some((i) => typeof i.unitPriceCents !== 'number'),
    [state.items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items: state.items,
      orderType: state.orderType,
      eventId: state.eventId,
      eventTitle: state.eventTitle,
      itemCount,
      subtotalCents,
      hasUnpricedItems,
      isOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      setOrderType,
      setPreorderEvent,
      startEventPreorder,
      reorderItems,
    }),
    [
      state,
      itemCount,
      subtotalCents,
      hasUnpricedItems,
      isOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      setOrderType,
      setPreorderEvent,
      startEventPreorder,
      reorderItems,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
