import { api } from "../utils/apiClient";

export const wishlistAPI = {
  //toggle wishlist
  toggleWishlist: async ({ productId }) => {
    return api.post(`wishlist/toggle`, { productId });
  },
};
