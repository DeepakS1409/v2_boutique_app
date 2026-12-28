export {
  createSavedAddress,
  deleteSavedAddress,
  listSavedAddresses,
  setDefaultSavedAddress,
  updateSavedAddress,
} from '@/services/addressService';
export {
  ApiError,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  apiRequest,
} from '@/services/apiClient';
export {
  fetchAuthenticatedUser,
  isSyntheticMobileEmail,
  loginMobile,
  logoutAuthenticatedUser,
  registerMobile,
  updateCustomerProfile,
} from '@/services/authService';
export {
  fetchCart,
  removeCartItem,
  upsertCartItem,
} from '@/services/cartService';
export {
  fetchCustomerOrderByNumber,
  fetchCustomerOrders,
  fetchSavedAddresses,
  fetchStoreSettings,
  placeOrderApi,
} from '@/services/orderService';
export {
  fetchCategories,
  fetchFeaturedProducts,
  fetchProductBySlug,
  fetchProducts,
} from '@/services/productService';
export {
  addToWishlistApi,
  fetchWishlistIds,
  removeFromWishlistApi,
} from '@/services/wishlistService';
