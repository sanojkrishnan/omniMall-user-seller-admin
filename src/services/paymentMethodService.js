import { api } from "../utils/apiClient";

export const paymentMethodAPI = {
  fetchPaymentMethods: async () => await api.get("/payment-methods"),
  addPaymentMethod: async (values) =>
    await api.post("/payment-methods", values),
  updatePaymentMethod: async (methodId, values) =>
    await api.put(`/payment-methods/${methodId}`, values),
  removePaymentMethod: async (methodId) =>
    await api.delete(`/payment-methods/${methodId}`),
  setDefaultPaymentMethod: async (methodId) =>
    await api.patch(`/payment-methods/${methodId}/default`),
};
