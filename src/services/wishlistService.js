import { api } from "../utils/apiClient";

export const wishlistAPI = {
  fetchWishlist: async () => api.get("wishlist"),
  fetchAllWishlists: async ({ pagination, uniqueWishlists }) =>
    api.get(`wishlist/unique?${pagination}`, { uniqueWishlists }),
  toggleWishlist: async ({ productId }) =>
    api.post("wishlist/toggle", { productId }),
};
