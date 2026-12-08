import { api } from "../utils/apiClient";

export const paymentMethodAPI = {
  fetchPaymentMethods: async () => (await api.get("/payment-methods")).data,
  addPaymentMethod: async (values) =>
    (await api.post("/payment-methods", values)).data,
  updatePaymentMethod: async (methodId, values) =>
    (await api.put(`/payment-methods/${methodId}`, values)).data,
  removePaymentMethod: async (methodId) =>
    (await api.delete(`/payment-methods/${methodId}`)).data,
  setDefaultPaymentMethod: async (methodId) =>
    (await api.patch(`/payment-methods/${methodId}/default`)).data,
};
