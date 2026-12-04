import { useCallback, useState } from "react";
import { useDispatch } from "react-redux";
import { loadRazorpay } from "../utils/loadRazorpay";
import {
  createRazorpayOrder,
  setPaymentError,
  verifyRazorpayPayment,
} from "../redux/slice/paymentSlice";

export default function useRazorpayCheckout() {
  const dispatch = useDispatch();
  const [isPaying, setIsPaying] = useState(false);

  const pay = useCallback(
    async ({ orderId, user, onSuccess, onDismiss }) => {
      setIsPaying(true);

      if (!(await loadRazorpay())) {
        dispatch(
          setPaymentError("Failed to load Razorpay. Check your connection."),
        );
        setIsPaying(false);
        return;
      }

      const created = await dispatch(createRazorpayOrder({ orderId }));
      if (!createRazorpayOrder.fulfilled.match(created)) {
        setIsPaying(false);
        return;
      }

      const { razorpayOrderId, amount, currency } = created.payload.data;

      const rzp = new window.Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount,
        currency: currency || "INR",
        name: "OmniMall",
        description: `Order #${orderId}`,
        order_id: razorpayOrderId,
        prefill: { name: user?.name, contact: user?.phone, email: user?.email },
        theme: { color: "#000000" },
        handler: async (response) => {
          const verified = await dispatch(
            verifyRazorpayPayment({
              orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          );
          setIsPaying(false);
          if (verifyRazorpayPayment.fulfilled.match(verified))
            onSuccess?.(verified.payload);
        },
        modal: {
          ondismiss: () => {
            setIsPaying(false);
            onDismiss?.();
          },
        },
      });

      rzp.on("payment.failed", (resp) =>
        dispatch(setPaymentError(resp.error?.description || "Payment failed")),
      );

      rzp.open();
    },
    [dispatch],
  );

  return { pay, isPaying };
}
