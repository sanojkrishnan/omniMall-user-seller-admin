import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extractError } from "../../utils/errorExtractor";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { wishlistAPI } from "../../services/wishlistService";

const initialState = {
  productIds: [],
  products: [],
  hasFetched: false,
  isWishlistLoading: false,
  wishlistError: null,
  wishlistErrorCode: null,
  wishlistMessage: null,
};

export const fetchWishlist = createAsyncThunk(
  "wishlist/fetchWishlist",
  async (_, { rejectWithValue }) => {
    try {
      return await wishlistAPI.fetchWishlist();
    } catch (err) {
      return rejectWithValue(extractError(err, "Failed to load wishlist"));
    }
  },
  {
    // many ProductCards can mount at once; only fetch once at a time
    condition: (_, { getState }) => !getState().wishlist.isWishlistLoading,
  },
);

export const fetchAllWishlists = createAsyncThunk(
  "wishlist/fetchAllWishlists",
  async ({ pagination = {}, uniqueWishlists }, { rejectWithValue }) => {
    try {
      return await wishlistAPI.fetchAllWishlists({
        pagination,
        uniqueWishlists,
      });
    } catch (err) {
      return rejectWithValue(extractError(err, "Failed to load wishlist"));
    }
  },
  {
    // many ProductCards can mount at once; only fetch once at a time
    condition: (_, { getState }) => !getState().wishlist.isWishlistLoading,
  },
);

export const toggleWishlist = createAsyncThunk(
  "wishlist/toggleWishlist",
  async (productId, { rejectWithValue }) => {
    try {
      return await wishlistAPI.toggleWishlist({ productId });
    } catch (err) {
      return rejectWithValue(extractError(err, "Failed to update wishlist"));
    }
  },
);

const flip = (state, productId) => {
  state.productIds = state.productIds.includes(productId)
    ? state.productIds.filter((id) => id !== productId)
    : [...state.productIds, productId];
};

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,

  reducers: {
    clearWishlistError(state) {
      state.wishlistError = null;
      state.wishlistErrorCode = null;
    },
    clearWishlistState: () => initialState,
    logoutWishlist: () => initialState,
  },

  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchWishlist.pending, (state) => {
        state.isWishlistLoading = true;
        state.wishlistError = null;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        const data = action.payload?.data?.data;
        state.isWishlistLoading = false;
        state.hasFetched = true;
        state.productIds = data?.productIds ?? [];
        state.products = data?.products ?? [];
      })
      .addCase(fetchWishlist.rejected, (state, action) => {
        state.isWishlistLoading = false;
        state.hasFetched = true;
        state.wishlistError = getErrorMessage(action.payload);
        state.wishlistErrorCode = action.payload?.status;
      })

      // Toggle (optimistic)
      .addCase(toggleWishlist.pending, (state, action) => {
        flip(state, action.meta.arg);
      })
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        const data = action.payload?.data?.data;
        if (data?.productIds) state.productIds = data.productIds;
        if (!data?.added) {
          state.products = state.products.filter(
            (p) => p._id !== action.meta.arg,
          );
        }
        state.wishlistMessage = action.payload?.data?.message ?? null;
      })
      .addCase(toggleWishlist.rejected, (state, action) => {
        flip(state, action.meta.arg); // undo the optimistic change
        state.wishlistError = getErrorMessage(action.payload);
        state.wishlistErrorCode = action.payload?.status;
      });
  },
});

export const { clearWishlistError, clearWishlistState, logoutWishlist } =
  wishlistSlice.actions;

export default wishlistSlice.reducer;
