import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extractError } from "../../utils/errorExtractor.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { paymentAPI } from "../../services/paymentService.js";

const initialState = {
  // single order (SingleOrderUser)
  paymentMethods: [],
  isPaymentMethodsLoading: false,
  paymentError: null,
  paymentMessage: null,
};

export const fetchPaymentMethods = createAsyncThunk(
  "payments/fetchPaymentMethods",
  async (_, { rejectWithValue }) => {
    try {
      return await paymentAPI.fetchPaymentMethods(); // returns { message, data }
    } catch (err) {
      return rejectWithValue(extractError(err, "Fetch payment methods failed"));
    }
  },
);

const paymentSlice = createSlice({
  name: "payments",
  initialState,
  reducers: {
    clearPaymentError(state) {
      state.paymentError = null;
      state.paymentErrorStatus = null;
    },
    clearPaymentMessage(state) {
      state.paymentMessage = null;
    },
    clearPaymentState(state) {
      state.paymentMethods = [];
      state.isPaymentMethodsLoading = false;
      state.paymentError = null;
      state.paymentMessage = null;
      state.orderError = null;
      state.orderErrorStatus = null;
      state.invoiceMessage = null;
      state.isOrderFetched = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPaymentMethods.pending, (state) => {
        state.isPaymentMethodsLoading = true;
        state.paymentError = null;
        state.paymentErrorStatus = null;
        state.paymentMessage = null;
      })
      .addCase(fetchPaymentMethods.fulfilled, (state, action) => {
        state.isPaymentMethodsLoading = false;
        state.paymentMethods = action.payload?.data ?? [];
        state.paymentMessage = action.payload?.message ?? null;
      })
      .addCase(fetchPaymentMethods.rejected, (state, action) => {
        state.isPaymentMethodsLoading = false;
        state.paymentError = getErrorMessage(action.payload);
        state.paymentErrorStatus = action.payload?.status ?? null;
      });
  },
});

export const { clearPaymentError, clearPaymentMessage, clearPaymentState } =
  paymentSlice.actions;
export default paymentSlice.reducer;
