import {
  Check,
  CreditCard,
  Landmark,
  Pencil,
  Smartphone,
  Trash2,
  Wallet,
} from "lucide-react";
import { Button } from "./Button";

/* ---------- text shown on each method card ---------- */
export const getMethodTitle = (method) => {
  if (method.type === "card") return `${method.brand} •••• ${method.last4}`;
  if (method.type === "upi") return method.nickname || method.upiId;
  if (method.type === "netBanking") return method.bank;
  return method.provider;
};


const getMethodSubtitle = (method) => {
  if (method.type === "card") {
    return `${method.nameOnCard} · Expires ${method.expiry}`;
  }
  if (method.type === "upi") return method.nickname ? method.upiId : "UPI ID";
  if (method.type === "netBanking") return "Net banking";
  return `Linked to ${method.phone}`;
};

const iconByType = {
  card: CreditCard,
  upi: Smartphone,
  wallet: Wallet,
  netBanking: Landmark,
};

/* ---------- one saved payment method ---------- */
export default function MethodCard({ method, onEdit, onRemove, onSetDefault }) {
  const MethodIcon = iconByType[method.type];

  return (
    <article
      className={`rounded-2xl border bg-white p-5 transition sm:p-6 ${
        method.isDefault
          ? "border-black"
          : "border-black/15 hover:border-black/60"
      }`}
    >
      <div className="flex gap-4">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-black">
          <MethodIcon className="h-5 w-5" strokeWidth={1.7} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-bold">{getMethodTitle(method)}</h3>
            {method.isDefault && (
              <span className="flex items-center gap-1 rounded-full bg-black px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <Check className="h-3 w-3" /> Default
              </span>
            )}
            {method.isExpired && (
              <span className="rounded-full border border-black px-2.5 py-0.5 text-[11px] font-semibold">
                Expired
              </span>
            )}
          </div>
          <p className="mt-1 break-all text-sm text-neutral-600">
            {getMethodSubtitle(method)}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-black/10 pt-4 sm:pl-[60px]">
        <Button onClick={onEdit} className="w-fit shadow-none">
          <Pencil className="h-3 w-3" /> Edit
        </Button>
        <Button
          onClick={onRemove}
          className="w-fit text-red-500 shadow-none"
          variant="secondary"
        >
          <Trash2 className="h-3 w-3" /> Remove
        </Button>
        {!method.isDefault && !method.isExpired && (
          <button
            onClick={onSetDefault}
            className="ml-auto text-xs font-semibold underline underline-offset-4 hover:opacity-60"
          >
            Set as default
          </button>
        )}
      </div>
    </article>
  );
}
