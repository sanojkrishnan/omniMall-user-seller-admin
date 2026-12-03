import { api } from "../utils/apiClient";

export const paymentAPI = {
  createRazorpayOrder: (payload) => {
    console.log("createRazorpayOrder payload:", payload);
    api.post("/payment/create-razorpay-order", payload);
  },

  verifyRazorpayPayment: (payload) =>
    api.post("/payment/verify-razorpay-payment", payload),
};
