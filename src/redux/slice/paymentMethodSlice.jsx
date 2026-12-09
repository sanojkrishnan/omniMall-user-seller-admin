import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extractError } from "../../utils/errorExtractor.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { paymentMethodAPI } from "../../services/paymentMethodService.js";

const initialState = {
  // list (PaymentMethods page)
  paymentMethods: [],
  isPaymentMethodsLoading: false,
  isPaymentMethodsFetched: false,
  paymentMethodsError: null,
  paymentMethodsErrorStatus: null,
  // add / edit / remove / set default
  isPaymentMethodLoading: false,
  paymentMethodError: null,
  paymentMethodErrorStatus: null,
  paymentMethodMessage: null,
};

// handles: method object, [method], or { "0": method }
const unwrapMethod = (data) => {
  if (!data) return null;
  if (Array.isArray(data)) return data[0] ?? null;
  if (data.id) return data;
  if (data["0"]) return data["0"];
  return null;
};

// handles: [method, ...] or { "0": method, "1": method }
const unwrapMethodList = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return Object.values(data);
};

// only one default method across all types
const applyDefault = (state, method) => {
  if (!method?.isDefault) return;
  state.paymentMethods.forEach((item) => {
    if (item.id !== method.id) item.isDefault = false;
  });
};

const replaceInList = (state, method) => {
  if (!method) return;
  const index = state.paymentMethods.findIndex((item) => item.id === method.id);
  if (index !== -1) state.paymentMethods[index] = method;
  applyDefault(state, method);
};

export const fetchPaymentMethods = createAsyncThunk(
  "paymentMethod/fetchPaymentMethods",
  async (_, { rejectWithValue }) => {
    try {
      return await paymentMethodAPI.fetchPaymentMethods();
    } catch (err) {
      return rejectWithValue(
        extractError(err, "Fetching payment methods failed"),
      );
    }
  },
);

// values = form values + { type } ("card" | "upi" | "wallet" | "netBanking")
export const addPaymentMethod = createAsyncThunk(
  "paymentMethod/addPaymentMethod",
  async ({ values }, { rejectWithValue }) => {
    try {
      return await paymentMethodAPI.addPaymentMethod(values);
    } catch (err) {
      return rejectWithValue(extractError(err, "Adding payment method failed"));
    }
  },
);

export const updatePaymentMethod = createAsyncThunk(
  "paymentMethod/updatePaymentMethod",
  async ({ methodId, values }, { rejectWithValue }) => {
    try {
      return await paymentMethodAPI.updatePaymentMethod(methodId, values);
    } catch (err) {
      return rejectWithValue(
        extractError(err, "Updating payment method failed"),
      );
    }
  },
);

export const removePaymentMethod = createAsyncThunk(
  "paymentMethod/removePaymentMethod",
  async (methodId, { rejectWithValue }) => {
    try {
      const res = await paymentMethodAPI.removePaymentMethod(methodId);
      return {
        message: res.message,
        methodId,
        defaultId: res.data?.defaultId ?? null, // method the backend promoted
      };
    } catch (err) {
      return rejectWithValue(
        extractError(err, "Removing payment method failed"),
      );
    }
  },
);

export const setDefaultPaymentMethod = createAsyncThunk(
  "paymentMethod/setDefaultPaymentMethod",
  async (methodId, { rejectWithValue }) => {
    try {
      const res = await paymentMethodAPI.setDefaultPaymentMethod(methodId);
      return { message: res.message, methodId };
    } catch (err) {
      return rejectWithValue(
        extractError(err, "Setting default payment method failed"),
      );
    }
  },
);

const paymentMethodSlice = createSlice({
  name: "paymentMethod",
  initialState,
  reducers: {
    clearPaymentMethodError(state) {
      state.paymentMethodError = null;
      state.paymentMethodErrorStatus = null;
      state.paymentMethodsError = null;
      state.paymentMethodsErrorStatus = null;
    },
    clearPaymentMethodMessage(state) {
      state.paymentMethodMessage = null;
    },
    clearPaymentMethodState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPaymentMethods.pending, (state) => {
        state.isPaymentMethodsLoading = true;
        state.isPaymentMethodsFetched = false;
        state.paymentMethodsError = null;
        state.paymentMethodsErrorStatus = null;
      })
      .addCase(fetchPaymentMethods.fulfilled, (state, action) => {
        state.isPaymentMethodsLoading = false;
        state.isPaymentMethodsFetched = true;
        state.paymentMethods = unwrapMethodList(action.payload?.data);
      })
      .addCase(fetchPaymentMethods.rejected, (state, action) => {
        state.isPaymentMethodsLoading = false;
        state.isPaymentMethodsFetched = true;
        state.paymentMethodsError = getErrorMessage(action.payload);
        state.paymentMethodsErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(addPaymentMethod.pending, (state) => {
        state.isPaymentMethodLoading = true;
        state.paymentMethodError = null;
        state.paymentMethodErrorStatus = null;
        state.paymentMethodMessage = null;
      })
      .addCase(addPaymentMethod.fulfilled, (state, action) => {
        state.isPaymentMethodLoading = false;
        const created = unwrapMethod(action.payload?.data);
        if (created) {
          state.paymentMethods.push(created);
          applyDefault(state, created);
        }
        state.paymentMethodMessage = action.payload?.message ?? null;
      })
      .addCase(addPaymentMethod.rejected, (state, action) => {
        state.isPaymentMethodLoading = false;
        state.paymentMethodError = getErrorMessage(action.payload);
        state.paymentMethodErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(updatePaymentMethod.pending, (state) => {
        state.isPaymentMethodLoading = true;
        state.paymentMethodError = null;
        state.paymentMethodErrorStatus = null;
        state.paymentMethodMessage = null;
      })
      .addCase(updatePaymentMethod.fulfilled, (state, action) => {
        state.isPaymentMethodLoading = false;
        replaceInList(state, unwrapMethod(action.payload?.data));
        state.paymentMethodMessage = action.payload?.message ?? null;
      })
      .addCase(updatePaymentMethod.rejected, (state, action) => {
        state.isPaymentMethodLoading = false;
        state.paymentMethodError = getErrorMessage(action.payload);
        state.paymentMethodErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(removePaymentMethod.pending, (state) => {
        state.isPaymentMethodLoading = true;
        state.paymentMethodError = null;
        state.paymentMethodErrorStatus = null;
        state.paymentMethodMessage = null;
      })
      .addCase(removePaymentMethod.fulfilled, (state, action) => {
        state.isPaymentMethodLoading = false;
        state.paymentMethods = state.paymentMethods.filter(
          (method) => method.id !== action.payload.methodId,
        );
        if (action.payload.defaultId) {
          state.paymentMethods.forEach((method) => {
            method.isDefault = method.id === action.payload.defaultId;
          });
        }
        state.paymentMethodMessage = action.payload?.message ?? null;
      })
      .addCase(removePaymentMethod.rejected, (state, action) => {
        state.isPaymentMethodLoading = false;
        state.paymentMethodError = getErrorMessage(action.payload);
        state.paymentMethodErrorStatus = action.payload?.status ?? null;
      });
    builder
      .addCase(setDefaultPaymentMethod.pending, (state) => {
        state.isPaymentMethodLoading = true;
        state.paymentMethodError = null;
        state.paymentMethodErrorStatus = null;
        state.paymentMethodMessage = null;
      })
      .addCase(setDefaultPaymentMethod.fulfilled, (state, action) => {
        state.isPaymentMethodLoading = false;
        state.paymentMethods.forEach((method) => {
          method.isDefault = method.id === action.payload.methodId;
        });
        state.paymentMethodMessage = action.payload?.message ?? null;
      })
      .addCase(setDefaultPaymentMethod.rejected, (state, action) => {
        state.isPaymentMethodLoading = false;
        state.paymentMethodError = getErrorMessage(action.payload);
        state.paymentMethodErrorStatus = action.payload?.status ?? null;
      });
  },
});

export const {
  clearPaymentMethodError,
  clearPaymentMethodMessage,
  clearPaymentMethodState,
} = paymentMethodSlice.actions;
export default paymentMethodSlice.reducer;
