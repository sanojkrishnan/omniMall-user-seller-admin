import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extractError } from "../../utils/errorExtractor";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { wishlistAPI } from "../../services/wishlistService";

// Initial state
const initialState = {
  wishlist: [],
  isWishlistLoading: false,
  wishlistError: null,
  wishlistErrorCode: null,
  wishlistMessage: null,

  page: 0,
  totalPages: 0,
  totalSellers: 0,
};

// Thunks

// Fetch all sellers
export const toggleWishlist = createAsyncThunk(
  "wishlist/toggleWishlist",
  async ({ productId }, { rejectWithValue }) => {
    try {
      const data = await wishlistAPI.toggleWishlist({
        productId,
      });

      return data;
    } catch (err) {
      return rejectWithValue(extractError(err, "Failed to toggle wishlist"));
    }
  },
);

// Slice
const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,

  reducers: {
    clearWishlistError(state) {
      state.wishlistError = null;
      state.wishlistErrorCode = null;
    },

    clearWishlistState(state) {
      state.wishlistMessage = null;
      state.wishlistError = null;
      state.wishlist = null;
    },
    logoutWishlist(state) {
      state.wishlist = null;
      state.wishlistToken = null;
    },
  },

  extraReducers: (builder) => {
    // Fetch all sellers
    builder
      .addCase(toggleWishlist.pending, (state) => {
        state.isWishlistLoading = true;
        state.wishlistError = null;
      })
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        state.isWishlistLoading = false;

        state.wishlist = action.payload?.data?.data ?? [];

        state.totalPages = action.payload?.data?.pagination?.totalPages ?? 0;

        state.totalSellers = action.payload?.data?.pagination?.total ?? 0;

        state.page = action.payload?.data?.pagination?.page ?? 0;

        state.wishlistError = null;
      })
      .addCase(toggleWishlist.rejected, (state, action) => {
        state.isWishlistLoading = false;
        state.wishlistError = getErrorMessage(action.payload);
        state.wishlistErrorCode = action.payload?.status;
        state.wishlist = [];
      });
  },
});

export const { clearWishlistError, clearWishlistState, logoutWishlist } =
  wishlistSlice.actions;

export default wishlistSlice.reducer;
