import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extractError } from "../../utils/errorExtractor.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { orderAPI } from "../../services/orderService.js";
import { downloadBase64File } from "../../utils/downloadBase64File.js";

const initialState = {
  // single order (SingleOrderUser)
  orders: null,
  orderId: null,
  orderCount: null,
  // order list (OrdersReturns)
  orderList: [],
  isOrderListLoading: false,
  orderListError: null,
  orderListErrorStatus: null,
  // shared
  orderError: null,
  orderErrorStatus: null,
  isOrderLoading: false,
  isOrderFetched: false,
  isInvoiceLoading: false,
  orderMessage: null,
  invoiceMessage: null,
  orderInvoice: null,
};

// handles: order object, [order], or { "0": order }
const unwrapOrder = (data) => {
  if (!data) return null;
  if (Array.isArray(data)) return data[0] ?? null;
  if (data.orderId) return data;
  if (data["0"]) return data["0"];
  return null;
};

// handles: [order, ...] or { "0": order, "1": order }
const unwrapOrderList = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return Object.values(data);
};

// keep the list in sync after cancel / return
const syncInList = (state, order) => {
  if (!order) return;
  const i = state.orderList.findIndex((o) => o.orderId === order.orderId);
  if (i !== -1) state.orderList[i] = order;
};

export const addOrder = createAsyncThunk(
  "orders/addOrder",
  async ({ values }, { rejectWithValue }) => {
    try {
      return await orderAPI.addOrder(values); // returns { message, data }
    } catch (err) {
      return rejectWithValue(extractError(err, "Add order failed"));
    }
  },
);
export const countOrder = createAsyncThunk(
  "orders/countOrder",
  async (_, { rejectWithValue }) => {
    try {
      const res = await orderAPI.orderCount();
      return res.data; // { count, limit, limitReached }
    } catch (err) {
      return rejectWithValue(extractError(err, "Order count failed"));
    }
  },
);

export const fetchSingleOrder = createAsyncThunk(
  "orders/fetchSingleOrder",
  async (orderId, { rejectWithValue }) => {
    try {
      return await orderAPI.fetchSingleOrder(orderId);
    } catch (err) {
      return rejectWithValue(extractError(err, "Fetching order failed"));
    }
  },
);

export const fetchOrders = createAsyncThunk(
  "orders/fetchOrders",
  async (_, { rejectWithValue }) => {
    try {
      return await orderAPI.fetchOrders();
    } catch (err) {
      return rejectWithValue(extractError(err, "Fetching orders failed"));
    }
  },
);

export const cancelOrder = createAsyncThunk(
  "orders/cancelOrder",
  async (orderId, { rejectWithValue }) => {
    try {
      return await orderAPI.cancelOrder(orderId);
    } catch (err) {
      return rejectWithValue(extractError(err, "Order cancellation failed"));
    }
  },
);

// values = { item, reason, resolution, comments } from the return form
export const returnOrder = createAsyncThunk(
  "orders/returnOrder",
  async ({ orderId, values }, { rejectWithValue }) => {
    try {
      return await orderAPI.returnOrder(orderId, values);
    } catch (err) {
      return rejectWithValue(extractError(err, "Order return failed"));
    }
  },
);

export const downloadOrderInvoice = createAsyncThunk(
  "orders/downloadOrderInvoice",
  async (orderId, { rejectWithValue }) => {
    try {
      const res = await orderAPI.downloadOrderInvoice(orderId);
      const { invoice, fileName, contentType } = res.data;

      downloadBase64File({ base64: invoice, fileName, contentType });

      return { message: res.message };
    } catch (err) {
      return rejectWithValue(extractError(err, "Downloading invoice failed"));
    }
  },
);

const orderSlice = createSlice({
  name: "order",
  initialState,
  reducers: {
    clearOrderError(state) {
      state.orderError = null;
      state.orderErrorStatus = null;
    },
    clearOrderMessage(state) {
      state.orderMessage = null;
      state.invoiceMessage = null;
    },
    clearOrderState(state) {
      state.orders = null;
      state.orderId = null;
      state.orderMessage = null;
      state.orderError = null;
      state.orderErrorStatus = null;
      state.invoiceMessage = null;
      state.isOrderFetched = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(addOrder.pending, (state) => {
        state.isOrderLoading = true;
        state.orderError = null;
        state.orderErrorStatus = null;
        state.orderMessage = null;
      })
      .addCase(addOrder.fulfilled, (state, action) => {
        state.isOrderLoading = false;
        state.orderId = action.payload?.data ?? null;
        state.orderMessage = action.payload?.message ?? null;
      })
      .addCase(addOrder.rejected, (state, action) => {
        state.isOrderLoading = false;
        state.orderError = getErrorMessage(action.payload);
        state.orderErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(countOrder.pending, (state) => {
        state.isOrderLoading = true;
        state.orderError = null;
        state.orderErrorStatus = null;
        state.orderMessage = null;
      })
      .addCase(countOrder.fulfilled, (state, action) => {
        state.isOrderLoading = false;
        state.orderCount = action.payload?.data ?? null;
        state.orderMessage = action.payload?.message ?? null;
      })
      .addCase(countOrder.rejected, (state, action) => {
        state.isOrderLoading = false;
        state.orderError = getErrorMessage(action.payload);
        state.orderErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(fetchSingleOrder.pending, (state) => {
        state.isOrderLoading = true;
        state.isOrderFetched = false;
        state.orderError = null;
        state.orderErrorStatus = null;
      })
      .addCase(fetchSingleOrder.fulfilled, (state, action) => {
        state.isOrderLoading = false;
        state.isOrderFetched = true;
        state.orders = unwrapOrder(action.payload?.data);
      })
      .addCase(fetchSingleOrder.rejected, (state, action) => {
        state.isOrderLoading = false;
        state.isOrderFetched = true;
        state.orderError = getErrorMessage(action.payload);
        state.orderErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.isOrderListLoading = true;
        state.orderListError = null;
        state.orderListErrorStatus = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.isOrderListLoading = false;
        state.orderList = unwrapOrderList(action.payload?.data);
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.isOrderListLoading = false;
        state.orderListError = getErrorMessage(action.payload);
        state.orderListErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(downloadOrderInvoice.pending, (state) => {
        state.isInvoiceLoading = true;
        state.orderError = null;
        state.orderErrorStatus = null;
      })
      .addCase(downloadOrderInvoice.fulfilled, (state, action) => {
        state.isInvoiceLoading = false;
        state.invoiceMessage = action.payload?.message ?? null;
      })
      .addCase(downloadOrderInvoice.rejected, (state, action) => {
        state.isInvoiceLoading = false;
        state.orderError = getErrorMessage(action.payload);
        state.orderErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(cancelOrder.pending, (state) => {
        state.isOrderLoading = true;
        state.orderError = null;
        state.orderErrorStatus = null;
        state.orderMessage = null;
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.isOrderLoading = false;
        const updated = unwrapOrder(action.payload?.data);
        state.orders = updated;
        syncInList(state, updated);
        state.orderMessage = action.payload?.message ?? null;
      })
      .addCase(cancelOrder.rejected, (state, action) => {
        state.isOrderLoading = false;
        state.orderError = getErrorMessage(action.payload);
        state.orderErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(returnOrder.pending, (state) => {
        state.isOrderLoading = true;
        state.orderError = null;
        state.orderErrorStatus = null;
        state.orderMessage = null;
      })
      .addCase(returnOrder.fulfilled, (state, action) => {
        state.isOrderLoading = false;
        const updated = unwrapOrder(action.payload?.data);
        state.orders = updated;
        syncInList(state, updated);
        state.orderMessage = action.payload?.message ?? null;
      })
      .addCase(returnOrder.rejected, (state, action) => {
        state.isOrderLoading = false;
        state.orderError = getErrorMessage(action.payload);
        state.orderErrorStatus = action.payload?.status ?? null;
      });
  },
});

export const { clearOrderError, clearOrderMessage, clearOrderState } =
  orderSlice.actions;
export default orderSlice.reducer;
