import { api } from "../utils/apiClient";

export const orderAPI = {
  addOrder: async (values) => {
    return api.post("orders/create-order", values);
  },
  orderCount: async () => {
    return api.get("orders/count");
  },
  fetchSingleOrder: async (orderId) => {
    return api.get(`orders/fetch-single-order/${orderId}`);
  },
  fetchOrders: async () => {
    return api.get("orders/fetch-orders");
  },
  downloadOrderInvoice: async (orderId) => {
    return api.get(`orders/invoice/${orderId}`);
  },
  cancelOrder: async (orderId) => {
    return api.patch(`orders/cancel-order/${orderId}`);
  },
  returnOrder: async (orderId) => {
    return api.patch(`orders/return-order/${orderId}`);
  },
};
