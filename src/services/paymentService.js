import { api } from "../utils/apiClient";

export const paymentAPI = {
  createRazorpayOrder: (payload) => {
    console.log("createRazorpayOrder payload:", payload);
    return api.post("/payment/create-razorpay-order", payload);
  },

  verifyRazorpayPayment: (payload) => {
    return api.post("/payment/verify-razorpay-payment", payload);
  },
};
