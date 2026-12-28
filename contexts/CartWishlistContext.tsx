import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useAuth } from '@/contexts/AuthContext';
import {
  addToWishlistApi,
  ApiError,
  fetchCart,
  fetchProducts,
  fetchWishlistIds,
  removeCartItem,
  removeFromWishlistApi,
  upsertCartItem,
} from '@/services';
import { ApiProduct } from '@/types/api';
import { CartItem } from '@/types/cart';

interface AddToCartOptions {
  size?: string | null;
  colour?: string | null;
  quantity?: number;
}

interface CartWishlistContextValue {
  cartItems: CartItem[];
  wishlistIds: string[];
  wishlistProducts: ApiProduct[];
  productStockMap: Record<string, number>;
  cartCount: number;
  wishlistCount: number;
  cartSubtotal: number;
  isLoading: boolean;
  isMutating: boolean;
  errorMessage: string | null;
  refreshAll: () => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  getMaxCartQuantity: (item: CartItem) => number;
  addToCart: (product: ApiProduct, options?: AddToCartOptions) => Promise<void>;
  updateCartQuantity: (item: CartItem, quantity: number) => Promise<void>;
  removeFromCart: (item: CartItem) => Promise<void>;
  toggleWishlist: (product: ApiProduct) => Promise<boolean>;
  removeFromWishlist: (productId: string) => Promise<void>;
  moveWishlistItemToCart: (
    product: ApiProduct,
    options?: AddToCartOptions
  ) => Promise<void>;
}

const CartWishlistContext = createContext<CartWishlistContextValue | null>(null);

export function CartWishlistProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, token, isAuthenticated } = useAuth();

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<ApiProduct[]>([]);
  const [productStockMap, setProductStockMap] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const mutatingRef = useRef(false);

  const syncProductMetadata = useCallback(
    async (ids: string[], cart: CartItem[], signal?: AbortSignal) => {
      if (ids.length === 0 && cart.length === 0) {
        setWishlistProducts([]);
        setProductStockMap({});
        return;
      }

      const res = await fetchProducts({ per_page: 50 }, signal);
      const byId = new Map(res.data.map((p) => [p.id, p]));
      const stockMap: Record<string, number> = {};
      res.data.forEach((p) => {
        stockMap[p.id] = p.stock_quantity;
      });
      setProductStockMap(stockMap);

      const matched = ids
        .map((id) => byId.get(id))
        .filter((p): p is ApiProduct => Boolean(p));
      setWishlistProducts(matched);
    },
    []
  );

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated || !token || user?.role !== 'customer') {
      setCartItems([]);
      setWishlistIds([]);
      setWishlistProducts([]);
      setErrorMessage(null);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const [cartResult, wishResult] = await Promise.allSettled([
        fetchCart(token, controller.signal),
        fetchWishlistIds(token, controller.signal),
      ]);

      const nextCart =
        cartResult.status === 'fulfilled' ? cartResult.value : [];
      const nextWishIds =
        wishResult.status === 'fulfilled' ? wishResult.value : [];

      if (cartResult.status === 'fulfilled') {
        setCartItems(nextCart);
      }
      if (wishResult.status === 'fulfilled') {
        setWishlistIds(nextWishIds);
      }
      if (cartResult.status === 'fulfilled' || wishResult.status === 'fulfilled') {
        await syncProductMetadata(nextWishIds, nextCart, controller.signal);
      }

      if (cartResult.status === 'rejected' && wishResult.status === 'rejected') {
        const err = cartResult.reason;
        if (err instanceof Error && err.name === 'AbortError') return;
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Unable to sync cart and wishlist.'
        );
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to sync cart and wishlist.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, token, syncProductMetadata]);

  // Clear in-memory state on logout or account switch, then load new user's data.
  useEffect(() => {
    abortRef.current?.abort();
    setCartItems([]);
    setWishlistIds([]);
    setWishlistProducts([]);
    setErrorMessage(null);

    if (!isAuthenticated || !token || !user?.id || user.role !== 'customer') {
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      void refreshAll();
    }, 0);

    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [isAuthenticated, token, user?.id, refreshAll]);

  const isInWishlist = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const addToCart = useCallback(
    async (product: ApiProduct, options: AddToCartOptions = {}) => {
      if (!token) {
        throw new Error('Please sign in to add items to your cart.');
      }
      if (!product.in_stock || product.stock_quantity <= 0) {
        throw new Error('This product is currently out of stock.');
      }

      const availableSizes =
        product.sizes?.filter((s) => s.available && s.stock_quantity > 0) ?? [];
      let selectedSize = options.size?.trim() || '';

      if (availableSizes.length > 0) {
        if (!selectedSize) {
          throw new Error('Please select an available size.');
        }
        const matchedSize = availableSizes.find((s) => s.label === selectedSize);
        if (!matchedSize) {
          throw new Error('Selected size is currently out of stock.');
        }
      } else {
        selectedSize = selectedSize || 'One Size';
      }

      const selectedColour =
        options.colour?.trim() || product.primary_colour || 'Default';

      const existing = cartItems.find(
        (c) =>
          c.productId === product.id &&
          c.size === selectedSize &&
          c.colour === selectedColour
      );

      const maxAllowed = Math.min(10, product.stock_quantity);
      const nextQty = Math.min(
        maxAllowed,
        (existing?.quantity ?? 0) + (options.quantity ?? 1)
      );

      setIsMutating(true);
      try {
        await upsertCartItem(token, {
          productId: product.id,
          size: selectedSize,
          colour: selectedColour,
          quantity: Math.max(1, nextQty),
        });
        const updated = await fetchCart(token);
        setCartItems(updated);
      } finally {
        setIsMutating(false);
      }
    },
    [token, cartItems]
  );

  const getMaxCartQuantity = useCallback(
    (item: CartItem) => {
      const stock = productStockMap[item.productId];
      if (typeof stock === 'number' && stock > 0) {
        return Math.min(10, stock);
      }
      return 10;
    },
    [productStockMap]
  );

  const updateCartQuantity = useCallback(
    async (item: CartItem, quantity: number) => {
      if (!token || mutatingRef.current) return;
      const maxAllowed = getMaxCartQuantity(item);
      if (quantity > maxAllowed) {
        throw new Error(`Only ${maxAllowed} available in stock.`);
      }
      const clamped = Math.min(maxAllowed, Math.max(1, quantity));

      mutatingRef.current = true;
      setIsMutating(true);
      try {
        await upsertCartItem(token, {
          productId: item.productId,
          size: item.size,
          colour: item.colour,
          quantity: clamped,
        });
        setCartItems((prev) =>
          prev.map((c) =>
            c.productId === item.productId &&
            c.size === item.size &&
            c.colour === item.colour
              ? { ...c, quantity: clamped }
              : c
          )
        );
      } finally {
        mutatingRef.current = false;
        setIsMutating(false);
      }
    },
    [token, getMaxCartQuantity]
  );

  const removeFromCart = useCallback(
    async (item: CartItem) => {
      if (!token) return;

      setIsMutating(true);
      try {
        await removeCartItem(token, {
          productId: item.productId,
          size: item.size,
          colour: item.colour,
        });
        setCartItems((prev) =>
          prev.filter(
            (c) =>
              !(
                c.productId === item.productId &&
                c.size === item.size &&
                c.colour === item.colour
              )
          )
        );
      } finally {
        setIsMutating(false);
      }
    },
    [token]
  );

  const toggleWishlist = useCallback(
    async (product: ApiProduct): Promise<boolean> => {
      if (!token) {
        throw new Error('Please sign in to save items to your wishlist.');
      }

      const currentlySaved = wishlistIds.includes(product.id);
      setIsMutating(true);
      try {
        const nextIds = currentlySaved
          ? await removeFromWishlistApi(token, product.id)
          : await addToWishlistApi(token, product.id);
        setWishlistIds(nextIds);
        await syncProductMetadata(nextIds, cartItems);
        return !currentlySaved;
      } finally {
        setIsMutating(false);
      }
    },
    [token, wishlistIds, cartItems, syncProductMetadata]
  );

  const removeFromWishlist = useCallback(
    async (productId: string) => {
      if (!token) return;
      setIsMutating(true);
      try {
        const nextIds = await removeFromWishlistApi(token, productId);
        setWishlistIds(nextIds);
        setWishlistProducts((prev) => prev.filter((p) => p.id !== productId));
      } finally {
        setIsMutating(false);
      }
    },
    [token]
  );

  const moveWishlistItemToCart = useCallback(
    async (product: ApiProduct, options: AddToCartOptions = {}) => {
      await addToCart(product, { ...options, quantity: 1 });
      if (token) {
        const nextIds = await removeFromWishlistApi(token, product.id);
        setWishlistIds(nextIds);
        setWishlistProducts((prev) => prev.filter((p) => p.id !== product.id));
      }
    },
    [addToCart, token]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + (item.price ?? 0) * item.quantity,
        0
      ),
    [cartItems]
  );

  return (
    <CartWishlistContext.Provider
      value={{
        cartItems,
        wishlistIds,
        wishlistProducts,
        productStockMap,
        cartCount,
        wishlistCount: wishlistIds.length,
        cartSubtotal,
        isLoading,
        isMutating,
        errorMessage,
        refreshAll,
        isInWishlist,
        getMaxCartQuantity,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        toggleWishlist,
        removeFromWishlist,
        moveWishlistItemToCart,
      }}
    >
      {children}
    </CartWishlistContext.Provider>
  );
}

export function useCartWishlist(): CartWishlistContextValue {
  const ctx = useContext(CartWishlistContext);
  if (!ctx) {
    throw new Error('useCartWishlist must be used within CartWishlistProvider');
  }
  return ctx;
}
