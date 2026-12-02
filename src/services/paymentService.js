import { api } from "../utils/apiClient";

export const paymentAPI = {
  //add order
  addOrder: async (data) => {
    return api.upload("order/register", data);
  },
};
