import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { paymentAPI } from "../../services/paymentService";

export const createRazorpayOrder = createAsyncThunk(
  "payment/createRazorpayOrder",
  async (payload, { rejectWithValue }) => {
    try {
      return await paymentAPI.createRazorpayOrder(payload);
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  },
);

export const verifyRazorpayPayment = createAsyncThunk(
  "payment/verifyRazorpayPayment",
  async (payload, { rejectWithValue }) => {
    try {
      return await paymentAPI.verifyRazorpayPayment(payload);
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  },
);

const initialState = {
  razorpayOrder: null,
  paymentError: null,
  paymentMessage: null,
  isPaymentLoading: false,
};

const paymentSlice = createSlice({
  name: "payment",
  initialState,
  reducers: {
    resetPayment: () => initialState,
    setPaymentError: (state, action) => {
      state.paymentError = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createRazorpayOrder.pending, (state) => {
        state.isPaymentLoading = true;
        state.paymentError = null;
      })
      .addCase(createRazorpayOrder.fulfilled, (state, action) => {
        state.isPaymentLoading = false;
        state.razorpayOrder = action.payload;
      })
      .addCase(createRazorpayOrder.rejected, (state, action) => {
        state.isPaymentLoading = false;
        state.paymentError = action.payload;
      })
      .addCase(verifyRazorpayPayment.pending, (state) => {
        state.isPaymentLoading = true;
        state.paymentError = null;
      })
      .addCase(verifyRazorpayPayment.fulfilled, (state, action) => {
        state.isPaymentLoading = false;
        state.paymentMessage = action.payload.message;
      })
      .addCase(verifyRazorpayPayment.rejected, (state, action) => {
        state.isPaymentLoading = false;
        state.paymentError = action.payload;
      });
  },
});

export const { resetPayment, setPaymentError } = paymentSlice.actions;
export default paymentSlice.reducer;
