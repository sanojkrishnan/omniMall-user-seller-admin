import useScrollLock from "../../hooks/useScrollLock";
import CartLoading from "./CartLoading";

function PaymentPendingFallback() {
  useScrollLock(open);
  return (
    <div className="bg-white w-full h-full flex items-center justify-center flex-col gap-4">
      <p>Waiting for payment</p>
      <CartLoading />
    </div>
  );
}

export default PaymentPendingFallback;
